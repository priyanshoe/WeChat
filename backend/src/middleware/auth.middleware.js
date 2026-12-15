import JWT from "jsonwebtoken"

export default async function protect(req,res,next){
    try {
        const token = req.cookies.token;
        if(!token) return res.status(401).json({success:false, message:"not authorized, login again"})
        const verified = JWT.verify(token,process.env.JWT_SECRET);
        req.user = verified;
        next();
    } catch (error) {
        return res.status(401).json({ success:false, message:"Invalid or expired token"})
    }
}