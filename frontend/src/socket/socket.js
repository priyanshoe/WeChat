import { io } from "socket.io-client";

const url = import.meta.env.VITE_API_URL
const cleanUrl = url.replace("/api", ""); 
console.log(cleanUrl);


const socket = io(cleanUrl, {
    autoConnect: false,
    withCredentials: true,
});

export default socket;