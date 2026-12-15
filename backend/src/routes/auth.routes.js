import express from "express"
import { signUp, signIn, authMe, signOut } from "../controller/auth.controller.js"
import protect from "../middleware/auth.middleware.js"


const router = express.Router()
router.post("/signup", signUp)
router.post("/signin",signIn)
router.post("/signout",signOut)
router.get("/me",protect, authMe)

export default router