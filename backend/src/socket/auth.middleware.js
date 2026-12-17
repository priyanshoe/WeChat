import JWT from 'jsonwebtoken'
import {parseCookie} from 'cookie'

export default async function authSocket(socket,next){
    try {
        const cookies = parseCookie(socket.handshake.headers.cookie || "")
        const token = cookies.token;
        if(!token) return next(new Error("Unauthorised, login again"))
        const verified = JWT.verify(token, process.env.JWT_SECRET)
        socket.user = verified;
        next();
    } catch (error) {
        console.log(error);
        next(new Error("Invalid or expired token"))
    }
}