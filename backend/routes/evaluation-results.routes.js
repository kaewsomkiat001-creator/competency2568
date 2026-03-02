const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const db = require("../db/knex");
const { sendResultEmail } = require("../utils/mailer");

/**
 * GET /api/evaluation-results/evaluatee
 * Evaluatee: ดึงผลการประเมินที่ได้รับ (grouped by assignment)
 */
router.get(
  "/evaluation-results/evaluatee",
  auth("evaluatee"),
  async (req, res, next) => {
    try {
      const evaluateeId = req.user.id;

      // ดึง assignments ที่มี results
      const rows = await db("assignments as a")
        .join("users as evaluator", "a.evaluator_id", "evaluator.id")
        .join("evaluation_periods as p", "a.period_id", "p.id")
        .select(
          "a.id as assignment_id",
          "evaluator.name_th as evaluator_name",
          "p.name_th as period",
          "a.status",
          "a.created_at"
        )
        .where("a.evaluatee_id", evaluateeId);

      // สำหรับแต่ละ assignment ดึงจำนวน results
      const results = [];
      for (const row of rows) {
        const count = await db("evaluation_results")
          .where("evaluatee_id", evaluateeId)
          .where("period_id", (await db("assignments").where("id", row.assignment_id).first()).period_id)
          .count("id as cnt")
          .first();

        results.push({
          ...row,
          result_count: Number(count?.cnt || 0),
        });
      }

      res.json({ success: true, items: results });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/evaluation-results/assignment/:assignmentId
 * ดูผลการประเมินพร้อม indicator + topic details
 * ใช้ได้ทั้ง evaluator และ evaluatee
 */
router.get(
  "/evaluation-results/assignment/:assignmentId",
  auth(),
  async (req, res, next) => {
    try {
      const { assignmentId } = req.params;

      /* 1. หา assignment */
      const assignment = await db("assignments")
        .where("id", assignmentId)
        .first();

      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "ไม่พบ assignment",
        });
      }

      // ตรวจสิทธิ์: ต้องเป็น evaluator, evaluatee ของ assignment, หรือ admin
      const userId = req.user.id;
      const userRole = req.user.role;
      if (
        userRole !== "admin" &&
        userId !== assignment.evaluator_id &&
        userId !== assignment.evaluatee_id
      ) {
        return res.status(403).json({
          success: false,
          message: "ไม่มีสิทธิ์เข้าถึง",
        });
      }

      /* 2. ดึงผลการประเมินพร้อม indicator + topic */
      const rows = await db("evaluation_results as er")
        .join("indicators as i", "er.indicator_id", "i.id")
        .join("evaluation_topics as t", "er.topic_id", "t.id")
        .select(
          "er.id",
          "er.indicator_id",
          "er.score",
          "er.value_yes_no",
          "er.notes",
          "er.status",
          "er.created_at",
          "er.updated_at",
          "i.code as indicator_code",
          "i.name_th as indicator_name",
          "i.max_score",
          "i.type as indicator_type",
          "t.id as topic_id",
          "t.code as topic_code",
          "t.title_th as topic_title"
        )
        .where({
          "er.period_id": assignment.period_id,
          "er.evaluatee_id": assignment.evaluatee_id,
          "er.evaluator_id": assignment.evaluator_id,
        })
        .orderBy(["t.id", "i.id"]);

      /* 3. สร้าง scores object (backward compat) */
      const scores = {};
      rows.forEach((r) => {
        scores[r.indicator_id] = r.score;
      });

      res.json({
        success: true,
        scores,
        details: rows,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/evaluation-results
 * บันทึกผลการประเมิน
 * รองรับ 2 รูปแบบ:
 *  - legacy: { assignment_id, scores: { indicator_id: scoreValue } }
 *  - new:    { assignment_id, submit_status, items: [{ indicator_id, score, value_yes_no, notes }] }
 */
router.post(
  "/evaluation-results",
  auth("evaluator"),
  async (req, res, next) => {
    try {
      const { assignment_id, scores, items, submit_status } = req.body;
      const evaluatorId = req.user.id;
      const finalStatus = submit_status === "draft" ? "draft" : "submitted";

      if (!assignment_id || (!scores && !items)) {
        return res.status(400).json({
          success: false,
          message: "ข้อมูลไม่ครบ",
        });
      }

      const assignment = await db("assignments")
        .where("id", assignment_id)
        .where("evaluator_id", evaluatorId)
        .first();

      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "ไม่พบ assignment",
        });
      }

      // Normalize to array of { indicator_id, score, value_yes_no, notes }
      let entries = [];
      if (items && Array.isArray(items)) {
        entries = items;
      } else if (scores && typeof scores === "object") {
        entries = Object.entries(scores).map(([id, val]) => ({
          indicator_id: id,
          score: val,
        }));
      }

      // Insert/update each entry
      for (const entry of entries) {
        const indicatorId = entry.indicator_id;
        const indicator = await db("indicators")
          .where("id", indicatorId)
          .first();

        if (!indicator) continue;

        const existing = await db("evaluation_results")
          .where({
            period_id: assignment.period_id,
            evaluatee_id: assignment.evaluatee_id,
            evaluator_id: evaluatorId,
            indicator_id: indicatorId,
          })
          .first();

        const row = {
          score: entry.score ?? null,
          value_yes_no: entry.value_yes_no !== undefined ? entry.value_yes_no : null,
          notes: entry.notes || null,
          status: finalStatus,
        };

        if (existing) {
          await db("evaluation_results")
            .where("id", existing.id)
            .update(row);
        } else {
          await db("evaluation_results").insert({
            period_id: assignment.period_id,
            evaluatee_id: assignment.evaluatee_id,
            evaluator_id: evaluatorId,
            topic_id: indicator.topic_id,
            indicator_id: indicatorId,
            ...row,
          });
        }
      }

      // อัปเดตสถานะ assignment
      await db("assignments")
        .where("id", assignment_id)
        .update({ status: finalStatus });

      // ส่งอีเมลผลประเมินไปยัง evaluatee (เฉพาะกรณี submitted)
      if (finalStatus === "submitted") {
        // fire-and-forget — ไม่ block response
        (async () => {
          try {
            // ดึงข้อมูล evaluatee, evaluator, period
            const evaluatee = await db("users").where("id", assignment.evaluatee_id).first();
            const evaluator = await db("users").where("id", evaluatorId).first();
            const period = await db("evaluation_periods").where("id", assignment.period_id).first();

            // ดึงผลคะแนนพร้อม indicator details
            const results = await db("evaluation_results as er")
              .join("indicators as i", "er.indicator_id", "i.id")
              .join("evaluation_topics as t", "er.topic_id", "t.id")
              .select(
                "i.name_th as indicator_name",
                "i.type as indicator_type",
                "i.max_score",
                "t.title_th as topic_title",
                "er.score",
                "er.value_yes_no",
                "er.notes"
              )
              .where({
                "er.period_id": assignment.period_id,
                "er.evaluatee_id": assignment.evaluatee_id,
                "er.evaluator_id": evaluatorId,
              })
              .orderBy(["t.id", "i.id"]);

            await sendResultEmail(
              evaluatee.email,
              evaluatee.name_th,
              evaluator.name_th,
              period.name_th,
              results
            );
          } catch (emailErr) {
            console.error("❌ ส่งอีเมลผลประเมินไม่สำเร็จ:", emailErr.message);
          }
        })();
      }

      res.json({ success: true, message: finalStatus === "draft" ? "บันทึกแบบร่างเรียบร้อย" : "ยืนยันผลเรียบร้อย" });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/evaluation-results/evaluator/history
 * Evaluator: ดึงประวัติการส่ง/แก้ไขผลการประเมินของตัวเอง
 * query: ?period_id=X
 */
router.get(
  "/evaluation-results/evaluator/history",
  auth("evaluator"),
  async (req, res, next) => {
    try {
      const evaluatorId = req.user.id;
      const { period_id } = req.query;

      const q = db("evaluation_results as er")
        .join("users as u", "er.evaluatee_id", "u.id")
        .join("indicators as i", "er.indicator_id", "i.id")
        .join("evaluation_topics as t", "er.topic_id", "t.id")
        .join("evaluation_periods as p", "er.period_id", "p.id")
        .select(
          "er.id",
          "u.name_th as evaluatee_name",
          "p.name_th as period",
          "p.id as period_id",
          "t.title_th as topic_title",
          "i.code as indicator_code",
          "i.name_th as indicator_name",
          "i.type as indicator_type",
          "er.score",
          "er.value_yes_no",
          "er.notes",
          "er.status",
          "er.created_at",
          "er.updated_at"
        )
        .where("er.evaluator_id", evaluatorId)
        .orderBy("er.updated_at", "desc");

      if (period_id) q.where("er.period_id", period_id);

      const rows = await q;
      res.json({ success: true, items: rows });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/evaluation-results/summary
 * Admin: สรุปผลตามหัวข้อ/ตัวชี้วัด/บุคคล/แผนก
 */
router.get(
  "/evaluation-results/summary",
  auth("admin"),
  async (req, res, next) => {
    try {
      const { period_id } = req.query;

      const q = db("evaluation_results as er")
        .join("users as u", "er.evaluatee_id", "u.id")
        .join("indicators as i", "er.indicator_id", "i.id")
        .join("evaluation_topics as t", "er.topic_id", "t.id")
        .leftJoin("departments as d", "u.department_id", "d.id")
        .select(
          "u.id as evaluatee_id",
          "u.name_th as evaluatee_name",
          "d.name_th as department",
          "t.id as topic_id",
          "t.title_th as topic_title",
          "t.weight as topic_weight",
          "i.id as indicator_id",
          "i.code as indicator_code",
          "i.name_th as indicator_name",
          "i.max_score",
          "i.type as indicator_type",
          db.raw("AVG(er.score) as avg_score"),
          db.raw("COUNT(er.id) as eval_count")
        )
        .where("er.status", "submitted")
        .groupBy(
          "u.id", "u.name_th", "d.name_th",
          "t.id", "t.title_th", "t.weight",
          "i.id", "i.code", "i.name_th", "i.max_score", "i.type"
        )
        .orderBy(["u.name_th", "t.id", "i.id"]);

      if (period_id) q.where("er.period_id", period_id);

      const rows = await q;
      res.json({ success: true, items: rows });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/evaluation-results/normalized
 * Admin: คะแนน Normalized 60 ต่อ evaluatee
 * สูตร: (ค่าเฉลี่ยรวม / คะแนนเต็มรวม) × 60
 */
router.get(
  "/evaluation-results/normalized",
  auth("admin"),
  async (req, res, next) => {
    try {
      const { period_id } = req.query;

      const q = db("evaluation_results as er")
        .join("users as u", "er.evaluatee_id", "u.id")
        .join("indicators as i", "er.indicator_id", "i.id")
        .join("evaluation_topics as t", "er.topic_id", "t.id")
        .leftJoin("departments as d", "u.department_id", "d.id")
        .leftJoin("evaluation_periods as p", "er.period_id", "p.id")
        .select(
          "u.id as evaluatee_id",
          "u.name_th as evaluatee_name",
          "d.name_th as department",
          "p.name_th as period_name",
          db.raw("SUM(er.score) as total_score"),
          db.raw("SUM(i.max_score) as total_max"),
          db.raw("COUNT(DISTINCT er.indicator_id) as indicator_count"),
          db.raw("ROUND((SUM(er.score) / SUM(i.max_score)) * 60, 2) as normalized_60")
        )
        .where("er.status", "submitted")
        .groupBy("u.id", "u.name_th", "d.name_th", "p.name_th")
        .orderBy("normalized_60", "desc");

      if (period_id) q.where("er.period_id", period_id);

      const rows = await q;
      res.json({ success: true, items: rows });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
