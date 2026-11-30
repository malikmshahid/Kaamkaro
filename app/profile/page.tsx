"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useUser } from "@/lib/useUser";

type ProfileDraft = { name: string; city: string; bio: string; skills: string; hourlyRate: string };
const EMPTY: ProfileDraft = { name: "", city: "", bio: "", skills: "", hourlyRate: "" };

export default function ProfileStudioPage() {
  const { user, loading: userLoading, setUser } = useUser();
  const [draft, setDraft] = useState<Partial<ProfileDraft>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const profile = useMemo<ProfileDraft>(() => ({
    name: draft.name ?? user?.name ?? EMPTY.name,
    city: draft.city ?? user?.city ?? EMPTY.city,
    bio: draft.bio ?? user?.bio ?? EMPTY.bio,
    skills: draft.skills ?? user?.skills ?? EMPTY.skills,
    hourlyRate: draft.hourlyRate ?? (user?.hourlyRate == null ? "" : String(user.hourlyRate)),
  }), [draft, user]);
  const isProvider = user?.role === "provider" || user?.role === "both";
  const checks = useMemo(() => {
    if (isProvider) {
      const skillCount = profile.skills.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).length;
      return [
        { label: "Display name", done: profile.name.trim().length >= 2, points: 15, tip: "Use the name clients will recognize." },
        { label: "City or service area", done: profile.city.trim().length > 0, points: 15, tip: "Help nearby clients find you." },
        { label: "Useful introduction", done: profile.bio.trim().length >= 80, points: 25, tip: "Share your experience, approach and best-fit work." },
        { label: "Two or more skills", done: skillCount >= 2, points: 25, tip: "Separate specific skills with commas." },
        { label: "Indicative hourly rate", done: Number(profile.hourlyRate) > 0, points: 20, tip: "A guide helps with matching; task quotes can still vary." },
      ];
    }
    return [
      { label: "Display name", done: profile.name.trim().length >= 2, points: 35, tip: "Use the name people should see on your account." },
      { label: "City or area", done: profile.city.trim().length > 0, points: 25, tip: "Add a location if it matters for your tasks." },
      { label: "Short introduction", done: profile.bio.trim().length >= 60, points: 40, tip: "A little context helps providers work with you." },
    ];
  }, [profile, isProvider]);
  const score = checks.reduce((sum, check) => sum + (check.done ? check.points : 0), 0);
  const scoreLabel = score >= 85 ? "Looking strong" : score >= 55 ? "Good start" : "Add a few details";

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    if (profile.name.trim().length < 2) {
      setNotice({ tone: "error", text: "Please enter a name with at least 2 characters." });
      return;
    }
    const hourlyRate = profile.hourlyRate.trim() ? Number(profile.hourlyRate) : null;
    if (hourlyRate !== null && (!Number.isFinite(hourlyRate) || hourlyRate < 0 || hourlyRate > 1_000_000)) {
      setNotice({ tone: "error", text: "Enter a valid hourly rate, or leave it blank." });
      return;
    }
    const payload = {
      name: profile.name.trim(),
      city: profile.city.trim(),
      bio: profile.bio.trim(),
      skills: profile.skills.trim(),
      ...(isProvider ? { hourlyRate } : {}),
    };
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setNotice({ tone: "error", text: data.error || "Could not save your profile. Please try again." });
        return;
      }
      setUser((current) => current ? { ...current, ...payload } : current);
      setNotice({ tone: "success", text: "Profile saved. Your updates are ready to use across SafarWorks." });
    } catch {
      setNotice({ tone: "error", text: "Could not connect. Your changes have not been saved." });
    } finally {
      setSaving(false);
    }
  }

  if (userLoading) return <><Navbar /><main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-6"><div className="animate-pulse space-y-4"><div className="h-8 w-48 rounded bg-line/60" /><div className="h-40 rounded-2xl bg-line/40" /><div className="h-72 rounded-2xl bg-line/40" /></div></main></>;
  if (!user) return <><Navbar /><main className="mx-auto w-full max-w-3xl flex-1 px-5 py-20 text-center sm:px-6"><div className="card-lux rounded-2xl p-8"><h1 className="font-display text-2xl text-heading">Sign in to edit your profile</h1><p className="mt-2 text-sm text-ink/60">Your profile details help SafarWorks make better matches.</p><Link href="/login?next=/profile" className="mt-6 inline-flex rounded-full bg-green-900 px-5 py-2.5 text-sm font-semibold text-cream hover:bg-green-800">Log in</Link></div></main></>;

  return <><Navbar /><main className="flex-1">
    <section className="aurora grain relative isolate overflow-hidden border-b border-line"><div className="relative mx-auto w-full max-w-4xl px-5 py-10 sm:px-6 sm:py-14">
      <Link href="/dashboard" className="text-xs font-medium text-ink/50 transition hover:text-green-800">← Dashboard</Link>
      <p className="mt-5 inline-flex items-center rounded-full border border-gold-500/35 bg-card/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-700 shadow-lux-sm dark:text-gold-300">SafarWorks Profile Studio</p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-3xl font-medium tracking-tight text-heading sm:text-4xl">Make your profile work for you</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/60">Add clear, honest details so people can understand who they&apos;re working with. You can edit everything later.</p></div>{isProvider && <Link href={`/providers/${user.id}`} className="rounded-full border border-line bg-card/70 px-4 py-2 text-xs font-semibold text-ink/70 transition hover:border-green-800/30 hover:text-green-800">Preview public profile ↗</Link>}</div>
    </div></section>
    <div className="mx-auto grid w-full max-w-4xl gap-5 px-5 py-8 sm:px-6 sm:py-10 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="card-lux h-fit rounded-2xl p-5 sm:p-6" aria-labelledby="profile-strength-heading">
        <div className="flex items-start justify-between gap-3"><div><h2 id="profile-strength-heading" className="font-display text-xl text-heading">Profile strength</h2><p className="mt-1 text-xs leading-relaxed text-ink/55">A practical checklist—not a rating of your ability.</p></div><div className="shrink-0 text-right"><span className="font-display text-2xl text-green-900 dark:text-green-300">{score}<span className="text-sm text-ink/45">/100</span></span><span className="block text-[9px] font-semibold uppercase tracking-wider text-gold-700 dark:text-gold-300">{scoreLabel}</span></div></div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Profile strength" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}><div className="h-full rounded-full bg-green-800 transition-[width] duration-300" style={{ width: `${score}%` }} /></div>
        <ul className="mt-4 space-y-3">{checks.map((check) => <li key={check.label} className="flex items-start gap-2.5 text-xs leading-relaxed"><span aria-hidden="true" className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${check.done ? "bg-green-900/10 font-bold text-green-800 dark:bg-green-400/15 dark:text-green-300" : "bg-line text-ink/40"}`}>{check.done ? "✓" : "·"}</span><span className={check.done ? "text-ink/65" : "text-ink/50"}><span className="font-medium">{check.label}</span>{!check.done && <span className="block text-[11px] text-ink/45">{check.tip}</span>}</span></li>)}</ul>
        <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-ink/40">Never add passwords, payment details, or sensitive identity numbers to your public bio.</p>
      </section>
      <form onSubmit={saveProfile} className="card-lux rounded-2xl p-5 sm:p-6"><h2 className="font-display text-xl text-heading">Your details</h2><div className="mt-5 space-y-4">
        <div><label htmlFor="profile-name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/50">Display name</label><input id="profile-name" value={profile.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} maxLength={80} required className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm shadow-lux-sm outline-none focus:border-green-800/40 focus:ring-2 focus:ring-green-700/30" /></div>
        <div><label htmlFor="profile-city" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/50">City or service area</label><input id="profile-city" value={profile.city} onChange={(event) => setDraft((current) => ({ ...current, city: event.target.value }))} maxLength={80} placeholder="e.g. Islamabad, Rawalpindi, or Remote" className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm shadow-lux-sm outline-none focus:border-green-800/40 focus:ring-2 focus:ring-green-700/30" /></div>
        <div><label htmlFor="profile-bio" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/50">About you</label><textarea id="profile-bio" value={profile.bio} onChange={(event) => setDraft((current) => ({ ...current, bio: event.target.value }))} maxLength={2000} rows={5} placeholder="What do you do well? What should clients know about your approach?" className="w-full resize-y rounded-xl border border-line bg-card px-4 py-3 text-sm leading-relaxed shadow-lux-sm outline-none focus:border-green-800/40 focus:ring-2 focus:ring-green-700/30" /><p className="mt-1 text-right text-[10px] text-ink/40">{profile.bio.length}/2000</p></div>
        <div><label htmlFor="profile-skills" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/50">Skills</label><textarea id="profile-skills" value={profile.skills} onChange={(event) => setDraft((current) => ({ ...current, skills: event.target.value }))} maxLength={500} rows={2} placeholder="e.g. Graphic design, Figma, logo design" className="w-full resize-y rounded-xl border border-line bg-card px-4 py-3 text-sm shadow-lux-sm outline-none focus:border-green-800/40 focus:ring-2 focus:ring-green-700/30" /><p className="mt-1 text-[10px] text-ink/40">Separate skills with commas. Keep them specific and accurate.</p></div>
        {isProvider && <div><label htmlFor="profile-rate" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/50">Indicative hourly rate · PKR</label><input id="profile-rate" type="number" min="0" max="1000000" step="1" value={profile.hourlyRate} onChange={(event) => setDraft((current) => ({ ...current, hourlyRate: event.target.value }))} placeholder="Optional" className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm shadow-lux-sm outline-none focus:border-green-800/40 focus:ring-2 focus:ring-green-700/30" /><p className="mt-1 text-[10px] text-ink/40">A guide for matching—not a fixed quote. You can still price each task individually.</p></div>}
      </div>{notice && <p role="status" className={`mt-4 rounded-xl border px-3.5 py-2.5 text-sm ${notice.tone === "success" ? "border-green-700/20 bg-green-700/5 text-green-800 dark:text-green-300" : "border-red-300 bg-red-50 text-red-700"}`}>{notice.text}</p>}<button type="submit" disabled={saving} className="sheen mt-5 w-full rounded-full bg-green-900 px-6 py-3 text-sm font-semibold text-cream shadow-lux-sm transition hover:-translate-y-0.5 hover:bg-green-800 disabled:translate-y-0 disabled:opacity-50">{saving ? "Saving…" : "Save profile"}</button></form>
    </div>
  </main></>;
}
