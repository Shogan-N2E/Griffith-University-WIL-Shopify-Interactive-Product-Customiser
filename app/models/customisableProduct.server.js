import prisma from "../db.server";

export async function getCustomisableProduct(productId) {
  // change to unique when implemented with variantid
  return await prisma.CustomisableProduct.findFirst({
    where: { productId: productId },
  });
}
