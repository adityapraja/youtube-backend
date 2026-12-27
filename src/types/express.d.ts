import type { HydratedDocument } from "mongoose";
import type { IUser, IUserMethods } from "../models/user.model.ts";

export type UserDocument =  HydratedDocument<IUser, IUserMethods>;

declare global {
    namespace Express {
        interface Request {
            user?: UserDocument;
        }
    }
}