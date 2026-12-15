import type { Metadata, Viewport } from "next";
import Providers from "./providers";
import PwaInstallBanner from "@/components/pwa/PwaInstallBanner";
import PwaRegister from "@/components/pwa/PwaRegister";
import "@/styles/globals.css";

import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";

export const metadata: Metadata = {
    applicationName: "Restorch OS",
    title: {
        default: "Restorch · Restaurant OS",
        template: "%s · Restorch OS",
    },
    description: "Live real-time operations for modern high-volume restaurants",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "Restorch OS",
    },
    formatDetection: {
        telephone: false,
    },
    icons: {
        icon: [
            { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { url: "/favicon.ico", sizes: "any" },
            {
                url: "/icons/favicon-32x32.png",
                sizes: "32x32",
                type: "image/png",
            },
            { url: "/images/branding/restorch-mark.png", type: "image/png" },
        ],
        shortcut: "/icons/icon-192.png",
        apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    },
};

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#E85D04" },
        { media: "(prefers-color-scheme: dark)", color: "#18181B" },
    ],
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    viewportFit: "cover",
};

export default async function RootLayout({
    children,
    params,
}: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}>) {
    const { locale } = await params;

    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }

    setRequestLocale(locale);
    const offlineDesktop = process.env["OFFLINE_DESKTOP"] === "true";
    const rawAppPort = process.env["APP_PORT"] || "";
    const runtimeBackendPort =
        offlineDesktop && /^\d+$/.test(rawAppPort) ? rawAppPort : null;

    return (
        <html
            lang={locale}
            translate="no"
            className={
                locale === "am"
                    ? "font-ethiopic notranslate"
                    : "font-sans notranslate"
            }
            suppressHydrationWarning
        >
            <head>
                {runtimeBackendPort ? (
                    <script
                        dangerouslySetInnerHTML={{
                            __html: `window.__RESTORCH_BACKEND_PORT__=${JSON.stringify(runtimeBackendPort)};`,
                        }}
                    />
                ) : null}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var t=localStorage.getItem("fanaye.theme")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`,
                    }}
                />
                {/* App already has EN/AM switcher — block Chrome/Edge auto-translate popups */}
                <meta name="google" content="notranslate" />
                <meta name="googlebot" content="notranslate" />
                <meta name="mobile-web-app-capable" content="yes" />
                <link
                    rel="apple-touch-icon"
                    href="/icons/apple-touch-icon.png"
                />
            </head>
            <body
                className="min-h-svh antialiased notranslate"
                translate="no"
                suppressHydrationWarning
            >
                <NextIntlClientProvider>
                    <Providers>
                        {children}
                        <PwaRegister />
                        <PwaInstallBanner />
                    </Providers>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
