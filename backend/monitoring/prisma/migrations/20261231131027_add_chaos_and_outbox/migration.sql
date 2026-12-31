-- CreateTable
CREATE TABLE "chaos_settings" (
    "id" INTEGER NOT NULL,
    "paymentFailureRate" DOUBLE PRECISION NOT NULL,
    "paymentDelayMs" INTEGER NOT NULL,
    "duplicateRate" DOUBLE PRECISION NOT NULL,
    "outOfOrderRate" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "chaos_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chaos_runs" (
    "id" UUID NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chaos_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chaos_run_orders" (
    "orderId" UUID NOT NULL,
    "runId" UUID NOT NULL,

    CONSTRAINT "chaos_run_orders_pkey" PRIMARY KEY ("orderId")
);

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
CREATE INDEX "chaos_runs_startedAt_idx" ON "chaos_runs"("startedAt");

-- CreateIndex
CREATE INDEX "chaos_run_orders_runId_idx" ON "chaos_run_orders"("runId");

-- CreateIndex
CREATE UNIQUE INDEX "outbox_eventId_key" ON "outbox"("eventId");

-- CreateIndex
CREATE INDEX "outbox_sentAt_position_idx" ON "outbox"("sentAt", "position");

-- AddForeignKey
ALTER TABLE "chaos_run_orders" ADD CONSTRAINT "chaos_run_orders_runId_fkey" FOREIGN KEY ("runId") REFERENCES "chaos_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

