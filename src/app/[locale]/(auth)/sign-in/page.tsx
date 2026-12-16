"use client";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";

import { useEffect, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    AlertCircle,
    ArrowLeftRight,
    ArrowRight,
    Building2,
    Check,
    Cloud,
    Delete,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    Mail,
    RefreshCw,
    ShieldCheck,
    Store,
    TabletSmartphone,
    X,
    Zap,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import {
    useLoginMutation,
    usePinLoginMutation,
    useVerifyTenantMutation,
    type PinTenantMatch,
} from "@/context/services/authApi";
import { useFirstTimeSetupMutation } from "@/context/services/syncApi";
import { unlockFloorKiosk } from "@/context/services/floorKioskApi";
import { homePathForRole } from "@/domains/identity/application/homePath";
import { mapRoleCodeToRole } from "@/domains/identity/application/mapAuthToStaff";
import { performSignOut } from "@/domains/identity/application/signOut";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Link, useRouter } from "@/i18n/navigation";
import LocaleSwitcher from "@/components/theme/LocaleSwitcher";
import { getAvatarSolidColor } from "@/lib/avatarColors";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type AuthMode = "pin" | "credentials";

export default function SignInPage() {
    const locale = useLocale();
    const isAm = locale === "am";
    const t = useTranslations("auth.signIn");
    const router = useRouter();
    const dispatch = useAppDispatch();
    const current = useAppSelector(selectCurrentStaff);

    const [mode, setMode] = useState<AuthMode>("pin");
    const [pin, setPin] = useState("");
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState("");
    const [shake, setShake] = useState(false);

    // Multi-tenant pairing & terminal state
    const [configuredTenantId, setConfiguredTenantId] = useState<string | null>(
        null,
    );
    const [configuredTenantName, setConfiguredTenantName] = useState<
        string | null
    >(null);
    const [pairingInput, setPairingInput] = useState<string>("");
    const [isPairingManual, setIsPairingManual] = useState<boolean>(false);
    const [multipleMatches, setMultipleMatches] = useState<
        PinTenantMatch[] | null
    >(null);
    const [pendingPin, setPendingPin] = useState<string>("");

    const [loginWithPin, { isLoading: isPinLoading }] = usePinLoginMutation();
    const [loginWithCredentials, { isLoading: isCredLoading }] =
        useLoginMutation();
    const [verifyTenant, { isLoading: isVerifyingTenant }] =
        useVerifyTenantMutation();
    const [firstTimeSetup, { isLoading: isFirstTimeLoading }] =
        useFirstTimeSetupMutation();

    // First-Time Cloud Setup modal states
    const [showFirstTimeModal, setShowFirstTimeModal] =
        useState<boolean>(false);

    const [pairedKioskBranch, setPairedKioskBranch] = useState<string | null>(
        null,
    );
    const [kioskPairPrompt, setKioskPairPrompt] = useState<{
        kioskToken: string;
        tenantId: string;
        branchName: string;
    } | null>(null);

    // Option 1: Paired Shared Waiter Tablet boots straight to /floor-kiosk with zero PIN
    useEffect(() => {
        if (typeof window === "undefined") return;
        const isPaired =
            localStorage.getItem("restorch_floor_kiosk_paired") === "1";
        const kioskToken = localStorage.getItem("restorch_floor_kiosk_token");
        const branch =
            localStorage.getItem("restorch_floor_kiosk_branch_name") ||
            "Shared Floor";

        // If user explicitly navigated to sign-in from the kiosk, do not force-redirect!
        const params = new URLSearchParams(window.location.search);
        if (params.get("kiosk_exit") === "1" || params.get("manager") === "1") {
            if (isPaired && kioskToken) {
                setPairedKioskBranch(branch);
            }
            return;
        }

        if (isPaired && kioskToken) {
            router.replace("/floor-kiosk");
        }
    }, [router]);
    const [setupCloudUrl, setSetupCloudUrl] = useState<string>("");
    const [setupEmail, setSetupEmail] = useState<string>("");
    const [setupPassword, setSetupPassword] = useState<string>("");
    const [setupDownloadImages, setSetupDownloadImages] =
        useState<boolean>(true);

    // Check localStorage on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const id = localStorage.getItem("terminal_tenant_id");
            const name = localStorage.getItem("terminal_tenant_name");
            if (id && name) {
                setConfiguredTenantId(id);
                setConfiguredTenantName(name);
            } else {
                // Auto-pair for local Wi-Fi terminals / waiter phones:
                // Check if this offline server has a paired restaurant. If so, auto-pair immediately!
                verifyTenant({ identifier: "" })
                    .unwrap()
                    .then(res => {
                        if (res?.tenant) {
                            handlePairRestaurant({
                                id: res.tenant.id,
                                name: res.tenant.name,
                            });
                        }
                    })
                    .catch(() => {
                        // Multi-tenant or fresh install: keep manual pairing form visible
                    });
            }
        }
    }, [verifyTenant]);

    // After refresh restores the session (and sets HttpOnly fanaye_session),
    // honor middleware ?next= so existing users are not stuck on sign-in.
    useEffect(() => {
        if (!current || typeof window === "undefined") return;
        const next = new URLSearchParams(window.location.search).get("next");
        if (next && next.startsWith("/") && !next.startsWith("//")) {
            router.replace(next);
            return;
        }
    }, [current, router]);

    const triggerPinError = useCallback(
        (msg?: string) => {
            setError(msg || t("pinError"));
            setShake(true);
            setTimeout(() => setShake(false), 500);
            setPin("");
        },
        [t],
    );

    const handlePairRestaurant = (tenant: { id: string; name: string }) => {
        if (typeof window !== "undefined") {
            localStorage.setItem("terminal_tenant_id", tenant.id);
            localStorage.setItem("terminal_tenant_name", tenant.name);
        }
        setConfiguredTenantId(tenant.id);
        setConfiguredTenantName(tenant.name);
        setIsPairingManual(false);
        setPairingInput("");
        setError("");
    };

    const handleVerifyAndPair = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = pairingInput.trim();
        if (!trimmed) {
            setError(
                isAm
                    ? "እባክዎ የሬስቶራንትዎን ስም ወይም ኮድ ያስገቡ።"
                    : "Please enter your restaurant name or code.",
            );
            return;
        }

        setError("");
        try {
            const result = await verifyTenant({ identifier: trimmed }).unwrap();
            if (result?.tenant) {
                handlePairRestaurant({
                    id: result.tenant.id,
                    name: result.tenant.name,
                });
            }
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string }; message?: string })?.data
                    ?.message ||
                (err as { message?: string })?.message ||
                (isAm
                    ? "ሬስቶራንቱ አልተገኘም። እባክዎ በትክክል የተሰጠዎትን ስም ወይም ኮድ ያስገቡ።"
                    : "Restaurant not found. Please enter the exact restaurant name or code provided by your administrator.");
            setError(message);
        }
    };

    const handleUnpairTerminal = () => {
        if (typeof window !== "undefined") {
            localStorage.removeItem("terminal_tenant_id");
            localStorage.removeItem("terminal_tenant_name");
        }
        setConfiguredTenantId(null);
        setConfiguredTenantName(null);
        setIsPairingManual(true);
        setPairingInput("");
        setPin("");
        setError("");
    };

    const handlePinSubmit = useCallback(
        async (pinToSubmit?: string) => {
            const code = pinToSubmit ?? pin;
            if (!code || code.length < 4) {
                triggerPinError(t("pinError"));
                return;
            }

            setError("");
            try {
                const storedTenant =
                    configuredTenantId ||
                    (typeof window !== "undefined"
                        ? localStorage.getItem("terminal_tenant_id") ||
                          localStorage.getItem("tenant_slug") ||
                          localStorage.getItem("selected_tenant_id") ||
                          undefined
                        : undefined);

                const session = await loginWithPin({
                    pin: code,
                    tenantSlug: storedTenant,
                    remember: rememberMe,
                }).unwrap();

                if (session.context.roleCode === "NONE") {
                    await performSignOut(dispatch);
                    triggerPinError(t("noRestaurantHome"));
                    return;
                }

                // fanaye_session is set HttpOnly by the API login response.
                const role = mapRoleCodeToRole(
                    session.context.roleCode,
                    session.context.stationCode,
                );
                router.push(homePathForRole(role));
            } catch (err: unknown) {
                const errObj = err as {
                    error?: string;
                    matches?: PinTenantMatch[];
                    message?: string;
                };

                if (
                    errObj?.matches &&
                    errObj.matches.length > 0 &&
                    errObj?.error === "MULTIPLE_TENANTS_FOUND"
                ) {
                    setMultipleMatches(errObj.matches);
                    setPendingPin(code);
                    return;
                }

                // If not a personal staff PIN, check if it matches the branch Global Floor PIN
                try {
                    const storedTenant =
                        configuredTenantId ||
                        (typeof window !== "undefined"
                            ? localStorage.getItem("terminal_tenant_id") ||
                              localStorage.getItem("tenant_slug") ||
                              localStorage.getItem("selected_tenant_id") ||
                              undefined
                            : undefined);
                    const kiosk = await unlockFloorKiosk({
                        tenantIdentifier: storedTenant,
                        pin: code,
                    });

                    const isAlreadyPaired =
                        typeof window !== "undefined" &&
                        localStorage.getItem("restorch_floor_kiosk_paired") ===
                            "1";

                    if (typeof window !== "undefined") {
                        localStorage.setItem(
                            "restorch_floor_kiosk_token",
                            kiosk.kioskToken,
                        );
                        localStorage.setItem(
                            "restorch_floor_kiosk_tenant_id",
                            kiosk.tenantId,
                        );
                        localStorage.setItem(
                            "restorch_floor_kiosk_branch_name",
                            kiosk.branchName,
                        );
                    }

                    if (isAlreadyPaired) {
                        router.push("/floor-kiosk");
                        return;
                    }

                    // 1-Tap Pop-up: Ask if user wants to pair tablet or just view
                    setKioskPairPrompt(kiosk);
                    return;
                } catch {
                    // Fall through to normal invalid PIN error
                }

                let message = t("pinError");
                if (
                    err &&
                    typeof err === "object" &&
                    "message" in err &&
                    typeof err.message === "string" &&
                    !err.message.toLowerCase().includes("email")
                ) {
                    message = err.message;
                }
                triggerPinError(message);
            }
        },
        [
            pin,
            rememberMe,
            loginWithPin,
            router,
            t,
            configuredTenantId,
            dispatch,
            triggerPinError,
        ],
    );

    const handleSelectTenantMatch = async (match: PinTenantMatch) => {
        handlePairRestaurant({ id: match.tenantId, name: match.tenantName });
        setMultipleMatches(null);

        try {
            const session = await loginWithPin({
                pin: pendingPin || pin,
                staffId: match.userId,
                tenantSlug: match.tenantId,
                remember: rememberMe,
            }).unwrap();

            if (session.context.roleCode === "NONE") {
                await performSignOut(dispatch);
                triggerPinError(t("noRestaurantHome"));
                return;
            }

            const role = mapRoleCodeToRole(
                session.context.roleCode,
                session.context.stationCode,
            );
            router.push(homePathForRole(role));
        } catch (err: unknown) {
            const message =
                (err as { message?: string })?.message || t("pinError");
            triggerPinError(message);
        }
    };

    const handleKeypadPress = useCallback(
        (digit: string) => {
            if (isPinLoading) return;
            if (pin.length < 4) {
                const nextPin = pin + digit;
                setPin(nextPin);
                if (error) setError("");
                if (nextPin.length === 4) {
                    void handlePinSubmit(nextPin);
                }
            }
        },
        [isPinLoading, pin, error, handlePinSubmit],
    );

    const handleBackspace = useCallback(() => {
        if (isPinLoading) return;
        setPin(prev => prev.slice(0, -1));
        if (error) setError("");
    }, [isPinLoading, error]);

    const handleClear = useCallback(() => {
        if (isPinLoading) return;
        setPin("");
        if (error) setError("");
    }, [isPinLoading, error]);

    // Keyboard support for PIN entry
    useEffect(() => {
        if (mode !== "pin") return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (
                e.target instanceof HTMLInputElement ||
                e.target instanceof HTMLTextAreaElement
            ) {
                return;
            }

            if (/^[0-9]$/.test(e.key)) {
                e.preventDefault();
                handleKeypadPress(e.key);
            } else if (e.key === "Backspace") {
                e.preventDefault();
                handleBackspace();
            } else if (e.key === "Enter") {
                e.preventDefault();
                void handlePinSubmit();
            } else if (e.key === "Escape") {
                e.preventDefault();
                handleClear();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [
        mode,
        pin,
        isPinLoading,
        handlePinSubmit,
        handleKeypadPress,
        handleBackspace,
        handleClear,
    ]);

    async function handleCredentialsLogin(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        const value = identifier.trim();
        if (!value) {
            setError(t("credentialsError"));
            return;
        }
        if (!password.trim()) {
            setError(t("credentialsError"));
            return;
        }

        try {
            const session = await loginWithCredentials({
                identifier: value,
                password,
                remember: rememberMe,
            }).unwrap();

            if (session.context.roleCode === "NONE") {
                await performSignOut(dispatch);
                setError(t("noRestaurantHome"));
                return;
            }

            const role = mapRoleCodeToRole(
                session.context.roleCode,
                session.context.stationCode,
            );
            router.push(homePathForRole(role));
        } catch (err: unknown) {
            const message =
                err &&
                typeof err === "object" &&
                "message" in err &&
                typeof err.message === "string"
                    ? err.message
                    : t("credentialsError");
            setError(message);
        }
    }

    const handleFirstTimeSetupSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (
            !setupCloudUrl.trim() ||
            !setupEmail.trim() ||
            !setupPassword.trim()
        ) {
            toast.error(
                "Please fill in Cloud Server URL, Manager Email, and Password.",
            );
            return;
        }

        try {
            toast.info(
                "Connecting to Cloud server and activating restaurant...",
            );
            const session = await firstTimeSetup({
                cloudUrl: setupCloudUrl.trim(),
                email: setupEmail.trim(),
                password: setupPassword.trim(),
                downloadImages: setupDownloadImages,
            }).unwrap();

            if (session.context.roleCode === "NONE") {
                await performSignOut(dispatch);
                toast.error(t("noRestaurantHome"));
                return;
            }

            // Pair terminal to this tenant locally
            const activeTenantId = session.context.tenantId || "";
            const activeName =
                session.context.branchName ||
                session.context.displayName ||
                "Restaurant";

            if (activeTenantId) {
                handlePairRestaurant({
                    id: activeTenantId,
                    name: activeName,
                });
            }

            toast.success(`Welcome! ${activeName} is now active.`);
            setShowFirstTimeModal(false);

            const role = mapRoleCodeToRole(
                session.context.roleCode,
                session.context.stationCode,
            );
            router.push(homePathForRole(role));
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string }; message?: string })?.data
                    ?.message ||
                (err as { message?: string })?.message ||
                "Failed to connect to Cloud server.";
            toast.error(message);
        }
    };

    const handleConfirmPairKiosk = () => {
        if (!kioskPairPrompt) return;
        if (typeof window !== "undefined") {
            localStorage.setItem(
                "restorch_floor_kiosk_token",
                kioskPairPrompt.kioskToken,
            );
            localStorage.setItem(
                "restorch_floor_kiosk_tenant_id",
                kioskPairPrompt.tenantId,
            );
            localStorage.setItem(
                "restorch_floor_kiosk_branch_name",
                kioskPairPrompt.branchName,
            );
            localStorage.setItem("restorch_floor_kiosk_paired", "1");
        }
        toast.success(
            `Paired as Shared Waiter Board for ${kioskPairPrompt.branchName}!`,
        );
        setKioskPairPrompt(null);
        router.push("/floor-kiosk");
    };

    const handleViewOnlyKiosk = () => {
        if (!kioskPairPrompt) return;
        if (typeof window !== "undefined") {
            localStorage.setItem(
                "restorch_floor_kiosk_token",
                kioskPairPrompt.kioskToken,
            );
            localStorage.setItem(
                "restorch_floor_kiosk_tenant_id",
                kioskPairPrompt.tenantId,
            );
            localStorage.setItem(
                "restorch_floor_kiosk_branch_name",
                kioskPairPrompt.branchName,
            );
            localStorage.removeItem("restorch_floor_kiosk_paired");
        }
        setKioskPairPrompt(null);
        router.push("/floor-kiosk");
    };

    const maxPinDots = Math.max(4, pin.length);

    return (
        <div className="relative min-h-screen py-3 px-3 sm:px-4 flex flex-col justify-center items-center bg-[#fbfaf8] dark:bg-background select-none">
            {/* Top Bar with Brand & Locale Switcher */}
            <div className="absolute top-3 left-3 sm:top-4 sm:left-6 flex items-center gap-2">
                <Link href="/" className="transition-opacity hover:opacity-90">
                    <RestorchLogo variant="full" height={28} priority />
                </Link>
            </div>

            <div className="absolute top-3 right-3 sm:top-4 sm:right-6">
                <LocaleSwitcher />
            </div>

            {/* Centered Compact Card Container */}
            <div className="w-full max-w-[340px] sm:max-w-[360px] my-auto">
                {/* Header Text */}
                <div className="text-center mb-3">
                    <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-foreground">
                        {t("welcomeBack")}
                    </h1>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {t("subTitle")}
                    </p>
                </div>

                {/* Mode Segmented Tab Switcher */}
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-ivory/80 dark:bg-card border border-hairline p-1 mb-3 shadow-xs">
                    <button
                        type="button"
                        onClick={() => {
                            setMode("pin");
                            setError("");
                            setPin("");
                        }}
                        className={cn(
                            "flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[12px] font-semibold transition-all",
                            mode === "pin"
                                ? "bg-white dark:bg-accent text-foreground shadow-xs border border-hairline/60"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <KeyRound
                            className={cn(
                                "size-3.5",
                                mode === "pin" ? "text-primary" : "",
                            )}
                        />
                        <span>{t("staffPinTab")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setMode("credentials");
                            setError("");
                        }}
                        className={cn(
                            "flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[12px] font-semibold transition-all",
                            mode === "credentials"
                                ? "bg-white dark:bg-accent text-foreground shadow-xs border border-hairline/60"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <ShieldCheck
                            className={cn(
                                "size-3.5",
                                mode === "credentials" ? "text-primary" : "",
                            )}
                        />
                        <span>{t("managerTab")}</span>
                    </button>
                </div>

                {/* Main Auth Card */}
                <div className="rounded-[20px] border border-hairline bg-white dark:bg-card p-4 sm:p-5 shadow-lg shadow-black/[0.03]">
                    {/* Error Banner */}
                    {error && (
                        <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/95 dark:border-red-950 dark:bg-red-950/40 py-2 px-3 text-[12px] text-red-700 dark:text-red-400 animate-in fade-in slide-in-from-top-1">
                            <AlertCircle className="size-3.5 shrink-0" />
                            <span className="leading-tight font-medium">
                                {error}
                            </span>
                        </div>
                    )}

                    {mode === "pin" ? (
                        !configuredTenantId || isPairingManual ? (
                            /* EXACT RESTAURANT TERMINAL PAIRING INTERFACE */
                            <form
                                onSubmit={handleVerifyAndPair}
                                className="space-y-4"
                            >
                                <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
                                    <div>
                                        <h2 className="text-[13px] font-bold text-foreground">
                                            Pair This Terminal
                                        </h2>
                                        <p className="text-[11.5px] text-slate-gray">
                                            Enter your restaurant name or code
                                        </p>
                                    </div>
                                    <Store className="size-4 text-slate-gray" />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-semibold text-slate-gray uppercase tracking-wider block">
                                        Restaurant Name or Slug
                                    </label>
                                    <div className="relative">
                                        <Building2 className="absolute left-3 top-2.5 size-3.5 text-slate-gray" />
                                        <Input
                                            value={pairingInput}
                                            onChange={e => {
                                                setPairingInput(e.target.value);
                                                if (error) setError("");
                                            }}
                                            placeholder="e.g. Acme Coffee or acme-coffee"
                                            className="h-9 pl-9 rounded-[10px] text-[13px]"
                                            autoFocus
                                            disabled={isVerifyingTenant}
                                        />
                                    </div>
                                    <p className="text-[10.5px] text-slate-gray/80 leading-normal">
                                        Must be entered accurately to connect
                                        this device.
                                    </p>
                                </div>

                                <div className="pt-1 space-y-2">
                                    <Button
                                        type="submit"
                                        disabled={
                                            !pairingInput.trim() ||
                                            isVerifyingTenant
                                        }
                                        className="w-full h-9 rounded-xl font-semibold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        {isVerifyingTenant ? (
                                            <>
                                                <RefreshCw className="size-3.5 animate-spin" />
                                                <span>
                                                    {isAm
                                                        ? "በማረጋገጥ ላይ..."
                                                        : "Verifying Restaurant..."}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <span>
                                                    {isAm
                                                        ? "ተርሚናል አገናኝ"
                                                        : "Pair Terminal"}
                                                </span>
                                                <ArrowRight className="size-3.5" />
                                            </>
                                        )}
                                    </Button>

                                    {configuredTenantId && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            disabled={isVerifyingTenant}
                                            onClick={() => {
                                                setIsPairingManual(false);
                                                setError("");
                                            }}
                                            className="w-full h-8 text-[11.5px] text-slate-gray hover:text-foreground rounded-xl"
                                        >
                                            {isAm
                                                ? `ይቅር (${configuredTenantName} ይቆይ)`
                                                : `Cancel (Keep ${configuredTenantName})`}
                                        </Button>
                                    )}
                                </div>
                            </form>
                        ) : (
                            /* PAIRED STAFF PIN PAD INTERFACE */
                            <div className="space-y-3.5">
                                {/* Paired Floor Kiosk Exit Alert */}
                                {pairedKioskBranch && (
                                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                            <span className="truncate text-emerald-800 dark:text-emerald-300 font-medium">
                                                {isAm
                                                    ? "የወለል ቦርድ፡ "
                                                    : "Floor Board: "}
                                                <strong>
                                                    {pairedKioskBranch}
                                                </strong>
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    router.push("/floor-kiosk")
                                                }
                                                className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                                            >
                                                {isAm ? "ተመለስ ↗" : "Return ↗"}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    localStorage.removeItem(
                                                        "restorch_floor_kiosk_paired",
                                                    );
                                                    localStorage.removeItem(
                                                        "restorch_floor_kiosk_token",
                                                    );
                                                    setPairedKioskBranch(null);
                                                    toast.success(
                                                        isAm
                                                            ? "ታብሌቱ በተሳካ ሁኔታ ተላቋል።"
                                                            : "Tablet unpaired successfully.",
                                                    );
                                                }}
                                                className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted cursor-pointer"
                                            >
                                                {isAm ? "ግንኙነት አቋርጥ" : "Unpair"}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Paired Restaurant Pill Header */}
                                <div className="flex items-center justify-between pb-2 border-b border-hairline">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <Store className="size-3.5 text-slate-gray shrink-0" />
                                        <span className="text-[12.5px] font-semibold text-foreground truncate">
                                            {configuredTenantName}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleUnpairTerminal}
                                        className="text-[11px] text-slate-gray hover:text-foreground hover:underline transition-colors shrink-0 flex items-center gap-1"
                                        title="Switch or pair another restaurant on this device"
                                    >
                                        <ArrowLeftRight className="size-3" />
                                        <span>{isAm ? "ቀይር" : "Switch"}</span>
                                    </button>
                                </div>

                                {/* PIN Dots Indicator */}
                                <div className="flex flex-col items-center justify-center pt-0.5">
                                    <div
                                        className={cn(
                                            "flex items-center gap-3 py-1.5 px-3 rounded-xl bg-surface-ivory/50 dark:bg-secondary/30 transition-transform",
                                            shake &&
                                                "animate-bounce text-red-500",
                                        )}
                                    >
                                        {Array.from({
                                            length: Math.min(
                                                6,
                                                Math.max(4, maxPinDots),
                                            ),
                                        }).map((_, idx) => {
                                            const filled = idx < pin.length;
                                            return (
                                                <div
                                                    key={idx}
                                                    className={cn(
                                                        "size-3 sm:size-3.5 rounded-full border-2 transition-all duration-150",
                                                        filled
                                                            ? "bg-primary border-primary scale-110 shadow-xs shadow-primary/40"
                                                            : "border-slate-300 dark:border-slate-700 bg-transparent",
                                                    )}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Keypad Buttons Grid */}
                                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 max-w-[280px] mx-auto">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() =>
                                                handleKeypadPress(String(num))
                                            }
                                            disabled={isPinLoading}
                                            className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/60 dark:bg-secondary/40 text-[18px] sm:text-[19px] font-semibold text-foreground hover:bg-primary-soft-hover hover:border-primary-border hover:text-primary active:scale-95 transition-all flex items-center justify-center select-none shadow-2xs disabled:opacity-50"
                                        >
                                            {num}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        disabled={
                                            isPinLoading || pin.length === 0
                                        }
                                        className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/40 dark:bg-secondary/20 text-[12px] font-semibold text-slate-gray hover:text-foreground hover:bg-secondary active:scale-95 transition-all flex items-center justify-center select-none disabled:opacity-30"
                                    >
                                        {t("clear")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleKeypadPress("0")}
                                        disabled={isPinLoading}
                                        className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/60 dark:bg-secondary/40 text-[18px] sm:text-[19px] font-semibold text-foreground hover:bg-primary-soft-hover hover:border-primary-border hover:text-primary active:scale-95 transition-all flex items-center justify-center select-none shadow-2xs disabled:opacity-50"
                                    >
                                        0
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBackspace}
                                        disabled={
                                            isPinLoading || pin.length === 0
                                        }
                                        className="h-11 sm:h-12 rounded-[14px] border border-hairline bg-surface-ivory/40 dark:bg-secondary/20 text-slate-gray hover:text-foreground hover:bg-secondary active:scale-95 transition-all flex items-center justify-center select-none disabled:opacity-30"
                                        title={t("backspace")}
                                    >
                                        <Delete className="size-4.5" />
                                    </button>
                                </div>

                                {/* Submit Button */}
                                <Button
                                    type="button"
                                    onClick={() => void handlePinSubmit()}
                                    disabled={isPinLoading || pin.length < 4}
                                    className="w-full h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold shadow-sm shadow-primary/20 transition-all disabled:opacity-50 cursor-pointer"
                                >
                                    {isPinLoading ? (
                                        <span className="flex items-center gap-1.5">
                                            <span className="size-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                            <span>{t("signingIn")}</span>
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-1.5">
                                            <KeyRound className="size-3.5" />
                                            <span>{t("quickLogin")}</span>
                                        </span>
                                    )}
                                </Button>
                            </div>
                        )
                    ) : (
                        /* MANAGER / ADMIN CREDENTIALS INTERFACE */
                        <form
                            onSubmit={handleCredentialsLogin}
                            className="space-y-3"
                        >
                            <div className="space-y-1">
                                <label className="text-[12px] font-medium text-foreground">
                                    {t("emailOrPhone")}
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-2.5 size-3.5 text-slate-gray" />
                                    <Input
                                        type="text"
                                        value={identifier}
                                        onChange={e => {
                                            setIdentifier(e.target.value);
                                            if (error) setError("");
                                        }}
                                        placeholder={t("emailPlaceholder")}
                                        className="h-9 pl-9 rounded-[10px] text-[13px]"
                                        autoComplete="username"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[12px] font-medium text-foreground">
                                    {t("password")}
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 size-3.5 text-slate-gray" />
                                    <Input
                                        type={
                                            showPassword ? "text" : "password"
                                        }
                                        value={password}
                                        onChange={e => {
                                            setPassword(e.target.value);
                                            if (error) setError("");
                                        }}
                                        placeholder={t("passwordPlaceholder")}
                                        className="h-9 pl-9 pr-9 rounded-[10px] text-[13px]"
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        tabIndex={-1}
                                        onClick={() => setShowPassword(v => !v)}
                                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                        title={
                                            showPassword
                                                ? "Hide Password"
                                                : "Show Password"
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff className="size-3.5" />
                                        ) : (
                                            <Eye className="size-3.5" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer pt-0.5 text-[12px] text-slate-gray select-none">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={e =>
                                        setRememberMe(e.target.checked)
                                    }
                                    className="size-3.5 rounded border-hairline text-primary focus:ring-primary"
                                />
                                <span>{t("rememberMe")}</span>
                            </label>

                            <Button
                                type="submit"
                                disabled={isCredLoading}
                                className="mt-1 h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold transition-all shadow-sm shadow-primary/20"
                            >
                                {isCredLoading ? (
                                    <span className="flex items-center gap-1.5">
                                        <span className="size-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                        <span>{t("signingIn")}</span>
                                    </span>
                                ) : (
                                    t("signInBtn")
                                )}
                            </Button>
                        </form>
                    )}

                    {/* First-time Cloud Provisioning link */}
                    <div className="mt-4 pt-3 border-t border-hairline/80 flex flex-col items-center gap-2 text-center">
                        <button
                            type="button"
                            onClick={() => setShowFirstTimeModal(true)}
                            className="inline-flex items-center gap-1.5 text-[11px] text-primary hover:underline font-medium transition-colors"
                        >
                            <Cloud className="size-3.5" />
                            First time setup on this PC? Connect to Cloud
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push("/waiter-app")}
                            className="inline-flex items-center gap-1.5 text-[11px] text-slate-gray hover:text-foreground hover:underline font-medium transition-colors"
                        >
                            Using your phone? Open Waiter Pay App
                        </button>
                    </div>
                </div>
            </div>

            {/* MULTI-TENANT DISAMBIGUATION MODAL */}
            {multipleMatches && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
                    <div
                        className="fixed inset-0"
                        onClick={() => setMultipleMatches(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[22px] border border-hairline bg-white dark:bg-card p-5 shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-3">
                            <div>
                                <h3 className="font-bold text-[16px] text-foreground">
                                    Select Restaurant
                                </h3>
                                <p className="text-[12px] text-slate-gray">
                                    Multiple accounts match PIN{" "}
                                    <strong className="font-mono tracking-wider">
                                        {pendingPin}
                                    </strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setMultipleMatches(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                            {multipleMatches.map(match => (
                                <button
                                    key={`${match.tenantId}-${match.userId}`}
                                    type="button"
                                    onClick={() =>
                                        void handleSelectTenantMatch(match)
                                    }
                                    className="w-full text-left flex items-center gap-3 p-3 rounded-xl border border-hairline hover:border-primary hover:bg-secondary/40 transition-all group shadow-2xs"
                                >
                                    <div
                                        className={cn(
                                            "size-9 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 shadow-xs",
                                            getAvatarSolidColor(
                                                match.displayName,
                                            ),
                                        )}
                                    >
                                        {match.displayName
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-semibold text-[13.5px] text-foreground truncate block">
                                                {match.tenantName}
                                            </span>
                                        </div>
                                        <span className="text-[12px] text-slate-gray block truncate">
                                            {match.displayName} (
                                            {match.role.replace("_", " ")})
                                        </span>
                                    </div>
                                    <ArrowRight className="size-4 text-slate-gray group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                            ))}
                        </div>

                        <p className="mt-3 text-center text-[11px] text-slate-gray leading-tight">
                            This device will remember your choice for instant
                            1-tap logins.
                        </p>
                    </div>
                </div>
            )}

            {/* FIRST-TIME CLOUD PROVISIONING MODAL */}
            <Dialog
                open={showFirstTimeModal}
                onOpenChange={setShowFirstTimeModal}
            >
                <DialogContent className="sm:max-w-[400px] p-5">
                    <DialogHeader className="pb-2">
                        <DialogTitle className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                            <Cloud className="size-4 text-primary" />
                            First-Time Restaurant Setup
                        </DialogTitle>
                        <DialogDescription className="text-[12px] text-slate-gray">
                            Enter your Cloud Server details and Manager
                            credentials to download your restaurant&apos;s
                            menus, tables, and staff.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleFirstTimeSetupSubmit}
                        className="space-y-3 pt-1"
                    >
                        <div className="space-y-1">
                            <Label
                                htmlFor="setupCloudUrl"
                                className="text-[11px] font-medium text-foreground"
                            >
                                Contabo Cloud Server URL
                            </Label>
                            <Input
                                id="setupCloudUrl"
                                placeholder="https://api.yourcloudrestaurant.com"
                                value={setupCloudUrl}
                                onChange={e => setSetupCloudUrl(e.target.value)}
                                className="h-9 text-[12px] font-mono"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <Label
                                htmlFor="setupEmail"
                                className="text-[11px] font-medium text-foreground"
                            >
                                Manager Email
                            </Label>
                            <Input
                                id="setupEmail"
                                type="email"
                                placeholder="manager@restaurant.com"
                                value={setupEmail}
                                onChange={e => setSetupEmail(e.target.value)}
                                className="h-9 text-[12px]"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <Label
                                htmlFor="setupPassword"
                                className="text-[11px] font-medium text-foreground"
                            >
                                Manager Password
                            </Label>
                            <Input
                                id="setupPassword"
                                type="password"
                                placeholder="••••••••"
                                value={setupPassword}
                                onChange={e => setSetupPassword(e.target.value)}
                                className="h-9 text-[12px]"
                                required
                            />
                        </div>

                        <label className="flex items-center justify-between p-2.5 rounded-lg bg-surface-ivory/60 dark:bg-card border border-hairline cursor-pointer select-none">
                            <div className="space-y-0.5">
                                <span className="text-[11.5px] font-medium text-foreground block">
                                    Pre-cache Dish Images
                                </span>
                                <span className="text-[10px] text-slate-gray block">
                                    Stores photos on PC drive for offline
                                    viewing.
                                </span>
                            </div>
                            <input
                                type="checkbox"
                                checked={setupDownloadImages}
                                onChange={e =>
                                    setSetupDownloadImages(e.target.checked)
                                }
                                className="size-4 rounded border-hairline text-primary focus:ring-primary"
                            />
                        </label>

                        <div className="pt-2 flex items-center justify-end gap-2 border-t border-hairline">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowFirstTimeModal(false)}
                                disabled={isFirstTimeLoading}
                                className="h-8 text-xs"
                            >
                                {isAm ? "ይቅር" : "Cancel"}
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isFirstTimeLoading}
                                className="h-8 text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary-deep"
                            >
                                {isFirstTimeLoading ? (
                                    <>
                                        <RestorchSpinner className="size-3.5 " />
                                        <span>
                                            {isAm
                                                ? "በማውረድ ላይ..."
                                                : "Downloading..."}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <Zap className="size-3.5" />
                                        <span>
                                            {isAm
                                                ? "አገናኝ እና አስጀምር"
                                                : "Connect & Activate"}
                                        </span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* 1-Tap Pop-up: Keep this tablet paired as the Waiter Board? */}
            <Dialog
                open={Boolean(kioskPairPrompt)}
                onOpenChange={open => {
                    if (!open) setKioskPairPrompt(null);
                }}
            >
                <DialogContent className="sm:max-w-[420px] p-6 rounded-3xl">
                    <DialogHeader className="pb-2">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 mb-2">
                            <TabletSmartphone className="size-6" />
                        </div>
                        <DialogTitle className="text-lg font-bold text-foreground">
                            {isAm
                                ? "ይህ ታብሌት እንደ አስተናጋጅ ቦርድ ተጣምሮ ይቆይ?"
                                : "Keep this tablet paired as the Waiter Board?"}
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            {isAm ? (
                                <>
                                    የተጣመሩ ታብሌቶች በቀጥታ ለ{" "}
                                    <strong className="text-foreground">
                                        {kioskPairPrompt?.branchName}
                                    </strong>{" "}
                                    የጠረጴዛ ካርታ ያለ ፒን ይከፈታሉ።
                                </>
                            ) : (
                                <>
                                    Paired tablets open straight into the live
                                    floor map for{" "}
                                    <strong className="text-foreground">
                                        {kioskPairPrompt?.branchName}
                                    </strong>{" "}
                                    with zero PIN, and waiters only enter their
                                    personal PIN when tapping a table.
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="mt-4 flex flex-col gap-2.5">
                        <button
                            type="button"
                            onClick={handleConfirmPairKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-orange-700 active:scale-95 transition-all shadow-sm shadow-orange-600/20 cursor-pointer"
                        >
                            <Check className="size-4" />
                            <span>
                                {isAm
                                    ? "አዎ፣ ይህን መሣሪያ አጣምር"
                                    : "Yes, Pair This Device"}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={handleViewOnlyKiosk}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs sm:text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all cursor-pointer"
                        >
                            <span>
                                {isAm ? "ለአሁን እይ ብቻ" : "Just View for Now"}
                            </span>
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
