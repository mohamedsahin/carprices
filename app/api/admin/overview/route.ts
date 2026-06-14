import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { trueCost, seoScore } from "@/lib/admin";

// GET /api/admin/overview — lightweight dashboard stats (no heavy car/trim payload).
export async function GET() {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;

  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const [liveCount, totalLeads, weekLeads, wonLeads, newLeads, priceAgg, recentLeads, weekLeadRows, leadRefs, topModels] = await Promise.all([
    prisma.model.count({ where: { status: "LIVE" } }),
    prisma.lead.count(),
    prisma.lead.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.lead.count({ where: { status: "won" } }),
    prisma.lead.count({ where: { status: "new" } }),
    prisma.model.aggregate({ _avg: { minPrice: true } }),
    prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { name: true, type: true, carRef: true, createdAt: true } }),
    prisma.lead.findMany({ where: { createdAt: { gte: weekAgo } }, select: { createdAt: true } }),
    prisma.lead.findMany({ select: { carRef: true } }),
    prisma.model.findMany({
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }], take: 5,
      select: { name: true, description: true, metaTitle: true, featuredImage: true, minPrice: true, _count: { select: { trims: true } }, brand: { select: { name: true } } },
    }),
  ]);

  const refs = leadRefs.map((l) => (l.carRef || "").toLowerCase());
  const topListings = topModels.map((m) => {
    const key = `${m.brand.name} ${m.name}`.toLowerCase();
    return {
      brand: m.brand.name, model: m.name,
      leads: refs.filter((r) => r && (r.includes(key) || r.includes(m.name.toLowerCase()))).length,
      seo: seoScore({ description: m.description, metaTitle: m.metaTitle, featuredImage: m.featuredImage, minPrice: m.minPrice, trimCount: m._count.trims }),
    };
  });

  // leads per weekday (Mon..Sun) over the last 7 days
  const chart = [0, 0, 0, 0, 0, 0, 0];
  weekLeadRows.forEach((l) => { chart[(new Date(l.createdAt).getDay() + 6) % 7]++; });

  return NextResponse.json({
    kpis: {
      liveCount, totalLeads, weekLeads, wonLeads, newLeads,
      avgTrueCost: Math.round(trueCost(priceAgg._avg.minPrice)),
      conversion: totalLeads ? Math.round((wonLeads / totalLeads) * 100) : 0,
    },
    chart,
    topListings,
    recentLeads: recentLeads.map((l) => ({ name: l.name, type: l.type, car: l.carRef || "—", at: new Date(l.createdAt).getTime() })),
  });
}
