import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

// Returns the current admin session (used by the dashboard for RBAC UI + identity).
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  return NextResponse.json({ name: s.name, email: s.email, role: s.role, perms: s.perms || [] });
}
