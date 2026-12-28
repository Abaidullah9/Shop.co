import multer from "multer";
import { NextFunction, Request, Response } from "express";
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

/**
 * Verifies uploaded image magic bytes; the client-supplied MIME type alone
 * proves nothing. Runs after multer has buffered files in memory.
 */
export const verifyImageMagicBytes = (req: Request, _res: Response, next: NextFunction) => {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    for (const file of files) {
        const b = file.buffer;
        if (!b || b.length < 12) {
            return next(new AppError("Uploaded image is empty or truncated.", StatusCode.BAD_REQUEST));
        }
        const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
        const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
        const isGif = b.toString("ascii", 0, 4) === "GIF8";
        const isWebp = b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
        const isAvif = b.toString("ascii", 4, 12) === "ftypavif" || b.toString("ascii", 4, 11) === "ftypavi";
        if (!(isJpeg || isPng || isGif || isWebp || isAvif)) {
            return next(new AppError("Uploaded file content is not a supported image.", StatusCode.BAD_REQUEST));
        }
    }
    return next();
};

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
