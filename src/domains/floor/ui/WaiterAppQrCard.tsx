"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Smartphone } from "lucide-react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { toast } from "@/lib/toast";

export default function WaiterAppQrCard() {
    const locale = useLocale() || "en";
    const { data: site } = useGetTenantSiteQuery();
    const [origin, setOrigin] = useState("");
    const [qrDataUrl, setQrDataUrl] = useState("");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            setOrigin(window.location.origin);
        }
    }, []);

    const restaurantName = site?.data?.tenantName?.trim() || "";
    const appUrl = useMemo(() => {
        if (!origin) return "";
        const base = `${origin}/${locale}/waiter-app`;
        return restaurantName
            ? `${base}?tenant=${encodeURIComponent(restaurantName)}`
            : base;
    }, [locale, origin, restaurantName]);

    useEffect(() => {
        if (!appUrl) return;
        let cancelled = false;
        QRCode.toDataURL(appUrl, { width: 220, margin: 2 })
            .then(url => {
                if (!cancelled) setQrDataUrl(url);
            })
            .catch(() => {
                if (!cancelled) setQrDataUrl("");
            });
        return () => {
            cancelled = true;
        };
    }, [appUrl]);

    async function handleCopy() {
        if (!appUrl) return;
        try {
            await navigator.clipboard.writeText(appUrl);
            setCopied(true);
            toast.success("Waiter Pay App link copied.");
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Could not copy link.");
        }
    }

    return (
        <section className="rounded-2xl border border-hairline bg-card p-5 space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e85d04]/10 text-[#e85d04]">
                    <Smartphone className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-semibold">
                        Waiter Phone App (PWA)
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-slate-gray">
                        Waiters scan this QR code on their phone to install the
                        Waiter Pay app (pre-paired to this restaurant) and scan
                        transfer receipts for their tables.
                    </p>
                </div>
            </div>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                {qrDataUrl ? (
                    <div className="rounded-xl border border-hairline bg-white p-2">
                        <img
                            src={qrDataUrl}
                            alt="Waiter Phone App QR Code"
                            className="size-36"
                        />
                    </div>
                ) : null}

                <div className="min-w-0 flex-1 space-y-2.5">
                    {restaurantName ? (
                        <p className="text-[12px] text-slate-gray">
                            Restaurant name:{" "}
                            <span className="font-semibold text-foreground">
                                {restaurantName}
                            </span>
                        </p>
                    ) : null}
                    {appUrl ? (
                        <p className="break-all rounded-lg border border-hairline bg-secondary/30 px-3 py-2 font-mono text-[11.5px] text-slate-gray">
                            {appUrl}
                        </p>
                    ) : null}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        disabled={!appUrl}
                        onClick={() => void handleCopy()}
                    >
                        {copied ? (
                            <Check className="size-3.5 text-emerald-600" />
                        ) : (
                            <Copy className="size-3.5" />
                        )}
                        {copied ? "Copied" : "Copy Waiter App Link"}
                    </Button>
                </div>
            </div>
        </section>
    );
}
