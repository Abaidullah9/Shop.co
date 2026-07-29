import { Response } from 'express';
export interface ProductQuery {
    page?: string;
    sort?: string;
    limit?: string;
    fields?: string;
    search?: string;
    [key: string]: unknown;
}
export declare const generateAccessToken: (userId: string, roleId: string) => string;
export declare const generateRefreshToken: (userId: string, roleId: string) => string;
export declare const setTokenCookies: (res: Response, accessToken: string, refreshToken?: string) => void;
export declare const clearTokenCookies: (res: Response) => void;
declare const _default: {
    generateAccessToken: typeof generateAccessToken;
    generateRefreshToken: typeof generateRefreshToken;
    setTokenCookies: typeof setTokenCookies;
    clearTokenCookies: typeof clearTokenCookies;
};
export default _default;
//# sourceMappingURL=helper.functions.d.ts.map