import userModel from "../models/User.js"

async function getAllUsers(req,res){
    try {
        const users = await userModel.find().select("-password").populate("profile")
        return res.status(200).json({success:true, message:"users fetched", data:{users}})
    } catch (error) {
        return res.status(500).json({success:false, message:"failed user fetching",error:error})
    }
}

export { getAllUsers }