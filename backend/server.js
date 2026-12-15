import {server, io} from "./src/app.js";
import { connectMongo } from "./src/database/db.js";
import initializeSocket from "./src/socket/connection.js";

// start server
const PORT = process.env.PORT || 5000;
server.listen(PORT,()=>{
    console.log("weChat server is running on port "+PORT);
})

// connect socket
initializeSocket(io)

// connect database
connectMongo()
