-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "autoPayAt" TIMESTAMP(3),
ADD COLUMN     "correlationId" TEXT;

-- CreateIndex
CREATE INDEX "payments_status_autoPayAt_idx" ON "payments"("status", "autoPayAt");

