import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
    output: "standalone",
    devIndicators: false,
    // Allow http://{slug}.localhost:3003 in local subdomain testing
    allowedDevOrigins: ["*.localhost", "localhost"],

    productionBrowserSourceMaps: false,
    images: {
        // Desktop builds run inside read-only Program Files where Next.js cannot mkdir .next/cache/images
        unoptimized:
            process.env.NEXT_UNOPTIMIZED_IMAGES === "true" ||
            (process.env.NEXT_PUBLIC_API_URL ?? "").includes("localhost") ||
            (process.env.NEXT_PUBLIC_API_URL ?? "").includes("127.0.0.1"),
        remotePatterns: [
            {
                protocol: "https",
                hostname: "res.cloudinary.com",
            },
            {
                protocol: "https",
                hostname: "images.unsplash.com",
            },
            {
                protocol: "https",
                hostname: "api.dicebear.com",
            },
        ],
    },
    headers: async () => [
        {
            source: "/sw.js",
            headers: [
                {
                    key: "Cache-Control",
                    value: "public, max-age=0, must-revalidate",
                },
                {
                    key: "Service-Worker-Allowed",
                    value: "/",
                },
            ],
        },
        {
            source: "/manifest.webmanifest",
            headers: [
                {
                    key: "Cache-Control",
                    value: "public, max-age=0, must-revalidate",
                },
            ],
        },
    ],
};

export default withNextIntl(nextConfig);
