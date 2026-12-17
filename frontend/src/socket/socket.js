import { io } from "socket.io-client";

const url = import.meta.env.VITE_API_URL
const cleanUrl = url.replace("/api", "");


const socket = io(cleanUrl, {
    autoConnect: false,
    withCredentials: true,
});

export default socket;