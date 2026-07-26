"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearTokenCookies = exports.setTokenCookies = exports.generateRefreshToken = exports.generateAccessToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const generateAccessToken = (userId, roleId) => {
    if (!process.env.JWT_SECRET)
        throw new Error("JWT_SECRET is not defined in .env");
    const token = jsonwebtoken_1.default.sign({
        userId: userId,
        roleId: roleId,
        jti: crypto_1.default.randomBytes(16).toString('hex')
    }, process.env.JWT_SECRET, { expiresIn: '15m' });
    return token;
};
exports.generateAccessToken = generateAccessToken;
const generateRefreshToken = (userId, roleId) => {
    if (!process.env.JWT_REFRESH_SECRET)
        throw new Error("JWT_REFRESH_SECRET is not defined in .env");
    const token = jsonwebtoken_1.default.sign({
        userId: userId,
        roleId: roleId,
        jti: crypto_1.default.randomBytes(16).toString('hex')
    }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
    return token;
};
exports.generateRefreshToken = generateRefreshToken;
const setTokenCookies = (res, accessToken, refreshToken) => {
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
};
exports.setTokenCookies = setTokenCookies;
const clearTokenCookies = (res) => {
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        path: "/",
        maxAge: 0
    };
    res.cookie("accessToken", "", options);
    res.cookie("refreshToken", "", options);
    res.clearCookie("accessToken", { path: "/" });
    res.clearCookie("refreshToken", { path: "/" });
};
exports.clearTokenCookies = clearTokenCookies;
exports.default = {
    generateAccessToken: exports.generateAccessToken,
    generateRefreshToken: exports.generateRefreshToken,
    setTokenCookies: exports.setTokenCookies,
    clearTokenCookies: exports.clearTokenCookies
};
//# sourceMappingURL=helper.functions.js.map