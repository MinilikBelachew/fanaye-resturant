"use client";
import { asApiError } from "@/lib/apiError";

import {
    createContext,
    useContext,
    type ReactNode,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { io } from "socket.io-client";
import { useLocale } from "next-intl";
import { SOCKET_BASE_URL } from "@/context/env";
import { usePinLoginMutation } from "@/context/services/authApi";
import {
    fetchFloorKioskBoard,
    verifyFloorKioskTableAccess,
    type FloorKioskBoardResponse,
    type FloorKioskTable,
} from "@/context/services/floorKioskApi";
import { useRouter } from "@/i18n/navigation";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import { LocaleSwitcher } from "@/components/theme/LocaleSwitcher";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    formatCalendarDateTime,
    useCalendarMode,
} from "@/hooks/useCalendarMode";
import {
    AlertTriangle,
    ArrowLeft,
    BellRing,
    CheckCircle2,
    ChevronRight,
    Clock,
    Crown,
    Delete,
    Lock,
    LogIn,
    Receipt,
    RefreshCw,
    Unlink,
    User,
    Users,
    X,
} from "lucide-react";

const KIOSK_TOKEN_KEY = "restorch_floor_kiosk_token";
const KIOSK_TENANT_KEY = "restorch_floor_kiosk_tenant_id";
const KIOSK_BRANCH_NAME_KEY = "restorch_floor_kiosk_branch_name";
import { getSharedAudioContext } from "@/lib/kitchenSound";

const KIOSK_PAIRED_KEY = "restorch_floor_kiosk_paired";

function playReadyChime() {
    if (typeof window === "undefined") return;
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        [587.33, 880].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + i * 0.14);
            gain.gain.setValueAtTime(0.14, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                now + i * 0.14 + 0.35,
            );
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.onended = () => {
                osc.disconnect();
                gain.disconnect();
            };
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.36);
        });
    } catch {
        // Ignore audio autoplay restrictions
    }
}

function formatElapsed(ms: number) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

const WAITER_AVATAR_PATHS = [
    "/avatars/waiter-1.jpg",
    "/avatars/waiter-2.jpg",
    "/avatars/waiter-3.jpg",
    "/avatars/waiter-4.jpg",
];

function getWaiterAvatarSrc(name: string) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
    }
    return WAITER_AVATAR_PATHS[Math.abs(hash) % WAITER_AVATAR_PATHS.length];
}

function WaiterAvatar({
    name,
    avatarIndex,
    isUnassigned,
    alertCount,
    hasOverdue,
    hasReady,
    hasBill,
    size = "lg",
    className,
}: {
    name: string;
    avatarIndex?: number;
    isUnassigned?: boolean;
    alertCount?: number;
    hasOverdue?: boolean;
    hasReady?: boolean;
    hasBill?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}) {
    const avatarSrc =
        avatarIndex !== undefined
            ? WAITER_AVATAR_PATHS[avatarIndex % WAITER_AVATAR_PATHS.length]
            : getWaiterAvatarSrc(name);
    const dims =
        size === "lg" ? "size-24" : size === "md" ? "size-12" : "size-8";
    const ringClass = hasOverdue
        ? "p-[2px] bg-gradient-to-tr from-rose-600 via-red-500 to-amber-400 animate-pulse"
        : hasReady
          ? "p-[2px] bg-gradient-to-tr from-emerald-500 via-teal-400 to-sky-400"
          : hasBill
            ? "p-[2px] bg-gradient-to-tr from-amber-500 via-yellow-400 to-orange-400"
            : "p-[2px] bg-gradient-to-tr from-pink-400/70 via-sky-400/70 to-emerald-400/70";

    return (
        <div className={cn("relative inline-flex shrink-0", className)}>
            <div className={`${dims} ${ringClass} rounded-full shadow-md`}>
                <div className="flex size-full items-center justify-center overflow-hidden rounded-full border-2 border-card bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-800">
                    {isUnassigned ? (
                        <Users
                            className={
                                size === "lg"
                                    ? "size-8 text-slate-600 dark:text-slate-200"
                                    : size === "md"
                                      ? "size-5 text-slate-600 dark:text-slate-200"
                                      : "size-3.5 text-slate-600 dark:text-slate-200"
                            }
                        />
                    ) : (
                        <img
                            src={avatarSrc}
                            alt={name}
                            className="size-full object-cover"
                        />
                    )}
                </div>
            </div>
            {alertCount && alertCount > 0 ? (
                <span
                    className={`absolute -top-0.5 -right-0.5 flex items-center justify-center rounded-full border-2 border-card px-1 font-mono font-extrabold text-white shadow-md ${
                        size === "lg"
                            ? "h-6 min-w-6 text-[11px]"
                            : size === "md"
                              ? "h-4 min-w-4 text-[9px]"
                              : "h-3.5 min-w-3.5 text-[8px]"
                    } ${
                        hasOverdue
                            ? "animate-bounce bg-rose-600"
                            : hasReady
                              ? "bg-emerald-600"
                              : "bg-amber-500"
                    }`}
                >
                    {alertCount}
                </span>
            ) : null}
        </div>
    );
}

const ClockContext = createContext(0);

// Only time labels subscribe. The board and its dialogs keep stable children.
function KioskClock({ children }: { children: ReactNode }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        let timer: number | undefined;
        function sync() {
            window.clearInterval(timer);
            if (document.hidden) return;
            setNow(Date.now());
            timer = window.setInterval(() => setNow(Date.now()), 1000);
        }
        sync();
        document.addEventListener("visibilitychange", sync);
        return () => {
            document.removeEventListener("visibilitychange", sync);
            window.clearInterval(timer);
        };
    }, []);
    return (
        <ClockContext.Provider value={now}>{children}</ClockContext.Provider>
    );
}

function CalendarClock() {
    const now = useContext(ClockContext);
    const locale = useLocale();
    const { calendarMode } = useCalendarMode();
    return formatCalendarDateTime(new Date(now), locale, calendarMode, true);
}

function ReadyTimer({ since }: { since: number | null }) {
    const now = useContext(ClockContext);
    return formatElapsed(since === null ? 0 : now - since);
}

export default function FloorKioskPage() {
    return (
        <KioskClock>
            <FloorBoard />
        </KioskClock>
    );
}

function FloorBoard() {
    const locale = useLocale();
    const isAm = locale === "am";
    const router = useRouter();

    const [loginWithPin] = usePinLoginMutation();

    // Kiosk device session
    const [kioskToken, setKioskToken] = useState<string | null>(null);
    const [tenantId, setTenantId] = useState<string>("");
    const [branchName, setBranchName] = useState<string>("");
    const [isPaired, setIsPaired] = useState(false);

    // Live floor board
    const [board, setBoard] = useState<FloorKioskBoardResponse | null>(null);
    const [isLoadingBoard, setIsLoadingBoard] = useState(false);
    const [socketConnected, setSocketConnected] = useState(false);
    const [filter, setFilter] = useState<
        "ALL" | "READY" | "OVERDUE" | "AVAILABLE"
    >("ALL");
    const [readyBanner, setReadyBanner] = useState<string | null>(null);

    // Personal waiter PIN modal when clicking a table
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
                const t = event?.type ?? "";
                if (
                    t === "item.ready" ||
                    t === "floor.updated" ||
                    t === "ticket.queued" ||
                    t === "ticket.updated" ||
                    t === "bill.request.created" ||
                    t === "bill.ready" ||
                    t === "payment.settled"
                ) {
                    void loadBoard(true);
                }
                if (t === "item.ready") {
                    playReadyChime();
                    setReadyBanner(
                        event?.body ||
                            event?.title ||
                            (isAm
                                ? "ምግብ በማውጫው ዝግጁ ነው!"
                                : "Food is ready at the kitchen pass!"),
                    );
                    window.setTimeout(() => setReadyBanner(null), 6000);
                }
            },
        );

        return () => {
            socket.disconnect();
        };
    }, [kioskToken, loadBoard, isAm]);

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
            setWaiterPinError(
                isAm ? "ባለ 4 አሃዝ ፒን ያስገቡ።" : "Enter your 4-digit PIN.",
            );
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
                (isAm
                    ? "ይህ ጠረጴዛ ለእርስዎ አልተመደበም ወይም ፒኑ ስህተት ነው።"
                    : "Invalid PIN or table not assigned to you in this shift.");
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
        toast.success(
            isAm ? "ታብሌቱ በተሳካ ሁኔታ ተለያይቷል" : "Tablet unpaired successfully.",
        );
        router.replace("/sign-in");
    };

    const overdueMs = (board?.readyOverdueMinutes ?? 3) * 60 * 1000;

    // Recalculate groups when a table crosses its deadline, not on every tick.
    const [revision, setRevision] = useState(0);
    const { enrichedTables, nextDeadline } = useMemo(() => {
        const now = Date.now();
        let nextDeadline = Infinity;
        const enrichedTables = (board?.tables ?? []).map(t => {
            const timestamp = t.oldestReadyAt
                ? Date.parse(t.oldestReadyAt)
                : NaN;
            const readySince = Number.isFinite(timestamp) ? timestamp : null;
            const hasReady = t.readyItems.length > 0;
            const deadline =
                readySince === null ? Infinity : readySince + overdueMs;
            if (hasReady && deadline > now) {
                nextDeadline = Math.min(nextDeadline, deadline);
            }
            const isOverdue = hasReady && (overdueMs <= 0 || deadline <= now);
            return { ...t, hasReady, isOverdue, readySince };
        });
        return { enrichedTables, nextDeadline };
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

    const waiterGroups = useMemo(() => {
        const map = new Map<
            string,
            {
                key: string;
                name: string;
                isUnassigned: boolean;
                tables: typeof enrichedTables;
                occupiedCount: number;
                readyTablesCount: number;
                readyItemsCount: number;
                overdueCount: number;
                billRequestedCount: number;
                oldestReadyMs: number | null;
            }
        >();

        for (const t of enrichedTables) {
            const isUnassigned = !t.assignedWaiterId;
            const key = t.assignedWaiterId || "__UNASSIGNED__";
            const name =
                t.assignedWaiterName || (isAm ? "ያልተመደበ" : "Unassigned");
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
            group.tables.push(t);
            if (t.status === "OCCUPIED" || t.status === "BILL_REQUESTED") {
                group.occupiedCount += 1;
            }
            if (t.status === "BILL_REQUESTED") {
                group.billRequestedCount += 1;
            }
            if (t.hasReady) {
                group.readyTablesCount += 1;
                group.readyItemsCount += t.readyItems.length;
                if (
                    t.readySince !== null &&
                    (group.oldestReadyMs === null ||
                        t.readySince < group.oldestReadyMs)
                ) {
                    group.oldestReadyMs = t.readySince;
                }
            }
            if (t.isOverdue) {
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
    }, [enrichedTables, isAm]);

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

    // Redirecting to /sign-in if not unlocked
    if (!kioskToken) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 text-xs text-muted-foreground">
                {isAm ? "ወደ መግቢያ በመመለስ ላይ..." : "Redirecting to Sign In..."}
            </div>
        );
    }

    // ---- SCREEN 2: SHARED FLOOR TABLE GRID ----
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
                                    {board?.branchName ||
                                        branchName ||
                                        "Shared Floor"}
                                </h1>
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold ${
                                        socketConnected && !boardFailed
                                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                    }`}
                                >
                                    <span
                                        className={`size-1.5 rounded-full ${
                                            socketConnected && !boardFailed
                                                ? "bg-emerald-500 animate-pulse"
                                                : "bg-amber-500"
                                        }`}
                                    />
                                    {socketConnected && !boardFailed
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
                            onClick={() => void loadBoard(false)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-secondary"
                        >
                            <RefreshCw
                                className={`size-3.5 ${isLoadingBoard ? "animate-spin" : ""}`}
                            />
                            <span className="hidden sm:inline">
                                {isAm ? "አድስ" : "Refresh"}
                            </span>
                        </button>
                        {isPaired && (
                            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                {isAm ? "የተጣመረ ታብሌት" : "Paired Waiter Board"}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => setShowExitModal(true)}
                            title={
                                isAm ? "ውጣ ወይም አለያይ" : "Exit or Unpair Tablet"
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/80 hover:bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground active:scale-95 transition-all cursor-pointer"
                        >
                            <Lock className="size-3.5 text-muted-foreground" />
                            <span>{isAm ? "ውጣ / ቆልፍ" : "Exit / Lock"}</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Live Ready Sound/Alert Banner */}
            {readyBanner ? (
                <div className="bg-emerald-600 text-white px-4 py-2.5 text-center text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 animate-in fade-in">
                    <BellRing className="size-4 animate-bounce" />
                    <span>{readyBanner}</span>
                </div>
            ) : null}

            {viewMode === "WAITER_LIST" && !activeWaiterGroup ? (
                <>
                    {/* Waiter List Header */}
                    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-2 rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background">
                                <Users className="size-3.5" />
                                {isAm
                                    ? `አስተናጋጆች (${waiterGroups.length})`
                                    : `Waiters (${waiterGroups.length})`}
                            </span>
                            {readyCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                    <BellRing className="size-3.5" />
                                    {readyCount}{" "}
                                    {isAm ? "ዝግጁ ጠረጴዛዎች" : "Ready Tables"}
                                </span>
                            ) : null}
                            {overdueCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white animate-pulse">
                                    <AlertTriangle className="size-3.5" />
                                    {overdueCount}{" "}
                                    {isAm ? "ጊዜ ያለፈበት" : "Overdue"}
                                </span>
                            ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isAm
                                ? "ጠረጴዛዎችን ለማየት አስተናጋጅ ይምረጡ"
                                : "Tap a waiter to view their tables"}
                        </p>
                    </div>

                    {/* Waiter Cards — compact: ~6–8+ per screen; avatars from md+ */}
                    <main className="mx-auto w-full max-w-7xl flex-1 p-2 sm:p-3 md:p-4">
                        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8">
                            {waiterGroups.map((waiter, idx) => {
                                const hasOverdue = waiter.overdueCount > 0;
                                const hasReady = waiter.readyItemsCount > 0;
                                const hasBill = waiter.billRequestedCount > 0;
                                const alertCount =
                                    waiter.readyItemsCount +
                                    waiter.billRequestedCount;
                                const freeCount =
                                    waiter.tables.length - waiter.occupiedCount;
                                const firstReadyItem =
                                    waiter.tables.find(
                                        t => t.readyItems.length > 0,
                                    )?.readyItems[0] ?? null;

                                const bannerGradient = hasOverdue
                                    ? "from-rose-200 via-rose-100 to-orange-100 dark:from-rose-950/90 dark:via-rose-900/60 dark:to-orange-950/50"
                                    : hasReady
                                      ? "from-emerald-200 via-teal-100 to-sky-100 dark:from-emerald-950/90 dark:via-teal-900/60 dark:to-sky-950/50"
                                      : hasBill
                                        ? "from-amber-200 via-yellow-100 to-orange-100 dark:from-amber-950/80 dark:via-yellow-900/50 dark:to-orange-950/50"
                                        : "from-sky-200 via-blue-100 to-indigo-100 dark:from-sky-950/75 dark:via-indigo-950/50 dark:to-slate-900/70";

                                return (
                                    <button
                                        key={waiter.key}
                                        type="button"
                                        onClick={() => {
                                            setSelectedWaiterKey(waiter.key);
                                            setFilter("ALL");
                                        }}
                                        className={cn(
                                            "group relative flex flex-col overflow-hidden rounded-xl border bg-card p-1 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer",
                                            hasOverdue
                                                ? "border-rose-500 ring-1 ring-rose-500/35"
                                                : hasReady
                                                  ? "border-emerald-500 ring-1 ring-emerald-500/30"
                                                  : hasBill
                                                    ? "border-amber-500/80"
                                                    : "border-border hover:border-foreground/30",
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                "relative h-6 w-full overflow-hidden rounded-lg bg-gradient-to-br md:h-8",
                                                bannerGradient,
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "absolute top-0.5 right-0.5 inline-flex max-w-[calc(100%-0.25rem)] items-center gap-0.5 truncate rounded-full px-1 py-px text-[7px] font-extrabold shadow-xs backdrop-blur-xs md:top-1 md:right-1 md:px-1.5 md:text-[8px]",
                                                    hasOverdue
                                                        ? "bg-rose-600 text-white animate-pulse"
                                                        : hasReady
                                                          ? "bg-emerald-600 text-white"
                                                          : hasBill
                                                            ? "bg-amber-500 text-white"
                                                            : "bg-white/90 text-foreground dark:bg-card/90",
                                                )}
                                            >
                                                {hasOverdue ? (
                                                    <>
                                                        <AlertTriangle className="size-2 shrink-0" />
                                                        <span className="truncate">
                                                            <ReadyTimer
                                                                since={
                                                                    waiter.oldestReadyMs
                                                                }
                                                            />
                                                        </span>
                                                    </>
                                                ) : hasReady ? (
                                                    <>
                                                        <BellRing className="size-2 shrink-0" />
                                                        <span className="truncate">
                                                            {
                                                                waiter.readyItemsCount
                                                            }{" "}
                                                            {isAm
                                                                ? "ዝግጁ"
                                                                : "Ready"}
                                                        </span>
                                                    </>
                                                ) : hasBill ? (
                                                    <>
                                                        <Receipt className="size-2 shrink-0" />
                                                        <span className="truncate">
                                                            {
                                                                waiter.billRequestedCount
                                                            }{" "}
                                                            {isAm
                                                                ? "ሂሳብ"
                                                                : "Bill"}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span>
                                                        {isAm ? "ክፈት" : "Open"}
                                                    </span>
                                                )}
                                            </span>
                                        </div>

                                        {/* Avatars only from md up — saves height on phones/small tablets */}
                                        <div className="-mt-3.5 hidden justify-center md:flex">
                                            <WaiterAvatar
                                                name={waiter.name}
                                                avatarIndex={idx}
                                                isUnassigned={
                                                    waiter.isUnassigned
                                                }
                                                alertCount={alertCount}
                                                hasOverdue={hasOverdue}
                                                hasReady={hasReady}
                                                hasBill={hasBill}
                                                size="sm"
                                            />
                                        </div>

                                        <div className="px-0.5 pt-1 pb-0.5 md:pt-1.5">
                                            <h3 className="truncate text-[10px] font-extrabold tracking-tight text-foreground sm:text-[11px] md:text-[12px]">
                                                {waiter.name}
                                            </h3>
                                            <p
                                                className={cn(
                                                    "mt-px truncate text-[7px] font-semibold md:text-[8px]",
                                                    hasOverdue
                                                        ? "text-rose-600 dark:text-rose-400"
                                                        : hasReady
                                                          ? "text-emerald-700 dark:text-emerald-400"
                                                          : "text-muted-foreground",
                                                )}
                                            >
                                                {hasOverdue && firstReadyItem
                                                    ? isAm
                                                        ? `ዘግይቷል: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                        : `Overdue: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                    : hasReady && firstReadyItem
                                                      ? isAm
                                                          ? `ዝግጁ: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                          : `At pass: ${firstReadyItem.quantity}× ${firstReadyItem.name}`
                                                      : waiter.occupiedCount > 0
                                                        ? isAm
                                                            ? `${waiter.occupiedCount} ጠረጴዛ`
                                                            : `${waiter.occupiedCount} active`
                                                        : isAm
                                                          ? "ዝግጁ"
                                                          : "Clear"}
                                            </p>
                                        </div>

                                        <div className="mx-0.5 grid grid-cols-3 divide-x divide-border/80 rounded-md border border-border/80 bg-secondary/55 px-0.5 py-1 md:rounded-lg md:py-1.5">
                                            <div>
                                                <p className="font-mono text-[10px] font-black text-foreground md:text-[11px]">
                                                    {waiter.occupiedCount}/
                                                    {waiter.tables.length}
                                                </p>
                                                <p className="text-[7px] font-semibold text-muted-foreground">
                                                    {isAm ? "ተይዟል" : "Busy"}
                                                </p>
                                            </div>
                                            <div>
                                                <p
                                                    className={cn(
                                                        "font-mono text-[10px] font-black md:text-[11px]",
                                                        hasOverdue
                                                            ? "text-rose-600 dark:text-rose-400"
                                                            : hasReady
                                                              ? "text-emerald-600 dark:text-emerald-400"
                                                              : "text-foreground",
                                                    )}
                                                >
                                                    {waiter.readyItemsCount}
                                                </p>
                                                <p className="text-[7px] font-semibold text-muted-foreground">
                                                    {isAm ? "ዝግጁ" : "Ready"}
                                                </p>
                                            </div>
                                            <div>
                                                <p
                                                    className={cn(
                                                        "font-mono text-[10px] font-black md:text-[11px]",
                                                        hasBill
                                                            ? "text-amber-600 dark:text-amber-400"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {hasBill
                                                        ? waiter.billRequestedCount
                                                        : freeCount}
                                                </p>
                                                <p className="text-[7px] font-semibold text-muted-foreground">
                                                    {hasBill
                                                        ? isAm
                                                            ? "ሂሳብ"
                                                            : "Bills"
                                                        : isAm
                                                          ? "ክፍት"
                                                          : "Free"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-1 flex items-center justify-between gap-0.5 px-0.5 pb-0.5">
                                            <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                                <span className="truncate font-mono text-[7px] font-bold text-muted-foreground md:hidden">
                                                    {waiter.tables.length}{" "}
                                                    {isAm ? "ጠረጴዛ" : "tbl"}
                                                </span>
                                                <span className="hidden min-w-0 items-center gap-0.5 md:inline-flex">
                                                    {waiter.tables
                                                        .slice(0, 2)
                                                        .map(tbl => (
                                                            <span
                                                                key={tbl.id}
                                                                className={cn(
                                                                    "max-w-[3.5rem] truncate rounded px-1 py-px font-mono text-[8px] font-bold",
                                                                    tbl.isOverdue
                                                                        ? "bg-rose-600/20 text-rose-700 dark:text-rose-300"
                                                                        : tbl.hasReady
                                                                          ? "bg-emerald-600/20 text-emerald-700 dark:text-emerald-300"
                                                                          : tbl.status ===
                                                                              "OCCUPIED"
                                                                            ? "bg-orange-500/15 text-orange-700 dark:text-orange-300"
                                                                            : "bg-secondary text-muted-foreground",
                                                                )}
                                                            >
                                                                {
                                                                    tbl.displayName
                                                                }
                                                            </span>
                                                        ))}
                                                    {waiter.tables.length >
                                                    2 ? (
                                                        <span className="shrink-0 font-mono text-[8px] font-bold">
                                                            +
                                                            {waiter.tables
                                                                .length - 2}
                                                        </span>
                                                    ) : null}
                                                </span>
                                            </span>
                                            <ChevronRight className="size-3 shrink-0 text-foreground transition-transform group-hover:translate-x-0.5" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </main>
                </>
            ) : (
                <>
                    {/* Back to Waiters bar when inside a waiter's table list */}
                    {viewMode === "WAITER_LIST" && activeWaiterGroup ? (
                        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-subtle">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedWaiterKey(null);
                                            setFilter("ALL");
                                        }}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary/70 hover:bg-secondary px-3 py-2 text-xs font-semibold transition cursor-pointer"
                                    >
                                        <ArrowLeft className="size-3.5" />
                                        <span>
                                            {isAm
                                                ? "ሁሉም አስተናጋጆች"
                                                : "All Waiters"}
                                        </span>
                                    </button>
                                    <WaiterAvatar
                                        name={activeWaiterGroup.name}
                                        isUnassigned={
                                            activeWaiterGroup.isUnassigned
                                        }
                                        hasOverdue={
                                            activeWaiterGroup.overdueCount > 0
                                        }
                                        hasReady={
                                            activeWaiterGroup.readyItemsCount >
                                            0
                                        }
                                        hasBill={
                                            activeWaiterGroup.billRequestedCount >
                                            0
                                        }
                                        size="md"
                                    />
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold">
                                            {activeWaiterGroup.name}
                                        </h2>
                                        <p className="text-[11px] text-muted-foreground">
                                            {activeWaiterGroup.tables.length}{" "}
                                            {isAm ? "ጠረጴዛዎች" : "tables"} ·{" "}
                                            {activeWaiterGroup.occupiedCount}{" "}
                                            {isAm ? "ተይዘዋል" : "busy"}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : null}

                    {/* Filter Pills */}
                    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            {(
                                [
                                    {
                                        id: "ALL",
                                        label: isAm
                                            ? `ሁሉም (${visibleTablesSource.length})`
                                            : `All Tables (${visibleTablesSource.length})`,
                                    },
                                    {
                                        id: "READY",
                                        label: isAm
                                            ? `ዝግጁ (${readyCount})`
                                            : `Ready at Pass (${readyCount})`,
                                    },
                                    {
                                        id: "OVERDUE",
                                        label: isAm
                                            ? `ጊዜ ያለፈበት (${overdueCount})`
                                            : `Overdue (${overdueCount})`,
                                    },
                                    {
                                        id: "AVAILABLE",
                                        label: isAm ? "ክፍት" : "Available",
                                    },
                                ] as const
                            ).map(pill => (
                                <button
                                    key={pill.id}
                                    type="button"
                                    onClick={() => setFilter(pill.id)}
                                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                        filter === pill.id
                                            ? pill.id === "OVERDUE"
                                                ? "bg-rose-600 text-white"
                                                : "bg-foreground text-background"
                                            : "border border-border bg-card text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {pill.label}
                                </button>
                            ))}
                        </div>

                        <p className="text-xs text-muted-foreground">
                            {isAm
                                ? "ጠረጴዛውን ሲነኩ የግል ባለ 4 አሃዝ ፒንዎን ያስገቡ"
                                : "Tap any table & enter your 4-digit Waiter PIN to open"}
                        </p>
                    </div>

                    {/* Table Grid — dense: 3 mobile / 4 tablet */}
                    <main className="mx-auto w-full max-w-7xl flex-1 p-3 sm:p-4 md:p-5">
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                            {filteredTables.map(table => {
                                const isOverdue = table.isOverdue;
                                const hasReady = table.hasReady;

                                return (
                                    <button
                                        key={table.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedTable(table);
                                            setWaiterPin("");
                                            setWaiterPinError("");
                                        }}
                                        className={`group relative flex min-h-0 flex-col justify-between rounded-xl border p-2 text-left transition-all duration-200 sm:rounded-2xl sm:border-2 sm:p-2.5 md:p-3 ${
                                            isOverdue
                                                ? "border-rose-600 bg-rose-500/25 dark:bg-rose-600/30 ring-1 ring-rose-500/60 shadow-[0_0_16px_rgba(244,63,94,0.28)]"
                                                : hasReady
                                                  ? "border-emerald-500 bg-emerald-500/20 dark:bg-emerald-500/25 ring-1 ring-emerald-500/50 shadow-[0_0_14px_rgba(16,185,129,0.22)]"
                                                  : table.status ===
                                                      "BILL_REQUESTED"
                                                    ? "border-amber-500/60 bg-amber-500/10"
                                                    : table.status ===
                                                        "OCCUPIED"
                                                      ? "border-orange-500/40 bg-card"
                                                      : "border-border bg-card/70 hover:border-foreground/30"
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-start justify-between gap-1">
                                                <div className="min-w-0">
                                                    <span className="block truncate text-[8px] font-mono uppercase tracking-wider text-muted-foreground sm:text-[9px]">
                                                        {table.locationName}
                                                    </span>
                                                    <h3 className="flex items-center gap-0.5 truncate text-[12px] font-bold leading-tight tracking-tight sm:text-[13px] md:text-sm">
                                                        {table.displayName}
                                                        {table.isVip ? (
                                                            <Crown className="size-2.5 shrink-0 text-amber-500 sm:size-3" />
                                                        ) : null}
                                                    </h3>
                                                </div>

                                                <span
                                                    className={`shrink-0 rounded-full px-1 py-0.5 text-[8px] font-mono font-bold sm:px-1.5 sm:text-[9px] ${
                                                        isOverdue
                                                            ? "bg-rose-600 text-white animate-pulse"
                                                            : hasReady
                                                              ? "bg-emerald-600 text-white"
                                                              : table.status ===
                                                                  "BILL_REQUESTED"
                                                                ? "bg-amber-500 text-white"
                                                                : table.status ===
                                                                    "OCCUPIED"
                                                                  ? "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                                                                  : "bg-secondary text-muted-foreground"
                                                    }`}
                                                >
                                                    {isOverdue
                                                        ? isAm
                                                            ? "ዝግጁ · ዘግይቷል"
                                                            : "READY · RED"
                                                        : hasReady
                                                          ? isAm
                                                              ? "ምግብ ዝግጁ"
                                                              : "FOOD READY"
                                                          : table.status ===
                                                              "BILL_REQUESTED"
                                                            ? isAm
                                                                ? "ሂሳብ"
                                                                : "BILL"
                                                            : table.status ===
                                                                "OCCUPIED"
                                                              ? isAm
                                                                  ? "ተይዟል"
                                                                  : "BUSY"
                                                              : isAm
                                                                ? "ክፍት"
                                                                : "FREE"}
                                                </span>
                                            </div>

                                            {/* Ready Items Alert Box */}
                                            {hasReady ? (
                                                <div
                                                    className={`mt-1.5 rounded-lg px-1.5 py-1 text-[10px] sm:mt-2 sm:rounded-xl sm:px-2 sm:py-1.5 ${
                                                        isOverdue
                                                            ? "bg-rose-600/15 text-rose-700 dark:text-rose-200"
                                                            : "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-1 font-mono text-[9px] font-bold sm:text-[10px]">
                                                        <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                                            {isOverdue ? (
                                                                <AlertTriangle className="size-2.5 shrink-0 sm:size-3" />
                                                            ) : (
                                                                <CheckCircle2 className="size-2.5 shrink-0 sm:size-3" />
                                                            )}
                                                            {
                                                                table.readyItems
                                                                    .length
                                                            }{" "}
                                                            {isAm
                                                                ? "ዝግጁ"
                                                                : "ready"}
                                                        </span>
                                                        <span className="inline-flex shrink-0 items-center gap-0.5">
                                                            <Clock className="size-2.5 sm:size-3" />
                                                            <ReadyTimer
                                                                since={
                                                                    table.readySince
                                                                }
                                                            />
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 hidden space-y-0.5 truncate text-[9px] sm:block sm:text-[10px]">
                                                        {table.readyItems
                                                            .slice(0, 1)
                                                            .map(ri => (
                                                                <div
                                                                    key={ri.id}
                                                                    className="truncate"
                                                                >
                                                                    •{" "}
                                                                    {
                                                                        ri.quantity
                                                                    }
                                                                    × {ri.name}
                                                                </div>
                                                            ))}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>

                                        {/* Assigned Waiter for Current Shift */}
                                        <div className="mt-1.5 flex items-center border-t border-border/60 pt-1.5 text-[9px] sm:mt-2 sm:pt-2 sm:text-[10px]">
                                            <span className="inline-flex min-w-0 items-center gap-1 truncate text-muted-foreground">
                                                <User className="size-2.5 shrink-0 sm:size-3" />
                                                <span className="truncate font-medium text-foreground/85">
                                                    {table.assignedWaiterName ||
                                                        (isAm
                                                            ? "ያልተመደበ"
                                                            : "Unassigned")}
                                                </span>
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </main>
                </>
            )}

            {/* Personal Waiter 4-Digit PIN Modal */}
            {selectedTable ? (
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
                                onClick={() => setSelectedTable(null)}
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
                            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                                d => (
                                    <button
                                        key={d}
                                        type="button"
                                        disabled={isVerifyingWaiter}
                                        onClick={() => {
                                            if (waiterPin.length >= 4) return;
                                            const next = waiterPin + d;
                                            setWaiterPin(next);
                                            if (next.length === 4) {
                                                handleWaiterPinSubmit(next);
                                            }
                                        }}
                                        className="h-12 rounded-xl border border-border bg-secondary/40 text-base font-bold hover:bg-secondary active:scale-95 transition"
                                    >
                                        {d}
                                    </button>
                                ),
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setWaiterPin("");
                                    setWaiterPinError("");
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
                                    setWaiterPin(next);
                                    if (next.length === 4) {
                                        handleWaiterPinSubmit(next);
                                    }
                                }}
                                className="h-12 rounded-xl border border-border bg-secondary/40 text-base font-bold hover:bg-secondary active:scale-95 transition"
                            >
                                0
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setWaiterPin(p => p.slice(0, -1))
                                }
                                className="flex h-12 items-center justify-center rounded-xl border border-border bg-secondary/20 text-muted-foreground hover:bg-secondary"
                            >
                                <Delete className="size-4" />
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}

            {/* Quick Exit / Unpair Modal (No Password Required) */}
            {showExitModal ? (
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
                                onClick={() => setShowExitModal(false)}
                                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            {/* Option 1: Go to Sign-In without unpairing */}
                            <button
                                type="button"
                                onClick={handleGoToSignIn}
                                className="w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border border-border bg-background hover:border-primary hover:bg-primary/5 transition-all group cursor-pointer"
                            >
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                    <LogIn className="size-4.5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-xs sm:text-sm text-foreground">
                                            {isAm
                                                ? "ወደ መግቢያ ገጽ ሂድ"
                                                : "Go to Sign-In"}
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
                                onClick={handleUnpairTablet}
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
                                onClick={() => setShowExitModal(false)}
                                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                            >
                                {isAm ? "ተመለስ" : "Cancel"}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
