import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, hashPassword, PERMISSIONS } from "@/lib/auth";
import type { Session } from "@/lib/session";

const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "VIEWER"];

// PATCH /api/admin/users/[id] — update role / permissions / active / name / password.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission("users");
  if (guard instanceof NextResponse) return guard;
  const session = guard as Session;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));

  const data: Record<string, unknown> = {};
  if (b.name != null) data.name = String(b.name);
  if (b.role && ROLES.includes(b.role)) data.role = b.role;
  if (Array.isArray(b.permissions)) data.permissions = b.permissions.filter((p: string) => (PERMISSIONS as readonly string[]).includes(p));
  if (b.active != null) data.active = !!b.active;
  if (b.password) { if (String(b.password).length < 6) return NextResponse.json({ error: "password too short" }, { status: 400 }); data.passwordHash = await hashPassword(String(b.password)); }

  // don't let an admin lock themselves out
  if (id === session.uid && (data.active === false || (data.role && data.role !== "SUPER_ADMIN" && session.role === "SUPER_ADMIN"))) {
    return NextResponse.json({ error: "you cannot demote or deactivate your own account" }, { status: 400 });
  }
  try {
    await prisma.adminUser.update({ where: { id }, data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "update failed" }, { status: 400 });
  }
}

// DELETE /api/admin/users/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requirePermission("users");
  if (guard instanceof NextResponse) return guard;
  const session = guard as Session;
  const id = Number((await params).id);
  if (id === session.uid) return NextResponse.json({ error: "you cannot delete your own account" }, { status: 400 });
  try {
    await prisma.adminUser.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "delete failed" }, { status: 400 });
  }
}
