const { aromalelap } = require("../models"); // Ganti dari 'item' ke 'aromalelap'
const fs = require("fs");
const path = require("path");

class productController {
  static getAllItems(req, res) {
    aromalelap
      .findAll()
      .then((items) => {
        res.json({
          success: true,
          message: "Data berhasil diambil",
          data: items,
        });
      })
      .catch((err) => {
        res.status(500).json({
          success: false,
          message: "Error mengambil data",
          error: err.message,
        });
      });
  }

  static add(req, res) {
    try {
      const { name, aroma, price, stock } = req.body;

      // Validasi input
      if (!name || !aroma || !price || !stock) {
        return res.status(400).json({
          success: false,
          message: "Semua field wajib diisi",
        });
      }

      // Path foto jika ada file yang diupload
      const photoPath = req.file ? `/uploads/products/${req.file.filename}` : null;

      aromalelap
        .create({
          name,
          aroma,
          price: parseInt(price),
          stock: parseInt(stock),
          photo: photoPath,
        })
        .then((result) => {
          res.status(201).json({
            success: true,
            message: "Produk berhasil ditambahkan",
            data: result,
          });
        })
        .catch((err) => {
          // Hapus file yang sudah diupload jika ada error
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          res.status(500).json({
            success: false,
            message: "Error menambahkan produk",
            error: err.message,
          });
        });
    } catch (error) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({
        success: false,
        message: "Error server",
        error: error.message,
      });
    }
  }

  static delete(req, res) {
    const id = +req.params.id;

    // Cari item terlebih dahulu untuk mendapatkan path foto
    aromalelap
      .findByPk(id)
      .then((item) => {
        if (!item) {
          return res.status(404).json({
            success: false,
            message: "Produk tidak ditemukan",
          });
        }

        // Hapus file foto jika ada
        if (item.photo) {
          const photoPath = path.join(__dirname, "..", "public", item.photo);
          if (fs.existsSync(photoPath)) {
            fs.unlinkSync(photoPath);
          }
        }

        // Hapus data dari database
        return aromalelap.destroy({ where: { id } });
      })
      .then((result) => {
        res.json({
          success: true,
          message: "Produk berhasil dihapus",
          deletedRows: result,
        });
      })
      .catch((err) => {
        res.status(500).json({
          success: false,
          message: "Error menghapus produk",
          error: err.message,
        });
      });
  }

  static update(req, res) {
    const id = +req.params.id;
    const { name, aroma, price, stock } = req.body;

    // Cari item terlebih dahulu
    aromalelap
      .findByPk(id)
      .then((item) => {
        if (!item) {
          // Hapus file baru yang diupload jika item tidak ditemukan
          if (req.file) {
            fs.unlinkSync(req.file.path);
          }
          return res.status(404).json({
            success: false,
            message: "Produk tidak ditemukan",
          });
        }

        const updateData = {
          name,
          aroma,
          price: parseInt(price),
          stock: parseInt(stock),
        };

        // Jika ada foto baru
        if (req.file) {
          // Hapus foto lama jika ada
          if (item.photo) {
            const oldPhotoPath = path.join(__dirname, "..", "public", item.photo);
            if (fs.existsSync(oldPhotoPath)) {
              fs.unlinkSync(oldPhotoPath);
            }
          }
          updateData.photo = `/uploads/products/${req.file.filename}`;
        }

        return aromalelap.update(updateData, { where: { id } });
      })
      .then((result) => {
        return aromalelap.findByPk(id);
      })
      .then((updatedItem) => {
        res.json({
          success: true,
          message: "Produk berhasil diupdate",
          data: updatedItem,
        });
      })
      .catch((err) => {
        // Hapus file baru jika ada error
        if (req.file) {
          fs.unlinkSync(req.file.path);
        }
        res.status(500).json({
          success: false,
          message: "Error mengupdate produk",
          error: err.message,
        });
      });
  }

  static getItemById(req, res) {
    const id = +req.params.id;

    aromalelap
      .findByPk(id)
      .then((item) => {
        if (!item) {
          return res.status(404).json({
            success: false,
            message: "Produk tidak ditemukan",
          });
        }
        res.json({
          success: true,
          message: "Data berhasil diambil",
          data: item,
        });
      })
      .catch((err) => {
        res.status(500).json({
          success: false,
          message: "Error mengambil data",
          error: err.message,
        });
      });
  }
}

module.exports = productController;
