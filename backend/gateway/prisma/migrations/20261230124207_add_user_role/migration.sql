-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('customer', 'operator');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'customer';
