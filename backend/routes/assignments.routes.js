const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const db = require("../db/knex");

console.log("🔥 ASSIGNMENTS ROUTE VERSION: FULL");

/**
 * GET /api/assignments
 * Admin: ดึง assignments ทั้งหมด
 */
router.get(
  "/assignments",
  auth("admin"),
  async (req, res, next) => {
    try {
      const rows = await db("assignments as a")
        .join("users as evaluator", "a.evaluator_id", "evaluator.id")
        .join("users as evaluatee", "a.evaluatee_id", "evaluatee.id")
        .join("evaluation_periods as p", "a.period_id", "p.id")
        .leftJoin("departments as d", "a.dept_id", "d.id")
        .select(
          "a.id as assignment_id",
          "evaluator.name_th as evaluator_name",
          "evaluatee.name_th as evaluatee_name",
          "p.name_th as period",
          "p.id as period_id",
          "d.name_th as department",
          "a.status",
          "a.created_at"
        )
        .orderBy("a.id", "desc");

      res.json({ success: true, items: rows });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/assignments
 * Admin: สร้าง assignment ใหม่
 */
router.post(
  "/assignments",
  auth("admin"),
  async (req, res, next) => {
    try {
      const { period_id, evaluator_id, evaluatee_id, dept_id } = req.body;

      if (!period_id || !evaluator_id || !evaluatee_id) {
        return res.status(400).json({
          success: false,
          message: "กรุณาเลือก period, evaluator, evaluatee",
        });
      }

      const [id] = await db("assignments").insert({
        period_id,
        evaluator_id,
        evaluatee_id,
        dept_id: dept_id || null,
        status: "draft",
      });

      res.status(201).json({ success: true, id });
    } catch (err) {
      // duplicate entry
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "Assignment นี้มีอยู่แล้ว",
        });
      }
      next(err);
    }
  }
);

/**
 * POST /api/assignments/bulk
 * Admin: มอบหมายผู้ประเมินให้กับ evaluatee ทุกคนในรอบที่กำหนด
 * Body: { period_id, evaluator_id }
 */
router.post(
  "/assignments/bulk",
  auth("admin"),
  async (req, res, next) => {
    try {
      const { period_id, evaluator_id } = req.body;

      if (!period_id || !evaluator_id) {
        return res.status(400).json({
          success: false,
          message: "กรุณาเลือก period และ evaluator",
        });
      }

      // ดึง evaluatee ทั้งหมดที่ active
      const evaluatees = await db("users")
        .where({ role: "evaluatee", status: "active" })
        .select("id", "department_id");

      let created = 0;
      let skipped = 0;

      for (const ev of evaluatees) {
        try {
          await db("assignments").insert({
            period_id,
            evaluator_id,
            evaluatee_id: ev.id,
            dept_id: ev.department_id || null,
            status: "draft",
          });
          created++;
        } catch (err) {
          if (err.code === "ER_DUP_ENTRY") {
            skipped++;
          } else {
            throw err;
          }
        }
      }

      res.status(201).json({
        success: true,
        message: `สร้างสำเร็จ ${created} รายการ (ข้ามซ้ำ ${skipped} รายการ)`,
        created,
        skipped,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/assignments/evaluator
 * Evaluator: ดึงงานที่ต้องประเมิน (filter: period_id, status, dept_id)
 */
router.get(
  "/assignments/evaluator",
  auth("evaluator"),
  async (req, res, next) => {
    try {
      const evaluatorId = req.user.id;
      const { period_id, status, dept_id } = req.query;

      const q = db("assignments as a")
        .join("users as u", "a.evaluatee_id", "u.id")
        .join("evaluation_periods as p", "a.period_id", "p.id")
        .join("period_evaluators as pe", function () {
          this.on("pe.period_id", "a.period_id")
            .andOn("pe.user_id", db.raw("?", [evaluatorId]));
        })
        .leftJoin("departments as d", "a.dept_id", "d.id")
        .select(
          "a.id as assignment_id",
          "a.evaluatee_id",
          "u.name_th as evaluatee_name",
          "p.name_th as period",
          "p.id as period_id",
          "d.name_th as department",
          "a.status",
          "a.created_at",
          db.raw(
            `(SELECT COUNT(*) FROM attachments att
              WHERE att.evaluatee_id = a.evaluatee_id
                AND att.period_id = a.period_id
                AND att.status = 'approved') as approved_files`
          )
        )
        .where("a.evaluator_id", evaluatorId)
        .orderBy("a.created_at", "desc");

      if (period_id) q.where("a.period_id", period_id);
      if (status) q.where("a.status", status);
      if (dept_id) q.where("a.dept_id", dept_id);

      res.json(await q);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/assignments/evaluator/all-evaluatees
 * Evaluator: ดึง evaluatee ทุกคนในระบบ พร้อมสถานะ assignment (ถ้ามี)
 */
router.get(
  "/assignments/evaluator/all-evaluatees",
  auth("evaluator"),
  async (req, res, next) => {
    try {
      const evaluatorId = req.user.id;

      const rows = await db("users as u")
        .leftJoin("departments as d", "u.department_id", "d.id")
        .leftJoin(
          db("assignments as a")
            .select(
              "a.id as assignment_id",
              "a.evaluatee_id",
              "a.evaluator_id",
              "a.period_id",
              "a.status",
              "a.created_at as assignment_created_at"
            )
            .where("a.evaluator_id", evaluatorId)
            .as("a"),
          "a.evaluatee_id",
          "u.id"
        )
        .leftJoin("evaluation_periods as p", "a.period_id", "p.id")
        .select(
          "u.id as user_id",
          "u.name_th as evaluatee_name",
          "u.email",
          "d.name_th as department",
          "d.id as dept_id",
          "a.assignment_id",
          "a.status as assignment_status",
          "p.name_th as period",
          "p.id as period_id",
          "a.assignment_created_at"
        )
        .where("u.role", "evaluatee")
        .where("u.status", "active")
        .orderBy("u.name_th", "asc");

      res.json(rows);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/assignments/evaluatee/all-evaluators
 * Evaluatee: ดึง evaluator ทุกคนในระบบ พร้อมสถานะ assignment (ถ้ามี)
 */
router.get(
  "/assignments/evaluatee/all-evaluators",
  auth("evaluatee"),
  async (req, res, next) => {
    try {
      const evaluateeId = req.user.id;

      const rows = await db("users as u")
        .leftJoin("departments as d", "u.department_id", "d.id")
        .leftJoin(
          db("assignments as a")
            .select(
              "a.id as assignment_id",
              "a.evaluator_id",
              "a.evaluatee_id",
              "a.period_id",
              "a.status",
              "a.created_at as assignment_created_at"
            )
            .where("a.evaluatee_id", evaluateeId)
            .as("a"),
          "a.evaluator_id",
          "u.id"
        )
        .leftJoin("evaluation_periods as p", "a.period_id", "p.id")
        .select(
          "u.id as user_id",
          "u.name_th as evaluator_name",
          "u.email",
          "d.name_th as department",
          "d.id as dept_id",
          "a.assignment_id",
          "a.status as assignment_status",
          "p.name_th as period",
          "p.id as period_id",
          "a.assignment_created_at"
        )
        .where("u.role", "evaluator")
        .where("u.status", "active")
        .orderBy("u.name_th", "asc");

      res.json(rows);
    } catch (err) {
      next(err);
    }
  }
);


/**
 * GET /api/assignments/evaluatee
 * Evaluatee: ดึงรอบการประเมินที่ถูกประเมิน
 */
router.get(
  "/assignments/evaluatee",
  auth("evaluatee"),
  async (req, res, next) => {
    try {
      const evaluateeId = req.user.id;

      const rows = await db("assignments as a")
        .join("users as u", "a.evaluator_id", "u.id")
        .join("evaluation_periods as p", "a.period_id", "p.id")
        .select(
          "a.id as assignment_id",
          "u.name_th as evaluator_name",
          "p.name_th as period",
          "a.status",
          "a.created_at"
        )
        .where("a.evaluatee_id", evaluateeId);

      res.json(rows);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/assignments/:id
 * Evaluator/Evaluatee: ดึงรายละเอียด assignment
 */
router.get(
  "/assignments/:id",
  auth(),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const q = db("assignments as a")
        .join("users as evaluator", "a.evaluator_id", "evaluator.id")
        .join("users as evaluatee", "a.evaluatee_id", "evaluatee.id")
        .join("evaluation_periods as p", "a.period_id", "p.id")
        .select(
          "a.id as assignment_id",
          "a.evaluatee_id",
          "a.period_id",
          "evaluator.name_th as evaluator_name",
          "evaluatee.name_th as evaluatee_name",
          "p.name_th as period",
          "a.status",
          "a.created_at"
        )
        .where("a.id", id);

      // Admin เข้าได้ทุก assignment
      if (userRole !== "admin") {
        q.where(function () {
          this.where("a.evaluator_id", userId).orWhere("a.evaluatee_id", userId);
        });
      }

      const row = await q.first();

      if (!row) {
        return res.status(404).json({ message: "ไม่พบงานประเมิน" });
      }

      res.json(row);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/assignments/:id/indicators
 * ดึง indicators ตาม topic ของรอบประเมินที่ assignment นั้นอยู่
 */
router.get(
  "/assignments/:id/indicators",
  auth(),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      // ดึง assignment พร้อม period
      const assignment = await db("assignments as a")
        .join("evaluation_periods as ep", "a.period_id", "ep.id")
        .where("a.id", id)
        .select("a.id", "a.period_id", "ep.name_th as period_name")
        .first();

      if (!assignment) {
        return res.status(404).json({ message: "ไม่พบ assignment" });
      }

      // หา topic ที่ตรงกับชื่อ period (period.name_th == topic.title_th)
      const topic = await db("evaluation_topics")
        .where("title_th", assignment.period_name)
        .select("id", "code", "title_th")
        .first();

      // สร้าง query ดึง indicators พร้อม topic info
      const q = db("indicators as i")
        .join("evaluation_topics as t", "i.topic_id", "t.id")
        .select(
          "i.id",
          "i.name_th",
          "i.code",
          "i.max_score",
          "i.min_score",
          "i.type",
          "i.topic_id",
          "t.code as topic_code",
          "t.title_th as topic_title"
        )
        .where("i.active", 1)
        .orderBy(["i.topic_id", "i.id"]);

      // ถ้า period มี topic ที่ตรงกัน → กรองเฉพาะ topic นั้น
      if (topic) {
        q.where("i.topic_id", topic.id);
      }
      // ถ้าไม่พบ topic ที่ตรงกัน → ดึงทั้งหมด (fallback)

      const indicators = await q;
      res.json(indicators);
    } catch (err) {
      next(err);
    }
  }
);


/**
 * PUT /api/assignments/:id
 */
router.put(
  "/assignments/:id",
  auth("admin"),
  async (req, res, next) => {
    try {
      const { evaluator_id, evaluatee_id, period_id, status, dept_id } = req.body;
      const updates = {};
      if (evaluator_id !== undefined) updates.evaluator_id = evaluator_id;
      if (evaluatee_id !== undefined) updates.evaluatee_id = evaluatee_id;
      if (period_id !== undefined) updates.period_id = period_id;
      if (status !== undefined) updates.status = status;
      if (dept_id !== undefined) updates.dept_id = dept_id;

      if (!Object.keys(updates).length) {
        return res.status(400).json({ message: "ไม่มีข้อมูลที่จะอัปเดต" });
      }

      const count = await db("assignments").where("id", req.params.id).update(updates);
      if (!count) return res.status(404).json({ message: "ไม่พบ assignment" });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/assignments/:id
 */
router.delete(
  "/assignments/:id",
  auth("admin"),
  async (req, res, next) => {
    try {
      const count = await db("assignments").where("id", req.params.id).del();
      if (!count) return res.status(404).json({ message: "ไม่พบ assignment" });
      res.json({ success: true });
    } catch (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({ message: "ไม่สามารถลบได้ มีผลการประเมินที่อ้างอิงอยู่" });
      }
      next(err);
    }
  }
);

module.exports = router;
