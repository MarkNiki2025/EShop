-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('computers', 'peripherals', 'audio', 'mobile', 'storage', 'video', 'home', 'other');

-- CreateEnum
CREATE TYPE "StockChangeStatus" AS ENUM ('pending', 'applied', 'rejected');

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "category" "ProductCategory" NOT NULL DEFAULT 'other',
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "stock_changes" (
    "eventId" UUID NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "productId" UUID NOT NULL,
    "change" INTEGER NOT NULL,
    "status" "StockChangeStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_changes_pkey" PRIMARY KEY ("eventId")
);

-- CreateIndex
CREATE UNIQUE INDEX "stock_changes_idempotencyKey_key" ON "stock_changes"("idempotencyKey");

-- CreateIndex
CREATE INDEX "stock_changes_productId_createdAt_idx" ON "stock_changes"("productId", "createdAt");

-- AddForeignKey
ALTER TABLE "stock_changes" ADD CONSTRAINT "stock_changes_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
