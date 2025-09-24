-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DesignArea" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "shape" TEXT NOT NULL,
    "x" REAL,
    "y" REAL,
    "w" REAL,
    "h" REAL,
    "cx" REAL,
    "cy" REAL,
    "rx" REAL,
    "ry" REAL,
    "rOuter" REAL,
    "rInner" REAL,
    "points" INTEGER,
    "imageId" INTEGER NOT NULL,
    CONSTRAINT "DesignArea_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Angle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_DesignArea" ("cx", "cy", "h", "id", "imageId", "points", "rInner", "rOuter", "rx", "ry", "shape", "w", "x", "y") SELECT "cx", "cy", "h", "id", "imageId", "points", "rInner", "rOuter", "rx", "ry", "shape", "w", "x", "y" FROM "DesignArea";
DROP TABLE "DesignArea";
ALTER TABLE "new_DesignArea" RENAME TO "DesignArea";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
