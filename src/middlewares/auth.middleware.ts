import { asyncHandler } from "../utils/asyncHandler.js";
import jwt, {type JwtPayload } from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";

interface AccessTokenPayload extends JwtPayload {
    _id: string;
}

export const verifyJwt = asyncHandler(async (req, _res, next) => { //if res is not used then we write _ inplace of that
    try {
        const authHeader = req.header("Authorization");
        const bearerToken = authHeader?.startsWith("Bearer ")
                            ? authHeader.slice(7).trim()
                            : undefined;

        const token = req.cookies?.accessToken || bearerToken;

        if (!token) {
            throw new ApiError(401, "Unauthorized request");
        }
        
        const secret = process.env.ACCESS_TOKEN_SECRET;
        
        if (!secret){
            throw new ApiError(500, "ACCESS_TOKEN_SECRET is not defined")
        }

        const decoded = await jwt.verify(token,secret);

        if (typeof decoded !== "object" || decoded === null || !("_id" in decoded)) {
            throw new ApiError(401, "Invalid Access Token")
        }

        const decodedToken = decoded as AccessTokenPayload;

        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken"
        );

        if (!user) {
            throw new ApiError(401, "Invalid access token");
        }

        req.user = user;
        next();
    } catch (error) {
        if (error instanceof ApiError){
            throw error;
        }
        const message = error instanceof Error ? error.message : "Invalid Access Token";
        throw new ApiError(401,message)
    }
});
