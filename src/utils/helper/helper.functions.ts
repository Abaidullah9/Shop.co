import jwt from "jsonwebtoken";
import { Response } from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../../config/env.config";
import { AppError } from "./AppError";
import { ApplyOnType, DiscountType, StatusCode } from "./constants/enum";

export interface ProductQuery {
    page?: string;
    sort?: string;
    limit?: string;
    fields?: string;
    search?: string;
    [key: string]: unknown;
}

export interface ApplicableSale {
    discountType: string;
    discountValue: number;
    applyOn: string;
    productIds?: unknown[];
    categoryIds?: unknown[];
    brandIds?: unknown[];
}

export const generateAccessToken = (userId: string, roleId: string): string => {
    return jwt.sign(
        {
            userId,
            roleId,
            jti: crypto.randomBytes(16).toString("hex"),
        },
        env.JWT_SECRET,
        { expiresIn: "15m" }
    );
};

export const generateRefreshToken = (userId: string, roleId: string): string => {
    return jwt.sign(
        {
            userId,
            roleId,
            jti: crypto.randomBytes(16).toString("hex"),
        },
        env.JWT_REFRESH_SECRET,
        { expiresIn: "7d" }
    );
};

export const hashToken = (token: string): string => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

const getCookieBaseOptions = () => {
    const isProd = env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: (isProd ? "none" : "strict") as "none" | "strict",
        path: "/",
    };
};

export const setTokenCookies = (res: Response, accessToken: string, refreshToken?: string): void => {
    const base = getCookieBaseOptions();

    res.cookie("accessToken", accessToken, {
        ...base,
        maxAge: 15 * 60 * 1000, // 15 mins
    });

    if (refreshToken) {
        res.cookie("refreshToken", refreshToken, {
            ...base,
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
    }
};

export const clearTokenCookies = (res: Response): void => {
    const base = getCookieBaseOptions();
    res.clearCookie("accessToken", base);
    res.clearCookie("refreshToken", base);
};

export const clearGuestUuidCookie = (res: Response): void => {
    res.clearCookie("guestUuid", getCookieBaseOptions());
};

/** Escapes RegExp metacharacters to safely use user input in MongoDB $regex queries. */
export const escapeRegex = (input: string): string => {
    return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/** Validates a MongoDB ObjectId string and throws a 400 AppError if invalid. */
export const validateObjectId = (id: string, label = "ID"): void => {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(`Invalid ${label} format.`, StatusCode.BAD_REQUEST);
    }
};

/** Clamps pagination parameters to safe bounds. */
export const parsePagination = (
    rawPage: unknown,
    rawLimit: unknown,
    defaultLimit = 10,
    maxLimit = 100
): { page: number; limit: number; skip: number } => {
    const parsedPage = Number(rawPage);
    const parsedLimit = Number(rawLimit);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
    const limit =
        Number.isFinite(parsedLimit) && parsedLimit >= 1
            ? Math.min(Math.floor(parsedLimit), maxLimit)
            : defaultLimit;
    return { page, limit, skip: (page - 1) * limit };
};

/** Safely extracts a string ID from an ObjectId, string, or populated Mongoose document. */
export const extractIdString = (ref: unknown): string => {
    if (!ref) return "";
    if (typeof ref === "string") return ref;
    if (typeof ref === "object" && ref !== null && "_id" in ref) {
        return String((ref as { _id: unknown })._id);
    }
    return String(ref);
};

/**
 * Calculates the best applicable active sale discount for a given product and base price.
 * Consolidated single source of truth used across product, cart, and order services.
 */
export const calculateBestSaleDiscount = (
    basePrice: number,
    productRef: { _id: unknown; categoryId?: unknown; brandId?: unknown },
    activeSales: ApplicableSale[]
): { finalPrice: number; discountAmount: number; discountPercentage: number } => {
    if (!basePrice || basePrice <= 0 || activeSales.length === 0) {
        return { finalPrice: Math.max(0, basePrice || 0), discountAmount: 0, discountPercentage: 0 };
    }

    const prodId = extractIdString(productRef._id);
    const catId = extractIdString(productRef.categoryId);
    const brandId = extractIdString(productRef.brandId);

    let maxDiscount = 0;

    for (const sale of activeSales) {
        let applies = false;
        if (sale.applyOn === ApplyOnType.EVERYTHING) {
            applies = true;
        } else if (
            sale.applyOn === ApplyOnType.PRODUCT &&
            sale.productIds?.some((id) => extractIdString(id) === prodId)
        ) {
            applies = true;
        } else if (
            sale.applyOn === ApplyOnType.CATEGORY &&
            catId &&
            sale.categoryIds?.some((id) => extractIdString(id) === catId)
        ) {
            applies = true;
        } else if (
            sale.applyOn === ApplyOnType.BRAND &&
            brandId &&
            sale.brandIds?.some((id) => extractIdString(id) === brandId)
        ) {
            applies = true;
        }

        if (applies) {
            const discount =
                sale.discountType === DiscountType.PERCENTAGE
                    ? (basePrice * sale.discountValue) / 100
                    : sale.discountValue;
            if (discount > maxDiscount) {
                maxDiscount = discount;
            }
        }
    }

    const clampedDiscount = Math.min(Math.max(0, maxDiscount), basePrice);
    const finalPrice = Math.max(0, Number((basePrice - clampedDiscount).toFixed(2)));
    const discountAmount = Number(clampedDiscount.toFixed(2));
    const discountPercentage = basePrice > 0 ? Math.round((discountAmount / basePrice) * 100) : 0;

    return { finalPrice, discountAmount, discountPercentage };
};

export default {
    generateAccessToken,
    generateRefreshToken,
    hashToken,
    setTokenCookies,
    clearTokenCookies,
    clearGuestUuidCookie,
    escapeRegex,
    validateObjectId,
    parsePagination,
    extractIdString,
    calculateBestSaleDiscount,
};
