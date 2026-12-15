export default function initializeSocket(io){
    io.on("connection", (socket) => {
        console.log(`socket connected with id ${socket.id}`);
        
        socket.on("disconnect", () => {
            console.log(`socket disconnected with id ${socket.id}`);
        })

        socket.on("join",(userId)=>{
            console.log(`${userId} joined the room`);
        })
        
    })
}