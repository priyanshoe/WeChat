import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true,
            trim:true
        },
        email:{
            type: String,
            unique:true,
            required: true,
            trim:true
        },
        password:{
            type: String,
            required: true,
        },
    },
    {
        timestamps:true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
)

userSchema.virtual("profile", {
    ref: "userProfile",
    localField: "_id",
    foreignField: "user",
    justOne: true
});

export default mongoose.model("user",userSchema)