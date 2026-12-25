"use client";
import { asApiError } from "@/lib/apiError";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useGetFloorKioskSettingsQuery,
    usePairFloorKioskDeviceMutation,
    useUpdateFloorKioskSettingsMutation,
    type FloorKioskViewMode,
} from "@/context/services/floorKioskApi";
import { Link, useRouter } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import {
    ArrowUpRight,
    CheckCircle2,
    Clock,
    LayoutGrid,
    Lock,
    Save,
    Settings2,
    TabletSmartphone,
    Unlink,
    Users,
    X,
} from "lucide-react";

const KIOSK_TOKEN_KEY = "restorch_floor_kiosk_token";
const KIOSK_TENANT_KEY = "restorch_floor_kiosk_tenant_id";
const KIOSK_BRANCH_NAME_KEY = "restorch_floor_kiosk_branch_name";
const KIOSK_PAIRED_KEY = "restorch_floor_kiosk_paired";

export default function FloorKioskSettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const t = useTranslations("floorKioskSettings");
    const router = useRouter();
    const { data, isLoading } = useGetFloorKioskSettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateFloorKioskSettingsMutation();
    const [pairDevice, { isLoading: isPairing }] =
        usePairFloorKioskDeviceMutation();

    const [pin, setPin] = useState("");
    const [clearPin, setClearPin] = useState(false);
    const [viewMode, setViewMode] = useState<FloorKioskViewMode>("TABLE_GRID");
    const [overdueMinutes, setOverdueMinutes] = useState("3");
    const [isPairedHere, setIsPairedHere] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            setIsPairedHere(localStorage.getItem(KIOSK_PAIRED_KEY) === "1");
        }
    }, []);

    useEffect(() => {
        if (data) {
            setPin("");
            setClearPin(false);
            setViewMode(data.floorKioskViewMode ?? "TABLE_GRID");
            setOverdueMinutes(String(data.readyOverdueMinutes ?? 3));
        }
    }, [data]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedPin = pin.trim();
        if (trimmedPin && !/^\d{4}$/.test(trimmedPin)) {
            toast.error(t("pinValidation"));
            return;
        }
        try {
            await updateSettings({
                branchId,
                ...(trimmedPin
                    ? { floorKioskPin: trimmedPin }
                    : clearPin
                      ? { floorKioskPin: null }
                      : {}),
                floorKioskViewMode: viewMode,
                readyOverdueMinutes: Math.min(
                    Math.max(Number(overdueMinutes) || 3, 1),
                    60,
                ),
            }).unwrap();
            toast.success(t("settingsSaved"));
            setPin("");
            setClearPin(false);
            setSheetOpen(false);
        } catch (err: unknown) {
            toast.error(asApiError(err).data?.message || t("saveFailed"));
        }
    };

    const handlePairThisTablet = async () => {
        try {
            const res = await pairDevice(
                branchId ? { branchId } : undefined,
            ).unwrap();
            localStorage.setItem(KIOSK_TOKEN_KEY, res.kioskToken);
            localStorage.setItem(KIOSK_TENANT_KEY, res.tenantId);
            localStorage.setItem(KIOSK_BRANCH_NAME_KEY, res.branchName);
            localStorage.setItem(KIOSK_PAIRED_KEY, "1");
            setIsPairedHere(true);
            toast.success(t("pairedSuccess", { branchName: res.branchName }));
            router.push("/floor-kiosk");
        } catch (err: unknown) {
            toast.error(asApiError(err).data?.message || t("pairFailed"));
        }
    };

    const handleUnpairThisTablet = () => {
        localStorage.removeItem(KIOSK_PAIRED_KEY);
        localStorage.removeItem(KIOSK_TOKEN_KEY);
        setIsPairedHere(false);
        toast.success(t("unpairedSuccess"));
    };

    const pinSet = Boolean(data?.floorKioskPinSet || pin.trim());
    const layoutLabel =
        (data?.floorKioskViewMode ?? viewMode) === "WAITER_LIST"
            ? t("summaryWaiterList")
            : t("summaryTableGrid");

    return (
        <>
            {/* Compact summary bar — Tables stay visible */}
            <div className="rounded-2xl border border-hairline bg-card px-3 py-2.5 shadow-subtle sm:px-4 sm:py-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400">
                            <TabletSmartphone className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="truncate text-[12px] font-normal text-foreground sm:text-sm sm:font-medium">
                                {t("titleShort")}
                            </h3>
                            {isLoading ? (
                                <div className="mt-1 h-3 w-40 animate-pulse rounded bg-muted/50" />
                            ) : (
                                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                    {pinSet
                                        ? t("summaryPinSet")
                                        : t("summaryPinOff")}
                                    {" · "}
                                    {layoutLabel}
                                    {isPairedHere
                                        ? ` · ${t("tabletPaired")}`
                                        : ""}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
                        <Link
                            href="/floor-kiosk"
                            target="_blank"
                            className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground transition hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-400 sm:h-9 sm:px-3 sm:text-xs"
                        >
                            <span>{t("openSharedFloor")}</span>
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => setSheetOpen(true)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground hover:opacity-90 sm:h-9 sm:px-3 sm:text-xs"
                        >
                            <Settings2 className="size-3.5" />
                            <span>{t("openSettings")}</span>
                        </button>
                    </div>
                </div>
            </div>

            {sheetOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <button
                        type="button"
                        aria-label={t("closeSettings")}
                        className="absolute inset-0 cursor-default"
                        onClick={() => setSheetOpen(false)}
                    />
                    <aside className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-2xl animate-in slide-in-from-right duration-300">
                        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3.5 sm:px-5">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-600">
                                    <TabletSmartphone className="size-4" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="truncate text-[15px] font-bold text-foreground">
                                        {t("title")}
                                    </h3>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {t("sheetSubtitle")}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSheetOpen(false)}
                                className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSave}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
                                <p className="text-[12px] leading-relaxed text-muted-foreground">
                                    {t("description")}
                                </p>

                                {isLoading ? (
                                    <div className="h-24 animate-pulse rounded-xl bg-muted/40" />
                                ) : (
                                    <>
                                        <div>
                                            <label className="mb-2 block text-[11px] font-semibold text-muted-foreground">
                                                {t("viewModeLabel")}
                                            </label>
                                            <div className="grid grid-cols-1 gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setViewMode(
                                                            "TABLE_GRID",
                                                        )
                                                    }
                                                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                                                        viewMode ===
                                                        "TABLE_GRID"
                                                            ? "border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/40"
                                                            : "border-border bg-background hover:bg-secondary/40"
                                                    }`}
                                                >
                                                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-600">
                                                        <LayoutGrid className="size-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-foreground">
                                                            {t(
                                                                "viewModeTableGrid",
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                            {t(
                                                                "viewModeTableGridDesc",
                                                            )}
                                                        </p>
                                                    </div>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setViewMode(
                                                            "WAITER_LIST",
                                                        )
                                                    }
                                                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                                                        viewMode ===
                                                        "WAITER_LIST"
                                                            ? "border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/40"
                                                            : "border-border bg-background hover:bg-secondary/40"
                                                    }`}
                                                >
                                                    <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600">
                                                        <Users className="size-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-foreground">
                                                            {t(
                                                                "viewModeWaiterList",
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                            {t(
                                                                "viewModeWaiterListDesc",
                                                            )}
                                                        </p>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div>
                                                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                                                    <Lock className="size-3" />
                                                    <span>{t("pinLabel")}</span>
                                                </label>
                                                <input
                                                    type="password"
                                                    inputMode="numeric"
                                                    maxLength={4}
                                                    value={pin}
                                                    onChange={e => {
                                                        setClearPin(false);
                                                        setPin(
                                                            e.target.value
                                                                .replace(
                                                                    /\D/g,
                                                                    "",
                                                                )
                                                                .slice(0, 4),
                                                        );
                                                    }}
                                                    placeholder={
                                                        data?.floorKioskPinSet
                                                            ? t(
                                                                  "pinPlaceholderSet",
                                                              )
                                                            : t(
                                                                  "pinPlaceholder",
                                                              )
                                                    }
                                                    className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-mono outline-none focus:border-primary"
                                                />
                                                {data?.floorKioskPinSet ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setPin("");
                                                            setClearPin(true);
                                                        }}
                                                        className="mt-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                                                    >
                                                        {clearPin
                                                            ? t("pinWillClear")
                                                            : t("clearPin")}
                                                    </button>
                                                ) : null}
                                            </div>

                                            <div>
                                                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                                                    <Clock className="size-3" />
                                                    <span>
                                                        {t("turnRedLabel")}
                                                    </span>
                                                </label>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={60}
                                                    value={overdueMinutes}
                                                    onChange={e =>
                                                        setOverdueMinutes(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-mono outline-none focus:border-primary"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="rounded-xl border border-hairline bg-secondary/30 p-3">
                                    <p className="text-[12px] font-semibold text-foreground">
                                        {t("option1Title")}
                                    </p>
                                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                                        {t("option1Desc")}
                                    </p>
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        {isPairedHere ? (
                                            <>
                                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                                    <CheckCircle2 className="size-3.5" />
                                                    <span>
                                                        {t("tabletPaired")}
                                                    </span>
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={
                                                        handleUnpairThisTablet
                                                    }
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                                                >
                                                    <Unlink className="size-3.5" />
                                                    <span>
                                                        {t("unpairTablet")}
                                                    </span>
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={isPairing}
                                                onClick={handlePairThisTablet}
                                                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                                            >
                                                <TabletSmartphone className="size-3.5" />
                                                <span>
                                                    {isPairing
                                                        ? t("pairing")
                                                        : t("pairThisTablet")}
                                                </span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 border-t border-hairline px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
                                <button
                                    type="button"
                                    onClick={() => setSheetOpen(false)}
                                    className="h-10 rounded-xl border border-border px-4 text-[13px] font-medium hover:bg-secondary"
                                >
                                    {t("closeSettings")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSaving || isLoading}
                                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 sm:min-w-[140px]"
                                >
                                    <Save className="size-3.5" />
                                    <span>
                                        {isSaving
                                            ? t("saving")
                                            : t("saveKioskPin")}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            ) : null}
        </>
    );
}
