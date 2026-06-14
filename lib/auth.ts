import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE, verifySession, can, type Session } from "./session";

// Granular permissions assignable to non-super-admin users.
export const PERMISSIONS = ["cars", "leads", "seo", "branding", "campaigns", "users"] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const hashPassword = (pw: string) => bcrypt.hash(pw, 10);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

/** Read the current admin session from the cookie (server components / routes). */
export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  return verifySession(c.get(COOKIE)?.value);
}

/** Guard for admin API routes: returns the session or a 401/403 NextResponse. */
export async function requirePermission(perm: Permission): Promise<Session | NextResponse> {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  if (!can(s, perm)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return s;
}

export { can };
