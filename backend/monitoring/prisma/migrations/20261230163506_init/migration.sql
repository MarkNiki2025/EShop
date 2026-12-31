-- CreateTable
CREATE TABLE "kafka_messages" (
    "position" SERIAL NOT NULL,
    "topic" TEXT NOT NULL,
    "partition" INTEGER NOT NULL,
    "offset" BIGINT NOT NULL,
    "key" TEXT,
    "event" JSON,
    "rawValue" TEXT,
    "error" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "service" TEXT,
    "type" TEXT,
    "eventId" UUID,
    "correlationId" TEXT,
    "orderId" UUID,
    "isDuplicate" BOOLEAN NOT NULL,

    CONSTRAINT "kafka_messages_pkey" PRIMARY KEY ("position")
);

-- CreateIndex
CREATE INDEX "kafka_messages_eventId_idx" ON "kafka_messages"("eventId");

-- CreateIndex
CREATE INDEX "kafka_messages_orderId_position_idx" ON "kafka_messages"("orderId", "position");

-- CreateIndex
CREATE INDEX "kafka_messages_correlationId_position_idx" ON "kafka_messages"("correlationId", "position");

-- CreateIndex
CREATE INDEX "kafka_messages_type_position_idx" ON "kafka_messages"("type", "position");

-- CreateIndex
CREATE INDEX "kafka_messages_service_position_idx" ON "kafka_messages"("service", "position");

-- CreateIndex
CREATE UNIQUE INDEX "kafka_messages_topic_partition_offset_key" ON "kafka_messages"("topic", "partition", "offset");
