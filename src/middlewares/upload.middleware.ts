import multer from "multer";
import { Request } from "express";
import { AppError } from "../utils/helper/AppError";
import { StatusCode } from "../utils/helper/constants/enum";

const storage = multer.memoryStorage();

const ALLOWED_IMAGE_MIMES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
]);

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new AppError("Invalid image format. Allowed formats: JPEG, PNG, WebP, GIF, AVIF.", StatusCode.BAD_REQUEST));
    }
};

export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
        files: 10,
    },
});

const ALLOWED_CSV_MIMES = new Set(["text/csv", "application/vnd.ms-excel", "text/plain"]);

export const csvUpload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB
        files: 1,
    },
    fileFilter: (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
        if (ALLOWED_CSV_MIMES.has(file.mimetype) || file.originalname.toLowerCase().endsWith(".csv")) {
            cb(null, true);
        } else {
            cb(new AppError("Only CSV files are allowed.", StatusCode.BAD_REQUEST));
        }
    },
});
