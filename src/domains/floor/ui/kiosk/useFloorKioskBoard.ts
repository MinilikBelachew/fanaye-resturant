"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { io } from "socket.io-client";
import { SOCKET_BASE_URL } from "@/context/env";
import { usePinLoginMutation } from "@/context/services/authApi";
import {
    fetchFloorKioskBoard,
    verifyFloorKioskTableAccess,
    type FloorKioskBoardResponse,
    type FloorKioskTable,
} from "@/context/services/floorKioskApi";
import { useRouter } from "@/i18n/navigation";
import { asApiError } from "@/lib/apiError";
import { toast } from "@/lib/toast";
import {
    KIOSK_BRANCH_NAME_KEY,
    KIOSK_PAIRED_KEY,
    KIOSK_TENANT_KEY,
    KIOSK_TOKEN_KEY,
    playReadyChime,
    type EnrichedKioskTable,
    type FloorKioskFilter,
    type WaiterKioskGroup,
} from "./kioskSupport";

export function useFloorKioskBoard() {
    const t = useTranslations("floorKiosk");
    const router = useRouter();

    const [loginWithPin] = usePinLoginMutation();

    const [kioskToken, setKioskToken] = useState<string | null>(null);
    const [tenantId, setTenantId] = useState<string>("");
    const [branchName, setBranchName] = useState<string>("");
    const [isPaired, setIsPaired] = useState(false);

    const [board, setBoard] = useState<FloorKioskBoardResponse | null>(null);
    const [isLoadingBoard, setIsLoadingBoard] = useState(false);
    const [socketConnected, setSocketConnected] = useState(false);
    const [filter, setFilter] = useState<FloorKioskFilter>("ALL");
    const [readyBanner, setReadyBanner] = useState<string | null>(null);

    const [selectedWaiterKey, setSelectedWaiterKey] = useState<string | null>(
        null,
    );
    const [selectedTable, setSelectedTable] = useState<FloorKioskTable | null>(
        null,
    );
    const [waiterPin, setWaiterPin] = useState("");
    const [waiterPinError, setWaiterPinError] = useState("");
    const [isVerifyingWaiter, setIsVerifyingWaiter] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);

    const bannerTimerRef = useRef<number | null>(null);

    // Hydrate saved kiosk session
    useEffect(() => {
        if (typeof window === "undefined") return;
        const savedToken = localStorage.getItem(KIOSK_TOKEN_KEY);
        const savedTenant =
            localStorage.getItem(KIOSK_TENANT_KEY) ||
            localStorage.getItem("terminal_tenant_id") ||
            "";
        const savedBranchName =
            localStorage.getItem(KIOSK_BRANCH_NAME_KEY) || "";
        const paired = localStorage.getItem(KIOSK_PAIRED_KEY) === "1";
        setIsPaired(paired);
        if (savedTenant) {
            setTenantId(savedTenant);
        }
        if (savedBranchName) setBranchName(savedBranchName);
        if (savedToken) {
            setKioskToken(savedToken);
        } else {
            router.replace("/sign-in");
        }
    }, [router]);

    const busy = useRef(false);
    const pending = useRef(false);
    const [boardFailed, setBoardFailed] = useState(false);
    const loadBoard = useCallback(
        async (silent = false, polling = false) => {
            if (!kioskToken) return;
            if (busy.current) {
                if (!polling) pending.current = true;
                return;
            }
            busy.current = true;
            if (!silent) setIsLoadingBoard(true);
            const controller = new AbortController();
            const timeout = window.setTimeout(() => controller.abort(), 20_000);
            try {
                const data = await fetchFloorKioskBoard(
                    kioskToken,
                    controller.signal,
                );
                setBoard(data);
                setBoardFailed(false);
            } catch (error) {
                const status = (error as { status?: number })?.status;
                if (status !== 401 && status !== 403) {
                    setBoardFailed(true);
                    pending.current = false;
                    return;
                }
                pending.current = false;
                // Token expired or invalid -> clear pairing & return to sign-in
                localStorage.removeItem(KIOSK_TOKEN_KEY);
                localStorage.removeItem(KIOSK_PAIRED_KEY);
                setKioskToken(null);
                setBoard(null);
                router.replace("/sign-in");
            } finally {
                window.clearTimeout(timeout);
                busy.current = false;
                if (!silent) setIsLoadingBoard(false);
                if (pending.current) {
                    pending.current = false;
                    void loadBoard(true);
                }
            }
        },
        [kioskToken, router],
    );

    useEffect(() => {
        if (kioskToken) {
            void loadBoard(false);
        }
    }, [kioskToken, loadBoard]);

    // Real-time /ops Socket.IO listener for item.ready & floor updates
    useEffect(() => {
        if (!kioskToken) return;
        const base = SOCKET_BASE_URL.replace(/\/$/, "");
        const socket = io(`${base}/ops`, {
            auth: { token: kioskToken },
            transports: ["websocket", "polling"],
            withCredentials: true,
        });

        socket.on("connect", () => {
            setSocketConnected(true);
            void loadBoard(true);
        });
        socket.on("disconnect", () => setSocketConnected(false));
        socket.on("connect_error", () => setSocketConnected(false));
        socket.on(
            "ops.notify",
            (event: { type?: string; title?: string; body?: string }) => {
                const eventType = event?.type ?? "";
                if (
                    eventType === "item.ready" ||
                    eventType === "floor.updated" ||
                    eventType === "ticket.queued" ||
                    eventType === "ticket.updated" ||
                    eventType === "bill.request.created" ||
                    eventType === "bill.ready" ||
                    eventType === "payment.settled"
                ) {
                    void loadBoard(true);
                }
                if (eventType === "item.ready") {
                    playReadyChime();
                    setReadyBanner(
                        event?.body ||
                            event?.title ||
                            t("foodReadyBannerFallback"),
                    );
                    if (bannerTimerRef.current !== null) {
                        window.clearTimeout(bannerTimerRef.current);
                    }
                    bannerTimerRef.current = window.setTimeout(
                        () => setReadyBanner(null),
                        6000,
                    );
                }
            },
        );

        return () => {
            if (bannerTimerRef.current !== null) {
                window.clearTimeout(bannerTimerRef.current);
                bannerTimerRef.current = null;
            }
            socket.disconnect();
        };
    }, [kioskToken, loadBoard, t]);

    // Retry failed HTTP reads even if the socket is still connected.
    useEffect(() => {
        if (!kioskToken || (socketConnected && !boardFailed)) return;
        const pollId = window.setInterval(
            () => {
                if (!document.hidden) void loadBoard(true, true);
            },
            boardFailed ? 10_000 : 4000,
        );
        return () => window.clearInterval(pollId);
    }, [kioskToken, socketConnected, boardFailed, loadBoard]);

    const handleWaiterPinSubmit = async (pinToUse?: string) => {
        if (!selectedTable || !kioskToken) return;
        const pin = pinToUse ?? waiterPin;
        if (pin.length !== 4) {
            setWaiterPinError(t("enter4DigitPinError"));
            return;
        }
        setIsVerifyingWaiter(true);
        setWaiterPinError("");
        try {
            const verified = await verifyFloorKioskTableAccess(kioskToken, {
                tableId: selectedTable.id,
                pin,
            });
            await loginWithPin({
                pin,
                tenantSlug: tenantId || undefined,
                remember: false,
            }).unwrap();
            router.push(`/waiter/tables/${verified.tableId}`);
        } catch (err: unknown) {
            const msg =
                asApiError(err).data?.message ||
                asApiError(err).message ||
                t("invalidPinOrTableError");
            setWaiterPinError(String(msg));
            setWaiterPin("");
        } finally {
            setIsVerifyingWaiter(false);
        }
    };

    const handleGoToSignIn = () => {
        setShowExitModal(false);
        router.push("/sign-in?kiosk_exit=1");
    };

    const handleUnpairTablet = () => {
        localStorage.removeItem(KIOSK_PAIRED_KEY);
        localStorage.removeItem(KIOSK_TOKEN_KEY);
        localStorage.removeItem(KIOSK_TENANT_KEY);
        localStorage.removeItem(KIOSK_BRANCH_NAME_KEY);
        setKioskToken(null);
        setIsPaired(false);
        setShowExitModal(false);
        toast.success(t("tabletUnpairedToast"));
        router.replace("/sign-in");
    };

    const overdueMs = (board?.readyOverdueMinutes ?? 3) * 60 * 1000;

    // Recalculate groups when a table crosses its deadline, not on every tick.
    const [revision, setRevision] = useState(0);
    const { enrichedTables, nextDeadline } = useMemo(() => {
        const now = revision >= 0 ? Date.now() : Date.now();
        let deadlineMin = Infinity;
        const enriched: EnrichedKioskTable[] = (board?.tables ?? []).map(t => {
            const timestamp = t.oldestReadyAt
                ? Date.parse(t.oldestReadyAt)
                : NaN;
            const readySince = Number.isFinite(timestamp) ? timestamp : null;
            const hasReady = t.readyItems.length > 0;
            const deadline =
                readySince === null ? Infinity : readySince + overdueMs;
            if (hasReady && deadline > now) {
                deadlineMin = Math.min(deadlineMin, deadline);
            }
            const isOverdue = hasReady && (overdueMs <= 0 || deadline <= now);
            return { ...t, hasReady, isOverdue, readySince };
        });
        return { enrichedTables: enriched, nextDeadline: deadlineMin };
    }, [board?.tables, overdueMs, revision]);

    useEffect(() => {
        if (!Number.isFinite(nextDeadline)) return;
        const timer = window.setTimeout(
            () => setRevision(value => value + 1),
            Math.min(2_147_483_647, Math.max(0, nextDeadline - Date.now())),
        );
        return () => window.clearTimeout(timer);
    }, [nextDeadline, revision]);

    const viewMode = board?.floorKioskViewMode ?? "TABLE_GRID";

    const waiterGroups = useMemo<WaiterKioskGroup[]>(() => {
        const map = new Map<string, WaiterKioskGroup>();

        for (const tbl of enrichedTables) {
            const isUnassigned = !tbl.assignedWaiterId;
            const key = tbl.assignedWaiterId || "__UNASSIGNED__";
            const name = tbl.assignedWaiterName || t("unassignedLabel");
            let group = map.get(key);
            if (!group) {
                group = {
                    key,
                    name,
                    isUnassigned,
                    tables: [],
                    occupiedCount: 0,
                    readyTablesCount: 0,
                    readyItemsCount: 0,
                    overdueCount: 0,
                    billRequestedCount: 0,
                    oldestReadyMs: null,
                };
                map.set(key, group);
            }
            group.tables.push(tbl);
            if (tbl.status === "OCCUPIED" || tbl.status === "BILL_REQUESTED") {
                group.occupiedCount += 1;
            }
            if (tbl.status === "BILL_REQUESTED") {
                group.billRequestedCount += 1;
            }
            if (tbl.hasReady) {
                group.readyTablesCount += 1;
                group.readyItemsCount += tbl.readyItems.length;
                if (
                    tbl.readySince !== null &&
                    (group.oldestReadyMs === null ||
                        tbl.readySince < group.oldestReadyMs)
                ) {
                    group.oldestReadyMs = tbl.readySince;
                }
            }
            if (tbl.isOverdue) {
                group.overdueCount += 1;
            }
        }

        return Array.from(map.values()).sort((a, b) => {
            if (a.isUnassigned !== b.isUnassigned) {
                return a.isUnassigned ? 1 : -1;
            }
            if (b.overdueCount !== a.overdueCount) {
                return b.overdueCount - a.overdueCount;
            }
            if (b.readyItemsCount !== a.readyItemsCount) {
                return b.readyItemsCount - a.readyItemsCount;
            }
            if (b.billRequestedCount !== a.billRequestedCount) {
                return b.billRequestedCount - a.billRequestedCount;
            }
            return a.name.localeCompare(b.name);
        });
    }, [enrichedTables, t]);

    const activeWaiterGroup = useMemo(
        () =>
            selectedWaiterKey
                ? (waiterGroups.find(w => w.key === selectedWaiterKey) ?? null)
                : null,
        [waiterGroups, selectedWaiterKey],
    );

    const visibleTablesSource =
        viewMode === "WAITER_LIST" && activeWaiterGroup
            ? activeWaiterGroup.tables
            : enrichedTables;

    const filteredTables = useMemo(() => {
        if (filter === "READY")
            return visibleTablesSource.filter(t => t.hasReady);
        if (filter === "OVERDUE")
            return visibleTablesSource.filter(t => t.isOverdue);
        if (filter === "AVAILABLE")
            return visibleTablesSource.filter(t => t.status === "AVAILABLE");
        return visibleTablesSource;
    }, [visibleTablesSource, filter]);

    const readyCount = visibleTablesSource.filter(t => t.hasReady).length;
    const overdueCount = visibleTablesSource.filter(t => t.isOverdue).length;

    return {
        t,
        kioskToken,
        branchName,
        isPaired,
        board,
        isLoadingBoard,
        socketConnected,
        boardFailed,
        filter,
        setFilter,
        readyBanner,
        selectedWaiterKey,
        setSelectedWaiterKey,
        selectedTable,
        setSelectedTable,
        waiterPin,
        setWaiterPin,
        waiterPinError,
        setWaiterPinError,
        isVerifyingWaiter,
        showExitModal,
        setShowExitModal,
        loadBoard,
        handleWaiterPinSubmit,
        handleGoToSignIn,
        handleUnpairTablet,
        viewMode,
        waiterGroups,
        activeWaiterGroup,
        visibleTablesSource,
        filteredTables,
        readyCount,
        overdueCount,
    };
}
