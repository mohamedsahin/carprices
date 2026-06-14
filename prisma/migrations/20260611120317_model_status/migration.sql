-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('LIVE', 'PAUSED', 'DRAFT');

-- AlterTable
ALTER TABLE "Model" ADD COLUMN     "status" "ListingStatus" NOT NULL DEFAULT 'LIVE';
