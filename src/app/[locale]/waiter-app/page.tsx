"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    ChevronRight,
    Clock3,
    Delete,
    Download,
    LogOut,
    Moon,
    RefreshCw,
    Smartphone,
    Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    useMeQuery,
    usePinLoginMutation,
    useVerifyTenantMutation,
} from "@/context/services/authApi";
import {
    useCloseTableSessionMutation,
    useFloorTablesQuery,
} from "@/context/services/floorApi";
import { useSessionBillQuery } from "@/context/services/billingApi";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { performSignOut } from "@/domains/identity/application/signOut";
import type { FloorTable } from "@/domains/floor/domain/floorApi";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const TENANT_ID_KEY = "waiter_app_tenant_id";
const TENANT_NAME_KEY = "waiter_app_tenant_name";
const TENANT_SLUG_KEY = "waiter_app_tenant_slug";
const THEME_KEY = "waiter_app_theme";

type BeforeInstallPromptEvent = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function WaiterAppContent() {
    const searchParams = useSearchParams();
    const dispatch = useAppDispatch();
    const session = useAppSelector(state => state.identity.session);

    const { data: meData, isFetching: checkingMe } = useMeQuery(undefined, {
        skip: Boolean(session),
    });

    const isLoggedIn = Boolean(session || meData?.context?.userId);
    const activeUserName =
        session?.displayName ?? meData?.context?.displayName ?? "Waiter";

    const [tenantId, setTenantId] = useState<string | null>(null);
    const [tenantName, setTenantName] = useState<string>("");
    const [tenantSlugInput, setTenantSlugInput] = useState<string>("");
    const [pin, setPin] = useState<string>("");
    const [pinError, setPinError] = useState<string>("");
    const [selectedTable, setSelectedTable] = useState<FloorTable | null>(null);
    const [isDark, setIsDark] = useState<boolean>(false);

    const [installPrompt, setInstallPrompt] =
        useState<BeforeInstallPromptEvent | null>(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const [isIos, setIsIos] = useState(false);

    const [verifyTenant, { isLoading: verifyingTenant }] =
        useVerifyTenantMutation();
    const [loginWithPin, { isLoading: loggingIn }] = usePinLoginMutation();
    const [closeSession, { isLoading: closingTable }] =
        useCloseTableSessionMutation();

    // Sync light/dark mode preference
    useEffect(() => {
        if (typeof window === "undefined") return;
        const saved = localStorage.getItem(THEME_KEY);
        const prefersDark = window.matchMedia(
            "(prefers-color-scheme: dark)",
        ).matches;
        const dark = saved ? saved === "dark" : prefersDark;
        setIsDark(dark);
        document.documentElement.classList.toggle("dark", dark);
    }, []);

    function toggleTheme() {
        const next = !isDark;
        setIsDark(next);
        if (typeof window !== "undefined") {
            localStorage.setItem(THEME_KEY, next ? "dark" : "light");
            document.documentElement.classList.toggle("dark", next);
        }
    }

    // Detect install prompt + standalone mode
    useEffect(() => {
        if (typeof window === "undefined") return;
        const standalone =
            window.matchMedia("(display-mode: standalone)").matches ||
            (window.navigator as { standalone?: boolean }).standalone === true;
        setIsStandalone(standalone);
        setIsIos(/iPad|iPhone|iPod/.test(window.navigator.userAgent));

        const handler = (e: Event) => {
            e.preventDefault();
            setInstallPrompt(e as BeforeInstallPromptEvent);
        };
        window.addEventListener("beforeinstallprompt", handler);
        return () => window.removeEventListener("beforeinstallprompt", handler);
    }, []);

    // Auto-pair from ?tenant=<restaurant name> or load saved pairing from localStorage
    useEffect(() => {
        if (typeof window === "undefined") return;
        const urlTenant = searchParams.get("tenant")?.trim();
        if (urlTenant) {
            verifyTenant({ identifier: urlTenant })
                .unwrap()
                .then(res => {
                    if (res?.tenant) {
                        localStorage.setItem(TENANT_ID_KEY, res.tenant.id);
                        localStorage.setItem(TENANT_NAME_KEY, res.tenant.name);
                        localStorage.setItem(TENANT_SLUG_KEY, res.tenant.slug);
                        setTenantId(res.tenant.id);
                        setTenantName(res.tenant.name);
                    }
                })
                .catch(() => {
                    toast.error("Could not find that restaurant name.");
                });
            return;
        }

        const savedId = localStorage.getItem(TENANT_ID_KEY);
        const savedName = localStorage.getItem(TENANT_NAME_KEY);
        if (savedId && savedName) {
            setTenantId(savedId);
            setTenantName(savedName);
        }
    }, [searchParams, verifyTenant]);

    const handlePairSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const identifier = tenantSlugInput.trim();
        if (!identifier) return;
        try {
            const res = await verifyTenant({ identifier }).unwrap();
            if (res?.tenant) {
                localStorage.setItem(TENANT_ID_KEY, res.tenant.id);
                localStorage.setItem(TENANT_NAME_KEY, res.tenant.name);
                localStorage.setItem(TENANT_SLUG_KEY, res.tenant.slug);
                setTenantId(res.tenant.id);
                setTenantName(res.tenant.name);
                setTenantSlugInput("");
                toast.success(`Paired to ${res.tenant.name}`);
            }
        } catch (err) {
            toast.fromUnknown(
                err,
                "Restaurant not found. Check the name or ask your manager for the QR.",
            );
        }
    };

    const submitPin = useCallback(
        async (code: string) => {
            if (!tenantId || code.length < 4) return;
            setPinError("");
            try {
                await loginWithPin({
                    pin: code,
                    tenantSlug: tenantId,
                    remember: true,
                }).unwrap();
                setPin("");
            } catch (err) {
                setPin("");
                const pinErr = err as { message?: string; status?: number };
                const lockedOut =
                    Number(pinErr.status) === 429 ||
                    String(pinErr.message || "")
                        .toLowerCase()
                        .includes("too many pin");
                const msg = lockedOut
                    ? pinErr.message ||
                      "Too many PIN attempts. Wait 2 minutes and try again."
                    : pinErr.message || "Incorrect PIN for this restaurant.";
                setPinError(msg);
            }
        },
        [loginWithPin, tenantId],
    );

    const handleDigit = (digit: string) => {
        if (loggingIn || pin.length >= 4) return;
        const next = pin + digit;
        setPin(next);
        setPinError("");
        if (next.length === 4) {
            void submitPin(next);
        }
    };

    const polling = usePollingOptions("live");
    const {
        data: tablesRes,
        isFetching: loadingTables,
        refetch: refetchTables,
    } = useFloorTablesQuery(undefined, { skip: !isLoggedIn, ...polling });

    const activeTables = useMemo(() => {
        const list = tablesRes?.data ?? [];
        return list.filter(t => Boolean(t.tableSessionId));
    }, [tablesRes]);

    const selectedSessionId = selectedTable?.tableSessionId ?? "";
    const {
        data: billData,
        isFetching: loadingBill,
        refetch: refetchBill,
    } = useSessionBillQuery(selectedSessionId, {
        skip: !isLoggedIn || !selectedSessionId,
        ...polling,
    });

    const bill = billData?.bill ?? null;
    const sessionStatus =
        billData?.tableSession?.status ?? selectedTable?.sessionStatus ?? "";
    const sessionVersion =
        billData?.tableSession?.version ?? selectedTable?.version ?? 1;

    async function handleCloseTable() {
        if (!selectedSessionId) return;
        try {
            await closeSession({
                tableSessionId: selectedSessionId,
                expectedVersion: sessionVersion,
            }).unwrap();
            toast.success("Table closed.");
            setSelectedTable(null);
            void refetchTables();
        } catch (err) {
            toast.fromUnknown(err, "Could not close table.");
        }
    }

    async function handleInstallClick() {
        if (!installPrompt) return;
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice.outcome === "accepted") {
            setInstallPrompt(null);
        }
    }

    return (
        <div className="min-h-dvh bg-background text-foreground">
            <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-5">
                <header className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-hairline bg-card/80 px-3.5 py-2.5 shadow-2xs backdrop-blur-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e85d04] text-white shadow-xs">
                            <Smartphone className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold leading-tight">
                                Waiter Pay
                            </p>
                            <p className="truncate text-[11px] text-slate-gray">
                                {tenantName || "Restorch Mobile"}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        {installPrompt && !isStandalone ? (
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 rounded-xl text-[12px]"
                                onClick={() => void handleInstallClick()}
                            >
                                <Download className="size-3.5" />
                                Install
                            </Button>
                        ) : null}
                        <Button
                            size="sm"
                            variant="ghost"
                            className="size-8 rounded-xl p-0 text-slate-gray hover:text-foreground"
                            onClick={toggleTheme}
                            aria-label="Toggle theme"
                        >
                            {isDark ? (
                                <Sun className="size-4" />
                            ) : (
                                <Moon className="size-4" />
                            )}
                        </Button>
                        {isLoggedIn ? (
                            <Button
                                size="sm"
                                variant="ghost"
                                className="size-8 rounded-xl p-0 text-slate-gray hover:text-foreground"
                                onClick={() => void performSignOut(dispatch)}
                                aria-label="Sign out"
                            >
                                <LogOut className="size-4" />
                            </Button>
                        ) : null}
                    </div>
                </header>

                {!isStandalone && isIos && !installPrompt ? (
                    <div className="mb-4 rounded-xl border border-hairline bg-card px-3.5 py-2.5 text-[12px] text-slate-gray">
                        To install on iPhone: tap <strong>Share</strong> then{" "}
                        <strong>Add to Home Screen</strong>.
                    </div>
                ) : null}

                {checkingMe && !isLoggedIn ? (
                    <div className="flex flex-1 items-center justify-center text-[13px] text-slate-gray">
                        Loading...
                    </div>
                ) : !tenantId && !isLoggedIn ? (
                    <form
                        onSubmit={e => void handlePairSubmit(e)}
                        className="my-auto space-y-4 rounded-2xl border border-hairline bg-card p-6 shadow-xs"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e85d04]/10 text-[#e85d04]">
                                <Building2 className="size-5" />
                            </div>
                            <div>
                                <h1 className="text-[16px] font-semibold">
                                    Pair Restaurant
                                </h1>
                                <p className="text-[12px] text-slate-gray">
                                    Scan your manager&apos;s QR code or enter
                                    the restaurant name once.
                                </p>
                            </div>
                        </div>
                        <Input
                            value={tenantSlugInput}
                            onChange={e => setTenantSlugInput(e.target.value)}
                            placeholder="e.g. Mama's Kitchen"
                            autoCapitalize="none"
                            disabled={verifyingTenant}
                            className="h-11"
                        />
                        <Button
                            type="submit"
                            className="h-11 w-full rounded-xl"
                            disabled={
                                verifyingTenant || !tenantSlugInput.trim()
                            }
                        >
                            {verifyingTenant
                                ? "Checking..."
                                : "Continue to PIN"}
                        </Button>
                    </form>
                ) : !isLoggedIn ? (
                    <div className="my-auto space-y-5 rounded-2xl border border-hairline bg-card p-6 shadow-xs">
                        <div className="text-center">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e85d04]">
                                {tenantName}
                            </p>
                            <h1 className="mt-1 text-[19px] font-semibold">
                                Enter Your PIN
                            </h1>
                        </div>

                        <div className="flex justify-center gap-3.5 py-2">
                            {[0, 1, 2, 3].map(idx => (
                                <div
                                    key={idx}
                                    className={cn(
                                        "size-3.5 rounded-full border transition-all",
                                        idx < pin.length
                                            ? "scale-110 border-[#e85d04] bg-[#e85d04]"
                                            : "border-foreground/25 bg-transparent",
                                    )}
                                />
                            ))}
                        </div>

                        {pinError ? (
                            <p className="text-center text-[12px] font-medium text-red-600">
                                {pinError}
                            </p>
                        ) : null}

                        <div className="grid grid-cols-3 gap-2.5">
                            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                                d => (
                                    <button
                                        key={d}
                                        type="button"
                                        disabled={loggingIn}
                                        onClick={() => handleDigit(d)}
                                        className="h-13 rounded-xl border border-hairline bg-secondary/40 text-[18px] font-semibold transition-transform hover:bg-secondary/70 active:scale-95"
                                    >
                                        {d}
                                    </button>
                                ),
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    localStorage.removeItem(TENANT_ID_KEY);
                                    localStorage.removeItem(TENANT_NAME_KEY);
                                    setTenantId(null);
                                    setTenantName("");
                                    setPin("");
                                }}
                                className="h-13 rounded-xl text-[11px] font-medium text-slate-gray hover:text-foreground"
                            >
                                Switch
                            </button>
                            <button
                                type="button"
                                disabled={loggingIn}
                                onClick={() => handleDigit("0")}
                                className="h-13 rounded-xl border border-hairline bg-secondary/40 text-[18px] font-semibold transition-transform hover:bg-secondary/70 active:scale-95"
                            >
                                0
                            </button>
                            <button
                                type="button"
                                disabled={loggingIn || pin.length === 0}
                                onClick={() =>
                                    setPin(prev => prev.slice(0, -1))
                                }
                                className="flex h-13 items-center justify-center rounded-xl border border-hairline bg-secondary/20 text-slate-gray transition-transform active:scale-95"
                                aria-label="Backspace"
                            >
                                <Delete className="size-5" />
                            </button>
                        </div>
                    </div>
                ) : selectedTable ? (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedTable(null)}
                                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-slate-gray hover:bg-secondary/50 hover:text-foreground"
                            >
                                <ArrowLeft className="size-4" />
                                Back to tables
                            </button>
                            <Badge variant="outline">{sessionStatus}</Badge>
                        </div>

                        <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                {selectedTable.locationName}
                            </p>
                            <h2 className="mt-0.5 text-[18px] font-semibold">
                                {selectedTable.displayName}
                                {selectedTable.displayNumber
                                    ? ` · #${selectedTable.displayNumber}`
                                    : ""}
                            </h2>
                        </div>

                        {loadingBill && !billData ? (
                            <div className="rounded-2xl border border-hairline bg-card p-6 text-center text-[13px] text-slate-gray">
                                Checking bill...
                            </div>
                        ) : sessionStatus === "PAID" ? (
                            <div className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
                                <CheckCircle2 className="mx-auto size-8 text-emerald-600" />
                                <p className="text-[15px] font-semibold">
                                    Table Paid
                                </p>
                                <p className="text-[12px] text-slate-gray">
                                    You can close this table on the wall tablet
                                    or right here.
                                </p>
                                <Button
                                    className="h-11 w-full rounded-xl"
                                    disabled={closingTable}
                                    onClick={() => void handleCloseTable()}
                                >
                                    {closingTable
                                        ? "Closing..."
                                        : "Close Table"}
                                </Button>
                            </div>
                        ) : !bill ? (
                            <div className="space-y-3 rounded-2xl border border-hairline bg-card p-6 text-center shadow-2xs">
                                <Clock3 className="mx-auto size-8 text-[#e85d04]" />
                                <p className="text-[15px] font-semibold">
                                    Waiting for Bill
                                </p>
                                <p className="text-[12.5px] text-slate-gray">
                                    Generate the bill from the wall tablet or
                                    cashier first, then scan the receipt here.
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="gap-1.5 rounded-xl"
                                    disabled={loadingBill}
                                    onClick={() => void refetchBill()}
                                >
                                    <RefreshCw
                                        className={cn(
                                            "size-3.5",
                                            loadingBill && "animate-spin",
                                        )}
                                    />
                                    Check Again
                                </Button>
                            </div>
                        ) : (
                            <WaiterPaymentPanel
                                bill={bill}
                                tableSessionId={selectedSessionId}
                                onSuccess={() => {
                                    void refetchBill();
                                    void refetchTables();
                                }}
                            />
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-[12px] text-slate-gray">
                                    Signed in as{" "}
                                    <span className="font-medium text-foreground">
                                        {activeUserName}
                                    </span>
                                </p>
                                <h1 className="text-[19px] font-semibold">
                                    My Open Tables
                                </h1>
                            </div>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 rounded-xl"
                                disabled={loadingTables}
                                onClick={() => void refetchTables()}
                            >
                                <RefreshCw
                                    className={cn(
                                        "size-3.5",
                                        loadingTables && "animate-spin",
                                    )}
                                />
                                Refresh
                            </Button>
                        </div>

                        {activeTables.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-hairline bg-card p-8 text-center">
                                <p className="text-[14px] font-medium">
                                    No active open tables
                                </p>
                                <p className="mt-1 text-[12px] text-slate-gray">
                                    Tables you open on the wall tablet will
                                    appear here for receipt scanning and
                                    payment.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {activeTables.map(table => (
                                    <button
                                        key={table.tableId}
                                        type="button"
                                        onClick={() => setSelectedTable(table)}
                                        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-hairline bg-card p-4 text-left shadow-2xs transition-all hover:border-[#e85d04]/40 active:scale-[0.99]"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                                                {table.locationName}
                                            </p>
                                            <p className="truncate text-[16px] font-semibold">
                                                {table.displayName}
                                                {table.displayNumber
                                                    ? ` · #${table.displayNumber}`
                                                    : ""}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <Badge
                                                variant={
                                                    table.sessionStatus ===
                                                    "BILL_REQUESTED"
                                                        ? "default"
                                                        : "outline"
                                                }
                                            >
                                                {table.sessionStatus ?? "OPEN"}
                                            </Badge>
                                            <ChevronRight className="size-4 text-slate-gray" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function WaiterAppPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-dvh items-center justify-center text-[13px] text-slate-gray">
                    Loading Waiter Pay...
                </div>
            }
        >
            <WaiterAppContent />
        </Suspense>
    );
}
