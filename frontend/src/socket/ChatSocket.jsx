import { useEffect } from "react";
import socket from "./socket";

export default function ChatSocket(){
    useEffect(()=>{
        socket.on("connect", handleConnection)
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.on("receive-message", handleReciveMessage)

        return () => {
            socket.off("connect", handleConnection)
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("receive-message", handleReciveMessage)
        }
    },[])


    const handleConnection = () => {
        console.log(`socket connected with ID: ${socket.id}`);
    }

    const handleDisconnect = () => {
        console.log("socket disconnected");
    };

    const handleConnectError = (error) => {
        console.log("Socket connection error:", error);
    };
    
    const handleReciveMessage = (data) => {
        console.log("Message recived:", data);
    };


    return null
}