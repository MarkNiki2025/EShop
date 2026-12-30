-- CreateEnum
CREATE TYPE "EmailKind" AS ENUM ('customer', 'shop');

-- CreateTable
CREATE TABLE "emails" (
    "id" SERIAL NOT NULL,
    "orderId" UUID NOT NULL,
    "kind" "EmailKind" NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "emails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "emails_sentAt_id_idx" ON "emails"("sentAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "emails_orderId_kind_key" ON "emails"("orderId", "kind");
