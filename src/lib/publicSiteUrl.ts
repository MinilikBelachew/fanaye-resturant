/**
 * Public restaurant website URLs.
 *
 * Local (NEXT_PUBLIC_SITE_ROOT_DOMAIN=localhost):
 *   http://mamaskitchen.localhost:3003
 *
 * Prod (NEXT_PUBLIC_SITE_ROOT_DOMAIN=restorch.com):
 *   https://mamaskitchen.restorch.com
 *
 * Fallback (root domain unset):
 *   http://localhost:3003/r/mamaskitchen
 */

const RESERVED_SUBDOMAINS = new Set([
    "www",
    "api",
    "app",
    "admin",
    "mail",
    "ftp",
    "static",
    "assets",
    "cdn",
    "backend",
    "socket",
    "staging",
    "dev",
    "test",
    "docs",
    "status",
    "restaurant",
    "owner",
    "manager",
    "waiter",
    "cashier",
    "kitchen",
    "dispatcher",
    "store",
    "super-admin",
]);

/** Apex host only — never includes a port. */
export function getSiteRootDomain(): string | null {
    const raw = process.env.NEXT_PUBLIC_SITE_ROOT_DOMAIN?.trim();
    if (!raw) return null;
    return raw
        .replace(/^https?:\/\//i, "")
        .replace(/\/$/, "")
        .split(":")[0]
        .toLowerCase();
}

export function getAppOrigin(): string {
    const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
    if (raw) return raw.replace(/\/$/, "");
    if (typeof window !== "undefined" && window.location?.origin) {
        return window.location.origin;
    }
    return "";
}

function isLocalRoot(root: string): boolean {
    return (
        root === "localhost" ||
        root.endsWith(".localhost") ||
        root === "127.0.0.1"
    );
}

/** Port from APP_URL when local (e.g. :3003); empty in prod. */
function localPortSuffix(): string {
    try {
        const origin = getAppOrigin();
        if (!origin) return "";
        const { port, hostname } = new URL(origin);
        if (
            port &&
            (hostname === "localhost" ||
                hostname === "127.0.0.1" ||
                hostname.endsWith(".localhost"))
        ) {
            return `:${port}`;
        }
    } catch {
        // ignore
    }
    return "";
}

function protocolForRoot(root: string): string {
    return isLocalRoot(root) ? "http" : "https";
}

function subdomainAuthority(slug: string, root: string): string {
    const port = isLocalRoot(root) ? localPortSuffix() : "";
    return `${slug}.${root}${port}`;
}

/** Canonical guest URL for a published site (optionally with a path like `/t/tableId`). */
export function buildPublicSiteUrl(
    slug: string,
    options?: { path?: string; origin?: string },
): string {
    const clean = slug.trim().toLowerCase();
    if (!clean) return options?.origin || getAppOrigin() || "/";

    const pathSuffix =
        options?.path && options.path !== "/"
            ? options.path.startsWith("/")
                ? options.path
                : `/${options.path}`
            : "";

    const root = getSiteRootDomain();
    if (root && !RESERVED_SUBDOMAINS.has(clean)) {
        return `${protocolForRoot(root)}://${subdomainAuthority(clean, root)}${pathSuffix}`;
    }

    const origin = (options?.origin || getAppOrigin()).replace(/\/$/, "");
    return `${origin}/r/${clean}${pathSuffix}`;
}

/** Short display form for UI chrome (no protocol). */
export function buildPublicSiteHost(slug: string): string {
    const clean = slug.trim().toLowerCase() || "preview";
    const root = getSiteRootDomain();
    if (root && !RESERVED_SUBDOMAINS.has(clean)) {
        return subdomainAuthority(clean, root);
    }
    return `/r/${clean}`;
}

/**
 * Turn a stored relative path like `/r/mamaskitchen/t/abc` into the canonical guest URL.
 * If `originOverride` is set (LAN print / custom host), keep path-style on that origin.
 */
export function resolveGuestUrlFromPath(
    relativePath: string,
    originOverride?: string,
): string {
    const path = relativePath.startsWith("/")
        ? relativePath
        : `/${relativePath}`;
    const match = path.match(/^\/r\/([^/?#]+)(.*)$/);
    if (match) {
        const slug = match[1];
        const rest = match[2] || "";
        if (originOverride?.trim()) {
            return `${originOverride.replace(/\/$/, "")}${path}`;
        }
        return buildPublicSiteUrl(slug, {
            path: rest || undefined,
        });
    }
    const origin = (originOverride || getAppOrigin()).replace(/\/$/, "");
    return `${origin}${path}`;
}

/** Extract tenant slug from a subdomain host, or null if apex / reserved / unmatched. */
export function parseTenantSlugFromHost(hostname: string): string | null {
    const root = getSiteRootDomain();
    if (!root) return null;

    const host = hostname.split(":")[0]?.toLowerCase() ?? "";
    if (!host || host === root || host === `www.${root}`) return null;
    if (!host.endsWith(`.${root}`)) return null;

    const slug = host.slice(0, -(root.length + 1));
    if (!slug || slug.includes(".") || RESERVED_SUBDOMAINS.has(slug)) {
        return null;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    return slug;
}
