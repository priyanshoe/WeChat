import { getAllUsers } from "../controller/user.controller.js";
import express from "express";

const router = express.Router();

router.get("/",getAllUsers)

export default router;