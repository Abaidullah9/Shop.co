import cron, { ScheduledTask } from "node-cron";
import { env } from "../../config/env.config";
import logger from "../helper/logger";

export const resolveKeepAliveHealthUrl = (rawUrl?: string): string | null => {
    if (!rawUrl || !rawUrl.trim()) return null;
    try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return null;
        }
        const normalizedPath = parsed.pathname.replace(/\/+$/, "");
        parsed.pathname = normalizedPath.endsWith("/health")
            ? normalizedPath
            : `${normalizedPath}/health`;
        return parsed.toString();
    } catch {
        return null;
    }
};

export const pingHealthEndpoint = async (
    healthUrl: string,
    fetchImpl: typeof fetch = fetch
): Promise<{ ok: boolean; status?: number }> => {
    try {
        const res = await fetchImpl(healthUrl, {
            method: "GET",
            headers: { "User-Agent": "shop-co-keep-alive/1.0" },
            signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) {
            logger.warn(`[KEEP-ALIVE] Health ping returned HTTP ${res.status} for ${healthUrl}`);
            return { ok: false, status: res.status };
        }
        logger.debug(`[KEEP-ALIVE] Health ping OK (${res.status}) for ${healthUrl}`);
        return { ok: true, status: res.status };
    } catch (err: unknown) {
        logger.warn(
            `[KEEP-ALIVE] Health ping failed for ${healthUrl}: ${err instanceof Error ? err.message : String(err)}`
        );
        return { ok: false };
    }
};

export const startKeepAliveCron = (): ScheduledTask | null => {
    const rawTarget = env.KEEP_ALIVE_URL || env.RENDER_EXTERNAL_URL || env.APP_URL;
    const healthUrl = resolveKeepAliveHealthUrl(rawTarget);

    if (!healthUrl) {
        logger.debug("[KEEP-ALIVE] Disabled (no KEEP_ALIVE_URL, RENDER_EXTERNAL_URL, or APP_URL set).");
        return null;
    }

    const schedule = cron.validate(env.KEEP_ALIVE_CRON) ? env.KEEP_ALIVE_CRON : "*/14 * * * *";
    logger.info(`[KEEP-ALIVE] Scheduled health ping (${schedule}) -> ${healthUrl}`);

    return cron.schedule(schedule, async () => {
        await pingHealthEndpoint(healthUrl);
    });
};
