-- CreateTable
CREATE TABLE "Company" (
    "siret" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nafLabel" TEXT,
    "city" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "headcountMin" INTEGER,
    "headcountMax" INTEGER,
    "hiringPotential" DOUBLE PRECISION NOT NULL,
    "isHighPotential" BOOLEAN NOT NULL DEFAULT false,
    "romes" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("siret")
);
