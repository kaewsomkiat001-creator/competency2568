// controllers/evidence-types.controller.js
const db = require("../db/knex");

/**
 * GET /api/evidence-types
 * ดึงประเภทหลักฐานทั้งหมด
 */
exports.getAll = async (req, res, next) => {
  try {
    const rows = await db("evidence_types")
      .select("id", "code", "name_th", "description")
      .orderBy("id", "asc");

    res.json({
      success: true,
      items: rows,
    });
  } catch (err) {
    next(err);
  }
};
