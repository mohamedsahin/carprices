/* Seed (or reset) the super-admin account. Prints the credentials.
   Run: node scripts/seed-admin.mjs */
import fs from "node:fs";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

for (const l of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

const EMAIL = "admin@carprices.ae";
const ALL = ["cars", "leads", "seo", "branding", "campaigns", "users"];
const CS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const grp = (n) => Array.from({ length: n }, () => CS[crypto.randomInt(CS.length)]).join("");

async function main() {
  const password = `Cp!${grp(4)}-${grp(4)}-${grp(4)}`;
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.adminUser.upsert({
    where: { email: EMAIL },
    update: { passwordHash, role: "SUPER_ADMIN", permissions: ALL, active: true },
    create: { email: EMAIL, name: "Super Admin", passwordHash, role: "SUPER_ADMIN", permissions: ALL, active: true },
  });
  console.log("\n==================  SUPER ADMIN  ==================");
  console.log("  URL:      /login");
  console.log("  Email:    " + EMAIL);
  console.log("  Password: " + password);
  console.log("==================================================\n");
  await prisma.$disconnect();
}
main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
