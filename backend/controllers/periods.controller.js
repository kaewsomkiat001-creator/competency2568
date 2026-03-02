// controllers/periods.controller.js
const db = require("../db/knex");

/**
 * GET /api/periods/active
 * ดึงรอบการประเมินที่ active
 */
exports.getActive = async (req, res, next) => {
  try {
    const row = await db("evaluation_periods")
      .where({ status: "active" })
      .first();

    res.json({ success: true, item: row || null });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/periods
 * ดึงรอบการประเมินทั้งหมด
 */
exports.getAll = async (req, res, next) => {
  try {
    const rows = await db("evaluation_periods")
      .select("id", "name", "start_date", "end_date", "status")
      .orderBy("id", "desc");

    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/periods
 * สร้างรอบการประเมินใหม่
 */
exports.create = async (req, res, next) => {
  try {
    const { name, start_date, end_date, status } = req.body;

    if (!name || !start_date || !end_date) {
      return res
        .status(400)
        .json({ success: false, message: "ข้อมูลไม่ครบ" });
    }

    const [id] = await db("evaluation_periods").insert({
      name,
      start_date,
      end_date,
      status: status || "inactive",
    });

    res.status(201).json({ success: true, id });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/periods/:id
 * แก้ไขรอบการประเมิน
 */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;

    const count = await db("evaluation_periods")
      .where({ id })
      .update(req.body);

    res.json({ success: true, updated: count });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/periods/:id
 * ลบรอบการประเมิน
 */
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;

    const count = await db("evaluation_periods")
      .where({ id })
      .del();

    res.json({ success: true, deleted: count });
  } catch (err) {
    next(err);
  }
};
