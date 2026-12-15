/**
 * Locale message bundles. Same translation keys as before — we only change
 * which bundles are loaded per route so waiter/landing don't download ops copy.
 *
 * Unknown paths fall back to ALL bundles (safe, no missing keys).
 */

export const MESSAGE_BUNDLES = [
    "shared",
    "marketing",
    "waiter",
    "cashier",
    "stations",
    "ops",
    "extra",
    "butchery",
] as const;

export type MessageBundle = (typeof MESSAGE_BUNDLES)[number];

/** Always loaded — shells, auth, toasts, nav labels. */
const SHARED: MessageBundle[] = ["shared", "extra"];

export function bundlesForPathname(pathname: string | null | undefined): {
    bundles: MessageBundle[];
    mode: "picked" | "all";
} {
    if (!pathname) {
        return { bundles: [...MESSAGE_BUNDLES], mode: "all" };
    }

    const path = pathname.replace(/^\/(en|ru|uz|am)(?=\/|$)/, "") || "/";

    // Public restaurant sites — minimal chrome only
    if (path === "/r" || path.startsWith("/r/")) {
        return { bundles: [...SHARED], mode: "picked" };
    }

    // Marketing landing
    if (path === "/" || path === "") {
        return { bundles: [...SHARED, "marketing"], mode: "picked" };
    }

    // Auth
    if (
        path.startsWith("/sign-in") ||
        path.startsWith("/sign-up") ||
        path.startsWith("/forgot-password")
    ) {
        return { bundles: [...SHARED], mode: "picked" };
    }

    // Floor staff
    if (path.startsWith("/waiter") || path.startsWith("/dispatcher")) {
        return { bundles: [...SHARED, "waiter"], mode: "picked" };
    }

    if (path.startsWith("/cashier")) {
        return { bundles: [...SHARED, "cashier"], mode: "picked" };
    }

    if (path.startsWith("/butchery")) {
        return { bundles: [...SHARED, "butchery", "cashier"], mode: "picked" };
    }

    if (
        path.startsWith("/kitchen") ||
        path.startsWith("/barista") ||
        path.startsWith("/cakes") ||
        path.startsWith("/soft-drinks")
    ) {
        return { bundles: [...SHARED, "stations"], mode: "picked" };
    }

    // Desk / admin — still large, but without marketing landing copy
    if (
        path.startsWith("/manager") ||
        path.startsWith("/owner") ||
        path.startsWith("/store") ||
        path.startsWith("/purchaser") ||
        path.startsWith("/receptionist") ||
        path.startsWith("/super-admin")
    ) {
        return {
            bundles: [...SHARED, "ops", "cashier", "waiter"],
            mode: "picked",
        };
    }

    // Anything else: full catalog (safe)
    return { bundles: [...MESSAGE_BUNDLES], mode: "all" };
}
