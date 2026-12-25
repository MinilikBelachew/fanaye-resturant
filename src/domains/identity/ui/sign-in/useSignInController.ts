"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import {
    useLoginMutation,
    usePinLoginMutation,
    type PinTenantMatch,
} from "@/context/services/authApi";
import { unlockFloorKiosk } from "@/context/services/floorKioskApi";
import { homePathForRole } from "@/domains/identity/application/homePath";
import { mapRoleCodeToRole } from "@/domains/identity/application/mapAuthToStaff";
import { performSignOut } from "@/domains/identity/application/signOut";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useRouter } from "@/i18n/navigation";
import {
    getStoredTenantId,
    persistKioskSession,
    type AuthMode,
} from "./signInHelpers";
import { useSignInTerminalSetup } from "./useSignInTerminalSetup";

export type { AuthMode, KioskPairPrompt } from "./signInHelpers";

export function useSignInController() {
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
    const [multipleMatches, setMultipleMatches] = useState<
        PinTenantMatch[] | null
    >(null);
    const [pendingPin, setPendingPin] = useState<string>("");

    const [loginWithPin, { isLoading: isPinLoading }] = usePinLoginMutation();
    const [loginWithCredentials, { isLoading: isCredLoading }] =
        useLoginMutation();

    const navigateToRoleHome = useCallback(
        (roleCode: string, stationCode?: string | null) => {
            const role = mapRoleCodeToRole(roleCode, stationCode ?? undefined);
            router.push(homePathForRole(role));
        },
        [router],
    );

    const triggerPinError = useCallback(
        (msg?: string) => {
            setError(msg || t("pinError"));
            setShake(true);
            setTimeout(() => setShake(false), 500);
            setPin("");
        },
        [t],
    );

    const setup = useSignInTerminalSetup({
        isAm,
        t,
        setError,
        setPin,
        navigateToRoleHome,
    });
    const { configuredTenantId, handlePairRestaurant, setKioskPairPrompt } =
        setup;

    // Honor middleware ?next= so existing restored sessions do not stay on sign-in
    useEffect(() => {
        if (!current || typeof window === "undefined") return;
        const next = new URLSearchParams(window.location.search).get("next");
        if (next && next.startsWith("/") && !next.startsWith("//")) {
            router.replace(next);
        }
    }, [current, router]);

    const handlePinSubmit = useCallback(
        async (pinToSubmit?: string) => {
            const code = pinToSubmit ?? pin;
            if (!code || code.length < 4) {
                triggerPinError(t("pinError"));
                return;
            }

            setError("");
            const storedTenant = getStoredTenantId(configuredTenantId);

            try {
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
                navigateToRoleHome(
                    session.context.roleCode,
                    session.context.stationCode,
                );
            } catch (err: unknown) {
                const errObj = err as {
                    error?: string;
                    matches?: PinTenantMatch[];
                    message?: string;
                    status?: number;
                    data?: { statusCode?: number; message?: string };
                };
                const status = Number(
                    errObj?.status ?? errObj?.data?.statusCode,
                );
                const lockoutMessage =
                    errObj.message ||
                    errObj.data?.message ||
                    "Too many PIN attempts. Wait 2 minutes and try again.";
                const isLockedOut =
                    status === 429 ||
                    lockoutMessage.toLowerCase().includes("too many pin");

                if (
                    errObj?.matches &&
                    errObj.matches.length > 0 &&
                    errObj?.error === "MULTIPLE_TENANTS_FOUND"
                ) {
                    setMultipleMatches(errObj.matches);
                    setPendingPin(code);
                    return;
                }

                if (isLockedOut) {
                    triggerPinError(lockoutMessage);
                    return;
                }

                // Fall back to checking if PIN matches the branch Global Floor PIN
                if (storedTenant) {
                    try {
                        const kiosk = await unlockFloorKiosk({
                            tenantIdentifier: storedTenant,
                            pin: code,
                        });

                        const isAlreadyPaired =
                            typeof window !== "undefined" &&
                            localStorage.getItem(
                                "restorch_floor_kiosk_paired",
                            ) === "1";

                        persistKioskSession(kiosk);

                        if (isAlreadyPaired) {
                            router.push("/floor-kiosk");
                            return;
                        }

                        setKioskPairPrompt(kiosk);
                        return;
                    } catch (kioskErr: unknown) {
                        const kioskObj = kioskErr as {
                            status?: number;
                            message?: string;
                        };
                        const kioskStatus = Number(kioskObj?.status);
                        const kioskMessage = String(kioskObj?.message || "");
                        if (
                            kioskStatus === 429 ||
                            kioskMessage.toLowerCase().includes("too many pin")
                        ) {
                            triggerPinError(
                                kioskMessage ||
                                    "Too many PIN attempts. Wait 2 minutes and try again.",
                            );
                            return;
                        }
                    }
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
            navigateToRoleHome,
            setKioskPairPrompt,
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

            navigateToRoleHome(
                session.context.roleCode,
                session.context.stationCode,
            );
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

    const handleCredentialsLogin = async (e: FormEvent) => {
        e.preventDefault();
        setError("");

        const value = identifier.trim();
        if (!value || !password.trim()) {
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

            navigateToRoleHome(
                session.context.roleCode,
                session.context.stationCode,
            );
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
    };

    return {
        isAm,
        t,
        router,
        mode,
        setMode,
        pin,
        setPin,
        identifier,
        setIdentifier,
        password,
        setPassword,
        showPassword,
        setShowPassword,
        rememberMe,
        setRememberMe,
        error,
        setError,
        shake,
        multipleMatches,
        setMultipleMatches,
        pendingPin,
        isPinLoading,
        isCredLoading,
        ...setup,
        handlePinSubmit,
        handleSelectTenantMatch,
        handleKeypadPress,
        handleBackspace,
        handleClear,
        handleCredentialsLogin,
    };
}
