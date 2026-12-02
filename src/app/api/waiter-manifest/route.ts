import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const tenant = searchParams.get("tenant")?.trim() || "";
    const locale = searchParams.get("locale")?.trim() || "en";
    const base = `/${locale}/waiter-app`;
    const startUrl = tenant
        ? `${base}?tenant=${encodeURIComponent(tenant)}`
        : base;

    const manifest = {
        id: "/waiter-app",
        name: "Waiter Pay · Restorch",
        short_name: "Waiter Pay",
        description:
            "Waiter mobile companion for scanning receipts and settling table bills.",
        start_url: startUrl,
        scope: base,
        display: "standalone",
        orientation: "portrait",
        background_color: "#18181B",
        theme_color: "#E85D04",
        categories: ["business", "food", "productivity"],
        icons: [
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "maskable",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
    };

    return NextResponse.json(manifest, {
        headers: {
            "Content-Type": "application/manifest+json",
            "Cache-Control": "no-store",
        },
    });
}
