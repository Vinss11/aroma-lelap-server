// middleware/auth.js
const jwt = require("jsonwebtoken");
const { Admin } = require("../models");

// Middleware untuk memproteksi routes yang memerlukan authentication
const authenticateAdmin = async (req, res, next) => {
  try {
    // Ambil token dari header Authorization
    const authHeader = req.header("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Token tidak valid atau tidak ditemukan.",
      });
    }

    const token = authHeader.replace("Bearer ", "");

    // Verifikasi JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "Kunci_r4has14_4r0ma_L3l4ap");

    // Cek apakah admin masih ada di database
    const admin = await Admin.findByPk(decoded.id, {
      attributes: ["id", "username", "email", "createdAt", "updatedAt"],
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Token tidak valid. Admin tidak ditemukan.",
      });
    }

    // Tambahkan admin data ke request object untuk digunakan di route selanjutnya
    req.admin = admin;
    req.adminToken = decoded;

    console.log(`🔐 Authenticated admin: ${admin.username} accessing ${req.method} ${req.originalUrl}`);

    next();
  } catch (error) {
    console.error("❌ Authentication middleware error:", error);

    // Handle berbagai jenis JWT errors
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Token tidak valid.",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token sudah kadaluarsa. Silakan login kembali.",
      });
    }

    if (error.name === "NotBeforeError") {
      return res.status(401).json({
        success: false,
        message: "Token belum aktif.",
      });
    }

    // Database atau server errors
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat verifikasi token.",
    });
  }
};

// Middleware opsional untuk logging admin activities
const logAdminActivity = (action) => {
  return (req, res, next) => {
    if (req.admin) {
      console.log(`📊 Admin Activity: ${req.admin.username} - ${action} at ${new Date().toISOString()}`);
    }
    next();
  };
};

// Middleware untuk rate limiting (opsional untuk keamanan tambahan)
const createRateLimit = () => {
  const attempts = new Map();
  const MAX_ATTEMPTS = 5;
  const WINDOW_MS = 15 * 60 * 1000; // 15 menit

  return (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!attempts.has(clientIP)) {
      attempts.set(clientIP, { count: 1, firstAttempt: now });
      return next();
    }

    const clientAttempts = attempts.get(clientIP);

    // Reset jika window sudah berlalu
    if (now - clientAttempts.firstAttempt > WINDOW_MS) {
      attempts.set(clientIP, { count: 1, firstAttempt: now });
      return next();
    }

    // Cek apakah melebihi batas
    if (clientAttempts.count >= MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: "Terlalu banyak percobaan login. Coba lagi dalam 15 menit.",
      });
    }

    clientAttempts.count++;
    next();
  };
};

module.exports = {
  authenticateAdmin,
  logAdminActivity,
  createRateLimit,
};
