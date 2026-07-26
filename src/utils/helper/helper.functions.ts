import jwt from 'jsonwebtoken';
import { Response } from 'express';
import crypto from 'crypto';

export interface ProductQuery {
    page?: string;
    sort?: string;
    limit?: string;
    fields?: string;
    search?: string;
    [key: string]: unknown;
}

export const generateAccessToken = (userId: string, roleId: string) => {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined in .env");
    const token = jwt.sign({
        userId: userId,
        roleId: roleId,
        jti: crypto.randomBytes(16).toString('hex')
    }, process.env.JWT_SECRET, { expiresIn: '15m' });
    return token;
}

export const generateRefreshToken = (userId: string, roleId: string) => {
    if (!process.env.JWT_REFRESH_SECRET) throw new Error("JWT_REFRESH_SECRET is not defined in .env");
    const token = jwt.sign({
        userId: userId,
        roleId: roleId,
        jti: crypto.randomBytes(16).toString('hex')
    }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    return token;
}

export const setTokenCookies = (res: Response, accessToken: string, refreshToken?: string) => {
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        path: "/",
        maxAge: 15 * 60 * 1000 // 15 mins
    });

    if (refreshToken) {
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
            path: "/",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });
    }
}

export const clearTokenCookies = (res: Response) => {
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        path: "/",
        maxAge: 0
    } as const;
    res.cookie("accessToken", "", options);
    res.cookie("refreshToken", "", options);
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
}

export default {
    generateAccessToken,
    generateRefreshToken,
    setTokenCookies,
    clearTokenCookies
}