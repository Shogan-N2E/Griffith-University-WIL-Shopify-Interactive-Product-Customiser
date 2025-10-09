import { useState } from "react";
import {
  Page,
  BlockStack,
  InlineStack,
  Layout,
  Card,
  Text,
  Button,
  Banner,
  EmptyState,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useFetcher, useLoaderData, Form } from "@remix-run/react";
import { json, redirect } from "@remix-run/node";

import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import ProductSelector from "../designer/ProductSelector";
import ImagePopup from "../designer/ImagePopup";

// Map Prisma row to ProductSelector initial value
function mapPrismaToSelectorInitial(row) {
  const images = (row.angles || []).map((a, i) => {
    const da = a.designAreas?.[0] ?? null;

    let selectionBox = null;
    if (da) {
      switch (da.shape) {
        case "rectangle":
          selectionBox = { shape: "rectangle", x: da.x, y: da.y, width: da.w, height: da.h };
          break;
        case "ellipse":
          selectionBox = { shape: "ellipse", cx: da.cx, cy: da.cy, rx: da.rx, ry: da.ry };
          break;
        case "star":
          selectionBox = {
            shape: "star",
            cx: da.cx,
            cy: da.cy,
            rOuter: da.rOuter,
            rInner: da.rInner,
            points: da.points,
          };
          break;
      }
    }

    return {
      url: a.imageUrl,
      name: a.viewName || `View ${i + 1}`,
      selectionBox,
    };
  });

  return {
    id: row.productId,
    title: row.itemName,
    handle: "",
    variantId: row.variantId,
    imageUrl: row.imageUrl || (images[0]?.url ?? null),
    images,
  };
}


// LOADER: fetch product for editing if editId is present
export const loader = async ({ request }) => {
  await authenticate.admin(request);

  const url = new URL(request.url);
  const editId = url.searchParams.get("editId");
  let initial = null;

  if (editId) {
    const row = await prisma.customisableProduct.findUnique({
      where: { id: Number(editId) },
      include: { angles: { include: { designAreas: true } } },
    });
    if (row) initial = mapPrismaToSelectorInitial(row);
  }

  return json({ initial });
};


// Normalises selectionBox into design area format for Prisma
function formatDesignArea(selectionBox) {
  if (!selectionBox) return null;

  switch (selectionBox.shape) {
    case "rectangle":
      return { shape: "rectangle", x: selectionBox.x, y: selectionBox.y, w: selectionBox.width, h: selectionBox.height };
    case "ellipse":
      return { shape: "ellipse", cx: selectionBox.cx, cy: selectionBox.cy, rx: selectionBox.rx, ry: selectionBox.ry };
    case "star":
      return {
        shape: "star",
        cx: selectionBox.cx,
        cy: selectionBox.cy,
        rOuter: selectionBox.rOuter,
        rInner: selectionBox.rInner,
        points: selectionBox.points,
      };
    default:
      return null;
  }
}

// ACTION: save or update product + variants with design areas
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("_action");

  if (intent !== "saveUnified") {
    return json({ success: false, error: "Unknown action" }, { status: 400 });
  }

  const baseRaw = formData.get("base");
  if (!baseRaw) {
    return json({ success: false, error: "Missing base payload" }, { status: 400 });
  }

  const base = JSON.parse(baseRaw);
  const idsRaw = formData.get("variantIds");
  const ids = idsRaw ? JSON.parse(idsRaw) : [];
  const variantIds = Array.isArray(ids) && ids.length > 0 ? ids : [base.variantId];

  const imagesWithAreas = base.images?.filter((img) => img.selectionBox);
  if (!imagesWithAreas?.length) {
    return json({ success: false, error: "Each view must have a design area." }, { status: 400 });
  }

  for (const vId of variantIds) {
    await prisma.customisableProduct.upsert({
      where: { variantId: vId },
      update: {
        itemName: base.title,
        imageUrl: base.imageUrl,
        angles: {
          deleteMany: {},
          create: imagesWithAreas.map((img) => ({
            imageUrl: img.url,
            viewName: img.name,
            designAreas: { create: formatDesignArea(img.selectionBox) },
          })),
        },
      },
      create: {
        productId: base.id,
        variantId: vId,
        itemName: base.title,
        imageUrl: base.imageUrl,
        angles: {
          create: imagesWithAreas.map((img) => ({
            imageUrl: img.url,
            viewName: img.name,
            designAreas: { create: formatDesignArea(img.selectionBox) },
          })),
        },
      },
    });
  }

  return redirect("/app");
};


// MAIN COMPONENT
export default function Designer() {
  const { initial } = useLoaderData();
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [bulkTargets, setBulkTargets] = useState([]);
  const fetcher = useFetcher();

  async function openVariantPicker() {
    if (!window.shopify) return;
    const picked = await window.shopify.resourcePicker({
      type: "product",
      action: "select",
      multiple: true,
      showVariants: true,
    });

    if (!Array.isArray(picked) || picked.length === 0) {
      setBulkTargets([]);
      return;
    }

    const seen = new Set();
    const targets = [];

    for (const item of picked) {
      const productTitle = item?.title || item?.name || "Product";

      if (Array.isArray(item?.variants) && item.variants.length) {
        for (const v of item.variants) {
          if (!v?.id || seen.has(v.id)) continue;
          seen.add(v.id);
          targets.push({ id: v.id, label: `${productTitle} — ${v.title || "Variant"}` });
        }
        continue;
      }

      if (item?.id?.includes("ProductVariant") && !seen.has(item.id)) {
        seen.add(item.id);
        const gidTail = item.id.split("/").pop();
        targets.push({ id: item.id, label: `${productTitle} — ${item.title || `Variant ${gidTail}`}` });
      }
    }

    setBulkTargets(targets);
  }

  const hasImages = Array.isArray(customisableProduct?.images) && customisableProduct.images.length > 0;

  const incompleteViews =
    customisableProduct?.images?.map((img, i) =>
      !img.selectionBox ? img.name || `View ${i + 1}` : null
    ).filter(Boolean) || [];

  const canSubmit = !!customisableProduct && hasImages && incompleteViews.length === 0;

  return (
    <Page>
      <TitleBar title="Customisable Product Designer" />

      <BlockStack gap="400">
        <Layout>
          {/* Product selection */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">Choose a product</Text>
                <Text variant="bodyMd" tone="subdued">
                  Select a product to make it customisable.
                </Text>
                <ProductSelector onSelect={setCustomisableProduct} initial={initial || null} />
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Design areas */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">Select design areas</Text>

                {customisableProduct ? (
                  <BlockStack gap="400">
                    {customisableProduct.images?.map((img, index) => (
                      <Card key={index} sectioned>
                        <InlineStack gap="400" blockAlign="center">
                          {/* Image column */}
                          <div style={{ flex: "0 0 300px" }}>
                            <ImagePopup
                              src={img.url}
                              alt={img.name}
                              onSelectBox={(newBox) =>
                                setCustomisableProduct((prev) => {
                                  const updatedImages = [...prev.images];
                                  updatedImages[index] = { ...updatedImages[index], selectionBox: newBox };
                                  return { ...prev, images: updatedImages };
                                })
                              }
                              initialBox={img.selectionBox}
                            />
                          </div>

                          <BlockStack gap="200">
                            <Text as="h3" variant="headingMd">
                              {img.name || `View ${index + 1}`}
                            </Text>
                            <Text as="p" tone={img.selectionBox ? "subdued" : "critical"}>
                              {img.selectionBox
                                ? `Shape: ${img.selectionBox.shape}`
                                : "No design area selected"}
                            </Text>
                          </BlockStack>
                        </InlineStack>
                      </Card>
                    ))}
                  </BlockStack>
                ) : (
                  <EmptyState
                    heading="No product selected"
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>Select a product to start selecting design areas.</p>
                  </EmptyState>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Publish / Save */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">Publish options</Text>

                {customisableProduct ? (
                  <>
                    <InlineStack align="start" gap="300">
                      <Button onClick={openVariantPicker}>
                        {bulkTargets.length
                          ? `Change variants… (${bulkTargets.length} selected)`
                          : "Select variants…"}
                      </Button>

                      <Form method="post">
                        <input type="hidden" name="_action" value="saveUnified" />
                        <input type="hidden" name="base" value={JSON.stringify(customisableProduct)} />
                        <input type="hidden" name="variantIds" value={JSON.stringify(bulkTargets.map(t => t.id))} />
                        <Button primary submit disabled={!canSubmit}>
                          {bulkTargets.length
                            ? `Apply to ${bulkTargets.length} variant${bulkTargets.length > 1 ? "s" : ""}`
                            : "Save"}
                        </Button>
                      </Form>
                    </InlineStack>

                    {bulkTargets.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <Text as="p" tone="subdued">Will apply to:</Text>
                        <ul style={{ margin: "6px 0 0 18px" }}>
                          {bulkTargets.map(t => (
                            <li key={t.id}>{t.label}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {incompleteViews.length > 0 && (
                      <Banner status="warning" title="Incomplete setup">
                        <p>Design areas need selecting on: {incompleteViews.join(", ")}</p>
                      </Banner>
                    )}
                  </>
                ) : (
                  <Text as="p" tone="subdued">
                    Select a product first to enable saving.
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}