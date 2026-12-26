"use client";

import { useState } from "react";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { RestorchBrandVideo } from "@/components/common/RestorchBrandVideo";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Sparkles, Maximize2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function BrandingShowcasePage() {
    const t = useTranslations("brandingShowcase");
    const [fullscreenLoading, setFullscreenLoading] = useState(false);
    const [buttonLoading, setButtonLoading] = useState(false);

    const triggerFullscreen = () => {
        setFullscreenLoading(true);
        setTimeout(() => setFullscreenLoading(false), 3500);
    };

    const triggerButtonLoading = () => {
        setButtonLoading(true);
        setTimeout(() => setButtonLoading(false), 2000);
    };

    return (
        <div className="min-h-screen bg-background text-foreground transition-colors p-6 sm:p-10 max-w-6xl mx-auto space-y-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
                <div className="space-y-1">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-2"
                    >
                        <ArrowLeft className="size-3.5" />
                        <span>{t("backToHome")}</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <RestorchLogo variant="mark" height={32} />
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                            {t("title")}
                        </h1>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {t("subtitle")}
                    </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium">
                        <span>{t("toggleTheme")}</span>
                        <ThemeToggleButton />
                    </div>
                </div>
            </div>

            {/* SECTION 1: Fullscreen Loader Trigger */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold">{t("sec1Title")}</h2>
                        <p className="text-xs text-muted-foreground">
                            {t("sec1Desc")}
                        </p>
                    </div>
                    <Button
                        onClick={triggerFullscreen}
                        className="gap-2 rounded-xl bg-primary text-primary-foreground font-semibold"
                    >
                        <Maximize2 className="size-4" />
                        <span>{t("launchFullscreen")}</span>
                    </Button>
                </div>

                {fullscreenLoading && (
                    <RestorchLoader
                        fullscreen
                        size="xl"
                        label={t("loaderOsLabel")}
                        subLabel={t("loaderOsSubLabel")}
                    />
                )}
            </section>

            {/* SECTION 2: Short Transparent Video Loader (All Sizes) */}
            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold">{t("sec2Title")}</h2>
                    <p className="text-xs text-muted-foreground">
                        {t("sec2Desc")}
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {/* Size XS */}
                    <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground">
                            {t("sizeXsLabel")}
                        </span>
                        <div className="h-14 flex items-center justify-center">
                            <RestorchLoader size="xs" />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("sizeXsDesc")}
                        </span>
                    </div>

                    {/* Size SM */}
                    <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground">
                            {t("sizeSmLabel")}
                        </span>
                        <div className="h-14 flex items-center justify-center">
                            <RestorchLoader size="sm" />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("sizeSmDesc")}
                        </span>
                    </div>

                    {/* Size MD */}
                    <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground">
                            {t("sizeMdLabel")}
                        </span>
                        <div className="h-14 flex items-center justify-center">
                            <RestorchLoader size="md" />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("sizeMdDesc")}
                        </span>
                    </div>

                    {/* Size LG */}
                    <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground">
                            {t("sizeLgLabel")}
                        </span>
                        <div className="h-14 flex items-center justify-center">
                            <RestorchLoader size="lg" />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("sizeLgDesc")}
                        </span>
                    </div>

                    {/* Size XL */}
                    <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-[11px] font-mono font-semibold uppercase text-muted-foreground">
                            {t("sizeXlLabel")}
                        </span>
                        <div className="h-14 flex items-center justify-center">
                            <RestorchLoader size="xl" />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("sizeXlDesc")}
                        </span>
                    </div>
                </div>

                {/* With Labels */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="rounded-2xl border border-border bg-card p-6 flex items-center justify-center">
                        <RestorchLoader
                            size="md"
                            label={t("demoFloorLabel")}
                            subLabel={t("demoFloorSubLabel")}
                        />
                    </div>
                    <div className="rounded-2xl border border-border bg-card p-6 flex items-center justify-center">
                        <RestorchLoader
                            size="md"
                            label={t("demoShiftLabel")}
                            subLabel={t("demoShiftSubLabel")}
                        />
                    </div>
                </div>
            </section>

            {/* SECTION 3: Long Reveal Videos (Light vs Navy) */}
            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold">{t("sec3Title")}</h2>
                    <p className="text-xs text-muted-foreground">
                        {t("sec3Desc")}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Light Video */}
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase text-muted-foreground">
                                {t("lightRevealTitle")}
                            </span>
                            <span className="text-[11px] font-mono text-muted-foreground">
                                restorch-logo-light.mp4
                            </span>
                        </div>
                        <RestorchBrandVideo
                            mode="light"
                            className="aspect-video w-full rounded-xl"
                            badgeText={t("dayShiftBadge")}
                        />
                    </div>

                    {/* Navy Video */}
                    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase text-muted-foreground">
                                {t("navyRevealTitle")}
                            </span>
                            <span className="text-[11px] font-mono text-muted-foreground">
                                restorch-logo-navy.mp4
                            </span>
                        </div>
                        <RestorchBrandVideo
                            mode="navy"
                            className="aspect-video w-full rounded-xl"
                            badgeText={t("nightShiftBadge")}
                        />
                    </div>
                </div>
            </section>

            {/* SECTION 4: Logo System (Auto Dark/Light) */}
            <section className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold">{t("sec4Title")}</h2>
                    <p className="text-xs text-muted-foreground">
                        {t("sec4Desc")}
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-border bg-card p-6 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-xs font-semibold uppercase text-muted-foreground">
                            {t("fullLockupTitle")}
                        </span>
                        <div className="h-12 flex items-center justify-center">
                            <RestorchLogo variant="full" height={32} />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("fullLockupDesc")}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-xs font-semibold uppercase text-muted-foreground">
                            {t("markAloneTitle")}
                        </span>
                        <div className="h-12 flex items-center justify-center">
                            <RestorchLogo variant="mark" height={36} />
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("markAloneDesc")}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-6 flex flex-col items-center justify-center text-center space-y-3">
                        <span className="text-xs font-semibold uppercase text-muted-foreground">
                            {t("inlineSpinnerTitle")}
                        </span>
                        <div className="h-12 flex items-center justify-center">
                            <Button
                                onClick={triggerButtonLoading}
                                disabled={buttonLoading}
                                className="gap-2 rounded-xl"
                            >
                                {buttonLoading ? (
                                    <RestorchSpinner className="size-4" />
                                ) : (
                                    <Sparkles className="size-4" />
                                )}
                                <span>
                                    {buttonLoading
                                        ? t("processing")
                                        : t("clickToSpin")}
                                </span>
                            </Button>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("activeButtonLoading")}
                        </span>
                    </div>
                </div>
            </section>
        </div>
    );
}
