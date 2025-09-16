const express = require("express");
const cors = require("cors");
const path = require("path");

// Add error handling for dotenv
try {
  require("dotenv").config();
  console.log("✅ Environment variables loaded");
} catch (error) {
  console.log("⚠️ Warning: dotenv not found, using default values");
}

const app = express();
const PORT = process.env.PORT || 3000;

console.log("🚀 Starting server setup...");

// Middleware CORS
app.use(cors());
console.log("✅ CORS middleware loaded");

// Middleware untuk parsing JSON dan form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
console.log("✅ JSON/URL encoding middleware loaded");

// Serve static files untuk akses foto
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));
console.log("✅ Static files middleware loaded");

// Default route untuk testing
app.get("/", (req, res) => {
  res.json({
    message: "Aroma Lelap API Server",
    version: "1.0.0",
    status: "running",
    timestamp: new Date().toISOString(),
  });
});
console.log("✅ Default route loaded");

// Import dan load admin routes
try {
  console.log("👨‍💼 Loading admin routes...");
  const adminRoutes = require("./routes/admin");
  app.use("/admin", adminRoutes);
  console.log("✅ Admin routes loaded successfully");
} catch (error) {
  console.error("❌ Error loading admin routes:", error.message);
  console.log("⚠️ Continuing without admin routes...");
}

// Import dan load main routes
try {
  console.log("🛣️ Loading main routes...");
  const routes = require("./routes");
  app.use(routes);
  console.log("✅ Main routes loaded successfully");
} catch (error) {
  console.error("❌ CRITICAL ERROR loading main routes:");
  console.error("   Message:", error.message);

  // Create fallback route
  app.get("/api-status", (req, res) => {
    res.status(503).json({
      success: false,
      message: "API routes temporarily unavailable",
      error: "Route configuration error",
      timestamp: new Date().toISOString(),
    });
  });

  console.log("🆘 Fallback routes created");
}

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("💥 Error caught by middleware:", error.message);

  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "File terlalu besar. Maksimal 5MB",
    });
  }

  if (error.message === "Hanya file gambar yang diizinkan (JPEG, JPG, PNG, GIF)") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  // JWT errors
  if (error.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }

  if (error.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token expired",
    });
  }

  // Path-to-regexp errors
  if (error.message && error.message.includes("Missing parameter name")) {
    console.error("🛣️ Route parameter error!");
    return res.status(500).json({
      success: false,
      message: "Route configuration error",
    });
  }

  res.status(500).json({
    success: false,
    message: error.message || "Internal server error",
  });
});

// 404 handler - PERBAIKAN: hapus pattern "*"
app.use((req, res) => {
  console.log(`⚠️ 404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: {
      main: "/",
      health: "/health",
      products: "/products",
      admin: "/admin",
    },
  });
});

app.listen(PORT, () => {
  console.log(`🌟 Server is running on http://localhost:${PORT}`);
  console.log(`📋 API Documentation: http://localhost:${PORT}/`);
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
  console.log(`🛍️ Products endpoint: http://localhost:${PORT}/products`);
  console.log(`👨‍💼 Admin endpoint: http://localhost:${PORT}/admin/test`);
});

module.exports = app;
