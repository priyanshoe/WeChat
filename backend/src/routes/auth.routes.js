import express from "express"
import { signUp, signIn, authMe } from "../controller/auth.controller.js"
import protect from "../middleware/auth.middleware.js"


const router = express.Router()
router.post("/signup", signUp)
router.post("/signin",signIn)
router.get("/me",protect, authMe)

export default router