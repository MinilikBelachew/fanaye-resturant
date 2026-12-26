"use client";

import { CalendarPlus, LogIn, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { type HotelRoom } from "@/context/services/roomsApi";
import { cn } from "@/lib/utils";
import BookingDetailsForm from "./booking/BookingDetailsForm";
import BookingRoomPicker from "./booking/BookingRoomPicker";
import { useBookingSheet } from "./booking/useBookingSheet";

// ── Unified Walk-In Check-In & Advance Reservation Sheet ─────────────────────
export default function BookingSheet({
    mode,
    open,
    rooms,
    breakfastEnabled,
    preselectedRoomId,
    onClose,
    onCreated,
}: {
    mode: "checkin" | "reserve";
    open: boolean;
    rooms: HotelRoom[];
    breakfastEnabled: boolean;
    /** When set (e.g. from room board click), skip room picker and open details. */
    preselectedRoomId?: string | null;
    onClose: () => void;
    onCreated?: (stayId: string) => void;
}) {
    const t = useTranslations("rooms");
    const state = useBookingSheet({
        mode,
        open,
        rooms,
        preselectedRoomId,
        onClose,
        onCreated,
    });

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label={t("closeAria")}
            />
            <aside
                className={cn(
                    "absolute inset-y-0 right-0 z-10 flex h-full max-w-[calc(100vw-0.5rem)] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-250",
                    state.step === "rooms"
                        ? "w-full sm:w-[40rem]"
                        : "w-[34rem]",
                )}
            >
                <div className="flex items-start justify-between border-b border-hairline px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                            {state.isReserve ? (
                                <CalendarPlus className="size-4" />
                            ) : (
                                <LogIn className="size-4" />
                            )}
                        </div>
                        <div>
                            <h2 className="text-[16px] font-semibold">
                                {state.step === "rooms"
                                    ? t("booking.selectRoomTitle")
                                    : state.isReserve
                                      ? t("booking.reserveDetailsTitle")
                                      : t("booking.checkInDetailsTitle")}
                            </h2>
                            <p className="text-[12px] text-slate-gray">
                                {state.step === "rooms"
                                    ? t("booking.selectRoomSubtitle", {
                                          count: state.availableCount,
                                      })
                                    : state.isReserve
                                      ? t("booking.reserveOptionalSubtitle")
                                      : t("booking.checkInOptionalSubtitle")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {state.step === "rooms" ? (
                    <BookingRoomPicker state={state} onClose={onClose} />
                ) : (
                    <BookingDetailsForm
                        state={state}
                        breakfastEnabled={breakfastEnabled}
                        onClose={onClose}
                    />
                )}
            </aside>
        </div>
    );
}
