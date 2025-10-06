// Import the Prisma client instance configured in db.server
import prisma from "../../../db.server";

// Fetch all customisable products from the database
export async function getProducts() {
  return prisma.customisableProduct.findMany();
  // `findMany()` returns an array of all rows in the `customisableProduct` table
}

// Fetch a single customisable product by its unique ID
export async function getProductById(id) {
  return prisma.customisableProduct.findUnique({
    where: { id },
    include: {
      angles: {
        include: {
          designAreas: true, // include the design area(s) for each angle
        },
      },
    },
  });
}