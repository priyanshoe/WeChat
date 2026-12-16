import authSocket from "./authSocket.js";

export default function initializeSocket(io){

    io.use(authSocket)

    io.on("connection", (socket) => {
        console.log(`socket connected with id ${socket.id}`);
        
        socket.on("disconnect", () => {
            console.log(`socket disconnected with id ${socket.id}`);
        })

        socket.on("join",()=>{
            const userId = socket.user.id
            socket.join(userId)
            console.log(`${userId} joined the room`);
        })
        
    })
}