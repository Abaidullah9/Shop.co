import multer from "multer";
import { Request } from "express";


const storage = multer.memoryStorage();


const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new Error("Not an image! Please upload only images."));
    }
};

export const upload = multer({ 
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 
    }
});

// Separate upload config for CSV files (allows CSV, no image-only filter)
export const csvUpload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit for CSV
    },
    fileFilter: (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
        const allowedMimes = ["text/csv", "application/vnd.ms-excel", "text/plain"];
        if (allowedMimes.includes(file.mimetype) || file.originalname.endsWith(".csv")) {
            cb(null, true);
        } else {
            cb(new Error("Only CSV files are allowed"));
        }
    }
});
