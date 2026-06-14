-- CreateTable
CREATE TABLE "SeoPage" (
    "id" SERIAL NOT NULL,
    "keyword" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "metaDescription" TEXT,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "indexed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeoPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteConfig" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "accent" TEXT NOT NULL DEFAULT '#2e9bff',
    "accent600" TEXT NOT NULL DEFAULT '#1f86ec',
    "accent700" TEXT NOT NULL DEFAULT '#1768c2',
    "accentGlow" TEXT NOT NULL DEFAULT '46 155 255',
    "edges" TEXT NOT NULL DEFAULT 'rounded',
    "campActive" BOOLEAN NOT NULL DEFAULT false,
    "campLabel" TEXT,
    "campCta" TEXT,
    "campEmoji" TEXT,
    "campHref" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'google',
    "status" TEXT NOT NULL DEFAULT 'active',
    "spend" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "leads" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);
