// controllers/auth.controller.js
// เวอร์ชันสอนนักศึกษา: routes -> controller -> knex

const db = require("../db/knex");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

// 🔑 FIX: กำหนด JWT_SECRET ให้ชัดเจน (กัน env ไม่มา)
const JWT_SECRET = process.env.JWT_SECRET || "exam_secret_key";

// ช่วย: เลือกฟิลด์ที่จะส่งกลับ (อย่าส่ง password_hash)
const pickPublic = (row) =>
  row && ({ id: row.id, name: row.name_th, email: row.email, role: row.role });

/**
 * POST /api/auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "email and password required" });
    }

    // 1) ค้นผู้ใช้
    const user = await db("users")
      .select("id", "name_th", "email", "role", "password_hash")
      .where({ email })
      .first();

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials-email" });
    }

    // 2) ตรวจรหัสผ่าน
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials-password" });
    }

    // 3) สร้าง JWT (ใช้ JWT_SECRET ตัวเดียวแน่นอน)
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name_th },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "1h" }
    );

    // 4) ส่งผลลัพธ์
    return res.json({
      success: true,
      accessToken: token,
      user: pickPublic(user),
    });
  } catch (e) {
    next(e);
  }
};
