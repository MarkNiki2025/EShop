-- AlterTable
ALTER TABLE "emails" ADD COLUMN     "causationId" UUID,
ADD COLUMN     "correlationId" TEXT;

-- CreateTable
CREATE TABLE "outbox" (
    "position" BIGSERIAL NOT NULL,
    "eventId" UUID NOT NULL,
    "topic" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "event" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "outbox_pkey" PRIMARY KEY ("position")
);

-- CreateIndex
CREATE UNIQUE INDEX "outbox_eventId_key" ON "outbox"("eventId");

-- CreateIndex
CREATE INDEX "outbox_sentAt_position_idx" ON "outbox"("sentAt", "position");
