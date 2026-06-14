import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { signSession, COOKIE } from "@/lib/session";

export async function POST(req: NextRequest) {
  let email = "", password = "";
  try {
    const b = await req.json();
    email = String(b.email || "").trim().toLowerCase();
    password = String(b.password || "");
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const u = await prisma.adminUser.findUnique({ where: { email } });
  if (!u || !u.active || !(await verifyPassword(password, u.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  await prisma.adminUser.update({ where: { id: u.id }, data: { lastLoginAt: new Date() } });
  const token = await signSession({ uid: u.id, email: u.email, name: u.name, role: u.role, perms: u.permissions });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
