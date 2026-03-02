const router = require("express").Router();
const auth = require("../middlewares/auth");
const ctrl = require("../controllers/evidence-types.controller");

// GET /api/evidence-types
router.get("/evidence-types", auth(), ctrl.getAll);

module.exports = router;
