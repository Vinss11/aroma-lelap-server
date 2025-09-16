const express = require("express");
const router = express.Router();

console.log("🛍️ Loading product routes...");

// Import controller
let productController;
try {
  console.log("🎮 Loading product controller...");
  productController = require("../controllers/productController");
  console.log("✅ Product controller loaded");
} catch (error) {
  console.error("❌ Error loading product controller:", error.message);

  // Export empty router jika error
  module.exports = router;
  return;
}

// Import upload middleware
let upload;
try {
  console.log("📤 Loading upload middleware...");
  upload = require("../middleware/upload");
  console.log("✅ Upload middleware loaded");
} catch (error) {
  console.error("❌ Error loading upload middleware:", error.message);
  module.exports = router;
  return;
}

console.log("🛣️ Setting up routes...");

// Routes - TANPA REGEX PATTERN SAMA SEKALI
// GET /products - Get all products
router.get("/", (req, res) => {
  console.log("📋 GET /products");
  productController.getAllItems(req, res);
});

// POST /products - Create new product
router.post("/", upload.single("photo"), (req, res) => {
  console.log("➕ POST /products");
  productController.add(req, res);
});

// GET /products/:id - Get single product
router.get("/:id", (req, res) => {
  const { id } = req.params;
  console.log(`🔍 GET /products/${id}`);

  // Manual validation untuk ID
  if (!id || !/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID harus berupa angka yang valid",
    });
  }

  productController.getItemById(req, res);
});

// PUT /products/:id - Update product
router.put("/:id", upload.single("photo"), (req, res) => {
  const { id } = req.params;
  console.log(`✏️ PUT /products/${id}`);

  // Manual validation untuk ID
  if (!id || !/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID harus berupa angka yang valid",
    });
  }

  productController.update(req, res);
});

// DELETE /products/:id - Delete product
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  console.log(`🗑️ DELETE /products/${id}`);

  // Manual validation untuk ID
  if (!id || !/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "ID harus berupa angka yang valid",
    });
  }

  productController.delete(req, res);
});

console.log("✅ Product routes loaded successfully");

module.exports = router;
