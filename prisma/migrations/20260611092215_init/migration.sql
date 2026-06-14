-- CreateTable
CREATE TABLE "Brand" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "country" TEXT,
    "logoUrl" TEXT,
    "coverUrl" TEXT,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BodyType" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,

    CONSTRAINT "BodyType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Model" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "metaTitle" TEXT,
    "description" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isElectricFeatured" BOOLEAN NOT NULL DEFAULT false,
    "featuredImage" TEXT,
    "brandId" INTEGER NOT NULL,
    "bodyTypeId" INTEGER,
    "minPrice" DOUBLE PRECISION,
    "maxPrice" DOUBLE PRECISION,
    "years" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trim" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "mainSlug" TEXT,
    "description" TEXT,
    "year" INTEGER,
    "price" DOUBLE PRECISION,
    "engine" TEXT,
    "displacement" DOUBLE PRECISION,
    "power" DOUBLE PRECISION,
    "torque" TEXT,
    "transmission" TEXT,
    "gearBox" TEXT,
    "drive" TEXT,
    "fuelType" TEXT,
    "motor" TEXT,
    "motorType" TEXT,
    "batteryCapacity" TEXT,
    "chargingTime" TEXT,
    "batteryWarranty" TEXT,
    "range" DOUBLE PRECISION,
    "zeroToHundred" DOUBLE PRECISION,
    "topSpeed" DOUBLE PRECISION,
    "fuelConsumption" DOUBLE PRECISION,
    "cylinders" TEXT,
    "airbags" INTEGER,
    "doors" INTEGER,
    "frontBrakes" TEXT,
    "rearBrakes" TEXT,
    "length" DOUBLE PRECISION,
    "width" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "wheelbase" DOUBLE PRECISION,
    "weight" DOUBLE PRECISION,
    "fuelTankSize" TEXT,
    "wheels" TEXT,
    "tyresFront" TEXT,
    "tyresRear" TEXT,
    "cargoSpace" TEXT,
    "seatingCapacity" TEXT,
    "haveAbs" BOOLEAN NOT NULL DEFAULT false,
    "haveFrontAirbags" BOOLEAN NOT NULL DEFAULT false,
    "haveSideAirbags" BOOLEAN NOT NULL DEFAULT false,
    "haveRearAirbags" BOOLEAN NOT NULL DEFAULT false,
    "haveFrontParkAssist" BOOLEAN NOT NULL DEFAULT false,
    "haveRearParkAssist" BOOLEAN NOT NULL DEFAULT false,
    "haveRearParkingCamera" BOOLEAN NOT NULL DEFAULT false,
    "have360ParkingCamera" BOOLEAN NOT NULL DEFAULT false,
    "haveCruiseControl" BOOLEAN NOT NULL DEFAULT false,
    "haveAdaptiveCruiseControl" BOOLEAN NOT NULL DEFAULT false,
    "haveLaneChangeAssist" BOOLEAN NOT NULL DEFAULT false,
    "haveLeatherInterior" BOOLEAN NOT NULL DEFAULT false,
    "haveFabricInterior" BOOLEAN NOT NULL DEFAULT false,
    "haveAppleCarPlay" BOOLEAN NOT NULL DEFAULT false,
    "haveAndroidAuto" BOOLEAN NOT NULL DEFAULT false,
    "haveRearSeatEntertainment" BOOLEAN NOT NULL DEFAULT false,
    "haveCooledSeats" BOOLEAN NOT NULL DEFAULT false,
    "haveClimateControl" BOOLEAN NOT NULL DEFAULT false,
    "haveMusic" BOOLEAN NOT NULL DEFAULT false,
    "haveTechnology" BOOLEAN NOT NULL DEFAULT false,
    "havePerformance" BOOLEAN NOT NULL DEFAULT false,
    "isLuxury" BOOLEAN NOT NULL DEFAULT false,
    "isPremiumLuxury" BOOLEAN NOT NULL DEFAULT false,
    "isAffordableLuxury" BOOLEAN NOT NULL DEFAULT false,
    "isSafety" BOOLEAN NOT NULL DEFAULT false,
    "isFuelEfficient" BOOLEAN NOT NULL DEFAULT false,
    "isOffRoad" BOOLEAN NOT NULL DEFAULT false,
    "isDuneBashing" BOOLEAN NOT NULL DEFAULT false,
    "isSpacious" BOOLEAN NOT NULL DEFAULT false,
    "isElectric" BOOLEAN NOT NULL DEFAULT false,
    "isManualTransmission" BOOLEAN NOT NULL DEFAULT false,
    "isDiscontinued" BOOLEAN NOT NULL DEFAULT false,
    "highTrim" BOOLEAN NOT NULL DEFAULT false,
    "featuredImage" TEXT,
    "galleryImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "modelId" INTEGER NOT NULL,
    "brandId" INTEGER,
    "bodyTypeId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Article" (
    "id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "metaTitle" TEXT,
    "slug" TEXT NOT NULL,
    "summary" TEXT,
    "content" TEXT,
    "coverImage" TEXT,
    "type" TEXT NOT NULL DEFAULT 'news',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "helpfulYes" INTEGER NOT NULL DEFAULT 0,
    "helpfulNo" INTEGER NOT NULL DEFAULT 0,
    "readMinutes" INTEGER,
    "authorId" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Author" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "bio" TEXT,
    "position" TEXT,
    "location" TEXT,
    "avatar" TEXT,
    "instagram" TEXT,
    "twitter" TEXT,
    "linkedin" TEXT,

    CONSTRAINT "Author_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "popular" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "popular" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dealer" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT,
    "emirate" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "logoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Dealer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" SERIAL NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "carRef" TEXT,
    "message" TEXT,
    "payload" JSONB,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscription" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ArticleCategories" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_ArticleCategories_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ArticleTags" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_ArticleTags_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_BrandArticles" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_BrandArticles_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ModelArticles" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_ModelArticles_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE INDEX "Brand_isPopular_idx" ON "Brand"("isPopular");

-- CreateIndex
CREATE UNIQUE INDEX "BodyType_slug_key" ON "BodyType"("slug");

-- CreateIndex
CREATE INDEX "Model_bodyTypeId_idx" ON "Model"("bodyTypeId");

-- CreateIndex
CREATE INDEX "Model_isFeatured_idx" ON "Model"("isFeatured");

-- CreateIndex
CREATE INDEX "Model_minPrice_idx" ON "Model"("minPrice");

-- CreateIndex
CREATE UNIQUE INDEX "Model_brandId_slug_key" ON "Model"("brandId", "slug");

-- CreateIndex
CREATE INDEX "Trim_modelId_idx" ON "Trim"("modelId");

-- CreateIndex
CREATE INDEX "Trim_brandId_idx" ON "Trim"("brandId");

-- CreateIndex
CREATE INDEX "Trim_bodyTypeId_idx" ON "Trim"("bodyTypeId");

-- CreateIndex
CREATE INDEX "Trim_year_idx" ON "Trim"("year");

-- CreateIndex
CREATE INDEX "Trim_price_idx" ON "Trim"("price");

-- CreateIndex
CREATE INDEX "Trim_fuelType_idx" ON "Trim"("fuelType");

-- CreateIndex
CREATE INDEX "Trim_isElectric_idx" ON "Trim"("isElectric");

-- CreateIndex
CREATE INDEX "Trim_isLuxury_idx" ON "Trim"("isLuxury");

-- CreateIndex
CREATE INDEX "Trim_isOffRoad_idx" ON "Trim"("isOffRoad");

-- CreateIndex
CREATE UNIQUE INDEX "Article_slug_key" ON "Article"("slug");

-- CreateIndex
CREATE INDEX "Article_type_idx" ON "Article"("type");

-- CreateIndex
CREATE INDEX "Article_featured_idx" ON "Article"("featured");

-- CreateIndex
CREATE INDEX "Article_publishedAt_idx" ON "Article"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_slug_key" ON "Tag"("slug");

-- CreateIndex
CREATE INDEX "Dealer_emirate_idx" ON "Dealer"("emirate");

-- CreateIndex
CREATE INDEX "Lead_type_idx" ON "Lead"("type");

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscription_email_key" ON "NewsletterSubscription"("email");

-- CreateIndex
CREATE INDEX "_ArticleCategories_B_index" ON "_ArticleCategories"("B");

-- CreateIndex
CREATE INDEX "_ArticleTags_B_index" ON "_ArticleTags"("B");

-- CreateIndex
CREATE INDEX "_BrandArticles_B_index" ON "_BrandArticles"("B");

-- CreateIndex
CREATE INDEX "_ModelArticles_B_index" ON "_ModelArticles"("B");

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_bodyTypeId_fkey" FOREIGN KEY ("bodyTypeId") REFERENCES "BodyType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trim" ADD CONSTRAINT "Trim_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trim" ADD CONSTRAINT "Trim_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trim" ADD CONSTRAINT "Trim_bodyTypeId_fkey" FOREIGN KEY ("bodyTypeId") REFERENCES "BodyType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Author"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ArticleCategories" ADD CONSTRAINT "_ArticleCategories_A_fkey" FOREIGN KEY ("A") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ArticleCategories" ADD CONSTRAINT "_ArticleCategories_B_fkey" FOREIGN KEY ("B") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ArticleTags" ADD CONSTRAINT "_ArticleTags_A_fkey" FOREIGN KEY ("A") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ArticleTags" ADD CONSTRAINT "_ArticleTags_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BrandArticles" ADD CONSTRAINT "_BrandArticles_A_fkey" FOREIGN KEY ("A") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BrandArticles" ADD CONSTRAINT "_BrandArticles_B_fkey" FOREIGN KEY ("B") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ModelArticles" ADD CONSTRAINT "_ModelArticles_A_fkey" FOREIGN KEY ("A") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ModelArticles" ADD CONSTRAINT "_ModelArticles_B_fkey" FOREIGN KEY ("B") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;
