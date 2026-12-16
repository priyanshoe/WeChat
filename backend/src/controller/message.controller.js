import messageModel from "../models/Meessage.js"

async function create(req,res){
    try {
        const senderId = req.user.id;
        const { text,receiverId } = req.body;
        const message = await messageModel.create({ senderId, receiverId, text })
        return res.status(201).json({success:true, message:"message saved", data:message})
    } catch (error) {
        return res.status(500).json({success:false, message:"failed to save message", error:error})
    }
}

async function newMessage(senderId,receiverId,text){
    try {
        const message = await messageModel.create({ senderId, receiverId, text })
        return {success:true, message:"message saved", data:message}
    } catch (error) {
        console.log("error in newMessage" +error);
        return {success:false, message:"failed to save message", error:error}
    }
}

async function getUserMessages(req,res){
    try {
        const myId = req.user.id;
        const userId = req.params.id;
        const messages = await messageModel.find({
            $or:[
                { senderId:myId , receiverId: userId},
                { senderId:userId , receiverId: myId},
            ]
        }).sort({ createdAt:1 });
        return res.status(200).json({ success:true, message:"messages fetched", data:{messages}})
        
    } catch (error) {
        return res.status(500).json({success:false, message:"error fetching message", error:error?.message})
    }
}

export { create, getUserMessages,newMessage }