import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import fs from 'fs';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_CLOUD_KEY,
    api_secret: process.env.CLOUDINARY_CLOUD_SECRET,
});


const uploadOnCloudinary = async (localFilePath?: string | null): Promise<UploadApiResponse | null> => {
    if (!localFilePath) return null;
    try {
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        });
        // file has been uplaoded successfully
        //console.log('File is uploaded on cloudinary.', response.url)
        await fs.promises.unlink(localFilePath).catch(()=>{});
        return response;
    } catch {
        await fs.promises.unlink(localFilePath).catch(()=>{}); // remove the locally file saved in temporray as operation got failed
        return null

    }
}


export {uploadOnCloudinary}
