"use client";

import type { FormEvent, ReactNode } from "react";
import type { RichTranslationValues } from "next-intl";
import {
    ArrowRight,
    Check,
    Cloud,
    TabletSmartphone,
    X,
    Zap,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PinTenantMatch } from "@/context/services/authApi";
import { getAvatarSolidColor } from "@/lib/avatarColors";
import { cn } from "@/lib/utils";
import type { KioskPairPrompt } from "./useSignInController";

interface SignInModalsProps {
    t: ((key: string, values?: Record<string, string | number>) => string) & {
        rich?: (key: string, values?: RichTranslationValues) => ReactNode;
    };
    multipleMatches: PinTenantMatch[] | null;
    pendingPin: string;
    onCloseMatches: () => void;
    onSelectTenantMatch: (match: PinTenantMatch) => Promise<void>;
    showFirstTimeModal: boolean;
    onChangeFirstTimeModal: (open: boolean) => void;
    setupCloudUrl: string;
    setSetupCloudUrl: (val: string) => void;
    setupEmail: string;
    setSetupEmail: (val: string) => void;
    setupPassword: string;
    setSetupPassword: (val: string) => void;
    setupDownloadImages: boolean;
    setSetupDownloadImages: (val: boolean) => void;
    isFirstTimeLoading: boolean;
    onFirstTimeSetupSubmit: (e: FormEvent) => Promise<void>;
    kioskPairPrompt: KioskPairPrompt | null;
    onCloseKioskPrompt: () => void;
    onConfirmPairKiosk: () => void;
    onViewOnlyKiosk: () => void;
}

export function SignInModals({
    t,
    multipleMatches,
    pendingPin,
    onCloseMatches,
    onSelectTenantMatch,
    showFirstTimeModal,
    onChangeFirstTimeModal,
    setupCloudUrl,
    setSetupCloudUrl,
    setupEmail,
    setSetupEmail,
    setupPassword,
    setSetupPassword,
    setupDownloadImages,
    setSetupDownloadImages,
    isFirstTimeLoading,
    onFirstTimeSetupSubmit,
    kioskPairPrompt,
    onCloseKioskPrompt,
    onConfirmPairKiosk,
    onViewOnlyKiosk,
}: SignInModalsProps) {
    return (
        <>
            {multipleMatches && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
                    <div className="fixed inset-0" onClick={onCloseMatches} />
                    <div className="relative z-10 w-full max-w-sm rounded-[22px] border border-hairline bg-white dark:bg-card p-5 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-3">
                            <div>
                                <h3 className="font-bold text-[16px] text-foreground">
                                    {t("selectRestaurantTitle")}
                                </h3>
                                <p className="text-[12px] text-slate-gray">
                                    {t("multipleMatchesPrefix")}
                                    <strong className="font-mono tracking-wider">
                                        {pendingPin}
                                    </strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseMatches}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                            {multipleMatches.map(match => (
                                <button
                                    key={`${match.tenantId}-${match.userId}`}
                                    type="button"
                                    onClick={() =>
                                        void onSelectTenantMatch(match)
                                    }
                                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl border border-hairline hover:border-primary hover:bg-secondary/40 transition-all group shadow-2xs"
                                >
                                    <div
                                        className={cn(
                                            "size-9 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 shadow-xs",
                                            getAvatarSolidColor(
                                                match.displayName,
                                            ),
                                        )}
                                    >
                                        {match.displayName
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-semibold text-[13.5px] text-foreground truncate block">
                                                {match.tenantName}
                                            </span>
                                        </div>
                                        <span className="text-[12px] text-slate-gray block truncate">
                                            {match.displayName} (
                                            {match.role.replace("_", " ")})
                                        </span>
                                    </div>
                                    <ArrowRight className="size-4 text-slate-gray group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                            ))}
                        </div>

                        <p className="mt-3 text-center text-[11px] text-slate-gray leading-tight">
                            {t("rememberChoiceHint")}
                        </p>
                    </div>
                </div>
            )}

            <Dialog
                open={showFirstTimeModal}
                onOpenChange={onChangeFirstTimeModal}
            >
                <DialogContent className="sm:max-w-[400px] p-5">
                    <DialogHeader className="pb-2">
                        <DialogTitle className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                            <Cloud className="size-4 text-primary" />
                            {t("firstTimeSetupTitle")}
                        </DialogTitle>
                        <DialogDescription className="text-[12px] text-slate-gray">
                            {t("firstTimeSetupDesc")}
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={onFirstTimeSetupSubmit}
                        className="space-y-3 pt-1"
                    >
                        <div className="space-y-1">
                            <Label
                                htmlFor="setupCloudUrl"
                                className="text-[11px] font-medium text-foreground"
                            >
                                {t("cloudUrlLabel")}
                            </Label>
                            <Input
                                id="setupCloudUrl"
                                placeholder={t("cloudUrlPlaceholder")}
                                value={setupCloudUrl}
                                onChange={e => setSetupCloudUrl(e.target.value)}
                                className="h-9 text-[12px] font-mono"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <Label
                                htmlFor="setupEmail"
                                className="text-[11px] font-medium text-foreground"
                            >
                                {t("managerEmailLabel")}
                            </Label>
                            <Input
                                id="setupEmail"
                                type="email"
                                placeholder={t("managerEmailPlaceholder")}
                                value={setupEmail}
                                onChange={e => setSetupEmail(e.target.value)}
                                className="h-9 text-[12px]"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <Label
                                htmlFor="setupPassword"
                                className="text-[11px] font-medium text-foreground"
                            >
                                {t("managerPasswordLabel")}
                            </Label>
                            <Input
                                id="setupPassword"
                                type="password"
                                placeholder="••••••••"
                                value={setupPassword}
                                onChange={e => setSetupPassword(e.target.value)}
                                className="h-9 text-[12px]"
                                required
                            />
                        </div>

                        <label className="flex items-center justify-between p-2.5 rounded-lg bg-surface-ivory/60 dark:bg-card border border-hairline cursor-pointer select-none">
                            <div className="space-y-0.5">
                                <span className="text-[11.5px] font-medium text-foreground block">
                                    {t("precacheImagesLabel")}
                                </span>
                                <span className="text-[10px] text-slate-gray block">
                                    {t("precacheImagesDesc")}
                                </span>
                            </div>
                            <input
                                type="checkbox"
                                checked={setupDownloadImages}
                                onChange={e =>
                                    setSetupDownloadImages(e.target.checked)
                                }
                                className="size-4 rounded border-hairline text-primary focus:ring-primary"
                            />
                        </label>

                        <div className="pt-2 flex items-center justify-end gap-2 border-t border-hairline">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onChangeFirstTimeModal(false)}
                                disabled={isFirstTimeLoading}
                                className="h-8 text-xs"
                            >
                                {t("cancel")}
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isFirstTimeLoading}
                                className="h-8 text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary-deep"
                            >
                                {isFirstTimeLoading ? (
                                    <>
                                        <RestorchSpinner className="size-3.5 " />
                                        <span>{t("downloading")}</span>
                                    </>
                                ) : (
                                    <>
                                        <Zap className="size-3.5" />
                                        <span>{t("connectActivate")}</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(kioskPairPrompt)}
                onOpenChange={open => {
                    if (!open) onCloseKioskPrompt();
                }}
            >
                <DialogContent className="sm:max-w-[420px] p-6 rounded-3xl">
                    <DialogHeader className="pb-2">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 mb-2">
                            <TabletSmartphone className="size-6" />
                        </div>
                        <DialogTitle className="text-lg font-bold text-foreground">
                            {t("keepTabletPairedTitle")}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {typeof t.rich === "function"
                                ? t.rich("keepTabletPairedDesc", {
                                      branch: kioskPairPrompt?.branchName ?? "",
                                      strong: (chunks: ReactNode) => (
                                          <strong className="text-foreground">
                                              {chunks}
                                          </strong>
                                      ),
                                  })
                                : t("keepTabletPairedDesc", {
                                      branch: kioskPairPrompt?.branchName ?? "",
                                  })}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex flex-col gap-2.5">
                        <button
                            type="button"
                            onClick={onConfirmPairKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 active:scale-95 transition-all shadow-sm shadow-orange-600/20 cursor-pointer"
                        >
                            <Check className="size-4" />
                            <span>{t("yesPairDevice")}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onViewOnlyKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
                        >
                            <span>{t("justViewForNow")}</span>
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
