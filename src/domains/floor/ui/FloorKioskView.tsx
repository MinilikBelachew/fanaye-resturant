"use client";

import { BellRing, Lock, RefreshCw } from "lucide-react";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { LocaleSwitcher } from "@/components/theme/LocaleSwitcher";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import {
    FloorKioskExitModal,
    FloorKioskPinModal,
} from "./kiosk/FloorKioskModals";
import { FloorKioskTablesGrid } from "./kiosk/FloorKioskTablesGrid";
import { FloorKioskWaitersGrid } from "./kiosk/FloorKioskWaitersGrid";
import { CalendarClock, KioskClock } from "./kiosk/kioskSupport";
import { useFloorKioskBoard } from "./kiosk/useFloorKioskBoard";

function FloorBoard() {
    const k = useFloorKioskBoard();

    // Redirecting to /sign-in if not unlocked
    if (!k.kioskToken) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 text-xs text-muted-foreground">
                {k.isAm ? "ወደ መግቢያ በመመለስ ላይ..." : "Redirecting to Sign In..."}
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6 py-3">
                <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <RestorchLogo variant="mark" height={28} />
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-sm sm:text-base font-bold">
                                    {k.board?.branchName ||
                                        k.branchName ||
                                        "Shared Floor"}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold ${
                                        k.socketConnected && !k.boardFailed
                                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    }`}
                                >
                                    <span
                                        className={`size-1.5 rounded-full ${
                                            k.socketConnected && !k.boardFailed
                                                ? "bg-emerald-500 animate-pulse"
                                                : "bg-amber-500"
                                        }`}
                                    />
                                    {k.socketConnected && !k.boardFailed
                                        ? "LIVE"
                                        : "RECONNECTING"}
                                </span>
                            </div>
                            <p className="text-[11px] font-mono text-muted-foreground">
                                <CalendarClock />
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <LocaleSwitcher />
                        <ThemeToggleButton className="size-8 rounded-full border border-border" />
                        <button
                            type="button"
                            onClick={() => void k.loadBoard(false)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-secondary"
                        >
                            <RefreshCw
                                className={`size-3.5 ${k.isLoadingBoard ? "animate-spin" : ""}`}
                            />
                            <span className="hidden sm:inline">
                                {k.isAm ? "አድስ" : "Refresh"}
                            </span>
                        </button>
                        {k.isPaired && (
                            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                {k.isAm ? "የተጣመረ ታብሌት" : "Paired Waiter Board"}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => k.setShowExitModal(true)}
                            title={
                                k.isAm ? "ውጣ ወይም አለያይ" : "Exit or Unpair Tablet"
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/80 hover:bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground active:scale-95 transition-all cursor-pointer"
                        >
                            <Lock className="size-3.5 text-muted-foreground" />
                            <span>{k.isAm ? "ውጣ / ቆልፍ" : "Exit / Lock"}</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Live Ready Sound/Alert Banner */}
            {k.readyBanner ? (
                <div className="bg-emerald-600 text-white px-4 py-2.5 text-center text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 animate-in fade-in">
                    <BellRing className="size-4 animate-bounce" />
                    <span>{k.readyBanner}</span>
                </div>
            ) : null}

            {k.viewMode === "WAITER_LIST" && !k.activeWaiterGroup ? (
                <FloorKioskWaitersGrid
                    isAm={k.isAm}
                    waiterGroups={k.waiterGroups}
                    readyCount={k.readyCount}
                    overdueCount={k.overdueCount}
                    onSelectWaiter={key => {
                        k.setSelectedWaiterKey(key);
                        k.setFilter("ALL");
                    }}
                />
            ) : (
                <FloorKioskTablesGrid
                    isAm={k.isAm}
                    viewMode={k.viewMode}
                    activeWaiterGroup={k.activeWaiterGroup}
                    visibleTablesCount={k.visibleTablesSource.length}
                    filteredTables={k.filteredTables}
                    filter={k.filter}
                    readyCount={k.readyCount}
                    overdueCount={k.overdueCount}
                    onBackToWaiters={() => {
                        k.setSelectedWaiterKey(null);
                        k.setFilter("ALL");
                    }}
                    onSelectFilter={k.setFilter}
                    onSelectTable={table => {
                        k.setSelectedTable(table);
                        k.setWaiterPin("");
                        k.setWaiterPinError("");
                    }}
                />
            )}

            <FloorKioskPinModal
                isAm={k.isAm}
                selectedTable={k.selectedTable}
                waiterPin={k.waiterPin}
                waiterPinError={k.waiterPinError}
                isVerifyingWaiter={k.isVerifyingWaiter}
                onClose={() => k.setSelectedTable(null)}
                onChangePin={k.setWaiterPin}
                onClearError={() => k.setWaiterPinError("")}
                onSubmitPin={pin => void k.handleWaiterPinSubmit(pin)}
            />

            <FloorKioskExitModal
                open={k.showExitModal}
                isAm={k.isAm}
                onGoToSignIn={k.handleGoToSignIn}
                onUnpairTablet={k.handleUnpairTablet}
                onClose={() => k.setShowExitModal(false)}
            />
        </div>
    );
}

export default function FloorKioskView() {
    return (
        <KioskClock>
            <FloorBoard />
        </KioskClock>
    );
}
