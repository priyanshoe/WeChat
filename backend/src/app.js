import { configDotenv } from "dotenv";
import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import authRoutes from "./routes/auth.routes.js"
import userRoutes from "./routes/user.routes.js"
import messageRoutes from "./routes/message.route.js"
import { Server } from "socket.io";
import http from 'http'

// create server
const app = express();

// util middelwares
configDotenv()
app.use(express.json())
app.use(cookieParser())

// cors config
app.use(cors({
  origin: [
    "http://localhost:3000", // frontend URL
    process.env.ACCESS_URL
  ],
  credentials: true                // 👈 allow cookies
}));

const server = http.createServer(app)
const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
    }
});


// health route
app.get(["/","/health"],(req,res)=>{
    return res.status(200).json({success:true, message:"weChat server is running"})
})

// auth route
app.use("/api/auth",authRoutes)

// user routes
app.use("/api/user",userRoutes)

// message routes
app.use("/api/message", messageRoutes)


export {server, io };