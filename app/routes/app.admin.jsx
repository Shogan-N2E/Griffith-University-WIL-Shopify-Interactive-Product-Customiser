import { useState } from "react";
import {
  Page,
  BlockStack,
  Layout,
  Card,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";

import { authenticate } from "../shopify.server";

import ProductSelector from "../utils/ProductSelector";
import ImagePopup from "../utils/ImagePopup";


export const loader = async ({ request }) => {
  await authenticate.admin(request);

  return null;
};

export default function Admin() {
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [selectionBox, setSelectionBox] = useState(null);

  return (
    <Page>
      <TitleBar title="Product Customiser Admin Interface">
      </TitleBar>
      <BlockStack gap="200">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="500">
                <Text as="h2" variant="headingMd">
                  Choose an existing product to enable customisation!
                </Text>
                <ProductSelector onSelect={setCustomisableProduct} />
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Select your design area!
              </Text>
              {customisableProduct ? (
                <ImagePopup
                  src={customisableProduct.image}
                  alt={"image"}
                  onSelectBox={(newBox) =>
                    setCustomisableProduct((prev) => ({ ...prev, selectionBox: newBox }))
                  }
                  initialBox={customisableProduct.selectionBox}
                / >
              ) : (
                <Text as="h3" variant="headingMd">
                  No product selected.
                </Text>
              )}
              {customisableProduct?.selectionBox && (
                <div>
                  <p>x: {customisableProduct.selectionBox.x}</p>
                  <p>y: {customisableProduct.selectionBox.y}</p>
                  <p>w: {customisableProduct.selectionBox.width}</p>
                  <p>h: {customisableProduct.selectionBox.height}</p>
                </div>
              )}
            </Card>
          </Layout.Section>
          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Publish customisation options!
              </Text>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
