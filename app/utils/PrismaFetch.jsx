import prisma from "../db.server";

export async function getProducts() {
  return prisma.customisableProduct.findMany();
}

export async function getProductById(id) {
  return prisma.customisableProduct.findUnique({
    where: { id },
  });
}