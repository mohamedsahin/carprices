// Seeds the flexible field catalog from the fixed Trim columns/flags so the
// "Specifications & fields" page reflects everything the cars already have.
// Idempotent: upserts built-ins by column/flag. Run: node scripts/seed-fielddefs.mjs
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";

for (const l of fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
}
const prisma = new PrismaClient();
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase().replace(/^-|-$/g, "");

const SPECS = [
  ["engine", "Engine", null, "text", "Powertrain"],
  ["cylinders", "Cylinders", null, "text", "Powertrain"],
  ["displacement", "Displacement", "cc", "number", "Powertrain"],
  ["drive", "Drivetrain", null, "text", "Powertrain"],
  ["power", "Power", "hp", "number", "Powertrain"],
  ["torque", "Torque", null, "text", "Powertrain"],
  ["transmission", "Transmission", null, "text", "Powertrain"],
  ["gearBox", "Gearbox", null, "text", "Powertrain"],
  ["fuelType", "Fuel type", null, "text", "Powertrain"],
  ["fuelTankSize", "Fuel tank", "L", "text", "Powertrain"],
  ["zeroToHundred", "0–100 km/h", "s", "number", "Performance"],
  ["topSpeed", "Top speed", "km/h", "number", "Performance"],
  ["fuelConsumption", "Fuel economy", "L/100km", "number", "Performance"],
  ["motor", "Motor", null, "text", "Electric"],
  ["motorType", "Motor type", null, "text", "Electric"],
  ["batteryCapacity", "Battery", "kWh", "text", "Electric"],
  ["chargingTime", "Charging time", null, "text", "Electric"],
  ["batteryWarranty", "Battery warranty", null, "text", "Electric"],
  ["range", "Range", "km", "number", "Electric"],
  ["airbags", "Airbags", null, "number", "Safety"],
  ["doors", "Doors", null, "number", "Body & dimensions"],
  ["seatingCapacity", "Seats", null, "text", "Body & dimensions"],
  ["length", "Length", "mm", "number", "Body & dimensions"],
  ["width", "Width", "mm", "number", "Body & dimensions"],
  ["height", "Height", "mm", "number", "Body & dimensions"],
  ["wheelbase", "Wheelbase", "mm", "number", "Body & dimensions"],
  ["weight", "Weight", "kg", "number", "Body & dimensions"],
  ["wheels", "Wheels", null, "text", "Body & dimensions"],
  ["tyresFront", "Tyres front", null, "text", "Body & dimensions"],
  ["tyresRear", "Tyres rear", null, "text", "Body & dimensions"],
  ["cargoSpace", "Cargo space", null, "text", "Body & dimensions"],
  ["frontBrakes", "Front brakes", null, "text", "Body & dimensions"],
  ["rearBrakes", "Rear brakes", null, "text", "Body & dimensions"],
];

const FEATURES = [
  ["haveAbs", "ABS", "Safety"], ["haveFrontAirbags", "Front airbags", "Safety"], ["haveSideAirbags", "Side airbags", "Safety"], ["haveRearAirbags", "Rear airbags", "Safety"],
  ["haveFrontParkAssist", "Front park assist", "Driver assistance"], ["haveRearParkAssist", "Rear park assist", "Driver assistance"], ["haveRearParkingCamera", "Rear camera", "Driver assistance"], ["have360ParkingCamera", "360° camera", "Driver assistance"],
  ["haveCruiseControl", "Cruise control", "Driver assistance"], ["haveAdaptiveCruiseControl", "Adaptive cruise control", "Driver assistance"], ["haveLaneChangeAssist", "Lane-change assist", "Driver assistance"],
  ["haveLeatherInterior", "Leather interior", "Interior"], ["haveFabricInterior", "Fabric interior", "Interior"], ["haveCooledSeats", "Ventilated seats", "Interior"], ["haveClimateControl", "Climate control", "Interior"],
  ["haveAppleCarPlay", "Apple CarPlay", "Infotainment"], ["haveAndroidAuto", "Android Auto", "Infotainment"], ["haveRearSeatEntertainment", "Rear-seat entertainment", "Infotainment"], ["haveMusic", "Premium audio", "Infotainment"],
  ["haveTechnology", "Tech package", "Other"], ["havePerformance", "Performance package", "Other"],
  ["isLuxury", "Luxury", "Segment"], ["isPremiumLuxury", "Premium luxury", "Segment"], ["isAffordableLuxury", "Affordable luxury", "Segment"], ["isSafety", "Safety pick", "Segment"],
  ["isFuelEfficient", "Fuel efficient", "Segment"], ["isOffRoad", "Off-road", "Segment"], ["isDuneBashing", "Dune bashing", "Segment"], ["isSpacious", "Spacious", "Segment"],
  ["isElectric", "Electric", "Segment"], ["isManualTransmission", "Manual transmission", "Segment"], ["isDiscontinued", "Discontinued", "Segment"],
];

let s = 0, f = 0;
for (let i = 0; i < SPECS.length; i++) {
  const [column, name, unit, type, group] = SPECS[i];
  await prisma.specDef.upsert({
    where: { column },
    update: { name, unit, type, group, order: i, builtin: true },
    create: { name, slug: kebab(column), unit, type, group, order: i, column, builtin: true },
  });
  s++;
}
for (let i = 0; i < FEATURES.length; i++) {
  const [flag, name, group] = FEATURES[i];
  await prisma.featureDef.upsert({
    where: { flag },
    update: { name, group, order: i, builtin: true },
    create: { name, slug: kebab(flag), group, order: i, flag, builtin: true },
  });
  f++;
}
console.log(`seeded ${s} built-in specs, ${f} built-in features`);
await prisma.$disconnect();
