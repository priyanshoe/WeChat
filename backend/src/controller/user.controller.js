import userModel from "../models/User.js"

async function getAllUsers(req,res){
    try {
        const users = await userModel.find().select("-password").populate("profile")
        return res.status(200).json({success:true, message:"users fetched", data:{users}})
    } catch (error) {
        return res.status(500).json({success:false, message:"failed users fetching",error:error})
    }
}

async function getUserById(req,res){
    try {
        const userId = req.params.id;
        const user = await userModel.findById(userId).select("-password").populate("profile")
        return res.status(200).json({success:true, message:"user fetched", data:{user}})
    } catch (error) {
        console.log(error);
        return res.status(500).json({success:false, message:"failed user fetching",error:error?.message})
    }
}

export { getAllUsers,getUserById }