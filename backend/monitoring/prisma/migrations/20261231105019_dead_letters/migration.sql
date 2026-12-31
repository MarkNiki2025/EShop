-- CreateEnum
CREATE TYPE "DeadLetterDecisionStatus" AS ENUM ('replayed', 'discarded');

-- CreateTable
CREATE TABLE "dead_letters" (
    "position" SERIAL NOT NULL,
    "topic" TEXT NOT NULL,
    "queuePartition" INTEGER NOT NULL,
    "queueOffset" BIGINT NOT NULL,
    "partition" INTEGER NOT NULL,
    "offset" BIGINT NOT NULL,
    "key" BYTEA,
    "value" BYTEA,
    "consumerGroup" TEXT NOT NULL,
    "error" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL,
    "failedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dead_letters_pkey" PRIMARY KEY ("position")
);

-- CreateTable
CREATE TABLE "dead_letter_decisions" (
    "topic" TEXT NOT NULL,
    "queuePartition" INTEGER NOT NULL,
    "queueOffset" BIGINT NOT NULL,
    "status" "DeadLetterDecisionStatus" NOT NULL,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dead_letter_decisions_pkey" PRIMARY KEY ("topic","queuePartition","queueOffset")
);

-- CreateIndex
CREATE UNIQUE INDEX "dead_letters_topic_queuePartition_queueOffset_key" ON "dead_letters"("topic", "queuePartition", "queueOffset");
