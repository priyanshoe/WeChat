import userModel from "../models/User.js";
import profileModel from "../models/UserProfile.js"
import bcrypt from "bcryptjs"
import JWT from "jsonwebtoken"

function generateToken(id){
    try {
        return JWT.sign({id},process.env.JWT_SECRET,{expiresIn:"1d"})
    } catch (error) {
        throw {success:false,message:"error in generation token",error:error}
    }
}

async function signUp(req, res){
    try {
       const { name, email, password, avatar } = req.body;
       const existingUser = await userModel.findOne({email});
       if(existingUser) return res.status(404).json({success:false, message:"user already registered"})
        const hash = await bcrypt.hash(password,10)
        const user = await userModel.create({name, email, password:hash})
        const profile = await profileModel.create({ user:user._id ,avatar })
        res.cookie("token",generateToken(user._id))
        return res.status(200).json({
            success:true,
            message:"user registered",
            data:{
                user:{
                    id:user._id,
                    name: user.name, 
                    email:user.email, 
                    avatar:profile.avatar,
                    isOnline: profile.isOnline
                }}})
    } catch (error) {
        return res.status(500).json({success:false,message:"user registration failed", error:error?.message})
    }
}

async function signIn(req, res){
    try {
        const { email, password} = req.body;
        const existingUser = await userModel.findOne({email}).populate("profile");
        if(!existingUser) return res.status(400).json({success:false, message:"invalid credentials"})
        const verified = await bcrypt.compare(password,existingUser.password)
        if(!verified) return res.status(400).json({success:false, message:"invalid credentials"})
            res.cookie("token", generateToken(existingUser._id))
        return res.status(200).json({
            success:true,
            message:"user logged In", 
            data:{
                user:{
                    id:existingUser._id, 
                    name:existingUser.name,
                    email: existingUser.email,
                    avatar:existingUser?.profile.avatar,
                    isOnline: existingUser?.profile.isOnline
                }}})
    } catch (error) {
        return res.status(500).json({success:false,message:"user login failed", error:error?.message})
    }
}

async function authMe(req,res){
    try {
        const user = await userModel.findById(req.user.id).select("-password");
        if(!user) return res.status(400).json({success:false, message:"user not authorised"})
        return res.status(200).json({success:true, message:"user authorized", 
        data:{
            user:{
                id:user._id,
                name:user.name,
                email:user.email
            }
        }})
    } catch (error) {
        return res.status(500).json({success:false,message:"user authentication failed", error:error?.message})
    }
}

async function signOut(req,res){
    try {
        const token = req.cookies.token;
        if(token){
            res.clearCookie("token")
        }
        return res.status(200).json({success:true,message:"user sign out"})
    } catch (error) {
        return res.status(500).json({success:false,message:"user sign out failed", error:error?.message})
    }
}

export { signUp, signIn,authMe, signOut }