"use client";

import type { FormEvent } from "react";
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
    isAm: boolean;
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
    isAm,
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
                                    Select Restaurant
                                </h3>
                                <p className="text-[12px] text-slate-gray">
                                    Multiple accounts match PIN{" "}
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
                            This device will remember your choice for instant
                            1-tap logins.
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
                            First-Time Restaurant Setup
                        </DialogTitle>
                        <DialogDescription className="text-[12px] text-slate-gray">
                            Enter your Cloud Server details and Manager
                            credentials to download your restaurant&apos;s
                            menus, tables, and staff.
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
                                Contabo Cloud Server URL
                            </Label>
                            <Input
                                id="setupCloudUrl"
                                placeholder="https://api.yourcloudrestaurant.com"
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
                                Manager Email
                            </Label>
                            <Input
                                id="setupEmail"
                                type="email"
                                placeholder="manager@restaurant.com"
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
                                Manager Password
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
                                    Pre-cache Dish Images
                                </span>
                                <span className="text-[10px] text-slate-gray block">
                                    Stores photos on PC drive for offline
                                    viewing.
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
                                {isAm ? "ይቅር" : "Cancel"}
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
                                        <span>
                                            {isAm
                                                ? "በማውረድ ላይ..."
                                                : "Downloading..."}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Zap className="size-3.5" />
                                        <span>
                                            {isAm
                                                ? "አገናኝ እና አስጀምር"
                                                : "Connect & Activate"}
                                        </span>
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
                            {isAm
                                ? "ይህ ታብሌት እንደ አስተናጋጅ ቦርድ ተጣምሮ ይቆይ?"
                                : "Keep this tablet paired as the Waiter Board?"}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {isAm ? (
                                <>
                                    የተጣመሩ ታብሌቶች በቀጥታ ለ{" "}
                                    <strong className="text-foreground">
                                        {kioskPairPrompt?.branchName}
                                    </strong>{" "}
                                    የጠረጴዛ ካርታ ያለ ፒን ይከፈታሉ።
                                </>
                            ) : (
                                <>
                                    Paired tablets open straight into the live
                                    floor map for{" "}
                                    <strong className="text-foreground">
                                        {kioskPairPrompt?.branchName}
                                    </strong>{" "}
                                    with zero PIN, and waiters only enter their
                                    personal PIN when tapping a table.
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex flex-col gap-2.5">
                        <button
                            type="button"
                            onClick={onConfirmPairKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 active:scale-95 transition-all shadow-sm shadow-orange-600/20 cursor-pointer"
                        >
                            <Check className="size-4" />
                            <span>
                                {isAm
                                    ? "አዎ፣ ይህን መሣሪያ አጣምር"
                                    : "Yes, Pair This Device"}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={onViewOnlyKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
                        >
                            <span>
                                {isAm ? "ለአሁን እይ ብቻ" : "Just View for Now"}
                            </span>
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
