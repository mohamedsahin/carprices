import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

// GET /api/admin/leads — real captured leads, mapped for the inbox.
export async function GET() {
  const guard = await requirePermission("leads");
  if (guard instanceof NextResponse) return guard;

  const leads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const data = leads.map((l) => ({
    id: l.id,
    name: l.name || "Website lead",
    type: l.type,
    car: l.carRef || "General enquiry",
    at: l.createdAt.getTime(),
    status: l.status,
    phone: l.phone || "—",
    email: l.email || "",
    source: l.source || "",
  }));
  return NextResponse.json(data);
}
