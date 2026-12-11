const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;

export function config() {
  if (!url || !publishable) throw new Error("Supabase public configuration is missing.");
  return { url, publishable };
}
export function adminConfig() {
  const base = config();
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not configured.");
  return { ...base, secret };
}
export function normalizeUsername(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().toLowerCase();
  return /^[a-z0-9_]{3,24}$/.test(name) ? name : null;
}
export function headers(token?: string) {
  const c = config();
  return { apikey: c.publishable, Authorization: `Bearer ${token || c.publishable}`, "Content-Type": "application/json" };
}
function adminHeaders() {
  const c = adminConfig();
  return { apikey: c.secret, Authorization: `Bearer ${c.secret}`, "Content-Type": "application/json" };
}
export async function profileForUsername(username: string) {
  const c = adminConfig();
  const q = new URLSearchParams({ select: "id,username", username: `eq.${username}`, limit: "1" });
  const r = await fetch(`${c.url}/rest/v1/profiles?${q}`, { headers: adminHeaders(), cache: "no-store" });
  if (!r.ok) throw new Error("Account lookup unavailable.");
  return ((await r.json()) as Array<{id:string;username:string}>)[0] ?? null;
}
export async function authUser(id: string) {
  const c = adminConfig();
  const r = await fetch(`${c.url}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: adminHeaders(), cache: "no-store" });
  if (!r.ok) throw new Error("Account lookup unavailable.");
  const data = await r.json();
  return data.user as {email?:string;email_confirmed_at?:string|null} | undefined;
}
export async function restGet<T>(path: string, token: string): Promise<T> {
  const c = config();
  const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: headers(token), cache: "no-store" });
  if (!r.ok) throw new Error("Dashboard query failed.");
  return await r.json() as T;
}
