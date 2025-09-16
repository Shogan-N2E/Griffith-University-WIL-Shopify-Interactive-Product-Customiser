import "@shopify/shopify-app-remix/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";

// Initialize Shopify app with configuration
const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY, // Shopify API key from environment
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "", // Shopify API secret key
  apiVersion: ApiVersion.January25, // API version used by the app
  scopes: process.env.SCOPES?.split(","), // App access scopes as array
  appUrl: process.env.SHOPIFY_APP_URL || "", // Public URL of the app
  authPathPrefix: "/auth", // Prefix for authentication routes
  sessionStorage: new PrismaSessionStorage(prisma), // Use Prisma to store sessions in DB
  distribution: AppDistribution.AppStore,// App distribution type
  future: {
    unstable_newEmbeddedAuthStrategy: true, // Enable new embedded auth strategy
    removeRest: true, // Remove REST support for future-proofing
  },
    // Optional: add custom shop domains if defined in environment
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

// Export initialized Shopify app instance for use across the server
export default shopify;

// Export commonly used utilities and constants from Shopify app instance
export const apiVersion = ApiVersion.January25; // Re-export API version
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders; // Function to add headers to responses
export const authenticate = shopify.authenticate; // Middleware to authenticate requests
export const unauthenticated = shopify.unauthenticated; // Middleware for unauthenticated routes
export const login = shopify.login;  // Route handler to initiate login
export const registerWebhooks = shopify.registerWebhooks; // Function to register app webhooks
export const sessionStorage = shopify.sessionStorage; // Access to session storage instance
