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


export const loader = async ({ request }) => {
  await authenticate.admin(request);

  return null;
};

export default function Admin() {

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
                <ProductSelector />
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Select your design area!
              </Text>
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
