import { PrismaClient } from "@prisma/client";

// Ensure that we reuse a single PrismaClient instance during development
// This prevents creating multiple instances which can lead to connection exhaustion
if (process.env.NODE_ENV !== "production") {
  if (!global.prismaGlobal) {
    // Create and store a global PrismaClient instance for hot-reloading in dev
    global.prismaGlobal = new PrismaClient();
  }
}

// Use the global PrismaClient in development or create a new instance in production
const prisma = global.prismaGlobal ?? new PrismaClient();

// Export the PrismaClient instance for database operations across the application
export default prisma;
