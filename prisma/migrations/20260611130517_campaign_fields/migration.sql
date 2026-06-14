/*
  Warnings:

  - You are about to drop the column `channel` on the `Campaign` table. All the data in the column will be lost.
  - You are about to drop the column `spend` on the `Campaign` table. All the data in the column will be lost.
  - You are about to drop the column `startedAt` on the `Campaign` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Campaign" DROP COLUMN "channel",
DROP COLUMN "spend",
DROP COLUMN "startedAt",
ADD COLUMN     "banner" TEXT,
ADD COLUMN     "budget" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "channels" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "clicks" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "color" TEXT DEFAULT '#2e9bff',
ADD COLUMN     "cta" TEXT,
ADD COLUMN     "endsAt" TIMESTAMP(3),
ADD COLUMN     "impressions" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "spent" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "startsAt" TIMESTAMP(3);
