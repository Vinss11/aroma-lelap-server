require("dotenv").config();
const { Sequelize } = require("sequelize");

// =====================================================
// TEST KONEKSI DATABASE SUPABASE
// =====================================================

console.log("🚀 Starting database connection test...\n");

// Debug environment variables
console.log("📋 Environment Check:");
console.log("✓ DATABASE_URL exists:", !!process.env.DATABASE_URL);
console.log("✓ DATABASE_URL length:", process.env.DATABASE_URL?.length || 0);
console.log("✓ DB_HOST:", process.env.DB_HOST || "Not set");
console.log("✓ DB_PORT:", process.env.DB_PORT || "Not set");
console.log("✓ DB_NAME:", process.env.DB_NAME || "Not set");
console.log("✓ DB_USER:", process.env.DB_USER || "Not set");
console.log("✓ DB_PASS:", process.env.DB_PASS ? "***hidden***" : "Not set");
console.log("");

// Buat koneksi Sequelize
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  },
  logging: false, // Set ke true jika ingin melihat SQL queries
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

// Fungsi untuk test koneksi
async function testConnection() {
  try {
    console.log("🔌 Testing basic connection...");
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully!\n");
    return true;
  } catch (error) {
    console.error("❌ Database connection failed!");
    console.error("Error name:", error.name);
    console.error("Error message:", error.message);

    if (error.parent) {
      console.error("Parent error:", error.parent.message);
    }

    // Berikan saran berdasarkan jenis error
    if (error.message.includes("ENOTFOUND")) {
      console.error("\n💡 Suggestion: Check your internet connection and Supabase project status");
    } else if (error.message.includes("authentication")) {
      console.error("\n💡 Suggestion: Check your database credentials in .env file");
    } else if (error.message.includes("timeout")) {
      console.error("\n💡 Suggestion: Check your firewall settings or try different network");
    }

    return false;
  }
}

// Fungsi untuk test query database
async function testQueries() {
  try {
    console.log("📊 Testing database queries...\n");

    // Test query 1: Check tables
    console.log("1. Checking available tables...");
    const [tables] = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    console.log("   Available tables:", tables.map((t) => t.table_name).join(", "));

    // Test query 2: Count records
    console.log("\n2. Counting records in each table...");

    // Check aromalelaps
    try {
      const [aromaCount] = await sequelize.query("SELECT COUNT(*) as count FROM public.aromalelaps");
      console.log("   - aromalelaps:", aromaCount[0].count, "records");
    } catch (e) {
      console.log("   - aromalelaps: Table not found or error");
    }

    // Check Admins
    try {
      const [adminCount] = await sequelize.query('SELECT COUNT(*) as count FROM public."Admins"');
      console.log("   - Admins:", adminCount[0].count, "records");
    } catch (e) {
      console.log("   - Admins: Table not found or error");
    }

    // Check SequelizeMeta
    try {
      const [metaCount] = await sequelize.query('SELECT COUNT(*) as count FROM public."SequelizeMeta"');
      console.log("   - SequelizeMeta:", metaCount[0].count, "records");
    } catch (e) {
      console.log("   - SequelizeMeta: Table not found or error");
    }

    // Test query 3: Sample data
    console.log("\n3. Fetching sample data...");

    try {
      const [products] = await sequelize.query(`
        SELECT name, aroma, price, stock 
        FROM public.aromalelaps 
        LIMIT 3
      `);

      if (products.length > 0) {
        console.log("   Sample products:");
        products.forEach((product, index) => {
          console.log(`   ${index + 1}. ${product.name} (${product.aroma}) - Rp${product.price.toLocaleString()}`);
        });
      } else {
        console.log("   No products found in database");
      }
    } catch (e) {
      console.log("   Could not fetch product data:", e.message);
    }

    console.log("\n✅ All database queries completed successfully!");
    return true;
  } catch (error) {
    console.error("\n❌ Database query test failed:");
    console.error("Error:", error.message);
    return false;
  }
}

// Main function
async function main() {
  const isConnected = await testConnection();

  if (isConnected) {
    await testQueries();
    console.log("\n🎉 Database test completed successfully!");
    console.log("Your application should now be able to connect to the database.\n");
  } else {
    console.log("\n❌ Database test failed!");
    console.log("Please check your .env configuration and try again.\n");
  }

  // Close connection
  await sequelize.close();
  console.log("🔌 Database connection closed.");
}

// Jalankan test
main().catch((error) => {
  console.error("\n💥 Unexpected error occurred:");
  console.error(error);
  process.exit(1);
});
