/**
 * useBootstrapProduct.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  On mount, populate angles/labels/images from Prisma data, and fetch the
 *  Shopify product/variant to fill pricing/availability/options for UI.
 *
 * NOTES
 *  - A missing angles array leads to a sentinel state: selected index -1.
 */
import { useEffect } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";
import fetchProduct from "../utils/ShopifyFetch_Storefront";

export default function useBootstrapProduct() {
  const {
    prismaData, variant,
    setProduct, setAngles, setViews, setAngleImages,
    setSelectedAngleIndex, setSelectedAngle,
  } = useCustomiserCtx();

  // Initialise angles/labels/images and default selection.
  useEffect(() => {
    const a = prismaData?.angles || [];
    setAngles(a);
    setAngleImages(a.map((x) => x.imageUrl || null));
    const labels = a.map((x, i) => x.viewName || `View ${i + 1}`);
    setViews(labels);

    if (a.length) {
      setSelectedAngleIndex(0);
      setSelectedAngle({ view: labels[0], image: a[0].imageUrl, designArea: a[0].designAreas?.[0] });
    } else {
      setSelectedAngleIndex(-1);
      setSelectedAngle(null);
    }
  }, [prismaData, setAngles, setAngleImages, setViews, setSelectedAngleIndex, setSelectedAngle]);

  // Fetch Shopify product/variant details for UI/validation.
  useEffect(() => {
    if (!prismaData?.productId || !variant) return;
    (async () => {
      const prod = await fetchProduct(prismaData.productId);
      const vn = prod.variants?.edges?.find((e) => e.node.id === variant)?.node;
      setProduct({
        name: prod.title,
        basePrice: vn?.price?.amount || prod.variants?.edges?.[0]?.node?.price?.amount || 0,
        minimumQuantity: prismaData?.minQuantity || 1,
        availableForSale: vn?.availableForSale || true,
        options: vn?.selectedOptions || [],
      });
    })();
  }, [prismaData?.productId, variant, setProduct]);
}