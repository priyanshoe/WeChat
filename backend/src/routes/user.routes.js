import { getAllUsers,getUserById } from "../controller/user.controller.js";
import express from "express";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect)
router.get("/",getAllUsers)
router.get("/:id",getUserById)

export default router;