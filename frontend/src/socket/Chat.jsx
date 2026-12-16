
import { useEffect } from "react";
import socket from "./Socket";

export default function Chat({ setMessages, setUsers }) {

    useEffect(() => {

        const handleConnect = () => {
            console.log(`socket connected with id ${socket.id}`);
        };

        const handleDisconnect = () => {
            console.log("socket disconnected");
        };

        const handleConnectError = (error) => {
            console.log("Socket connection error:", error);
        };

        const handleReceiveMessage = (data) => {
            console.log("Message received:", data);
            setMessages((prev) => [...prev, data.data]);
        };

        const handleStatus = (userId, isOnline) => {
            console.log(userId,isOnline);
            
            setUsers(prev =>
                prev.map(user =>
                    user._id === userId ?
                    {
                        ...user,
                        profile:{
                            ...user.profile,
                            isOnline: isOnline
                        }
                    } 
                    : user
                )
            )
        }

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.on("receive-message", handleReceiveMessage);
        socket.on("user-status", handleStatus);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("receive-message", handleReceiveMessage);
            socket.off("user-status", handleStatus);
        };

    }, [setMessages]);

    return null;
}
