import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, hashPassword, PERMISSIONS } from "@/lib/auth";

const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "VIEWER"];

// GET /api/admin/users — list admin users.
export async function GET() {
  const guard = await requirePermission("users");
  if (guard instanceof NextResponse) return guard;
  const users = await prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, role: true, permissions: true, active: true, lastLoginAt: true },
  });
  return NextResponse.json(users);
}

// POST /api/admin/users — create an admin user.
export async function POST(req: NextRequest) {
  const guard = await requirePermission("users");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase();
  const name = String(b.name || "").trim();
  const password = String(b.password || "");
  if (!email || !name || password.length < 6) return NextResponse.json({ error: "email, name and a 6+ char password are required" }, { status: 400 });
  const role = ROLES.includes(b.role) ? b.role : "VIEWER";
  const permissions = Array.isArray(b.permissions) ? b.permissions.filter((p: string) => (PERMISSIONS as readonly string[]).includes(p)) : [];
  try {
    const u = await prisma.adminUser.create({
      data: { email, name, passwordHash: await hashPassword(password), role, permissions, active: true },
    });
    return NextResponse.json({ ok: true, id: u.id });
  } catch {
    return NextResponse.json({ error: "could not create (email may already exist)" }, { status: 400 });
  }
}
