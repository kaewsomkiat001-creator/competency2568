// routes/attachments.js
const express = require("express");
const router = express.Router();
const fs = require("fs");
const db = require("../db/knex");
const asgRepo = require("../repositories/assignments");
const authz = require("../middlewares/auth");
const upload = require("../middlewares/upload");

/* ======================================================
   GET /api/periods/active
   ====================================================== */
router.get(
  "/periods/active",
  authz("evaluatee", "evaluator", "admin"),
  async (req, res, next) => {
    try {
      const rows = await db("evaluation_periods")
        .where({ is_active: 1 })
        .orderBy("id", "desc");

      res.json(
        rows.map((r) => ({
          id: r.id,
          code: r.code,
          name_th: r.name_th,
        }))
      );
    } catch (err) {
      next(err);
    }
  }
);

/* GET /api/indicators — ย้ายไปอยู่ใน indicators.routes.js แล้ว */

/* ======================================================
   GET /api/indicators/:id/evidence-types
   ====================================================== */
router.get(
  "/indicators/:id/evidence-types",
  authz("evaluatee", "evaluator", "admin"),
  async (req, res, next) => {
    try {
      const id = req.params.id;

      const rows = await db("indicator_evidence as ie")
        .join("evidence_types as et", "et.id", "ie.evidence_type_id")
        .where("ie.indicator_id", id)
        .select("et.id", "et.name_th");

      const mapped = rows.map((r) => ({
        id: r.id,
        name_th: r.name_th,
        mime_list: [
          "application/pdf",
          "image/png",
          "image/jpeg",
          "image/webp",
        ],
        max_mb: 10,
      }));

      res.json(mapped);
    } catch (err) {
      next(err);
    }
  }
);

/* ======================================================
   POST /api/attachments  (STEP 5)
   ====================================================== */
router.post(
  "/attachments",
  authz("evaluatee", "evaluator", "admin"),
  upload.single("file"),
  async (req, res) => {
    try {
      const {
        period_id,
        indicator_id,
        evidence_type_id,
        evaluatee_id: bodyEvaluatee,
      } = req.body;

      if (!period_id || !indicator_id || !evidence_type_id || !req.file) {
        return res
          .status(422)
          .json({ message: "Missing required fields" });
      }

      // 1) period ต้อง active
      const per = await db("evaluation_periods")
        .where({ id: period_id, is_active: 1 })
        .first();
      if (!per)
        return res.status(404).json({ message: "Period not active" });

      // 2) indicator ต้อง active
      const ind = await db("indicators")
        .where({ id: indicator_id, active: 1 })
        .first();
      if (!ind)
        return res.status(404).json({ message: "Indicator not found" });

      // 3) indicator ↔ evidence type
      const allowed = await db("indicator_evidence")
        .where({ indicator_id, evidence_type_id })
        .first();
      if (!allowed)
        return res
          .status(409)
          .json({ message: "Evidence type not allowed for this indicator" });

      // 4) resolve evaluatee
      const { id: userId, role } = req.user;
      let evaluatee_id;

      if (role === "evaluatee") {
        // evaluatee อัปโหลดหลักฐานของตัวเองได้ในทุก period ที่ active
        evaluatee_id = userId;
      } else if (role === "evaluator") {
        evaluatee_id = Number(bodyEvaluatee);
        if (!evaluatee_id)
          return res
            .status(422)
            .json({ message: "evaluatee_id required for evaluator" });

        const ok = await asgRepo.hasPairInPeriod({
          period_id,
          evaluator_id: userId,
          evaluatee_id,
        });
        if (!ok)
          return res
            .status(403)
            .json({ message: "Not assigned to this evaluatee" });
      } else if (role === "admin") {
        // admin สามารถอัปโหลดแทน evaluatee คนใดก็ได้
        evaluatee_id = Number(bodyEvaluatee);
        if (!evaluatee_id) {
          // ถ้าไม่ระบุ evaluatee_id ให้ใช้ user id ของ admin เอง
          // (แต่ปกติ admin ควรระบุ evaluatee_id เสมอ)
          evaluatee_id = userId;
        }
      }

      // 5) insert attachment (status defaults to 'pending' for admin review)
      const [id] = await db("attachments").insert({
        period_id,
        evaluatee_id,
        indicator_id,
        evidence_type_id,
        file_name: req.file.originalname,
        mime_type: req.file.mimetype,
        size_bytes: req.file.size,
        storage_path: req.file.path,
        status: "pending",
      });

      res.status(201).json({
        id,
        message: "uploaded",
        meta: {
          period_id: Number(period_id),
          indicator_id: Number(indicator_id),
          evidence_type_id: Number(evidence_type_id),
          evaluatee_id,
        },
        file: {
          name: req.file.originalname,
          mime: req.file.mimetype,
          size_bytes: req.file.size,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: "Internal error",
        detail: err.message,
      });
    }
  }
);

/* ======================================================
   GET /api/attachments   (STEP 6 - list)
   Role-based visibility:
   - evaluatee: sees own uploads (all statuses)
   - evaluator: sees only 'approved' attachments
   - admin: sees all (can filter by status query param)
   ====================================================== */
router.get(
  "/attachments",
  authz("evaluatee", "evaluator", "admin"),
  async (req, res, next) => {
    try {
      const { period_id, indicator_id, evaluatee_id, status: qStatus } = req.query;
      const { role, id: userId } = req.user;

      let q = db("attachments as a")
        .join("indicators as i", "i.id", "a.indicator_id")
        .join("evidence_types as e", "e.id", "a.evidence_type_id")
        .leftJoin("users as u", "u.id", "a.evaluatee_id")
        .select(
          "a.id",
          "a.period_id",
          "a.evaluatee_id",
          "u.name_th as evaluatee_name",
          "i.name_th as indicator_name",
          "i.code as indicator_code",
          "e.name_th as evidence_type",
          "a.file_name",
          "a.mime_type",
          "a.size_bytes",
          "a.status",
          "a.admin_note",
          "a.reviewed_at",
          "a.created_at"
        )
        .orderBy("a.id", "desc");

      // Role-based filtering
      if (role === "evaluatee") {
        q.where("a.evaluatee_id", userId);
      } else if (role === "evaluator") {
        q.whereIn("a.status", ["approved", "pending"]);
        // scope: evaluator sees only files of evaluatees assigned to them
        q.whereIn("a.evaluatee_id", function () {
          this.select("evaluatee_id")
            .from("assignments")
            .where("evaluator_id", userId);
        });
      }
      // admin: no status restriction unless explicitly filtered

      if (period_id) q.where("a.period_id", period_id);
      if (indicator_id) q.where("a.indicator_id", indicator_id);
      if (evaluatee_id) q.where("a.evaluatee_id", evaluatee_id);
      if (qStatus && role === "admin") q.where("a.status", qStatus);

      res.json({ success: true, items: await q });
    } catch (err) {
      next(err);
    }
  }
);

/* ======================================================
   GET /api/attachments/:id/download  (STEP 6 - download)
   ====================================================== */
router.get(
  "/attachments/:id/download",
  authz("evaluatee", "evaluator", "admin"),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      const file = await db("attachments").where({ id }).first();
      if (!file)
        return res.status(404).json({ message: "File not found" });

      if (!fs.existsSync(file.storage_path))
        return res
          .status(404)
          .json({ message: "File missing on server" });

      res.download(file.storage_path, file.file_name);
    } catch (err) {
      next(err);
    }
  }
);

/* ======================================================
   PATCH /api/attachments/:id/approve  (Admin only)
   ====================================================== */
router.patch(
  "/attachments/:id/approve",
  authz("admin"),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      const file = await db("attachments").where({ id }).first();
      if (!file) return res.status(404).json({ message: "ไม่พบไฟล์" });

      await db("attachments").where({ id }).update({
        status: "approved",
        admin_note: req.body.note || null,
        reviewed_at: db.fn.now(),
        reviewed_by: req.user.id,
      });

      res.json({ success: true, message: "อนุมัติเรียบร้อย" });
    } catch (err) {
      next(err);
    }
  }
);

/* ======================================================
   PATCH /api/attachments/:id/reject  (Admin only)
   ====================================================== */
router.patch(
  "/attachments/:id/reject",
  authz("admin"),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { note } = req.body;

      const file = await db("attachments").where({ id }).first();
      if (!file) return res.status(404).json({ message: "ไม่พบไฟล์" });

      await db("attachments").where({ id }).update({
        status: "rejected",
        admin_note: note || null,
        reviewed_at: db.fn.now(),
        reviewed_by: req.user.id,
      });

      res.json({ success: true, message: "ปฏิเสธเรียบร้อย" });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
