-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "formationId" INTEGER;

-- CreateIndex
CREATE INDEX "documents_formationId_idx" ON "documents"("formationId");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_formationId_fkey" FOREIGN KEY ("formationId") REFERENCES "formations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
