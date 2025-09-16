"use strict";

const bcrypt = require("bcrypt");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Hash password dengan salt rounds 12 untuk keamanan tinggi
    const hashedPassword = await bcrypt.hash("Admin@2025!Secure", 12);

    await queryInterface.bulkInsert(
      "Admins",
      [
        {
          email: "admin@aromelelap.com",
          username: "Admin Aromelelap",
          password: hashedPassword,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      {}
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete(
      "Admins",
      {
        email: "admin@aromelelap.com",
      },
      {}
    );
  },
};
