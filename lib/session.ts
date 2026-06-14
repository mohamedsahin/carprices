import { SignJWT, jwtVerify } from "jose";

// Edge-safe session utilities (jose only — usable in middleware).
export const COOKIE = "cp_admin";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");

export type Session = { uid: number; email: string; name: string; role: string; perms: string[] };

export async function signSession(s: Session): Promise<string> {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

/** SUPER_ADMIN can do everything; others need the explicit permission. */
export function can(s: Session | null, perm: string): boolean {
  if (!s) return false;
  if (s.role === "SUPER_ADMIN") return true;
  return Array.isArray(s.perms) && s.perms.includes(perm);
}
