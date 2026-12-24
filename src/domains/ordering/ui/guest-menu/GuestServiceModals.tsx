"use client";

import {
    BellRing,
    Check,
    CheckCircle2,
    MessageSquarePlus,
    Send,
    Star,
    Wifi,
    X,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { QrMenuConfig } from "@/context/services/qrMenuApi";
import type { GuestServiceCallType } from "./guestMenuTypes";

export function GuestServiceBellModal({
    open,
    isAm,
    isSubmittingService,
    onServiceCall,
    onClose,
}: {
    open: boolean;
    isAm: boolean;
    isSubmittingService: boolean;
    onServiceCall: (
        type: GuestServiceCallType,
        paymentMethod?: "CASH" | "TELEBIRR",
    ) => Promise<void>;
    onClose: () => void;
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                            <BellRing className="size-4 text-amber-600 dark:text-amber-400" />
                            {isAm
                                ? "አስተናጋጅ እና አገልግሎት ጥራ"
                                : "Call Waiter & Service"}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {isAm
                                ? "እርዳታ ይፈልጋሉ? ወዲያውኑ ለአስተናጋጅዎ ጥሪ ይደርሳል።"
                                : "Need assistance? We will alert your table's waiter instantly."}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="mt-4 space-y-2">
                    <button
                        disabled={isSubmittingService}
                        onClick={() => onServiceCall("CALL_WAITER")}
                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="text-base">🙋</span>
                            <span>
                                {isAm
                                    ? "አስተናጋጅ ወደ ጠረጴዛው ጥራ"
                                    : "Call Waiter to Table"}
                            </span>
                        </span>
                        <Check className="size-4 text-slate-400" />
                    </button>

                    <button
                        disabled={isSubmittingService}
                        onClick={() => onServiceCall("REQUEST_WATER")}
                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="text-base">💧</span>
                            <span>
                                {isAm
                                    ? "ቀዝቃዛ ውኃ እና ሶፍት አምጡ"
                                    : "Bring Cold Water & Napkins"}
                            </span>
                        </span>
                        <Check className="size-4 text-slate-400" />
                    </button>

                    <button
                        disabled={isSubmittingService}
                        onClick={() =>
                            onServiceCall("REQUEST_BILL", "TELEBIRR")
                        }
                        className="flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-500/10 p-3.5 text-left text-xs font-bold text-amber-950 hover:bg-amber-500/20 active:scale-98 transition-transform dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100"
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="text-base">📱</span>
                            <span>
                                {isAm
                                    ? "ሒሳብ ጠይቅ · በቴሌብር ክፈል"
                                    : "Request Bill · Pay Telebirr"}
                            </span>
                        </span>
                        <Check className="size-4 text-amber-600 dark:text-amber-400" />
                    </button>

                    <button
                        disabled={isSubmittingService}
                        onClick={() => onServiceCall("REQUEST_BILL", "CASH")}
                        className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 active:scale-98 transition-transform dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="text-base">💵</span>
                            <span>
                                {isAm
                                    ? "ሒሳብ ጠይቅ · በጥሬ ገንዘብ ክፈል"
                                    : "Request Bill · Pay Cash"}
                            </span>
                        </span>
                        <Check className="size-4 text-slate-400" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export function GuestWifiModal({
    open,
    isAm,
    config,
    onClose,
}: {
    open: boolean;
    isAm: boolean;
    config?: QrMenuConfig;
    onClose: () => void;
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-xs rounded-3xl bg-white p-6 shadow-2xl text-center dark:bg-slate-900 dark:text-slate-100">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                    <Wifi className="size-6" />
                </div>
                <h3 className="mt-3 text-base font-black text-slate-900 dark:text-slate-50">
                    {isAm ? "የእንግዳ ዋይፋይ" : "Guest Wi-Fi"}
                </h3>
                <div className="mt-4 rounded-2xl bg-slate-100 p-3.5 text-xs text-slate-800 space-y-1.5 dark:bg-slate-800 dark:text-slate-200">
                    <div>
                        <span className="text-slate-400 block text-[10px]">
                            {isAm ? "የኔትወርክ ስም" : "Network Name"}
                        </span>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-50">
                            {config?.wifiSsid}
                        </span>
                    </div>
                    {config?.wifiRequiresPassword || config?.wifiPassword ? (
                        <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
                            <span className="text-slate-400 block text-[10px]">
                                {isAm ? "የይለፍ ቃል" : "Password"}
                            </span>
                            <span className="text-[11px] text-amber-700 font-semibold dark:text-amber-300">
                                {isAm
                                    ? "የዋይፋይ የይለፍ ቃል ሠራተኞችን ይጠይቁ"
                                    : "Ask staff for the Wi‑Fi password"}
                            </span>
                        </div>
                    ) : (
                        <span className="text-[11px] text-emerald-600 font-semibold dark:text-emerald-400">
                            {isAm ? "የይለፍ ቃል አያስፈልግም" : "No password required"}
                        </span>
                    )}
                </div>
                <Button
                    onClick={onClose}
                    className="mt-4 w-full rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                    {isAm ? "ተከናውኗል" : "Done"}
                </Button>
            </div>
        </div>
    );
}

export function GuestFeedbackModal({
    open,
    isAm,
    tableDisplayName,
    tableLocationName,
    feedbackSubmitted,
    feedbackRating,
    onChangeRating,
    feedbackName,
    onChangeName,
    feedbackComment,
    onChangeComment,
    isSubmittingFeedback,
    onSubmitFeedback,
    onClose,
}: {
    open: boolean;
    isAm: boolean;
    tableDisplayName?: string;
    tableLocationName?: string | null;
    feedbackSubmitted: boolean;
    feedbackRating: number;
    onChangeRating: (rating: number) => void;
    feedbackName: string;
    onChangeName: (name: string) => void;
    feedbackComment: string;
    onChangeComment: (comment: string) => void;
    isSubmittingFeedback: boolean;
    onSubmitFeedback: () => Promise<void>;
    onClose: () => void;
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-sm rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl dark:bg-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                            <MessageSquarePlus className="size-4 text-amber-600 dark:text-amber-400" />
                            {isAm ? "አስተያየትዎን ያካፍሉ" : "Share Your Feedback"}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {tableDisplayName}
                            {tableLocationName ? ` · ${tableLocationName}` : ""}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {feedbackSubmitted ? (
                    <div className="py-8 text-center">
                        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                            <CheckCircle2 className="size-7" />
                        </div>
                        <h4 className="mt-3 text-sm font-black text-slate-900 dark:text-slate-50">
                            {isAm ? "እናመሰግናለን!" : "Thank you!"}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {isAm
                                ? "አስተያየትዎ ለአስተዳደሩ ተላልፏል።"
                                : "Your feedback has been shared with the management."}
                        </p>
                        <Button
                            onClick={onClose}
                            className="mt-5 w-full rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
                        >
                            {isAm ? "ተከናውኗል" : "Done"}
                        </Button>
                    </div>
                ) : (
                    <div className="mt-4 space-y-4">
                        <div className="text-center">
                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {isAm
                                    ? "አገልግሎታችንን እንዴት ይገመግሙታል?"
                                    : "How would you rate us?"}
                            </p>
                            <div className="mt-2 flex items-center justify-center gap-1.5">
                                {[1, 2, 3, 4, 5].map(star => (
                                    <button
                                        key={star}
                                        onClick={() => onChangeRating(star)}
                                        className="p-0.5 transition-transform active:scale-90"
                                        aria-label={`${star} star`}
                                    >
                                        <Star
                                            className={`size-8 ${
                                                star <= feedbackRating
                                                    ? "fill-amber-500 text-amber-500"
                                                    : "text-slate-300 dark:text-slate-600"
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {isAm ? "ስምዎ (አማራጭ)" : "Your name (optional)"}
                            </label>
                            <Input
                                value={feedbackName}
                                onChange={e => onChangeName(e.target.value)}
                                placeholder={isAm ? "ምሳሌ፡ ሰላም" : "e.g. Selam"}
                                className="mt-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {isAm
                                    ? "አስተያየትዎ (አማራጭ)"
                                    : "Your comment (optional)"}
                            </label>
                            <textarea
                                value={feedbackComment}
                                onChange={e => onChangeComment(e.target.value)}
                                rows={3}
                                placeholder={
                                    isAm
                                        ? "የወደዱትን ወይም እንዲሻሻል የሚፈልጉትን ይንገሩን..."
                                        : "Tell us what you loved or what we can improve…"
                                }
                                className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                            />
                        </div>

                        <Button
                            onClick={onSubmitFeedback}
                            disabled={
                                isSubmittingFeedback || feedbackRating < 1
                            }
                            className="w-full gap-2 rounded-2xl bg-amber-600 py-6 text-sm font-bold text-white hover:bg-amber-700 shadow-md disabled:opacity-60"
                        >
                            {isSubmittingFeedback ? (
                                <RestorchSpinner className="size-4 " />
                            ) : (
                                <Send className="size-4" />
                            )}
                            <span>
                                {isAm ? "አስተያየትን ላክ" : "Submit Feedback"}
                            </span>
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
