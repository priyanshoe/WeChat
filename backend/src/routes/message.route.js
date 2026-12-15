import express from "express"
import protect from "../middleware/auth.middleware.js";
import { create,getUserMessages } from "../controller/message.controller.js";

const router = express.Router();

router.use(protect)
router.get("/:id",getUserMessages)
router.post("/", create)

export default router;