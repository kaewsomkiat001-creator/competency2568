const router = require("express").Router();
const auth = require("../middlewares/auth");
const db = require("../db/knex");

/**
 * POST /api/periods
 * สร้างรอบการประเมินใหม่
 */
router.post("/periods", auth(), async (req, res, next) => {
  try {
    const { name, start_date, end_date } = req.body;

    // ตรวจข้อมูล
    if (!name || !start_date || !end_date) {
      return res.status(400).json({
        success: false,
        message: "ข้อมูลไม่ครบ",
      });
    }

    // คำนวณปี พ.ศ.
    const year = new Date(start_date).getFullYear() + 543;

    // 🔑 FIX: ทำ code ไม่ให้ซ้ำ (แก้ Duplicate entry)
    const code = `PERIOD-${year}-${Date.now()}`;

    // insert ลงฐานข้อมูล
    const [id] = await db("evaluation_periods").insert({
      code: code,
      name_th: name,
      buddhist_year: year,
      start_date: start_date,
      end_date: end_date,
      is_active: 1,
    });

    return res.status(201).json({
      success: true,
      id: id,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/periods
 * ดึงรอบการประเมินทั้งหมด
 * สำหรับ evaluator: แสดงเฉพาะรอบที่มี assignment จริงสำหรับ evaluator นั้นๆ
 */
router.get("/periods", auth(), async (req, res, next) => {
  try {
    const q = db("evaluation_periods as ep")
      .select(
        "ep.id",
        "ep.code",
        "ep.name_th",
        "ep.buddhist_year",
        "ep.start_date",
        "ep.end_date",
        "ep.is_active",
        "ep.created_at"
      )
      .orderBy("ep.id", "desc");

    // evaluator: แสดงเฉพาะรอบที่มี assignment จริงสำหรับ evaluator นี้
    if (req.user.role === "evaluator") {
      q.whereIn("ep.id", function () {
        this.select("period_id")
          .from("assignments")
          .where("evaluator_id", req.user.id);
      });
    }

    const rows = await q;
    return res.json({
      success: true,
      items: rows,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/periods/active
 * ดึงรอบการประเมินที่ active
 */
router.get("/periods/active", auth(), async (req, res, next) => {
  try {
    const row = await db("evaluation_periods")
      .where({ is_active: 1 })
      .orderBy("id", "desc")
      .first();

    return res.json({
      success: true,
      item: row || null,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/periods/:id
 * อัปเดตรอบการประเมิน
 */
router.put("/periods/:id", auth("admin"), async (req, res, next) => {
  try {
    const { name, start_date, end_date, is_active } = req.body;
    const updates = {};
    if (name !== undefined) updates.name_th = name;
    if (start_date !== undefined) updates.start_date = start_date;
    if (end_date !== undefined) updates.end_date = end_date;
    if (is_active !== undefined) updates.is_active = is_active ? 1 : 0;
    if (start_date) updates.buddhist_year = new Date(start_date).getFullYear() + 543;

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "ไม่มีข้อมูลที่จะอัปเดต" });
    }

    await db("evaluation_periods").where("id", req.params.id).update(updates);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/periods/:id
 * ลบรอบการประเมิน
 */
router.delete("/periods/:id", auth("admin"), async (req, res, next) => {
  try {
    const count = await db("evaluation_periods").where("id", req.params.id).del();
    if (!count) return res.status(404).json({ success: false, message: "ไม่พบรอบนี้" });
    res.json({ success: true });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({ success: false, message: "ไม่สามารถลบได้ มีข้อมูลที่อ้างอิงอยู่" });
    }
    next(err);
  }
});

/**
 * PATCH /api/periods/:id/toggle
 * สลับสถานะ active/inactive
 */
router.patch("/periods/:id/toggle", auth("admin"), async (req, res, next) => {
  try {
    const row = await db("evaluation_periods").where("id", req.params.id).first();
    if (!row) return res.status(404).json({ success: false, message: "ไม่พบรอบนี้" });
    await db("evaluation_periods").where("id", req.params.id).update({ is_active: row.is_active ? 0 : 1 });
    res.json({ success: true, is_active: !row.is_active });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/periods/:id/evaluators
 * ดึงกรรมการที่ผูกกับรอบประเมิน
 */
router.get("/periods/:id/evaluators", auth(), async (req, res, next) => {
  try {
    const rows = await db("period_evaluators as pe")
      .join("users as u", "pe.user_id", "u.id")
      .select("u.id", "u.name_th", "u.email")
      .where("pe.period_id", req.params.id)
      .orderBy("u.name_th");
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/periods/:id/evaluators
 * อัปเดตกรรมการที่ผูกกับรอบประเมิน
 * Body: { user_ids: [1, 2, 3] }
 */
router.put("/periods/:id/evaluators", auth("admin"), async (req, res, next) => {
  try {
    const { user_ids } = req.body;
    const periodId = Number(req.params.id);

    // ดึง evaluator เดิมก่อนลบ
    const oldEvaluators = await db("period_evaluators")
      .where("period_id", periodId)
      .pluck("user_id");

    await db("period_evaluators").where("period_id", periodId).del();
    if (Array.isArray(user_ids) && user_ids.length) {
      await db("period_evaluators").insert(
        user_ids.map(uid => ({ period_id: periodId, user_id: Number(uid) }))
      );
    }

    const newIds = (user_ids || []).map(Number);

    // === ลบ assignments (draft) ของ evaluator ที่ถูกถอดออก ===
    const removedEvaluators = oldEvaluators.filter(id => !newIds.includes(id));
    if (removedEvaluators.length) {
      const deleted = await db("assignments")
        .where("period_id", periodId)
        .where("status", "draft")
        .whereIn("evaluator_id", removedEvaluators)
        .del();
      console.log(`[PERIOD ${periodId}] Deleted ${deleted} draft assignments for removed evaluators`);
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/periods/:id/assignments
 * ดึง assignments ทั้งหมดในรอบนั้น (จัดกลุ่มตาม evaluator)
 */
router.get("/periods/:id/assignments", auth("admin"), async (req, res, next) => {
  try {
    const periodId = Number(req.params.id);
    const rows = await db("assignments")
      .where("period_id", periodId)
      .select("evaluator_id", "evaluatee_id", "status");
    res.json({ success: true, items: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/periods/:id/assignments
 * Admin: กำหนดผู้ถูกประเมินให้กรรมการแต่ละคน
 * Body: { assignments: [{ evaluator_id, evaluatee_ids: [1,2,3] }] }
 */
router.put("/periods/:id/assignments", auth("admin"), async (req, res, next) => {
  try {
    const periodId = Number(req.params.id);
    const { assignments } = req.body; // [{ evaluator_id, evaluatee_ids }]

    if (!Array.isArray(assignments)) {
      return res.status(400).json({ success: false, message: "assignments ต้องเป็น array" });
    }

    let totalCreated = 0;
    let totalDeleted = 0;
    let totalSkipped = 0;

    for (const item of assignments) {
      const evaluatorId = Number(item.evaluator_id);
      const evaluateeIds = (item.evaluatee_ids || []).map(Number);

      // ดึง evaluatee_ids ที่มี assignment อยู่แล้ว (ทุกสถานะ)
      const existing = await db("assignments")
        .where({ period_id: periodId, evaluator_id: evaluatorId })
        .select("evaluatee_id", "status");

      const existingMap = {};
      for (const row of existing) { existingMap[row.evaluatee_id] = row.status; }

      // เพิ่มใหม่: evaluatee ที่เลือกแต่ยังไม่มี assignment
      for (const eeId of evaluateeIds) {
        if (!existingMap[eeId]) {
          // ดึง department_id ของ evaluatee
          const ee = await db("users").where("id", eeId).select("department_id").first();
          try {
            await db("assignments").insert({
              period_id: periodId,
              evaluator_id: evaluatorId,
              evaluatee_id: eeId,
              dept_id: ee?.department_id || null,
              status: "draft",
            });
            totalCreated++;
          } catch (e) {
            if (e.code === "ER_DUP_ENTRY") totalSkipped++;
            else throw e;
          }
        }
      }

      // ลบ: evaluatee ที่ไม่ได้เลือกแล้ว (เฉพาะ draft)
      const toRemove = existing
        .filter(e => e.status === "draft" && !evaluateeIds.includes(e.evaluatee_id));
      if (toRemove.length) {
        const deleted = await db("assignments")
          .where({ period_id: periodId, evaluator_id: evaluatorId, status: "draft" })
          .whereIn("evaluatee_id", toRemove.map(e => e.evaluatee_id))
          .del();
        totalDeleted += deleted;
      }
    }

    console.log(`[PERIOD ${periodId}] Assignments — created: ${totalCreated}, deleted: ${totalDeleted}, skipped: ${totalSkipped}`);
    res.json({ success: true, created: totalCreated, deleted: totalDeleted });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

