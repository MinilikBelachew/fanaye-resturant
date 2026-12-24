"use client";

import type { FormEvent } from "react";
import {
    ArrowLeftRight,
    ArrowRight,
    Building2,
    Delete,
    KeyRound,
    RefreshCw,
    Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SignInPinPanelProps {
    isAm: boolean;
    t: (key: string) => string;
    configuredTenantId: string | null;
    configuredTenantName: string | null;
    isPairingManual: boolean;
    setIsPairingManual: (manual: boolean) => void;
    pairingInput: string;
    setPairingInput: (val: string) => void;
    isVerifyingTenant: boolean;
    error: string;
    setError: (err: string) => void;
    pin: string;
    shake: boolean;
    isPinLoading: boolean;
    pairedKioskBranch: string | null;
    onVerifyAndPair: (e?: FormEvent) => Promise<void>;
    onUnpairTerminal: () => void;
    onReturnToFloorKiosk: () => void;
    onUnpairFloorKiosk: () => void;
    onKeypadPress: (digit: string) => void;
    onClear: () => void;
    onBackspace: () => void;
    onPinSubmit: () => void;
}

export function SignInPinPanel({
    isAm,
    t,
    configuredTenantId,
    configuredTenantName,
    isPairingManual,
    setIsPairingManual,
    pairingInput,
    setPairingInput,
    isVerifyingTenant,
    error,
    setError,
    pin,
    shake,
    isPinLoading,
    pairedKioskBranch,
    onVerifyAndPair,
    onUnpairTerminal,
    onReturnToFloorKiosk,
    onUnpairFloorKiosk,
    onKeypadPress,
    onClear,
    onBackspace,
    onPinSubmit,
}: SignInPinPanelProps) {
    if (!configuredTenantId || isPairingManual) {
        return (
            <form onSubmit={onVerifyAndPair} className="space-y-4">
                <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
                    <div>
                        <h2 className="text-[13px] font-bold text-foreground">
                            Pair This Terminal
                        </h2>
                        <p className="text-[11.5px] text-slate-gray">
                            Enter your restaurant name or code
                        </p>
                    </div>
                    <Store className="size-4 text-slate-gray" />
                </div>

                <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-gray uppercase tracking-wider block">
                        Restaurant Name or Slug
                    </label>
                    <div className="relative">
                        <Building2 className="absolute left-3 top-2.5 size-3.5 text-slate-gray" />
                        <Input
                            value={pairingInput}
                            onChange={e => {
                                setPairingInput(e.target.value);
                                if (error) setError("");
                            }}
                            placeholder="e.g. Acme Coffee or acme-coffee"
                            className="h-9 pl-9 rounded-[10px] text-[13px]"
                            autoFocus
                            disabled={isVerifyingTenant}
                        />
                    </div>
                    <p className="text-[10.5px] text-slate-gray/80 leading-normal">
                        Must be entered accurately to connect this device.
                    </p>
                </div>

                <div className="pt-1 space-y-2">
                    <Button
                        type="submit"
                        disabled={!pairingInput.trim() || isVerifyingTenant}
                        className="w-full h-9 rounded-xl font-semibold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        {isVerifyingTenant ? (
                            <>
                                <RefreshCw className="size-3.5 animate-spin" />
                                <span>
                                    {isAm
                                        ? "በማረጋገጥ ላይ..."
                                        : "Verifying Restaurant..."}
                                </span>
                            </>
                        ) : (
                            <>
                                <span>
                                    {isAm ? "ተርሚናል አገናኝ" : "Pair Terminal"}
                                </span>
                                <ArrowRight className="size-3.5" />
                            </>
                        )}
                    </Button>

                    {configuredTenantId && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isVerifyingTenant}
                            onClick={() => {
                                setIsPairingManual(false);
                                setError("");
                            }}
                            className="w-full h-8 text-[11.5px] text-slate-gray hover:text-foreground rounded-xl"
                        >
                            {isAm
                                ? `ይቅር (${configuredTenantName} ይቆይ)`
                                : `Cancel (Keep ${configuredTenantName})`}
                        </Button>
                    )}
                </div>
            </form>
        );
    }

    const maxPinDots = Math.max(4, pin.length);

    return (
        <div className="space-y-3.5">
            {pairedKioskBranch && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <span className="truncate text-emerald-800 dark:text-emerald-300 font-medium">
                            {isAm ? "የወለል ቦርድ፡ " : "Floor Board: "}
                            <strong>{pairedKioskBranch}</strong>
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={onReturnToFloorKiosk}
                            className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                            {isAm ? "ተመለስ ↗" : "Return ↗"}
                        </button>
                        <button
                            type="button"
                            onClick={onUnpairFloorKiosk}
                            className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                        >
                            {isAm ? "ግንኙነት አቋርጥ" : "Unpair"}
                        </button>
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between pb-2 border-b border-hairline">
                <div className="flex items-center gap-1.5 min-w-0">
                    <Store className="size-3.5 text-slate-gray shrink-0" />
                    <span className="text-[12.5px] font-semibold text-foreground truncate">
                        {configuredTenantName}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={onUnpairTerminal}
                    className="text-[11px] text-slate-gray hover:text-foreground hover:underline transition-colors shrink-0 flex items-center gap-1"
                    title="Switch or pair another restaurant on this device"
                >
                    <ArrowLeftRight className="size-3" />
                    <span>{isAm ? "ቀይር" : "Switch"}</span>
                </button>
            </div>

            <div className="flex flex-col items-center justify-center pt-0.5">
                <div
                    className={cn(
                        "flex items-center gap-3 py-1.5 px-3 rounded-xl bg-surface-ivory/50 dark:bg-secondary/30 transition-transform",
                        shake && "animate-bounce text-red-500",
                    )}
                >
                    {Array.from({
                        length: Math.min(6, Math.max(4, maxPinDots)),
                    }).map((_, idx) => {
                        const filled = idx < pin.length;
                        return (
                            <div
                                key={idx}
                                className={cn(
                                    "size-3 sm:size-3.5 rounded-full border-2 transition-all duration-150",
                                    filled
                                        ? "bg-primary border-primary scale-110 shadow-xs shadow-primary/40"
                                        : "border-slate-300 dark:border-slate-700 bg-transparent",
                                )}
                            />
                        );
                    })}
                </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 max-w-[280px] mx-auto">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                    <button
                        key={num}
                        type="button"
                        onClick={() => onKeypadPress(String(num))}
                        disabled={isPinLoading}
                        className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/60 dark:bg-secondary/40 text-[18px] sm:text-[19px] font-semibold text-foreground hover:bg-primary-soft-hover hover:border-primary-border hover:text-primary active:scale-95 transition-all flex items-center justify-center select-none shadow-2xs disabled:opacity-50"
                    >
                        {num}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={onClear}
                    disabled={isPinLoading || pin.length === 0}
                    className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/40 dark:bg-secondary/20 text-[12px] font-semibold text-slate-gray hover:text-foreground hover:bg-secondary active:scale-95 transition-all flex items-center justify-center select-none disabled:opacity-30"
                >
                    {t("clear")}
                </button>
                <button
                    type="button"
                    onClick={() => onKeypadPress("0")}
                    disabled={isPinLoading}
                    className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/60 dark:bg-secondary/40 text-[18px] sm:text-[19px] font-semibold text-foreground hover:bg-primary-soft-hover hover:border-primary-border hover:text-primary active:scale-95 transition-all flex items-center justify-center select-none shadow-2xs disabled:opacity-50"
                >
                    0
                </button>
                <button
                    type="button"
                    onClick={onBackspace}
                    disabled={isPinLoading || pin.length === 0}
                    className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/40 dark:bg-secondary/20 text-slate-gray hover:text-foreground hover:bg-secondary active:scale-95 transition-all flex items-center justify-center select-none disabled:opacity-30"
                    title={t("backspace")}
                >
                    <Delete className="size-4.5" />
                </button>
            </div>

            <Button
                type="button"
                onClick={onPinSubmit}
                disabled={isPinLoading || pin.length < 4}
                className="w-full h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold shadow-sm shadow-primary/20 transition-all disabled:opacity-50 cursor-pointer"
            >
                {isPinLoading ? (
                    <span className="flex items-center gap-1.5">
                        <span className="size-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                        <span>{t("signingIn")}</span>
                    </span>
                ) : (
                    <span className="flex items-center gap-1.5">
                        <KeyRound className="size-3.5" />
                        <span>{t("quickLogin")}</span>
                    </span>
                )}
            </Button>
        </div>
    );
}
