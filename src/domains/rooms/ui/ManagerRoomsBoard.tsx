"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import {
    BarChart3,
    BedDouble,
    CalendarCheck,
    Coffee,
    ConciergeBell,
    Plus,
    Settings2,
    Sparkles,
    User,
} from "lucide-react";
import { type HotelRoom } from "@/context/services/roomsApi";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { formatRoomType, RoomStatusBadge } from "./RoomPaymentFields";
import RoomFormSheet from "./manager-rooms/RoomFormSheet";
import RoomsSettingsPanel from "./manager-rooms/RoomsSettingsPanel";
import { useManagerRooms } from "./manager-rooms/useManagerRooms";

// ── Board ─────────────────────────────────────────────────────────────────────
export default function ManagerRoomsBoard() {
    const t = useTranslations("rooms");
    const router = useRouter();
    const pathname = usePathname();
    const isReceptionist = pathname.startsWith("/receptionist");
    const basePath = isReceptionist
        ? "/receptionist"
        : pathname.startsWith("/owner/")
          ? "/owner"
          : "/manager";
    const frontDeskHref = isReceptionist
        ? "/receptionist"
        : `${basePath}/front-desk`;
    const reportsHref = isReceptionist
        ? "/receptionist/reports"
        : `${basePath}/rooms/reports`;

    const {
        settings,
        settingsLoading,
        enabled,
        rooms,
        roomsLoading,
        waiters,
        coverages,
        savingSettings,
        markingClean,
        savingCov,
        sheetOpen,
        setSheetOpen,
        editingRoom,
        setEditingRoom,
        showSettings,
        setShowSettings,
        covFloor,
        setCovFloor,
        covWaiterId,
        setCovWaiterId,
        available,
        occupied,
        cleaning,
        distinctFloors,
        toggleFeature,
        handleMarkClean,
        onArchive,
        handleAddCoverage,
        deleteCoverage,
    } = useManagerRooms();

    const columns = useMemo<DataTableColumn<HotelRoom>[]>(
        () => [
            {
                id: "room",
                header: t("managerRooms.colRoom"),
                sortValue: row => row.roomNumber,
                cell: row => (
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                row.status === "OCCUPIED"
                                    ? "bg-brand-soft text-brand"
                                    : row.status === "CLEANING"
                                      ? "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                                      : "bg-secondary text-slate-gray",
                            )}
                        >
                            <BedDouble className="size-4" />
                        </div>
                        <div>
                            <p className="text-[13px] font-semibold text-foreground">
                                {t("roomNumber", { number: row.roomNumber })}
                                <span className="ml-1.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-slate-gray">
                                    {formatRoomType(row.roomType, t)}
                                </span>
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {[
                                    row.floor
                                        ? t("managerRooms.floorLine", {
                                              floor: row.floor,
                                          })
                                        : null,
                                    row.wing
                                        ? t("managerRooms.wingLine", {
                                              wing: row.wing,
                                          })
                                        : null,
                                    t("managerRooms.maxGuestsLine", {
                                        count: row.maxGuests || 2,
                                    }),
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                id: "rate",
                header: t("managerRooms.colRateNight"),
                sortValue: row => row.pricePerNight,
                cell: row => (
                    <div className="tabular-nums">
                        <p className="text-[13px] font-semibold text-foreground">
                            {formatEtb(row.pricePerNight)}
                        </p>
                        {(row.dayUseRate > 0 || row.hourlyRate > 0) && (
                            <p className="text-[10px] text-slate-gray">
                                {row.hourlyRate > 0
                                    ? t("managerRooms.hrSuffix", {
                                          rate: formatEtb(row.hourlyRate),
                                      })
                                    : ""}
                                {row.hourlyRate > 0 && row.dayUseRate > 0
                                    ? " · "
                                    : ""}
                                {row.dayUseRate > 0
                                    ? t("managerRooms.dayPrefix", {
                                          rate: formatEtb(row.dayUseRate),
                                      })
                                    : ""}
                            </p>
                        )}
                        {row.breakfastRatePerNight > 0 && (
                            <p className="text-[10px] text-slate-gray">
                                {t("managerRooms.breakfastPlusLine", {
                                    rate: formatEtb(row.breakfastRatePerNight),
                                })}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                id: "status",
                header: t("managerRooms.colStatus"),
                sortValue: row => row.status,
                cell: row => <RoomStatusBadge status={row.status} />,
            },
            {
                id: "guest",
                header: t("managerRooms.colGuestBooking"),
                cell: row => (
                    <div className="space-y-0.5">
                        {row.guestName ? (
                            <div className="flex items-center gap-1.5 text-[12px] font-medium text-foreground">
                                <User className="size-3.5 text-brand" />
                                {row.guestName}
                                {row.mealPlan === "BREAKFAST" ? (
                                    <Coffee className="size-3.5 text-amber-500" />
                                ) : null}
                            </div>
                        ) : null}
                        {row.nextReservation ? (
                            <div className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-300">
                                <CalendarCheck className="size-3" />
                                <span>
                                    {row.nextReservation.guestName} (
                                    {new Date(
                                        row.nextReservation.plannedCheckInAt,
                                    ).toLocaleDateString("en-GB", {
                                        day: "numeric",
                                        month: "short",
                                    })}
                                    )
                                    {row.upcomingReservationsCount > 1
                                        ? ` +${row.upcomingReservationsCount - 1}`
                                        : ""}
                                </span>
                            </div>
                        ) : !row.guestName ? (
                            <span className="text-[12px] text-slate-gray">
                                —
                            </span>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "waiter",
                header: t("managerRooms.colWaiter"),
                cell: row =>
                    row.defaultWaiterName ? (
                        <span className="text-[12px] text-foreground">
                            {row.defaultWaiterName}
                        </span>
                    ) : (
                        <span className="text-[12px] text-slate-gray">
                            {t("managerRooms.floorRule")}
                        </span>
                    ),
            },
            {
                id: "actions",
                header: "",
                cell: row => (
                    <div className="flex items-center justify-end gap-1.5">
                        {row.status === "CLEANING" && (
                            <button
                                type="button"
                                disabled={markingClean}
                                onClick={e => {
                                    e.stopPropagation();
                                    void handleMarkClean(row);
                                }}
                                className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                                <Sparkles className="size-3" />
                                {t("frontDesk.markCleanBtn")}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                setEditingRoom(row);
                                setSheetOpen(true);
                            }}
                            className="h-7 rounded-lg border border-hairline px-2 text-[12px] font-medium hover:border-foreground/20"
                        >
                            {t("managerRooms.editBtn")}
                        </button>
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                router.push(
                                    `${basePath}/rooms/${row.id}` as never,
                                );
                            }}
                            className="h-7 rounded-lg border border-hairline px-2.5 text-[12px] font-medium hover:border-foreground/20"
                        >
                            {t("managerRooms.openBtn")}
                        </button>
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                void onArchive(row.id, row.roomNumber);
                            }}
                            className="h-7 rounded-lg px-2 text-[12px] font-medium text-destructive hover:bg-destructive-soft-hover"
                        >
                            {t("managerRooms.archiveBtn")}
                        </button>
                    </div>
                ),
            },
        ],
        [
            basePath,
            handleMarkClean,
            markingClean,
            onArchive,
            router,
            setEditingRoom,
            setSheetOpen,
            t,
        ],
    );

    return (
        <DashboardFrame>
            <RoomFormSheet
                open={sheetOpen}
                editing={editingRoom}
                waiters={waiters}
                onClose={() => {
                    setSheetOpen(false);
                    setEditingRoom(null);
                }}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={t("managerRooms.eyebrow")}
                    title={t("managerRooms.title")}
                    description={t("managerRooms.description")}
                />
                <div className="flex flex-wrap items-center gap-2 self-start">
                    <Link
                        href={frontDeskHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <ConciergeBell className="size-3.5" />
                        {t("managerRooms.frontDeskLink")}
                    </Link>
                    <Link
                        href={reportsHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <BarChart3 className="size-3.5" />
                        {t("managerRooms.revenueCashLink")}
                    </Link>
                    <button
                        type="button"
                        onClick={() => setShowSettings(s => !s)}
                        className={cn(
                            "inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline px-3 text-[12px] font-medium transition-colors",
                            showSettings
                                ? "bg-secondary text-foreground"
                                : "bg-card text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Settings2 className="size-3.5" />
                        {t("managerRooms.settingsCoverageBtn")}
                    </button>
                    {enabled && (
                        <button
                            type="button"
                            onClick={() => {
                                setEditingRoom(null);
                                setSheetOpen(true);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90"
                        >
                            <Plus className="size-3.5" />
                            {t("managerRooms.addRoomBtn")}
                        </button>
                    )}
                </div>
            </div>

            {settingsLoading ? (
                <div className="flex min-h-[180px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                    <RestorchSpinner className="size-4" />
                    {t("loading")}
                </div>
            ) : (
                <div className="space-y-5">
                    {showSettings && (
                        <RoomsSettingsPanel
                            settings={settings}
                            enabled={enabled}
                            savingSettings={savingSettings}
                            savingCov={savingCov}
                            distinctFloors={distinctFloors}
                            waiters={waiters}
                            coverages={coverages}
                            covFloor={covFloor}
                            setCovFloor={setCovFloor}
                            covWaiterId={covWaiterId}
                            setCovWaiterId={setCovWaiterId}
                            toggleFeature={toggleFeature}
                            handleAddCoverage={handleAddCoverage}
                            deleteCoverage={deleteCoverage}
                        />
                    )}

                    {enabled ? (
                        <>
                            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-4">
                                {[
                                    {
                                        label: t("managerRooms.totalRooms"),
                                        value: rooms.length,
                                    },
                                    {
                                        label: t("managerRooms.available"),
                                        value: available,
                                    },
                                    {
                                        label: t("managerRooms.occupied"),
                                        value: occupied,
                                    },
                                    {
                                        label: t("managerRooms.cleaning"),
                                        value: cleaning,
                                    },
                                ].map(s => (
                                    <div
                                        key={s.label}
                                        className="bg-card px-4 py-3"
                                    >
                                        <p className="text-[11px] text-slate-gray">
                                            {s.label}
                                        </p>
                                        <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
                                            {s.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <DataTable
                                columns={columns}
                                data={rooms}
                                rowKey={r => r.id}
                                loading={roomsLoading}
                                empty={t("managerRooms.emptyRooms")}
                                searchPlaceholder={t(
                                    "managerRooms.searchPlaceholder",
                                )}
                                searchText={r =>
                                    [
                                        r.roomNumber,
                                        r.roomType,
                                        r.floor,
                                        r.wing,
                                        r.guestName,
                                        r.defaultWaiterName,
                                        r.status,
                                        r.nextReservation?.guestName,
                                    ]
                                        .filter(Boolean)
                                        .join(" ")
                                }
                                showColumnToggle={false}
                                onRowClick={row =>
                                    router.push(
                                        `${basePath}/rooms/${row.id}` as never,
                                    )
                                }
                            />
                        </>
                    ) : (
                        <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-card text-center">
                            <BedDouble className="size-8 text-slate-gray/40" />
                            <p className="mt-3 text-[14px] font-semibold text-foreground">
                                {t("managerRooms.featureOffTitle")}
                            </p>
                            <p className="mt-1 max-w-xs text-[13px] text-slate-gray">
                                {t("managerRooms.featureOffDesc")}
                            </p>
                            <button
                                type="button"
                                onClick={() => setShowSettings(true)}
                                className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Settings2 className="size-3.5" />
                                {t("managerRooms.openSettingsBtn")}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </DashboardFrame>
    );
}
