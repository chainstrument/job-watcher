-- CreateEnum
CREATE TYPE "TargetPriority" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateTable
CREATE TABLE "CompanyTarget" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "website" TEXT,
    "location" TEXT,
    "position" TEXT,
    "contact" TEXT,
    "offerUrl" TEXT,
    "note" TEXT,
    "tags" TEXT[],
    "priority" "TargetPriority" NOT NULL DEFAULT 'MEDIUM',
    "targetDate" DATE,
    "applicationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyTarget_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanyTarget_normalizedName_key" ON "CompanyTarget"("normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyTarget_applicationId_key" ON "CompanyTarget"("applicationId");

-- AddForeignKey
ALTER TABLE "CompanyTarget" ADD CONSTRAINT "CompanyTarget_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;

