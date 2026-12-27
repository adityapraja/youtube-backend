import mongoose, {Schema , type AggregatePaginateModel, type Types} from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

export interface IVideo {
    owner: Types.ObjectId;
    videoFile: string;
    thumbnail: string;
    title: string;
    description: string;
    duration: number;
    views: number;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
}
type VideoModel = AggregatePaginateModel<IVideo>;


const videoSchema = new Schema<IVideo, VideoModel>(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        videoFile: {
            type: String,
            required: true,
        },
        thumbnail: {
            type: String,
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        duration: {
            type: Number,
            required: true,
        },
        views: {
            type: Number,
            default: 0,
            required: true,
        },
        isPublished: {
            type: Boolean,
            required: true,
        },
    },
    { timestamps: true }
);

videoSchema.plugin(mongooseAggregatePaginate)
export const Video = mongoose.model<IVideo, VideoModel>("Video", videoSchema);
