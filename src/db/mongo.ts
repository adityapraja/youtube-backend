import mongoose from "mongoose"
import { DB_NAME } from "../constants.js"

const connectDB = async (): Promise<void> => {
    try{
        const mongoUri = process.env.MONGO_URI;
        if(!mongoUri){
            throw new Error("MONGO_URI is not defined in environment variables");
        }
        const connectionInstance = await mongoose.connect(`${mongoUri}/${DB_NAME}`)
        console.log(`\n MongoDB Connected ! DB HOST: ${connectionInstance.connection.host}`)                                                                                        
    } catch (error) {
        console.log("ERROR in Mongo DB Connection: ", error)
        process.exit(1)
    }

}

export default connectDB
