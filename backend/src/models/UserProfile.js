import mongoose from 'mongoose'

const userProfile = new mongoose.Schema(
    {
        user:{
            type: mongoose.Schema.Types.ObjectId,
            ref:"user",
            required:true,
            unique: true
        },
        avatar:{
            type:String,
            default:""
        },
        isOnline:{
            type: Boolean,
            default: false
        }
    }
)

export default mongoose.model("userProfile",userProfile)