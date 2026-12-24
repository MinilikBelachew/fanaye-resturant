/**
 * Frontend public config from `.env` / `.env.local`.
 * Next.js inlines NEXT_PUBLIC_* at build time — restart `npm run dev` after changes.
 */
declare global {
    interface Window {
        __RESTORCH_BACKEND_PORT__?: string;
    }
}

/**
 * Helper to dynamically adapt URLs for local offline LAN devices (waiter phones / tablets)
 * and runtime fallback backend ports WITHOUT touching online cloud domains (e.g., Contabo production).
 */
function resolveDynamicUrl(
    configuredUrl: string,
    fallbackPort = "3001",
): string {
    if (typeof window !== "undefined" && window.location?.hostname) {
        try {
            if (configuredUrl.startsWith("/")) {
                return configuredUrl;
            }
            const parsed = new URL(configuredUrl);
            const isLocalHost =
                parsed.hostname === "localhost" ||
                parsed.hostname === "127.0.0.1" ||
                parsed.hostname === "0.0.0.0";

            if (isLocalHost) {
                let changed = false;
                const runtimePort =
                    window.__RESTORCH_BACKEND_PORT__ &&
                    /^\d+$/.test(window.__RESTORCH_BACKEND_PORT__)
                        ? window.__RESTORCH_BACKEND_PORT__
                        : null;

                if (runtimePort && parsed.port !== runtimePort) {
                    parsed.port = runtimePort;
                    changed = true;
                }

                // If accessing from another device on the Wi-Fi LAN (e.g. 192.168.x.x, 10.x.x.x, pos.local):
                if (
                    window.location.hostname &&
                    !["localhost", "127.0.0.1"].includes(
                        window.location.hostname,
                    )
                ) {
                    parsed.hostname = window.location.hostname;
                    if (!parsed.port) {
                        parsed.port = runtimePort || fallbackPort;
                    }
                    changed = true;
                }

                if (changed) {
                    return parsed.toString().replace(/\/$/, "");
                }
            }

            if (
                window.location.protocol === "https:" &&
                parsed.protocol === "http:" &&
                parsed.hostname === window.location.hostname
            ) {
                parsed.protocol = "https:";
                return parsed.toString().replace(/\/$/, "");
            }
        } catch {
            // fall through to return original
        }
    }
    return configuredUrl;
}

const rawApiUrl =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/backend/v1";

export const API_BASE_URL = resolveDynamicUrl(rawApiUrl, "3001");

const rawSocketUrl =
    process.env.NEXT_PUBLIC_SOCKET_URL ??
    (() => {
        // If API_BASE_URL is an absolute URL (e.g. http://localhost:3001/backend/v1 in local dev), extract its origin
        if (
            API_BASE_URL.startsWith("http://") ||
            API_BASE_URL.startsWith("https://")
        ) {
            try {
                return new URL(API_BASE_URL).origin;
            } catch {
                // fall through
            }
        }
        // In browser runtime when API_BASE_URL is a relative path like /backend/v1
        if (typeof window !== "undefined" && window.location?.origin) {
            return window.location.origin;
        }
        // Build-time / SSR fallback
        if (process.env.NEXT_PUBLIC_APP_URL) {
            return process.env.NEXT_PUBLIC_APP_URL;
        }
        return "http://localhost:3001";
    })();

export const SOCKET_BASE_URL = resolveDynamicUrl(rawSocketUrl, "3001");
