import type { CookieOptions } from "express";
import type { Types } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt,{type JwtPayload} from "jsonwebtoken";

interface RegisterBody {
    username?: string;
    email?: string;
    fullName?: string;
    password?: string;
}

interface LoginBody {
    username?: string;
    email?: string;
    password?: string;
}

interface RefreshTokenBody {
    refreshToken?: string;
}
interface TokenPayLoad extends JwtPayload {
    _id: string;
}

const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
}

const generateAccessAndRefreshTokens = async (userId: Types.ObjectId | string): 
    Promise<{ accessToken: string; refreshToken: string}> => {
    try {
        const user = await User.findById(userId);
        if (!user){
            throw new ApiError(404,"User not found");
        }

        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (err) {
        if (err instanceof ApiError){
            throw err;
        } 
        const message = err instanceof Error? err.message : "Something went wrong while generating refresh and access tokens";
        throw new ApiError(500,message);
    }
};

const registerUser = asyncHandler(async (req, res) => {
    // steps: for registering user =>
    // get user details from frontend
    // details validation - notempty and more
    // check if user already exists : username and email
    // check if for images, check for avatar
    // upload them on cloudinary , avatar check
    // create user object - create entry in db
    // remove password and refreshtoken field  from response
    // check for user creation
    // return response

    const { username, email, fullName, password } = req.body as RegisterBody;
    // console.log(email);

    if (
        [fullName, username, email, password].some(
            (field) => typeof field !== "string" || field?.trim() === ""
        )
    ) {
        throw new ApiError(400, "All fields are required");
    }
    const cleanUsername = username!.trim().toLowerCase();
    const cleanEmail = email!.trim().toLowerCase();
    const cleanFullName = fullName!.trim();

    const existedUser = await User.findOne({
        $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existedUser) {
        throw new ApiError(409, "User with username or email already exists");
    }

    const files =  req.files && !Array.isArray(req.files)
            ? (req.files as Record<string, Express.Multer.File[]>)
            : undefined;

    const avatarLocalPath = files?.avatar?.[0]?.path;
    const coverImageLocalPath = files?.coverImage?.[0]?.path;

    if (!avatarLocalPath){
        throw new ApiError(400,"Avatar file is required");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = coverImageLocalPath ? await uploadOnCloudinary(coverImageLocalPath) : null;

    if (!avatar){
        throw new ApiError(400,"Avatar upload failed");
    }

    const user = await User.create({
        fullName: cleanFullName,
        avatar: avatar.secure_url || avatar.url,
        coverImage: coverImage?.secure_url || coverImage?.url||"",
        email: cleanEmail,
        username: cleanUsername,
        password,
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    if (!createdUser) {
        throw new ApiError(
            500,
            "Something went wrong while registering a user"
        );
    }

    return res
        .status(201)
        .json(
            new ApiResponse(201, createdUser, "User registered successfully")
        );
});

const loginUser = asyncHandler(async (req, res) => {
    //get user details
    // username or email
    // find the user
    // check password
    // access and refresh token generate and send them to user
    // send tokens in secure cookie
    // send res

    const { email, username, password } = req.body as LoginBody;

    if (!username && !email) {
        throw new ApiError(400, "Username or email is required");
    }

    if(!password){
        throw new ApiError(400, "Password is required")
    }

    const user = await User.findOne({
        $or: [
            ...(username ? [{username: username.toLowerCase()}] : []),
            ...(email ? [{email: email.toLowerCase()}] : [])
        ],
    });

    if (!user) {
        throw new ApiError(404, "No user exist with this username or email");
    }

    const isPasswordValid = await user.isPasswordCorrect(password); // methods defined in models are stored in user instance from mongodb not from from Mongo 'User'

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid user credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
        user._id
    );

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    return res
        .status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken,
                },
                "User logged in successfully"
            )
        );
});

const logoutUser = asyncHandler(async (req, res) => {
    if (!req.user){
        throw new ApiError(401,"Unauthorized request");
    }

    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1,
            },
        },
        {
            new: true,
        }
    );

    return res
        .status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(new ApiResponse(200, {}, "User Logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const body  = (req.body ?? {}) as RefreshTokenBody;

    const incomingRefreshToken: string | undefined=
        req.cookies?.refreshToken || body.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized Request");
    }
    
    const secret = process.env.REFRESH_TOKEN_SECRET;
    if(!secret){
        throw new ApiError(500, "REFRESH_TOKEN_SECRET is not defined")
    }
    
    try {
        const decoded = await jwt.verify(
            incomingRefreshToken,
            secret
        );

        if (typeof decoded !== "object" || decoded === null || !("_id" in decoded)){
            throw new ApiError(401,"Invalid Refresh Token");
        }
        const decodedToken = decoded as JwtPayload;
        const user = await User.findById(decodedToken._id);
    
        if (!user) {
            throw new ApiError(400, "Invalid refresh token");
        }
    
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(400, "Refesh token is expired or used");
        }
        
        const { accessToken, refreshToken: newrefreshToken } = await generateAccessAndRefreshTokens(
            user._id
        );
    
        return res
            .status(200)
            .cookie("accessToken", accessToken, cookieOptions)
            .cookie("refreshToken", newrefreshToken, cookieOptions)
            .json(
                new ApiResponse(200,{accessToken,newrefreshToken},"Access Token refreshed.")
            )
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError(401, "Invalid refresh token");
    }
});

export { registerUser, loginUser, logoutUser, refreshAccessToken };

// registrations steps:
// 1.input validation
// 2.password hashing
// 3.storing data in db
// 4.making user model based on models
