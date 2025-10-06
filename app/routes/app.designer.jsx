import { useState, useEffect } from "react";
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
  Divider,
} from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { useFetcher, useLoaderData, Form } from "@remix-run/react";
import { json, redirect } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import ProductSelector from "../designer/designer/ProductSelector";
import ImagePopup from "../designer/designer/ImagePopup";


// --- map Prisma row -> ProductSelector initial shape
function mapPrismaToSelectorInitial(row) {
  // row: CustomisableProduct with angles[{ imageUrl, viewName, designAreas[] }]
  const images = (row.angles || []).map((a, i) => {
    const da = (a.designAreas && a.designAreas[0]) || null; // first area (if multiple)
    let selectionBox = null;
    if (da) {
      if (da.shape === "rectangle") {
        selectionBox = { shape: "rectangle", x: da.x, y: da.y, width: da.w, height: da.h };
      } else if (da.shape === "ellipse") {
        selectionBox = { shape: "ellipse", cx: da.cx, cy: da.cy, rx: da.rx, ry: da.ry };
      } else if (da.shape === "star") {
        selectionBox = { shape: "star", cx: da.cx, cy: da.cy, rOuter: da.rOuter, rInner: da.rInner, points: da.points };
      }
    }
    return {
      url: a.imageUrl,
      name: a.viewName || `View ${i + 1}`,
      selectionBox,
    };
  });

  return {
    // ProductSelector expects these:
    id: row.productId,             // Shopify product GID
    title: row.itemName,           // Use itemName as title
    handle: "",                    // (optional; not required for prefill)
    variantId: row.variantId,      // Shopify variant GID
    imageUrl: row.imageUrl || (images[0]?.url ?? null),
    images,                        // [{url, name, selectionBox}]
    // imageList is fetched client-side (all product images) and merged
  };
}

// Ensure the request is authenticated with Shopify before rendering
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


// Sets design area dimensions based on shape selection.
function getDesignAreaCreate(selectionBox) {
  if (selectionBox.shape === "rectangle") {
    return {
      shape: "rectangle",
      x: selectionBox.x,
      y: selectionBox.y,
      w: selectionBox.width,
      h: selectionBox.height,
    };
  } else if (selectionBox.shape === "ellipse") {
    return {
      shape: "ellipse",
      cx: selectionBox.cx,
      cy: selectionBox.cy,
      rx: selectionBox.rx,
      ry: selectionBox.ry,
    };
  } else if (selectionBox.shape === "star") {
    return {
      shape: "star",
      cx: selectionBox.cx,
      cy: selectionBox.cy,
      rOuter: selectionBox.rOuter,
      rInner: selectionBox.rInner,
      points: selectionBox.points,
    };
  }
}

function getDesignAreaUpdate(selectionBox) {
  return getDesignAreaCreate(selectionBox);
}



//Handles saving/updating a customisable product in Prisma
export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("_action");

  if (intent !== "saveUnified") {
    return json({ success: false, error: "Unknown action" }, { status: 400 });
  }

  const baseRaw = formData.get("base");
  const idsRaw  = formData.get("variantIds"); // may be "[]", "", or null

  if (!baseRaw) {
    return json({ success: false, error: "Missing base payload" }, { status: 400 });
  }

  const base = JSON.parse(baseRaw);
  const ids  = idsRaw ? JSON.parse(idsRaw) : [];
  const variantIds = Array.isArray(ids) && ids.length > 0 ? ids : [base.variantId];

  const imagesWithAreas = base.images?.filter((img) => img.selectionBox);
  if (!imagesWithAreas?.length) {
    return json({ success: false, error: "Each view must have a design area." }, { status: 400 });
  }

  const makeArea = (selectionBox) => {
    if (!selectionBox) return null;
    if (selectionBox.shape === "rectangle") {
      return { shape: "rectangle", x: selectionBox.x, y: selectionBox.y, w: selectionBox.width, h: selectionBox.height };
    }
    if (selectionBox.shape === "ellipse") {
      return { shape: "ellipse", cx: selectionBox.cx, cy: selectionBox.cy, rx: selectionBox.rx, ry: selectionBox.ry };
    }
    if (selectionBox.shape === "star") {
      return { shape: "star", cx: selectionBox.cx, cy: selectionBox.cy, rOuter: selectionBox.rOuter, rInner: selectionBox.rInner, points: selectionBox.points };
    }
    return null;
  };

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
            designAreas: { create: makeArea(img.selectionBox) },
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
            designAreas: { create: makeArea(img.selectionBox) },
          })),
        },
      },
    });
  }

  // Done → go back to the index list
  return redirect("/app");
};

// Main display component
export default function Designer() {
  const { initial } = useLoaderData();
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [bulkTargets, setBulkTargets] = useState([]); // [{ id, label }]
  const fetcher = useFetcher();
  const bulkFetcher = useFetcher();

  async function openVariantPicker() {
    if (!window.shopify) return;
    const picked = await window.shopify.resourcePicker({
      type: "product",
      action: "select",
      multiple: true,
      showVariants: true, // if supported in your environment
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
          const label = `${productTitle} — ${v.title || "Variant"}`;
          targets.push({ id: v.id, label });
        }
        continue;
      }

      if (item?.id?.includes("ProductVariant")) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        const gidTail = item.id.split("/").pop();
        const label = `${productTitle} — ${item.title || `Variant ${gidTail}`}`;
        targets.push({ id: item.id, label });
      }
    }

    setBulkTargets(targets);
  }

  const incompleteViews =
    customisableProduct?.images?.map((img, i) =>
      !img.selectionBox ? img.name || `View ${i + 1}` : null
    ).filter(Boolean) || [];

  const canSubmit =
    !!customisableProduct && (incompleteViews.length === 0);

  return (
    <Page>
      <TitleBar title="Customisable Product Designer" />

      <BlockStack gap="400">
        <Layout>
          {/* Product selection card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">Choose a product</Text>
                <Text variant="bodyMd" tone="subdued">
                  Select a product to make it customisable.
                </Text>

                {/* Pass INITIAL here */}
                <ProductSelector
                  onSelect={setCustomisableProduct}
                  initial={initial || null}
                />
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Design area selection card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Select design areas
                </Text>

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
                                  updatedImages[index] = {
                                    ...updatedImages[index],
                                    selectionBox: newBox,
                                  };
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
                            {img.selectionBox ? (
                              <Text as="p" tone="subdued">
                                Shape: {img.selectionBox.shape}
                              </Text>
                            ) : (
                              <Text as="p" tone="critical">
                                No design area selected
                              </Text>
                            )}
                          </BlockStack>
                          {/*
                            // Delete button also in select design area
                          <InlineStack gap="200" blockAlign="center">
                            <Text as="h3" variant="headingMd">
                              {img.name || `View ${index + 1}`}
                            </Text>
                            {index > 0 && (
                              <Button
                                icon={XIcon}
                                tone="critical"
                                variant="tertiary"
                                onClick={() => handleDeleteView(index)}
                                accessibilityLabel="Delete view"
                              />
                            )}
                          </InlineStack>
                          */}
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

                        {/* ONE unified submit: Save if none selected, else Apply to N */}
                        <Form method="post">
                          <input type="hidden" name="_action" value="saveUnified" />
                          <input
                            type="hidden"
                            name="base"
                            value={JSON.stringify(customisableProduct)}
                          />
                          <input
                            type="hidden"
                            name="variantIds"
                            value={JSON.stringify(bulkTargets.map(t => t.id))}
                          />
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
