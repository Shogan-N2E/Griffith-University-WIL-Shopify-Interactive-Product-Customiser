import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { authenticate } from "../shopify.server";

// Attach Shopify Polaris stylesheet globally for consistent UI styling
export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

/*
* Ensures the user is authenticated with Shopify Admin before rendering
* Returns Shopify API key so that App Bridge can initialize correctly
*/
export const loader = async ({ request }) => {
  await authenticate.admin(request);

  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

/* 
* Main app component: wraps the application in Shopify's AppProvider
* Provides navigation menu and embeds sub-routes via <Outlet>
 */
export default function App() {
  const { apiKey } = useLoaderData();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      {/* Shopify App Bridge navigation menu */}
      <NavMenu>
        <Link to="/app" rel="home">
          Landing Page
        </Link>
        <Link to="/app">Landing Page</Link>
        <Link to="/app/designer">Designer Page</Link>
      </NavMenu>
      <Outlet />
    </AppProvider>
  );
}

// Error boundary required by Shopify App Bridge integration
// Ensures Shopify-specific response headers are preserved when Remix throws
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

// Shopify requires Remix to forward specific response headers
// This passes along those headers for embedded app functionality
export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
