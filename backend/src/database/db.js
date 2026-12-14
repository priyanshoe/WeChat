import mongoose from "mongoose";

async function connectMongo(){
    try {
        await mongoose.connect(process.env.MONGOOSE_URL)
        console.log("mongoDB connected ✅");
    } catch (error) {
        console.log("monoDB onnection failed ❌",error);
    }
}

export { connectMongo }