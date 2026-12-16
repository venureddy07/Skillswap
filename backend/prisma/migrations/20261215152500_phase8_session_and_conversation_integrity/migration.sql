-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "participantPairKey" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_participantPairKey_key" ON "Conversation"("participantPairKey");
