import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import { AppError } from "./AppError";
import { StatusCode } from "./constants/enum";

const initCloudinary = () => {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        throw new AppError("Image uploads are not configured on this deployment.", StatusCode.SERVICE_UNAVAILABLE);
    }
    cloudinary.config({ 
        cloud_name: CLOUDINARY_CLOUD_NAME, 
        api_key: CLOUDINARY_API_KEY, 
        api_secret: CLOUDINARY_API_SECRET
    });
};

/**
 * Uploads an image buffer directly to Cloudinary via a stream.
 * @param fileBuffer The buffer of the file (from multer memory storage)
 * @param folder The folder name in cloudinary to store the image
 * @returns The secure URL of the uploaded image
 */
export const uploadImageToCloudinary = (fileBuffer: Buffer, folder: string = "ecommerce"): Promise<{url: string, public_id: string}> => {
    initCloudinary();
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            { folder },
            (error, result) => {
                if (error) return reject(error);
                resolve({ url: result!.secure_url, public_id: result!.public_id });
            }
        );
        streamifier.createReadStream(fileBuffer).pipe(uploadStream);
    });
};

export const deleteImageFromCloudinary = (public_id: string): Promise<any> => {
    initCloudinary();
    return new Promise((resolve, reject) => {
        cloudinary.uploader.destroy(public_id, (error, result) => {
            if (error) return reject(error);
            resolve(result);
        });
    });
};

export default cloudinary;
