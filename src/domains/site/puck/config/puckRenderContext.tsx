"use client";

import { createContext, useContext } from "react";
import type { PublicMenuItem, SiteTheme } from "@/context/services/siteApi";

export interface SiteRenderContextValue {
    theme: SiteTheme;
    tenantName: string;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    address?: string | null;
    hours?: string | null;
    tagline?: string | null;
    story?: string | null;
    instagram?: string | null;
    facebook?: string | null;
    tiktok?: string | null;
    telegram?: string | null;
    menuItems: PublicMenuItem[];
    viewport?: "desktop" | "tablet" | "mobile";
}

export const SiteRenderContext = createContext<SiteRenderContextValue>({
    theme: {
        primaryColor: "#e85d04",
        accentColor: "#0f172a",
        backgroundColor: "#fffaf5",
        textColor: "#0f172a",
    },
    tenantName: "Restaurant",
    menuItems: [],
});

let latestSiteRender: SiteRenderContextValue = {
    theme: {
        primaryColor: "#e85d04",
        accentColor: "#0f172a",
        backgroundColor: "#fffaf5",
        textColor: "#0f172a",
    },
    tenantName: "Restaurant",
    menuItems: [],
};

/** Keep a sync snapshot for Puck `render` callbacks (not React components). */
export function bindSiteRender(value: SiteRenderContextValue) {
    latestSiteRender = value;
}

export function useSiteRender() {
    return useContext(SiteRenderContext);
}

export function getSiteRender() {
    return latestSiteRender;
}
