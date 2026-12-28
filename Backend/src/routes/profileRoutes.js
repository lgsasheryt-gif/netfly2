const express = require("express");
const ctrl    = require("../controllers/profileController");
const { protect } = require("../middlewares/authGuard");

const router = express.Router();

router.use(protect);  // all profile routes require auth

router.get("/",         ctrl.getAll);
router.post("/",        ctrl.create);
router.put("/:id",      ctrl.update);
router.delete("/:id",   ctrl.remove);
router.post("/:id/pin", ctrl.verifyPin);

module.exports = router;
