import mongoose, {Schema, type Model, type Types} from "mongoose";
import jwt,{ type SignOptions } from "jsonwebtoken";
import bcrypt from "bcrypt";

export interface IUser {
    username: string;
    email: string;
    fullName: string;
    avatar: string;
    coverImage?: string;
    watchHistory: Types.ObjectId[];
    password: string;
    refreshToken?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface IUserMethods{
    isPasswordCorrect(password: string): Promise<boolean>;
    generateAccessToken(): string;
    generateRefreshToken(): string;
}

type UserModel = Model<IUser, Record<string, never>, IUserMethods>;

const userSchema = new Schema<IUser,UserModel,IUserMethods>(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        avatar: {
            type: String,
            required: true,
        },
        coverImage: {
            type: String,
        },
        watchHistory: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Video",
            },
        ],
        password: {
            type: String,
            required: [true, "Password is required"],
        },
        refreshToken: {
            type: String,
        },
    },
    { timestamps: true }
);

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password: string): Promise<boolean> {
    return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function (): string {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    
    if(!secret){
        throw new Error("ACCESS_TOKEN_SECRET is not defined");
    }

    const options: SignOptions = {
        expiresIn: (process.env.ACCESS_TOKEN_EXPIRY ?? "1d") as SignOptions["expiresIn"],
    }
    return jwt.sign(
        {
            //payload
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName,
        },
        secret,
        options
    );
};

userSchema.methods.generateRefreshToken = function (): string {
    const secret = process.env.REFRESH_TOKEN_SECRET;
    
    if(!secret){
        throw new Error("REFRESH_TOKEN_SECRET is not defined");
    }

    const options: SignOptions = {
        expiresIn: (process.env.REFRESH_TOKEN_EXPIRY ?? "10d") as SignOptions["expiresIn"],
    }
    return jwt.sign(
        {
            //payload
            _id: this._id,
        },
        secret,
        options
    );
};
export const User = mongoose.model<IUser,UserModel>("User", userSchema);
