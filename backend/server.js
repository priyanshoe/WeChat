import app from "./src/app.js";
import { connectMongo } from "./src/database/db.js";

// start server
const PORT = process.env.PORT || 5000;
app.listen(PORT,()=>{
    console.log("weChat server is running on port "+PORT);
})

// connect database
connectMongo()

// health route
app.get(["/","/health"],(req,res)=>{
    return res.status(200).json({success:true, message:"weChat server is running"})
})