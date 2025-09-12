import prisma from "../db.server";

export async function getCustomisableProduct(variantId) {
  // change to unique when implemented with variantid
  return await prisma.CustomisableProduct.findUnique({
    where: { variantId },
    include: {
      angles: {
        include: {
          designAreas: true,
        },
      },
    },
  });
}
