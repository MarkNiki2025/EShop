-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "correlationId" TEXT,
ADD COLUMN     "expiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "orders_expiresAt_idx" ON "orders"("expiresAt");
