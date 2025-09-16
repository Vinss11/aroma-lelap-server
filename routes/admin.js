// routes/admin.js
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Admin } = require("../models");
const { authenticateAdmin } = require("../middleware/auth");
const router = express.Router();

console.log("🔧 Loading admin routes...");

// Test route
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Admin routes working!",
    timestamp: new Date().toISOString(),
  });
});

// Login route dengan implementasi database dan bcrypt
router.post("/login", async (req, res) => {
  try {
    console.log("🔐 Admin login attempt:", {
      username: req.body.username,
      hasPassword: !!req.body.password,
    });

    const { username, password } = req.body;

    // Validasi input
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username dan password wajib diisi",
      });
    }

    // Cari admin berdasarkan username atau email
    const admin = await Admin.findOne({
      where: {
        [require("sequelize").Op.or]: [{ username: username }, { email: username }],
      },
    });

    if (!admin) {
      console.log("❌ Admin not found:", username);
      return res.status(401).json({
        success: false,
        message: "Username atau password salah",
      });
    }

    // Verifikasi password dengan bcrypt
    const isValidPassword = await bcrypt.compare(password, admin.password);

    if (!isValidPassword) {
      console.log("❌ Invalid password for admin:", username);
      return res.status(401).json({
        success: false,
        message: "Username atau password salah",
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
        email: admin.email,
      },
      process.env.JWT_SECRET || "Kunci_r4has14_4r0ma_L3l4ap",
      {
        expiresIn: "24h", // Token berlaku 24 jam
      }
    );

    console.log("✅ Admin login successful:", admin.username);

    return res.json({
      success: true,
      message: "Login berhasil",
      data: {
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
        },
      },
    });
  } catch (error) {
    console.error("❌ Admin login error:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
});

// Verify token route dengan JWT dan database
router.get("/verify", async (req, res) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");

    console.log("🔍 Token verification attempt");

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token tidak ditemukan",
      });
    }

    // Verifikasi JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Kunci_r4has14_4r0ma_L3l4ap");

    // Cek apakah admin masih ada di database
    const admin = await Admin.findByPk(decoded.id, {
      attributes: ["id", "username", "email"],
    });

    if (!admin) {
      console.log("❌ Admin not found in database:", decoded.id);
      return res.status(401).json({
        success: false,
        message: "Token tidak valid",
      });
    }

    console.log("✅ Token verification successful:", admin.username);

    return res.json({
      success: true,
      message: "Token valid",
      data: {
        admin: {
          id: admin.id,
          username: admin.username,
          email: admin.email,
        },
      },
    });
  } catch (error) {
    console.error("❌ Token verification error:", error);

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Token tidak valid",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token sudah kadaluarsa, silakan login kembali",
      });
    }

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
});

// Logout route (opsional - untuk invalidate token di frontend)
router.post("/logout", authenticateAdmin, (req, res) => {
  try {
    console.log("🚪 Admin logout:", req.admin.username);

    res.json({
      success: true,
      message: "Logout berhasil",
    });
  } catch (error) {
    console.error("❌ Logout error:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
});

// Profile route (mendapatkan data admin yang sedang login)
router.get("/profile", authenticateAdmin, async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.admin.id, {
      attributes: ["id", "username", "email", "createdAt", "updatedAt"],
    });

    res.json({
      success: true,
      message: "Data admin berhasil diambil",
      data: { admin },
    });
  } catch (error) {
    console.error("❌ Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
});

// Protected route example - Dashboard stats
router.get("/dashboard", authenticateAdmin, async (req, res) => {
  try {
    // Contoh data dashboard
    const stats = {
      totalProducts: (await require("../models").Product?.count()) || 0,
      totalOrders: (await require("../models").Order?.count()) || 0,
      totalUsers: (await require("../models").User?.count()) || 0,
    };

    res.json({
      success: true,
      message: "Dashboard data berhasil diambil",
      data: {
        admin: req.admin,
        stats,
      },
    });
  } catch (error) {
    console.error("❌ Dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
});

console.log("✅ Admin routes loaded successfully");

module.exports = router;
