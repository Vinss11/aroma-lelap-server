require("dotenv").config();
const { Sequelize } = require("sequelize");

console.log("🔧 Testing Alternative Connection Methods\n");

// Method 1: Direct IP Connection (if DNS fails)
async function testWithIP() {
  console.log("Method 1: 🌐 Trying to resolve IP first...");

  const dns = require("dns");

  return new Promise((resolve) => {
    // Change DNS to Google DNS first
    dns.setServers(["8.8.8.8", "8.8.4.4"]);

    dns.lookup("db.upxsqklrepcchbeamkko.supabase.co", async (err, address) => {
      if (err) {
        console.log("❌ IP resolution failed:", err.message);
        resolve(false);
        return;
      }

      console.log(`✅ Resolved IP: ${address}`);
      console.log("Attempting connection with IP address...");

      // Replace hostname with IP in DATABASE_URL
      const originalUrl = process.env.DATABASE_URL;
      const urlWithIP = originalUrl.replace("db.upxsqklrepcchbeamkko.supabase.co", address);

      const sequelize = new Sequelize(urlWithIP, {
        dialect: "postgres",
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
        logging: false,
      });

      try {
        await sequelize.authenticate();
        console.log("✅ Connection successful with IP address!");
        await sequelize.close();
        resolve(true);
      } catch (error) {
        console.log("❌ IP connection failed:", error.message);
        await sequelize.close();
        resolve(false);
      }
    });
  });
}

// Method 2: Connection pooling with retry
async function testWithRetry() {
  console.log("\nMethod 2: 🔄 Connection with retry mechanism...");

  const sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: "postgres",
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
      connectTimeout: 60000,
      socketTimeout: 60000,
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 60000,
      idle: 10000,
    },
    retry: {
      match: [/ENOTFOUND/, /EHOSTUNREACH/, /ECONNRESET/, /ETIMEDOUT/],
      max: 3,
    },
    logging: false,
  });

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      console.log(`Attempt ${attempt}/3...`);
      await sequelize.authenticate();
      console.log("✅ Connection successful with retry!");
      await sequelize.close();
      return true;
    } catch (error) {
      console.log(`❌ Attempt ${attempt} failed:`, error.message);
      if (attempt < 3) {
        console.log("Waiting 2 seconds before retry...");
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }

  await sequelize.close();
  return false;
}

// Method 3: Object configuration instead of URL
async function testWithObjectConfig() {
  console.log("\nMethod 3: ⚙️  Using object configuration...");

  const sequelize = new Sequelize({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    dialect: "postgres",
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
      connectTimeout: 30000,
    },
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    logging: false,
  });

  try {
    await sequelize.authenticate();
    console.log("✅ Connection successful with object config!");
    await sequelize.close();
    return true;
  } catch (error) {
    console.log("❌ Object config connection failed:", error.message);
    await sequelize.close();
    return false;
  }
}

// Method 4: Test with different SSL configurations
async function testSSLVariations() {
  console.log("\nMethod 4: 🔒 Testing different SSL configurations...");

  const sslConfigs = [
    {
      name: "Standard SSL",
      config: { require: true, rejectUnauthorized: false },
    },
    {
      name: "SSL with CA verification disabled",
      config: { require: true, rejectUnauthorized: false, checkServerIdentity: false },
    },
    {
      name: "SSL prefer (not required)",
      config: { require: false, rejectUnauthorized: false },
    },
  ];

  for (const sslConfig of sslConfigs) {
    console.log(`Testing ${sslConfig.name}...`);

    const sequelize = new Sequelize(process.env.DATABASE_URL, {
      dialect: "postgres",
      dialectOptions: {
        ssl: sslConfig.config,
      },
      logging: false,
    });

    try {
      await sequelize.authenticate();
      console.log(`✅ ${sslConfig.name} successful!`);
      await sequelize.close();
      return true;
    } catch (error) {
      console.log(`❌ ${sslConfig.name} failed:`, error.message);
      await sequelize.close();
    }
  }

  return false;
}

// Method 5: Simple ping test
async function pingTest() {
  console.log("\nMethod 5: 🏓 Simple connectivity test...");

  const net = require("net");

  return new Promise((resolve) => {
    const socket = new net.Socket();

    socket.setTimeout(5000);

    socket.on("connect", () => {
      console.log("✅ Basic TCP connection successful!");
      socket.destroy();
      resolve(true);
    });

    socket.on("timeout", () => {
      console.log("❌ Connection timeout - firewall might be blocking");
      socket.destroy();
      resolve(false);
    });

    socket.on("error", (err) => {
      console.log("❌ TCP connection failed:", err.message);
      socket.destroy();
      resolve(false);
    });

    socket.connect(5432, process.env.DB_HOST);
  });
}

// Main function
async function testAllMethods() {
  console.log("Testing multiple connection approaches...\n");

  // Check basic connectivity first
  const pingResult = await pingTest();

  if (!pingResult) {
    console.log("\n❌ Basic connectivity failed - network/firewall issue");
    console.log("💡 Try:");
    console.log("   1. Different network (mobile hotspot)");
    console.log("   2. VPN connection");
    console.log("   3. Check firewall settings");
    console.log("   4. Contact ISP about port 5432 blocking");
    return;
  }

  // Try different connection methods
  const methods = [testWithIP, testWithRetry, testWithObjectConfig, testSSLVariations];

  for (const method of methods) {
    const result = await method();
    if (result) {
      console.log("\n🎉 SUCCESS! Found working connection method.");
      console.log("You can now use your main application.");
      return;
    }
  }

  console.log("\n❌ All connection methods failed.");
  console.log("💡 This suggests a network-level issue:");
  console.log("   - ISP might be blocking Supabase");
  console.log("   - Firewall/antivirus interference");
  console.log("   - Corporate network restrictions");
  console.log("   - Supabase service might be down in your region");
}

// Run all tests
testAllMethods().catch(console.error);
