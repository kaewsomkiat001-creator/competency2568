const router = require("express").Router();
const auth = require("../middlewares/auth");
const db = require("../db/knex");

/**
 * GET /api/departments
 */
router.get("/departments", auth(), async (req, res, next) => {
  try {
    const rows = await db("departments").select("id", "code", "name_th").orderBy("id");
    res.json({ success: true, items: rows });
  } catch (err) { next(err); }
});

/**
 * GET /api/org-groups
 */
router.get("/org-groups", auth(), async (req, res, next) => {
  try {
    const rows = await db("org_groups").select("id", "code", "name_th").orderBy("id");
    res.json({ success: true, items: rows });
  } catch (err) { next(err); }
});

/**
 * GET /api/indicators
 * ดึง indicators ทั้งหมด (พร้อม topic info)
 * query: ?topic_id=X  (optional)
 */
router.get("/indicators", auth(), async (req, res, next) => {
  try {
    const q = db("indicators as i")
      .join("evaluation_topics as t", "i.topic_id", "t.id")
      .select(
        "i.id",
        "i.code",
        "i.name_th",
        "i.description",
        "i.type",
        "i.weight",
        "i.min_score",
        "i.max_score",
        "i.active",
        "i.topic_id",
        "t.code as topic_code",
        "t.title_th as topic_title"
      )
      .where("i.active", 1)
      .orderBy(["t.id", "i.id"]);

    if (req.query.topic_id) {
      q.where("i.topic_id", req.query.topic_id);
    }

    // period_id → หา topic จากชื่อรอบ (period.name_th == topic.title_th)
    if (req.query.period_id) {
      const period = await db("evaluation_periods")
        .where("id", req.query.period_id)
        .select("name_th")
        .first();
      if (period) {
        const topic = await db("evaluation_topics")
          .where("title_th", period.name_th)
          .select("id")
          .first();
        if (topic) {
          q.where("i.topic_id", topic.id);
        }
      }
    }

    // evaluatee: แสดงเฉพาะ topic ที่ได้รับสิทธิ์ หรือ topic ที่ไม่ได้จำกัดสิทธิ์
    if (req.user && req.user.role === "evaluatee") {
      q.where(function () {
        this.whereIn("i.topic_id", function () {
          this.select("topic_id").from("topic_evaluatees").where("user_id", req.user.id);
        }).orWhereNotIn("i.topic_id", function () {
          this.select("topic_id").from("topic_evaluatees").groupBy("topic_id");
        });
      });
    }

    const rows = await q;
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/topics
 * ดึง evaluation_topics ทั้งหมด
 */
router.get("/topics", auth(), async (req, res, next) => {
  try {
    const q = db("evaluation_topics")
      .select("id", "code", "title_th", "description", "weight", "active")
      .orderBy("id");

    // evaluatee: แสดงเฉพาะ topic ที่ได้รับสิทธิ์ หรือ topic ที่ไม่ได้จำกัดสิทธิ์
    if (req.user && req.user.role === "evaluatee") {
      q.where(function () {
        this.whereIn("id", function () {
          this.select("topic_id").from("topic_evaluatees").where("user_id", req.user.id);
        }).orWhereNotIn("id", function () {
          this.select("topic_id").from("topic_evaluatees").groupBy("topic_id");
        });
      });
    }

    const rows = await q;
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/indicators
 * สร้าง indicator ใหม่
 */
router.post("/indicators", auth(), async (req, res, next) => {
  try {
    const {
      topic_id,
      code,
      name_th,
      description,
      weight,
      min_score,
      max_score
    } = req.body;

    if (
      Number.isNaN(Number(topic_id)) ||
      !name_th ||
      Number.isNaN(Number(max_score))
    ) {
      return res.status(400).json({
        success: false,
        message: "ข้อมูลไม่ครบ",
      });
    }

    // Auto-generate code if not provided
    let finalCode = code;
    if (!finalCode) {
      const topic = await db("evaluation_topics")
        .select("code")
        .where("id", Number(topic_id))
        .first();
      const topicCode = topic ? topic.code : `T${topic_id}`;
      const countResult = await db("indicators")
        .where("topic_id", Number(topic_id))
        .count("id as cnt")
        .first();
      const nextNum = (countResult ? Number(countResult.cnt) : 0) + 1;
      finalCode = `${topicCode}-${String(nextNum).padStart(2, "0")}`;
    }

    const [id] = await db("indicators").insert({
      topic_id: Number(topic_id),
      code: finalCode,
      name_th,
      description: description || null,
      type: req.body.type || 'score_1_4',
      weight: Number(weight) || 1,
      min_score: Number(min_score) || 0,
      max_score: Number(max_score),
      active: 1,
    });

    res.status(201).json({ success: true, id, code: finalCode });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/indicators/:id
 */
router.put("/indicators/:id", auth("admin"), async (req, res, next) => {
  try {
    const { code, name_th, description, type, weight, min_score, max_score, topic_id } = req.body;
    const updates = {};
    if (code !== undefined) updates.code = code;
    if (name_th !== undefined) updates.name_th = name_th;
    if (description !== undefined) updates.description = description;
    if (type !== undefined) updates.type = type;
    if (weight !== undefined) updates.weight = Number(weight);
    if (min_score !== undefined) updates.min_score = Number(min_score);
    if (max_score !== undefined) updates.max_score = Number(max_score);
    if (topic_id !== undefined) updates.topic_id = Number(topic_id);

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "ไม่มีข้อมูลที่จะอัปเดต" });
    }

    await db("indicators").where("id", req.params.id).update(updates);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/indicators/:id (soft-delete)
 */
router.delete("/indicators/:id", auth("admin"), async (req, res, next) => {
  try {
    await db("indicators").where("id", req.params.id).update({ active: 0 });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/topics/:id
 */
router.put("/topics/:id", auth("admin"), async (req, res, next) => {
  try {
    const { title_th, description, weight, active } = req.body;
    const updates = {};
    if (title_th !== undefined) updates.title_th = title_th;
    if (description !== undefined) updates.description = description;
    if (weight !== undefined) updates.weight = Number(weight);
    if (active !== undefined) updates.active = active ? 1 : 0;

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "ไม่มีข้อมูลที่จะอัปเดต" });
    }

    await db("evaluation_topics").where("id", req.params.id).update(updates);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/topics/:id
 */
router.delete("/topics/:id", auth("admin"), async (req, res, next) => {
  try {
    const count = await db("evaluation_topics").where("id", req.params.id).del();
    if (!count) return res.status(404).json({ success: false, message: "ไม่พบหัวข้อ" });
    res.json({ success: true });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({ success: false, message: "ไม่สามารถลบได้ มีตัวชี้วัดอ้างอิงอยู่" });
    }
    next(err);
  }
});

/**
 * POST /api/topics
 */
router.post("/topics", auth("admin"), async (req, res, next) => {
  try {
    const { code, title_th, description, weight } = req.body;
    if (!code || !title_th) {
      return res.status(400).json({ success: false, message: "ข้อมูลไม่ครบ" });
    }
    const [id] = await db("evaluation_topics").insert({
      code, title_th, description: description || null, weight: Number(weight) || 0, active: 1,
    });
    res.status(201).json({ success: true, id });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/evidence-types
 * ดึงชนิดหลักฐานทั้งหมด
 */
router.get("/evidence-types", auth(), async (req, res, next) => {
  try {
    const rows = await db("evidence_types").select("*").orderBy("id");
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/indicators/:id/evidence-types
 * ดึง evidence types ที่ผูกกับ indicator
 */
router.get("/indicators/:id/evidence-types", auth(), async (req, res, next) => {
  try {
    const rows = await db("indicator_evidence as ie")
      .join("evidence_types as et", "ie.evidence_type_id", "et.id")
      .select("et.*")
      .where("ie.indicator_id", req.params.id);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/indicators/:id/evidence-types
 * อัปเดต evidence types ที่ผูกกับ indicator
 * Body: { evidence_type_ids: [1, 2, 3] }
 */
router.put("/indicators/:id/evidence-types", auth("admin"), async (req, res, next) => {
  try {
    const { evidence_type_ids } = req.body;
    if (!Array.isArray(evidence_type_ids)) {
      return res.status(400).json({ success: false, message: "evidence_type_ids ต้องเป็น array" });
    }
    await db("indicator_evidence").where("indicator_id", req.params.id).del();
    if (evidence_type_ids.length) {
      await db("indicator_evidence").insert(
        evidence_type_ids.map(etId => ({ indicator_id: Number(req.params.id), evidence_type_id: etId }))
      );
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/evaluatees
 * ดึงรายชื่อผู้ถูกประเมินทั้งหมด
 */
router.get("/evaluatees", auth("admin"), async (req, res, next) => {
  try {
    const rows = await db("users")
      .select("id", "name_th", "email", "department_id")
      .where("role", "evaluatee")
      .where("status", "active")
      .orderBy("name_th");
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/topics/:id/evaluatees
 * ดึงรายชื่อ evaluatee ที่ผูกกับหัวข้อ
 */
router.get("/topics/:id/evaluatees", auth("admin"), async (req, res, next) => {
  try {
    const rows = await db("topic_evaluatees as te")
      .join("users as u", "te.user_id", "u.id")
      .select("u.id", "u.name_th", "u.email")
      .where("te.topic_id", req.params.id)
      .orderBy("u.name_th");
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/topics/:id/evaluatees
 * อัปเดตรายชื่อ evaluatee ที่ผูกกับหัวข้อ
 * Body: { user_ids: [4, 5, 6] }  — ส่ง [] = ทุกคนเข้าถึงได้
 */
router.put("/topics/:id/evaluatees", auth("admin"), async (req, res, next) => {
  try {
    const { user_ids } = req.body;
    if (!Array.isArray(user_ids)) {
      return res.status(400).json({ success: false, message: "user_ids ต้องเป็น array" });
    }
    await db("topic_evaluatees").where("topic_id", req.params.id).del();
    if (user_ids.length) {
      await db("topic_evaluatees").insert(
        user_ids.map(uid => ({ topic_id: Number(req.params.id), user_id: Number(uid) }))
      );
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

