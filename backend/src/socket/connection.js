import { newMessage } from "../controller/message.controller.js";
import UserProfile from "../models/UserProfile.js";
import authSocket from "./authSocket.js";

export default function initializeSocket(io){

    io.use(authSocket)

    io.on("connection", async (socket) => {
        console.log(`socket connected with id ${socket.id}`);
        // automatic join in self room
        const userId = String(socket.user.id)
        socket.join(userId)
        await UserProfile.findOneAndUpdate(
            {user:userId},
            { isOnline: true}
        )
        
        io.emit("user-status",userId, true)
        
        socket.on("disconnect",async () => {
            console.log(`socket disconnected with id ${socket.id}`);
            await UserProfile.findOneAndUpdate(
            {user:userId},
            { isOnline: false})
        io.emit("user-status",userId, false)
        })
        
        socket.on("send-message",async (receiverId, text, callback) => {
            const senderId = socket.user.id;
            const data = await newMessage(senderId, receiverId, text);
            callback(data)
            socket.to(receiverId).emit("receive-message",data)
        })
        
    })
}