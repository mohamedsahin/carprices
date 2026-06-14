import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

// Field groups for safe, typed coercion of the full trim spec sheet.
const STR_FIELDS = [
  "name", "slug", "mainSlug", "description", "metaTitle", "metaDescription",
  "engine", "torque", "transmission", "gearBox", "drive", "fuelType", "motor", "motorType",
  "batteryCapacity", "chargingTime", "batteryWarranty", "cylinders", "frontBrakes", "rearBrakes",
  "fuelTankSize", "wheels", "tyresFront", "tyresRear", "cargoSpace", "seatingCapacity",
] as const;
const FLOAT_FIELDS = [
  "price", "displacement", "power", "range", "zeroToHundred", "topSpeed", "fuelConsumption",
  "length", "width", "height", "wheelbase", "weight",
] as const;
const INT_FIELDS = ["year", "airbags", "doors"] as const;
const BOOL_FIELDS = [
  "haveAbs", "haveFrontAirbags", "haveSideAirbags", "haveRearAirbags", "haveFrontParkAssist",
  "haveRearParkAssist", "haveRearParkingCamera", "have360ParkingCamera", "haveCruiseControl",
  "haveAdaptiveCruiseControl", "haveLaneChangeAssist", "haveLeatherInterior", "haveFabricInterior",
  "haveAppleCarPlay", "haveAndroidAuto", "haveRearSeatEntertainment", "haveCooledSeats",
  "haveClimateControl", "haveMusic", "haveTechnology", "havePerformance",
  "isLuxury", "isPremiumLuxury", "isAffordableLuxury", "isSafety", "isFuelEfficient", "isOffRoad",
  "isDuneBashing", "isSpacious", "isElectric", "isManualTransmission", "isDiscontinued", "highTrim",
] as const;
const ARR_FIELDS = ["galleryImages", "keyFeatures"] as const;

export async function GET(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const trim = await prisma.trim.findUnique({
    where: { id },
    include: {
      model: { select: { id: true, name: true } }, brand: { select: { id: true, name: true } }, bodyType: { select: { id: true, name: true } },
      customSpecs: { select: { specDefId: true, value: true } },
      customFeatures: { select: { featureDefId: true } },
      customFields: { select: { fieldDefId: true, value: true } },
    },
  });
  if (!trim) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(trim);
}

export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  for (const k of STR_FIELDS) if (k in b) data[k] = b[k] == null || b[k] === "" ? null : String(b[k]);
  for (const k of FLOAT_FIELDS) if (k in b) data[k] = b[k] == null || b[k] === "" ? null : (Number(b[k]) || null);
  for (const k of INT_FIELDS) if (k in b) data[k] = b[k] == null || b[k] === "" ? null : (parseInt(String(b[k]), 10) || null);
  for (const k of BOOL_FIELDS) if (k in b) data[k] = b[k] === true || b[k] === "true" || b[k] === 1;
  for (const k of ARR_FIELDS) if (k in b) data[k] = Array.isArray(b[k]) ? b[k].map(String).filter(Boolean) : [];
  if ("bodyTypeId" in b) data.bodyTypeId = b.bodyTypeId == null || b.bodyTypeId === "" ? null : Number(b.bodyTypeId);

  // flexible custom values — replace-all when the key is present
  const specs = "customSpecs" in b && Array.isArray(b.customSpecs)
    ? b.customSpecs.filter((s: { specDefId?: string; value?: unknown }) => s && s.specDefId && s.value != null && String(s.value).trim() !== "")
      .map((s: { specDefId: string; value: unknown }) => ({ specDefId: String(s.specDefId), value: String(s.value) }))
    : null;
  const featureIds: string[] | null = "customFeatures" in b && Array.isArray(b.customFeatures)
    ? Array.from(new Set((b.customFeatures as unknown[]).map((x) => String(x)))) : null;
  const fields = "customFields" in b && Array.isArray(b.customFields)
    ? b.customFields.filter((f: { fieldDefId?: string; value?: unknown }) => f && f.fieldDefId && f.value != null && String(f.value).trim() !== "")
      .map((f: { fieldDefId: string; value: unknown }) => ({ fieldDefId: String(f.fieldDefId), value: String(f.value) }))
    : null;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.trim.update({ where: { id }, data });
      if (specs) {
        await tx.trimSpec.deleteMany({ where: { trimId: id } });
        if (specs.length) await tx.trimSpec.createMany({ data: specs.map((s: { specDefId: string; value: string }) => ({ trimId: id, specDefId: s.specDefId, value: s.value })) });
      }
      if (featureIds) {
        await tx.trimFeature.deleteMany({ where: { trimId: id } });
        if (featureIds.length) await tx.trimFeature.createMany({ data: featureIds.map((fid: string) => ({ trimId: id, featureDefId: fid })) });
      }
      if (fields) {
        await tx.trimField.deleteMany({ where: { trimId: id } });
        if (fields.length) await tx.trimField.createMany({ data: fields.map((f: { fieldDefId: string; value: string }) => ({ trimId: id, fieldDefId: f.fieldDefId, value: f.value })) });
      }
    });
    // keep the model's denormalised latestYear in sync when a trim year changed
    if ("year" in data) {
      const t = await prisma.trim.findUnique({ where: { id }, select: { modelId: true } });
      if (t) { const agg = await prisma.trim.aggregate({ where: { modelId: t.modelId }, _max: { year: true } }); await prisma.model.update({ where: { id: t.modelId }, data: { latestYear: agg._max.year } }); }
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "update failed" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  try {
    const t = await prisma.trim.findUnique({ where: { id }, select: { modelId: true } });
    await prisma.trim.delete({ where: { id } });
    if (t) { const agg = await prisma.trim.aggregate({ where: { modelId: t.modelId }, _max: { year: true } }); await prisma.model.update({ where: { id: t.modelId }, data: { latestYear: agg._max.year } }); }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "delete failed" }, { status: 400 });
  }
}
