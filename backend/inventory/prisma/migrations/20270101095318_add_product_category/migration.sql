-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('computers', 'peripherals', 'audio', 'mobile', 'storage', 'video', 'home', 'other');

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "category" "ProductCategory" NOT NULL DEFAULT 'other';
