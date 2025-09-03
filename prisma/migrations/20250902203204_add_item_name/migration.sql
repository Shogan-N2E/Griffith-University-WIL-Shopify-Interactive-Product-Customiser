/*
  Warnings:

  - Added the required column `itemName` to the `CustomisableProduct` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CustomisableProduct" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shopifyId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "designAreaX" REAL NOT NULL,
    "designAreaY" REAL NOT NULL,
    "designAreaW" REAL NOT NULL,
    "designAreaH" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_CustomisableProduct" ("createdAt", "designAreaH", "designAreaW", "designAreaX", "designAreaY", "id", "imageUrl", "shopifyId", "updatedAt") SELECT "createdAt", "designAreaH", "designAreaW", "designAreaX", "designAreaY", "id", "imageUrl", "shopifyId", "updatedAt" FROM "CustomisableProduct";
DROP TABLE "CustomisableProduct";
ALTER TABLE "new_CustomisableProduct" RENAME TO "CustomisableProduct";
CREATE UNIQUE INDEX "CustomisableProduct_shopifyId_key" ON "CustomisableProduct"("shopifyId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
