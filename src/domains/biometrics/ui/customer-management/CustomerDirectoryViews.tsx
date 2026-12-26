"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
    Building2,
    Calendar,
    Crown,
    Edit2,
    Phone,
    Sparkles,
    Tag,
    Trash2,
    UserCheck,
    Users,
    Video,
} from "lucide-react";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CustomerBiometricProfile } from "@/context/services/biometricsApi";
import { getVipPerks } from "./biometricsHelpers";

export function CustomerDirectoryViews({
    viewMode,
    items,
    isLoading,
    onStartLiveCamera,
    onOpenEdit,
    onDelete,
}: {
    viewMode: "cards" | "table";
    items: CustomerBiometricProfile[];
    isLoading: boolean;
    onStartLiveCamera: () => void;
    onOpenEdit: (c: CustomerBiometricProfile) => void;
    onDelete: (id: string, name: string) => void;
}) {
    const tBio = useTranslations("biometrics");
    const tableColumns = useMemo<
        DataTableColumn<CustomerBiometricProfile>[]
    >(() => {
        return [
            {
                id: "photo",
                header: tBio("colPhoto"),
                className: "w-14",
                cell: c => (
                    <div className="size-11 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm">
                        {c.avatarUrl ? (
                            <img
                                src={c.avatarUrl}
                                alt={c.displayName || c.customerCode}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <UserCheck className="size-5 text-slate-400" />
                        )}
                    </div>
                ),
            },
            {
                id: "identity",
                header: tBio("colGuestNameCode"),
                sortValue: c => c.displayName || c.customerCode,
                cell: c => (
                    <div>
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">
                            {c.displayName || (
                                <span
                                    onClick={() => onOpenEdit(c)}
                                    className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer italic text-xs font-normal"
                                >
                                    {tBio("unnamedClickToName")}
                                </span>
                            )}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                            #{c.customerCode}
                        </div>
                    </div>
                ),
            },
            {
                id: "vipTier",
                header: tBio("colVipTier"),
                sortValue: c => c.vipTier,
                cell: c => {
                    const perks = getVipPerks(c.vipTier, c.totalVisits, tBio);
                    return (
                        <div className="space-y-0.5">
                            <Badge
                                className={`${perks.badgeColor} text-[10px] gap-1 font-semibold`}
                            >
                                {c.vipTier === "VVIP" && (
                                    <Sparkles className="size-3" />
                                )}
                                {c.vipTier === "VIP" && (
                                    <Crown className="size-3" />
                                )}
                                {perks.tierLabel}
                            </Badge>
                            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                <Tag className="size-3" />
                                {perks.discountLabel}
                            </div>
                        </div>
                    );
                },
            },
            {
                id: "visits",
                header: tBio("colVisitsLoyalty"),
                sortValue: c => c.totalVisits,
                cell: c => {
                    const perks = getVipPerks(c.vipTier, c.totalVisits, tBio);
                    return (
                        <div className="w-36 space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                                <span>
                                    {tBio("visitCount", {
                                        count: c.totalVisits,
                                    })}
                                </span>
                                <span className="text-[10px] font-normal text-slate-400">
                                    {perks.progressPercent}%
                                </span>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                                <div
                                    className="bg-amber-500 h-1.5 rounded-full"
                                    style={{
                                        width: `${perks.progressPercent}%`,
                                    }}
                                />
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                                {perks.nextTierText}
                            </div>
                        </div>
                    );
                },
            },
            {
                id: "branch",
                header: tBio("colEnrolledBranch"),
                cell: c => (
                    <Badge
                        variant="outline"
                        className="text-xs font-normal border-slate-300 dark:border-slate-700"
                    >
                        <Building2 className="size-3 mr-1 text-slate-400" />
                        {c.branch?.name || tBio("fallbackBranch")}
                    </Badge>
                ),
            },
            {
                id: "phone",
                header: tBio("colPhone"),
                cell: c => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                        {c.phone || (
                            <span className="text-slate-400 italic">
                                {tBio("noPhone")}
                            </span>
                        )}
                    </span>
                ),
            },
            {
                id: "notes",
                header: tBio("colPreferences"),
                cell: c => (
                    <div className="max-w-xs text-xs text-amber-700 dark:text-amber-300/90 truncate">
                        {c.notes || (
                            <span className="text-slate-400 italic font-normal">
                                {tBio("noneRecorded")}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                id: "lastVisitAt",
                header: tBio("colLastSeen"),
                sortValue: c => new Date(c.lastVisitAt).getTime(),
                cell: c => (
                    <span className="text-xs text-slate-400">
                        {new Date(c.lastVisitAt).toLocaleDateString()}
                    </span>
                ),
            },
            {
                id: "actions",
                header: tBio("colActions"),
                className: "w-20 text-right",
                cell: c => (
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onOpenEdit(c)}
                            className="size-7 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                            title={tBio("editProfile")}
                        >
                            <Edit2 className="size-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                                onDelete(c.id, c.displayName || c.customerCode)
                            }
                            className="size-7 text-slate-400 hover:text-rose-500"
                            title={tBio("deleteProfile")}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                ),
            },
        ];
    }, [tBio, onOpenEdit, onDelete]);

    if (viewMode === "table") {
        return (
            <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
                <CardContent className="p-0">
                    <DataTable
                        columns={tableColumns}
                        data={items}
                        rowKey={row => row.id}
                        empty={
                            <div className="py-12 text-center text-slate-500 space-y-2">
                                <UserCheck className="size-8 mx-auto text-slate-400" />
                                <p className="text-sm font-semibold">
                                    {tBio("emptyTitle")}
                                </p>
                                <p className="text-xs text-slate-400">
                                    {tBio("emptyDesc")}
                                </p>
                            </div>
                        }
                        showColumnToggle={true}
                        searchPlaceholder={null}
                    />
                </CardContent>
            </Card>
        );
    }

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                    <Card
                        key={i}
                        className="animate-pulse h-44 bg-slate-100 dark:bg-slate-900/60"
                    />
                ))}
            </div>
        );
    }

    if (!items.length) {
        return (
            <Card className="text-center py-12 border-dashed border-2">
                <CardContent className="space-y-3">
                    <div className="p-3 bg-amber-500/10 text-amber-500 rounded-full w-fit mx-auto">
                        <Users className="size-8" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                        {tBio("emptyCardsTitle")}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        {tBio("emptyCardsDesc")}
                    </p>
                    <Button
                        onClick={onStartLiveCamera}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 text-xs"
                    >
                        <Video className="size-3.5" />
                        {tBio("startLiveCameraScanner")}
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((c: CustomerBiometricProfile) => {
                const perks = getVipPerks(c.vipTier, c.totalVisits, tBio);
                return (
                    <Card
                        key={c.id}
                        className="group hover:border-amber-500/50 transition-all duration-200 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow"
                    >
                        <CardContent className="p-4 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    {/* Customer Photo Thumbnail */}
                                    <div className="size-13 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 group-hover:border-amber-500/40 transition shrink-0 shadow-sm flex items-center justify-center">
                                        {c.avatarUrl ? (
                                            <img
                                                src={c.avatarUrl}
                                                alt={
                                                    c.displayName ||
                                                    c.customerCode
                                                }
                                                loading="lazy"
                                                decoding="async"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <UserCheck className="size-6 text-slate-400" />
                                        )}
                                    </div>

                                    <div className="space-y-0.5">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded border border-slate-200 dark:border-slate-750">
                                                #{c.customerCode}
                                            </span>
                                            <Badge
                                                className={`${perks.badgeColor} text-[10px] gap-1`}
                                            >
                                                {c.vipTier === "VVIP" && (
                                                    <Sparkles className="size-3" />
                                                )}
                                                {c.vipTier === "VIP" && (
                                                    <Crown className="size-3" />
                                                )}
                                                {perks.tierLabel}
                                            </Badge>
                                        </div>

                                        <h4 className="font-semibold text-slate-900 dark:text-white pt-1 text-sm">
                                            {c.displayName ? (
                                                c.displayName
                                            ) : (
                                                <span
                                                    onClick={() =>
                                                        onOpenEdit(c)
                                                    }
                                                    className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer flex items-center gap-1 italic text-xs font-normal"
                                                >
                                                    <Edit2 className="size-3" />
                                                    {tBio("unnamedCardTitle")}
                                                </span>
                                            )}
                                        </h4>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onOpenEdit(c)}
                                        className="size-7 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                        title={tBio("editProfile")}
                                    >
                                        <Edit2 className="size-3.5" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                            onDelete(
                                                c.id,
                                                c.displayName || c.customerCode,
                                            )
                                        }
                                        className="size-7 text-slate-400 hover:text-rose-500"
                                        title={tBio("removeBiometricProfile")}
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                </div>
                            </div>

                            {/* VIP Discount & Progress Callout */}
                            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1.5">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Tag className="size-3 text-amber-500" />
                                        {tBio("perkPrefix")}
                                    </span>
                                    <strong className="text-amber-600 dark:text-amber-400 font-semibold">
                                        {perks.discountLabel}
                                    </strong>
                                </div>

                                <div className="space-y-1">
                                    <div className="flex justify-between text-[10px] text-slate-400">
                                        <span>
                                            {tBio("visitCount", {
                                                count: c.totalVisits,
                                            })}
                                        </span>
                                        <span>{perks.nextTierText}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                                        <div
                                            className="bg-amber-500 h-1.5 rounded-full"
                                            style={{
                                                width: `${perks.progressPercent}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                                    <Calendar className="size-3.5 text-emerald-500 shrink-0" />
                                    <span>
                                        {tBio("visitCount", {
                                            count: c.totalVisits,
                                        })}
                                    </span>
                                </div>

                                {c.phone ? (
                                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 truncate">
                                        <Phone className="size-3.5 text-blue-500 shrink-0" />
                                        <span className="truncate">
                                            {c.phone}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="text-[11px] text-slate-400 italic">
                                        {tBio("noPhone")}
                                    </div>
                                )}
                            </div>

                            {c.notes && (
                                <p className="text-[11px] text-amber-700/90 dark:text-amber-300/80 bg-amber-500/5 dark:bg-amber-500/10 p-2 rounded border border-amber-500/20 line-clamp-2">
                                    <strong>{tBio("prefersPrefix")}</strong>{" "}
                                    {c.notes}
                                </p>
                            )}

                            <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                                <span>
                                    {tBio("enrolledPrefix")}{" "}
                                    {c.branch?.name || tBio("fallbackBranch")}
                                </span>
                                <span>
                                    {tBio("lastPrefix")}{" "}
                                    {new Date(
                                        c.lastVisitAt,
                                    ).toLocaleDateString()}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
