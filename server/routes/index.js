const express = require("express");
const router = express.Router();

console.log("📋 Loading main routes...");

// Health check route
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "API is healthy",
    timestamp: new Date().toISOString(),
  });
});

// API info route
router.get("/api", (req, res) => {
  res.json({
    success: true,
    message: "Aroma Lelap API",
    version: "1.0.0",
    endpoints: {
      products: "/products",
      admin: "/admin",
      health: "/health",
    },
  });
});

// Import product routes dengan error handling lebih detail
try {
  console.log("🔍 Attempting to load product routes...");

  // Cek apakah file product routes ada
  const fs = require("fs");
  const productRoutePath = require.resolve("./product");
  console.log("📁 Product route file found:", productRoutePath);

  const productRoutes = require("./product");
  router.use("/products", productRoutes);
  console.log("✅ Product routes loaded successfully at /products");
} catch (error) {
  console.error("❌ CRITICAL: Error loading product routes:");
  console.error("   Message:", error.message);
  console.error("   Stack:", error.stack);

  // Buat fallback routes untuk testing
  router.get("/products", (req, res) => {
    res.status(503).json({
      success: false,
      message: "Product routes temporarily unavailable",
      error: "Database or model configuration error",
    });
  });

  console.log("⚠️ Fallback product routes created");
}

console.log("✅ Main routes loaded successfully");

module.exports = router;
