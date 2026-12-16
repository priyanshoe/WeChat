import { newMessage } from "../controller/message.controller.js";
import authSocket from "./authSocket.js";

export default function initializeSocket(io){

    io.use(authSocket)

    io.on("connection", (socket) => {
        console.log(`socket connected with id ${socket.id}`);
        // automatic join in self room
        const userId = String(socket.user.id)
        socket.join(userId)
        
        socket.on("disconnect", () => {
            console.log(`socket disconnected with id ${socket.id}`);
        })
        
        socket.on("send-message",async (receiverId, text, callback) => {
            const senderId = socket.user.id;
            const data = await newMessage(senderId, receiverId, text);
            callback(data)
            // socket.to(receiverId).emit("receive-message",{data})
            console.log(data);
            
            return data;
        })
        
    })
}