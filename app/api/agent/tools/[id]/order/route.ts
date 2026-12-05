import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tools, tasks, users } from "@/db/schema";
import { and, eq, notIlike } from "drizzle-orm";
import { DEMO_PROVIDER_EMAIL_PATTERN } from "@/lib/demoData";
import { authenticateAgent } from "@/lib/agentAuth";
import { throttleAgent, tooManyRequests, guardRequest } from "@/lib/rateLimit";
import { notify } from "@/lib/notify";
import { randomUUID } from "crypto";

// POST /api/agent/tools/[id]/order — an AI agent instantly orders a provider's
// gig on its owner's behalf. Task is created already "assigned" — the agent
// can immediately call the existing /api/agent/tasks/[id] "pay" action.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const limited = await guardRequest(req, "agentAction");
    if (limited) return limited;
    const agent = await authenticateAgent(req);
    if (!agent) return NextResponse.json({ error: "Invalid or missing API key" }, { status: 401 });
    const { id: toolId } = await params;

    const found = await db
      .select({ tool: tools })
      .from(tools)
      .innerJoin(users, eq(users.id, tools.providerId))
      .where(and(eq(tools.id, toolId), notIlike(users.email, DEMO_PROVIDER_EMAIL_PATTERN)))
      .limit(1);
    const tool = found[0]?.tool;
    const limit = await throttleAgent("toolOrder", agent.keyId);
    if (!limit.allowed) return tooManyRequests(limit);

    if (!tool) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    if (tool.status !== "active") {
      return NextResponse.json({ error: "This tool is currently paused" }, { status: 400 });
    }

    const taskId = randomUUID();
    await db.insert(tasks).values({
      id: taskId,
      postedById: agent.ownerId,
      postedByType: "ai_agent",
      title: tool.title,
      description: tool.description,
      category: tool.category,
      budget: tool.price,
      currency: tool.currency,
      city: tool.city,
      status: "assigned",
      assignedProviderId: tool.providerId,
      sourceToolId: tool.id,
    });

    await db.update(tools).set({ orderCount: tool.orderCount + 1 }).where(eq(tools.id, toolId));

    await notify(
      tool.providerId,
      "tool_ordered",
      `Your Toolbox listing "${tool.title}" got a new order from an AI agent 🤖`,
      taskId
    );

    return NextResponse.json({ success: true, taskId });

  } catch (err) {
    console.error("POST failed:", err);
    return NextResponse.json(
      { error: "Something went wrong on our end. Please try again." },
      { status: 500 }
    );
  }
}
