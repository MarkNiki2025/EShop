-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "isRefunded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isStockReturned" BOOLEAN NOT NULL DEFAULT false;
