"use client";

import { Delete, Lock, LogIn, Unlink, X } from "lucide-react";
import type { FloorKioskTable } from "@/context/services/floorKioskApi";

export function FloorKioskPinModal({
    isAm,
    selectedTable,
    waiterPin,
    waiterPinError,
    isVerifyingWaiter,
    onClose,
    onChangePin,
    onClearError,
    onSubmitPin,
}: {
    isAm: boolean;
    selectedTable: FloorKioskTable | null;
    waiterPin: string;
    waiterPinError: string;
    isVerifyingWaiter: boolean;
    onClose: () => void;
    onChangePin: (next: string) => void;
    onClearError: () => void;
    onSubmitPin: (pinToUse?: string) => void;
}) {
    if (!selectedTable) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-orange-600 dark:text-orange-400">
                            {selectedTable.locationName}
                        </p>
                        <h2 className="text-xl font-bold">
                            {selectedTable.displayName}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {selectedTable.assignedWaiterName
                                ? isAm
                                    ? `የተመደበ አስተናጋጅ: ${selectedTable.assignedWaiterName}`
                                    : `Shift Waiter: ${selectedTable.assignedWaiterName}`
                                : isAm
                                  ? "የግል ባለ 4 አሃዝ ፒንዎን ያስገቡ"
                                  : "Enter your 4-digit Waiter PIN"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* 4-digit PIN dots */}
                <div className="mt-5 flex justify-center gap-3">
                    {[0, 1, 2, 3].map(i => (
                        <div
                            key={i}
                            className={`flex size-11 items-center justify-center rounded-xl border text-lg font-bold transition ${
                                waiterPin.length > i
                                    ? "border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400"
                                    : "border-border bg-background"
                            }`}
                        >
                            {waiterPin.length > i ? "•" : ""}
                        </div>
                    ))}
                </div>

                {waiterPinError ? (
                    <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs font-medium text-rose-600 dark:text-rose-400">
                        {waiterPinError}
                    </div>
                ) : null}

                <div className="mt-5 grid grid-cols-3 gap-2">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(d => (
                        <button
                            key={d}
                            type="button"
                            disabled={isVerifyingWaiter}
                            onClick={() => {
                                if (waiterPin.length >= 4) return;
                                const next = waiterPin + d;
                                onChangePin(next);
                                if (next.length === 4) {
                                    onSubmitPin(next);
                                }
                            }}
                            className="h-12 rounded-xl border border-border bg-secondary/40 text-base font-bold hover:bg-secondary active:scale-95 transition"
                        >
                            {d}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={() => {
                            onChangePin("");
                            onClearError();
                        }}
                        className="h-12 rounded-xl border border-border bg-secondary/20 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                    >
                        {isAm ? "አጽዳ" : "Clear"}
                    </button>
                    <button
                        type="button"
                        disabled={isVerifyingWaiter}
                        onClick={() => {
                            if (waiterPin.length >= 4) return;
                            const next = waiterPin + "0";
                            onChangePin(next);
                            if (next.length === 4) {
                                onSubmitPin(next);
                            }
                        }}
                        className="h-12 rounded-xl border border-border bg-secondary/40 text-base font-bold hover:bg-secondary active:scale-95 transition"
                    >
                        0
                    </button>
                    <button
                        type="button"
                        onClick={() => onChangePin(waiterPin.slice(0, -1))}
                        className="flex h-12 items-center justify-center rounded-xl border border-border bg-secondary/20 text-muted-foreground hover:bg-secondary"
                    >
                        <Delete className="size-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export function FloorKioskExitModal({
    open,
    isAm,
    onGoToSignIn,
    onUnpairTablet,
    onClose,
}: {
    open: boolean;
    isAm: boolean;
    onGoToSignIn: () => void;
    onUnpairTablet: () => void;
    onClose: () => void;
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-150">
                <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Lock className="size-4.5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-foreground">
                                {isAm
                                    ? "የታብሌት መቆጣጠሪያ"
                                    : "Floor Tablet Controls"}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {isAm
                                    ? "ያለ ፓስዎርድ በቀላሉ መውጣት ወይም ማለያየት ይችላሉ"
                                    : "Quick exit or unpair (no password required)"}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="mt-4 space-y-3">
                    {/* Option 1: Go to Sign-In without unpairing */}
                    <button
                        type="button"
                        onClick={onGoToSignIn}
                        className="w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border border-border bg-background hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer"
                    >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <LogIn className="size-4.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-xs sm:text-sm text-foreground">
                                    {isAm ? "ወደ መግቢያ ገጽ ሂድ" : "Go to Sign-In"}
                                </span>
                                <span className="text-[12px] font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                                    →
                                </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {isAm
                                    ? "ታብሌቱ እንደተጣመረ ይቆያል፤ አስተዳዳሪ ወይም ሰራተኛ መግባት ይችላል"
                                    : "Keeps tablet paired. Sign in as Manager, Admin, or Staff."}
                            </p>
                        </div>
                    </button>

                    {/* Option 2: Unpair Tablet Completely */}
                    <button
                        type="button"
                        onClick={onUnpairTablet}
                        className="w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/5 hover:border-rose-500 hover:bg-rose-500/10 transition-all group cursor-pointer"
                    >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
                            <Unlink className="size-4.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold text-xs sm:text-sm text-rose-700 dark:text-rose-300">
                                    {isAm
                                        ? "ይህንን ታብሌት አለያይ"
                                        : "Unpair This Tablet"}
                                </span>
                                <span className="text-[12px] font-semibold text-rose-600 group-hover:translate-x-0.5 transition-transform">
                                    ✕
                                </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {isAm
                                    ? "ይህንን መሳሪያ ከኪዮስክ ሁነታ ሙሉ በሙሉ ያስወጣል"
                                    : "Completely removes this device from shared floor kiosk mode."}
                            </p>
                        </div>
                    </button>
                </div>

                <div className="mt-4 pt-3 border-t border-border/50 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                    >
                        {isAm ? "ተመለስ" : "Cancel"}
                    </button>
                </div>
            </div>
        </div>
    );
}
