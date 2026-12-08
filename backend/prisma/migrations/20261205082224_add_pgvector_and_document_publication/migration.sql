-- AlterTable
ALTER TABLE "formations" ADD COLUMN     "embedding" vector(384),
ADD COLUMN     "statutPublication" "PublicationStatus" NOT NULL DEFAULT 'BROUILLON';
