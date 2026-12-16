import JWT from 'jsonwebtoken'

export default async function authSocket(socket,next){
    try {
        const token = socket.handshake.headers.cookie || ""
        if(!token) return next(new Error("Unauthorised, login again"))
        const verified = JWT.verify(token, process.env.JWT_SECRET)
        socket.user = verified;
        next();
    } catch (error) {
        console.log(error);
        next(new Error("Invalid or expired token"))
    }
}