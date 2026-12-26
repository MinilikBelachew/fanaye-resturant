"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    Clock,
    Clock3,
    Edit3,
    Moon,
    Plus,
    Sparkles,
    Sunrise,
    Sunset,
    Trash2,
    X,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useCreateShiftDefinitionMutation,
    useDeleteShiftDefinitionMutation,
    useShiftDefinitionsQuery,
    useUpdateShiftDefinitionMutation,
} from "@/context/services/shiftsApi";
import type { ShiftDefinition } from "@/domains/identity/domain/shift";
import TwelveHourTimePicker from "@/components/custom/molecules/TwelveHourTimePicker";
import { apiErrorMessage } from "@/lib/apiError";
import { toast } from "@/lib/toast";
import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";

/** Normalize browser/API times ("7:00", "07:00:00") → "HH:mm". */
function normalizeHm(value: string): string {
    const match = /^(\d{1,2}):(\d{2})/.exec(String(value ?? "").trim());
    if (!match) return "";
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (
        !Number.isFinite(hours) ||
        !Number.isFinite(minutes) ||
        hours < 0 ||
        hours > 23 ||
        minutes < 0 ||
        minutes > 59
    ) {
        return "";
    }
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

interface PresetTemplate {
    id: "morning" | "afternoon" | "night";
    icon: typeof Sunrise;
    startLocalTime: string;
    endLocalTime: string;
    tag: string;
}

const PRESET_TEMPLATES: PresetTemplate[] = [
    {
        id: "morning",
        icon: Sunrise,
        startLocalTime: "07:00",
        endLocalTime: "15:00",
        tag: "07:00 – 15:00 (8h)",
    },
    {
        id: "afternoon",
        icon: Sunset,
        startLocalTime: "15:00",
        endLocalTime: "23:00",
        tag: "15:00 – 23:00 (8h)",
    },
    {
        id: "night",
        icon: Moon,
        startLocalTime: "23:00",
        endLocalTime: "07:00",
        tag: "23:00 – 07:00 (8h)",
    },
];

function calculateDuration(
    start: string,
    end: string,
): { hours: number; minutes: number; isOvernight: boolean } {
    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) {
        return { hours: 0, minutes: 0, isOvernight: false };
    }
    const startTotal = startH * 60 + startM;
    let endTotal = endH * 60 + endM;
    let isOvernight = false;
    if (endTotal <= startTotal) {
        endTotal += 24 * 60;
        isOvernight = true;
    }
    const diff = endTotal - startTotal;
    return {
        hours: Math.floor(diff / 60),
        minutes: diff % 60,
        isOvernight,
    };
}

export default function ShiftDefinitionsManager({
    basePath: _basePath = "/manager/staff",
}: {
    basePath?: string;
}) {
    const t = useTranslations("shiftManager");
    const tCommon = useTranslations("common");
    const isAmharic = useLocale() === "am";
    const ethField = isAmharic ? "formattedAm" : "formattedEn";
    const { data: response, isLoading, refetch } = useShiftDefinitionsQuery();
    const [createShift, { isLoading: creating }] =
        useCreateShiftDefinitionMutation();
    const [updateShift, { isLoading: updating }] =
        useUpdateShiftDefinitionMutation();
    const [deleteShift, { isLoading: deleting }] =
        useDeleteShiftDefinitionMutation();

    const shifts = useMemo(() => response?.data ?? [], [response?.data]);

    // Modal state for Create / Edit
    const [modalOpen, setModalOpen] = useState(false);
    const [editingShift, setEditingShift] = useState<ShiftDefinition | null>(
        null,
    );
    const [name, setName] = useState("");
    const [startLocalTime, setStartLocalTime] = useState("08:00");
    const [endLocalTime, setEndLocalTime] = useState("16:00");
    const [formError, setFormError] = useState("");

    // Modal state for Delete confirmation
    const [deleteTarget, setDeleteTarget] = useState<ShiftDefinition | null>(
        null,
    );

    const openCreateModal = () => {
        setEditingShift(null);
        setName("");
        setStartLocalTime("08:00");
        setEndLocalTime("16:00");
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (shift: ShiftDefinition) => {
        setEditingShift(shift);
        setName(shift.name);
        setStartLocalTime(
            normalizeHm(shift.startLocalTime) || shift.startLocalTime,
        );
        setEndLocalTime(normalizeHm(shift.endLocalTime) || shift.endLocalTime);
        setFormError("");
        setModalOpen(true);
    };

    const handleApplyPreset = async (preset: PresetTemplate) => {
        const presetName = t(`presets.${preset.id}.name`);
        try {
            await createShift({
                name: presetName,
                startLocalTime: preset.startLocalTime,
                endLocalTime: preset.endLocalTime,
                graceMinutes: 15,
            }).unwrap();
            toast.success(t("presetSuccess", { name: presetName }));
            void refetch();
        } catch (err: unknown) {
            toast.error(apiErrorMessage(err, t("presetError")));
        }
    };

    const handleSaveShift = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError("");

        const trimmedName = name.trim();
        if (!trimmedName) {
            setFormError(t("nameRequired"));
            return;
        }

        const startHm = normalizeHm(startLocalTime);
        const endHm = normalizeHm(endLocalTime);
        if (!startHm || !endHm) {
            setFormError(t("timeFormatError"));
            return;
        }

        try {
            if (editingShift) {
                await updateShift({
                    id: editingShift.id,
                    name: trimmedName,
                    startLocalTime: startHm,
                    endLocalTime: endHm,
                    graceMinutes: 15,
                }).unwrap();
                toast.success(t("shiftUpdated", { name: trimmedName }));
            } else {
                await createShift({
                    name: trimmedName,
                    startLocalTime: startHm,
                    endLocalTime: endHm,
                    graceMinutes: 15,
                }).unwrap();
                toast.success(t("shiftCreated", { name: trimmedName }));
            }
            setModalOpen(false);
            await refetch();
        } catch (err: unknown) {
            setFormError(apiErrorMessage(err, t("saveError")));
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteShift(deleteTarget.id).unwrap();
            toast.success(t("shiftRemoved", { name: deleteTarget.name }));
            setDeleteTarget(null);
            void refetch();
        } catch (err: unknown) {
            toast.error(apiErrorMessage(err, t("removeError")));
        }
    };

    const previewDuration = calculateDuration(startLocalTime, endLocalTime);

    return (
        <DashboardFrame>
            <div className="space-y-6 animate-in fade-in duration-200">
                {/* Header & Sub-Navigation */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <PageHeader
                        compact
                        eyebrow={t("eyebrow")}
                        title={t("title")}
                        description={t("description")}
                    />
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        <Button
                            type="button"
                            onClick={openCreateModal}
                            className="gap-2 shadow-xs"
                        >
                            <Plus className="size-4" />
                            {t("createCustomShift")}
                        </Button>
                    </div>
                </div>

                {/* 1-Click Quick Preset Templates */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles className="size-4 text-brand" />
                            <h2 className="text-sm font-normal tracking-tight text-foreground">
                                {t("recommendedTemplates")}
                            </h2>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                            {t("standardRotations")}
                        </span>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                        {PRESET_TEMPLATES.map(preset => {
                            const IconComponent = preset.icon;
                            const isInstalled = shifts.some(
                                s =>
                                    s.name.toLowerCase().includes(preset.id) ||
                                    (s.startLocalTime ===
                                        preset.startLocalTime &&
                                        s.endLocalTime === preset.endLocalTime),
                            );

                            return (
                                <div
                                    key={preset.id}
                                    className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-hairline bg-card p-4.5 transition-all duration-200 hover:border-brand-border hover:shadow-subtle"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                                                    <IconComponent className="size-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-normal tracking-tight text-foreground">
                                                        {t(
                                                            `presets.${preset.id}.name`,
                                                        )}
                                                    </h3>
                                                    <span className="text-[11px] font-normal text-slate-gray">
                                                        {preset.tag}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                                <span className="rounded-md border border-hairline bg-secondary/50 px-2 py-0.5 text-[11px] font-mono font-normal text-foreground">
                                                    {preset.startLocalTime} –{" "}
                                                    {preset.endLocalTime}
                                                </span>
                                                <span className="text-[10px] font-normal text-slate-gray">
                                                    {
                                                        formatEthiopianLocalTime(
                                                            preset.startLocalTime,
                                                        )[ethField]
                                                    }{" "}
                                                    –{" "}
                                                    {
                                                        formatEthiopianLocalTime(
                                                            preset.endLocalTime,
                                                        )[ethField]
                                                    }
                                                </span>
                                            </div>
                                        </div>

                                        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                                            {t(
                                                `presets.${preset.id}.description`,
                                            )}
                                        </p>
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-hairline/60 flex items-center justify-between">
                                        <span className="text-[11px] font-normal text-muted-foreground flex items-center gap-1">
                                            <Clock className="size-3 text-slate-gray" />
                                            {t("hours8")}
                                        </span>
                                        {isInstalled ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-normal text-emerald-600 dark:text-emerald-400">
                                                <CheckCircle2 className="size-3.5" />
                                                {t("activeTemplate")}
                                            </span>
                                        ) : (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 text-xs font-normal gap-1.5"
                                                disabled={creating}
                                                onClick={() =>
                                                    handleApplyPreset(preset)
                                                }
                                            >
                                                <Plus className="size-3" />
                                                {t("addTemplate")}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Active Shifts Table / List */}
                <div className="rounded-[22px] border border-hairline bg-card shadow-subtle overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4 sm:px-6 bg-secondary/30">
                        <div>
                            <h3 className="text-sm font-normal tracking-tight text-foreground">
                                {t("activeListTitle", {
                                    count: shifts.length,
                                })}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {t("activeListDesc")}
                            </p>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={openCreateModal}
                            className="h-8 text-xs font-normal gap-1.5"
                        >
                            <Plus className="size-3.5" />
                            {t("addCustomShiftBtn")}
                        </Button>
                    </div>

                    {isLoading ? (
                        <div className="p-8 text-center text-xs text-muted-foreground">
                            {t("loadingShifts")}
                        </div>
                    ) : shifts.length === 0 ? (
                        <div className="p-10 text-center space-y-3">
                            <Clock3 className="size-10 text-muted-foreground/40 mx-auto" />
                            <p className="text-sm font-normal text-foreground">
                                {t("emptyTitle")}
                            </p>
                            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                {t("emptyHint")}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-hairline">
                            {shifts.map(shift => {
                                const duration = calculateDuration(
                                    shift.startLocalTime,
                                    shift.endLocalTime,
                                );
                                return (
                                    <div
                                        key={shift.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => openEditModal(shift)}
                                        onKeyDown={e => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault();
                                                openEditModal(shift);
                                            }
                                        }}
                                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4.5 sm:px-6 hover:bg-secondary/20 transition-colors gap-3 cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground text-sm">
                                                <Clock3 className="size-5" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="text-sm font-normal text-foreground">
                                                        {shift.name}
                                                    </p>
                                                    {duration.isOvernight && (
                                                        <span className="rounded-md border border-hairline bg-secondary px-1.5 py-0.5 text-[10px] font-normal text-foreground">
                                                            {t(
                                                                "overnightBadge",
                                                            )}
                                                        </span>
                                                    )}
                                                    <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 text-[10px] font-normal">
                                                        {t("activeBadge")}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-0.5">
                                                    {t("shiftWindowDuration", {
                                                        hours: duration.hours,
                                                        minutesPart:
                                                            duration.minutes > 0
                                                                ? t(
                                                                      "minutesShort",
                                                                      {
                                                                          minutes:
                                                                              duration.minutes,
                                                                      },
                                                                  )
                                                                : "",
                                                    })}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-5">
                                            <div className="text-right">
                                                <div className="flex items-center gap-1.5 font-mono text-sm font-normal text-foreground">
                                                    <span>
                                                        {shift.startLocalTime}
                                                    </span>
                                                    <ArrowRight className="size-3 text-muted-foreground" />
                                                    <span>
                                                        {shift.endLocalTime}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                                    {
                                                        formatEthiopianLocalTime(
                                                            shift.startLocalTime,
                                                        )[ethField]
                                                    }{" "}
                                                    –{" "}
                                                    {
                                                        formatEthiopianLocalTime(
                                                            shift.endLocalTime,
                                                        )[ethField]
                                                    }
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        openEditModal(shift);
                                                    }}
                                                    className="flex size-8 items-center justify-center rounded-lg border border-hairline text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                                                    title={t("editShiftAria")}
                                                >
                                                    <Edit3 className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        setDeleteTarget(shift);
                                                    }}
                                                    className="flex size-8 items-center justify-center rounded-lg border border-hairline text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                                                    title={t("deleteShiftAria")}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Guidance / Best Practice Note */}
                <div className="rounded-2xl border border-hairline bg-secondary/30 p-4 text-xs text-foreground flex items-start gap-3">
                    <AlertCircle className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
                    <div>
                        <p className="font-normal text-foreground">
                            {t("continuityTitle")}
                        </p>
                        <p className="mt-0.5 leading-relaxed text-muted-foreground">
                            {t("continuityBody")}
                        </p>
                    </div>
                </div>
            </div>

            {/* Create / Edit Modal Dialog */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between border-b border-hairline px-6 py-4 bg-secondary/30">
                            <div className="flex items-center gap-2.5">
                                <Clock3 className="size-5 text-brand" />
                                <h3 className="text-base font-normal text-foreground">
                                    {editingShift
                                        ? t("editModalTitle")
                                        : t("createModalTitle")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSaveShift}
                            className="p-6 space-y-4"
                        >
                            {formError && (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300 flex items-center gap-2">
                                    <AlertCircle className="size-4 shrink-0" />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-normal text-foreground mb-1.5">
                                    {t("shiftNameLabel")}
                                </label>
                                <Input
                                    type="text"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder={t("shiftNamePlaceholder")}
                                    required
                                    className="h-10"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-normal text-foreground mb-1.5">
                                        {t("startLocalTime")}
                                    </label>
                                    <TwelveHourTimePicker
                                        value={startLocalTime}
                                        onChange={v =>
                                            setStartLocalTime(
                                                normalizeHm(v ?? "") ||
                                                    startLocalTime,
                                            )
                                        }
                                        className="h-10"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-normal text-foreground mb-1.5">
                                        {t("endLocalTime")}
                                    </label>
                                    <TwelveHourTimePicker
                                        value={endLocalTime}
                                        onChange={v =>
                                            setEndLocalTime(
                                                normalizeHm(v ?? "") ||
                                                    endLocalTime,
                                            )
                                        }
                                        className="h-10"
                                    />
                                </div>
                            </div>

                            {/* Ethiopian Local Time preview */}
                            <div className="rounded-xl border border-hairline bg-secondary/30 p-2.5 text-xs text-foreground flex items-center justify-between">
                                <span className="text-muted-foreground">
                                    {t("ethLocalTimePreview")}
                                </span>
                                <span className="font-normal font-mono text-foreground">
                                    {
                                        formatEthiopianLocalTime(
                                            startLocalTime,
                                        )[ethField]
                                    }{" "}
                                    –{" "}
                                    {
                                        formatEthiopianLocalTime(endLocalTime)[
                                            ethField
                                        ]
                                    }
                                </span>
                            </div>

                            {/* Duration preview */}
                            <div className="rounded-xl bg-secondary/50 p-3 text-xs flex items-center justify-between text-muted-foreground">
                                <span>{t("calculatedDuration")}</span>
                                <span className="font-normal text-foreground flex items-center gap-1.5">
                                    {t("durationHoursValue", {
                                        hours: previewDuration.hours,
                                        minutesPart:
                                            previewDuration.minutes > 0
                                                ? t("durationMinutesPart", {
                                                      minutes:
                                                          previewDuration.minutes,
                                                  })
                                                : "",
                                    })}
                                    {previewDuration.isOvernight && (
                                        <Badge
                                            variant="outline"
                                            className="text-[10px] py-0 px-1.5 font-normal"
                                        >
                                            {t("overnightBadge")}
                                        </Badge>
                                    )}
                                </span>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-hairline">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setModalOpen(false)}
                                >
                                    {tCommon("cancel")}
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={creating || updating}
                                >
                                    {creating || updating
                                        ? t("removing").replace("...", "") &&
                                          tCommon("loading")
                                        : editingShift
                                          ? t("saveChanges")
                                          : t("createShiftBtn")}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-hairline bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-150">
                        <div className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400 mx-auto">
                            <Trash2 className="size-6" />
                        </div>
                        <h4 className="mt-4 text-center text-base font-normal text-foreground">
                            {t("deleteModalTitle")}
                        </h4>
                        <p className="mt-1.5 text-center text-xs text-muted-foreground">
                            {t("deleteModalBody", {
                                name: deleteTarget.name,
                                start: deleteTarget.startLocalTime,
                                end: deleteTarget.endLocalTime,
                            })}
                        </p>

                        <div className="mt-6 flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                className="flex-1"
                                onClick={() => setDeleteTarget(null)}
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                className="flex-1"
                                disabled={deleting}
                                onClick={handleDelete}
                            >
                                {deleting ? t("removing") : t("confirmDelete")}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardFrame>
    );
}
