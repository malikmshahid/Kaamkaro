/**
 * Seeded showcase accounts are for internal previews only. Keep their services
 * out of public discovery and ordering; do not delete their rows so demo tooling
 * and audit history remain intact.
 */
export const DEMO_PROVIDER_EMAIL_PATTERN = "demo.%@kaamkaro.local";
export const DEMO_CLIENT_EMAIL_PATTERN = "demo.client@kaamkaro.local";

export function isDemoProviderEmail(email: string | null | undefined): boolean {
  const normalized = email?.trim().toLowerCase();
  return Boolean(normalized && normalized.startsWith("demo.") && normalized.endsWith("@kaamkaro.local"));
}
