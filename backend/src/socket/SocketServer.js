import authSocket from "./auth.middleware.js";

export default function SocketServer(io){
    //auth middleware
    io.use(authSocket)

    io.on("connection", (socket) =>{
        console.log(`socket connected with ID: ${socket.id}`);
        // disconnect
        socket.on("disconnect", ()=>{
            console.log(`socket disconnected with ID: ${socket.id}`);
        })

        // join self room
        const userId = String(socket.user.id)
        socket.join(userId)
        
    })

}