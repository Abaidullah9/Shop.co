import { v2 as cloudinary } from 'cloudinary';
/**
 * Uploads an image buffer directly to Cloudinary via a stream.
 * @param fileBuffer The buffer of the file (from multer memory storage)
 * @param folder The folder name in cloudinary to store the image
 * @returns The secure URL of the uploaded image
 */
export declare const uploadImageToCloudinary: (fileBuffer: Buffer, folder?: string) => Promise<{
    url: string;
    public_id: string;
}>;
export declare const deleteImageFromCloudinary: (public_id: string) => Promise<any>;
export default cloudinary;
//# sourceMappingURL=cloudinary.d.ts.map