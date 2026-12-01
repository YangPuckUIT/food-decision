const router = require("express").Router();
const { random, list, detail } = require("../controllers/foodController");
const { create, update, remove } = require("../controllers/adminFoodController");
const requireAdmin = require("../middleware/requireAdmin");

router.get("/random", random);
router.get("/", list);
router.get("/:id", detail);

// Admin only: need the X-Admin-Key header (see middleware/requireAdmin.js)
router.post("/", requireAdmin, create);
router.put("/:id", requireAdmin, update);
router.delete("/:id", requireAdmin, remove);

module.exports = router;
