import prisma from "../db.server";

export async function getCustomisableProduct(shopifyId) {
  return await prisma.CustomisableProduct.findUnique({
    where: {shopifyId },
  });
}
