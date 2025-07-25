-- CreateTable
CREATE TABLE "CustomisableProduct" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shopifyId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "designAreaX" REAL NOT NULL,
    "designAreaY" REAL NOT NULL,
    "designAreaW" REAL NOT NULL,
    "designAreaH" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomisableProduct_shopifyId_key" ON "CustomisableProduct"("shopifyId");
