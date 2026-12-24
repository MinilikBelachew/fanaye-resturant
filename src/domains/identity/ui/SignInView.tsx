"use client";

import { AlertCircle, Cloud, KeyRound, ShieldCheck } from "lucide-react";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import LocaleSwitcher from "@/components/theme/LocaleSwitcher";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SignInCredentialsForm } from "./sign-in/SignInCredentialsForm";
import { SignInModals } from "./sign-in/SignInModals";
import { SignInPinPanel } from "./sign-in/SignInPinPanel";
import { useSignInController } from "./sign-in/useSignInController";

export function SignInView() {
    const c = useSignInController();

    return (
        <div className="relative min-h-screen py-3 px-3 sm:px-4 flex flex-col justify-center items-center bg-[#fbfaf8] dark:bg-background select-none">
            <div className="absolute top-3 left-3 sm:top-4 sm:left-6 flex items-center gap-2">
                <Link href="/" className="transition-opacity hover:opacity-90">
                    <RestorchLogo variant="full" height={28} priority />
                </Link>
            </div>

            <div className="absolute top-3 right-3 sm:top-4 sm:right-6">
                <LocaleSwitcher />
            </div>

            <div className="w-full max-w-[340px] sm:max-w-[360px] my-auto">
                <div className="text-center mb-3">
                    <h1 className="text-[20px] sm:text-[22px] font-bold tracking-tight text-foreground">
                        {c.t("welcomeBack")}
                    </h1>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {c.t("subTitle")}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-ivory/80 dark:bg-card border border-hairline p-1 mb-3 shadow-xs">
                    <button
                        type="button"
                        onClick={() => {
                            c.setMode("pin");
                            c.setError("");
                            c.setPin("");
                        }}
                        className={cn(
                            "flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[12px] font-semibold transition-all",
                            c.mode === "pin"
                                ? "bg-white dark:bg-accent text-foreground shadow-xs border border-hairline/60"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <KeyRound
                            className={cn(
                                "size-3.5",
                                c.mode === "pin" ? "text-primary" : "",
                            )}
                        />
                        <span>{c.t("staffPinTab")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            c.setMode("credentials");
                            c.setError("");
                        }}
                        className={cn(
                            "flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-[12px] font-semibold transition-all",
                            c.mode === "credentials"
                                ? "bg-white dark:bg-accent text-foreground shadow-xs border border-hairline/60"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <ShieldCheck
                            className={cn(
                                "size-3.5",
                                c.mode === "credentials" ? "text-primary" : "",
                            )}
                        />
                        <span>{c.t("managerTab")}</span>
                    </button>
                </div>

                <div className="rounded-[20px] border border-hairline bg-white dark:bg-card p-4 sm:p-5 shadow-lg shadow-black/[0.03]">
                    {c.error && (
                        <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/95 dark:border-red-950 dark:bg-red-950/40 py-2 px-3 text-[12px] text-red-700 dark:text-red-400 animate-in fade-in slide-in-from-top-1">
                            <AlertCircle className="size-3.5 shrink-0" />
                            <span className="leading-tight font-medium">
                                {c.error}
                            </span>
                        </div>
                    )}

                    {c.mode === "pin" ? (
                        <SignInPinPanel
                            isAm={c.isAm}
                            t={c.t}
                            configuredTenantId={c.configuredTenantId}
                            configuredTenantName={c.configuredTenantName}
                            isPairingManual={c.isPairingManual}
                            setIsPairingManual={c.setIsPairingManual}
                            pairingInput={c.pairingInput}
                            setPairingInput={c.setPairingInput}
                            isVerifyingTenant={c.isVerifyingTenant}
                            error={c.error}
                            setError={c.setError}
                            pin={c.pin}
                            shake={c.shake}
                            isPinLoading={c.isPinLoading}
                            pairedKioskBranch={c.pairedKioskBranch}
                            onVerifyAndPair={c.handleVerifyAndPair}
                            onUnpairTerminal={c.handleUnpairTerminal}
                            onReturnToFloorKiosk={() =>
                                c.router.push("/floor-kiosk")
                            }
                            onUnpairFloorKiosk={c.handleUnpairFloorKiosk}
                            onKeypadPress={c.handleKeypadPress}
                            onClear={c.handleClear}
                            onBackspace={c.handleBackspace}
                            onPinSubmit={() => void c.handlePinSubmit()}
                        />
                    ) : (
                        <SignInCredentialsForm
                            t={c.t}
                            identifier={c.identifier}
                            setIdentifier={c.setIdentifier}
                            password={c.password}
                            setPassword={c.setPassword}
                            showPassword={c.showPassword}
                            onToggleShowPassword={() =>
                                c.setShowPassword(v => !v)
                            }
                            rememberMe={c.rememberMe}
                            setRememberMe={c.setRememberMe}
                            error={c.error}
                            setError={c.setError}
                            isCredLoading={c.isCredLoading}
                            onSubmit={c.handleCredentialsLogin}
                        />
                    )}

                    <div className="mt-4 pt-3 border-t border-hairline/80 flex flex-col items-center gap-2 text-center">
                        <button
                            type="button"
                            onClick={() => c.setShowFirstTimeModal(true)}
                            className="inline-flex items-center gap-1.5 text-[11px] text-primary hover:underline font-medium transition-colors"
                        >
                            <Cloud className="size-3.5" />
                            First time setup on this PC? Connect to Cloud
                        </button>
                        <button
                            type="button"
                            onClick={() => c.router.push("/waiter-app")}
                            className="inline-flex items-center gap-1.5 text-[11px] text-slate-gray hover:text-foreground hover:underline font-medium transition-colors"
                        >
                            Using your phone? Open Waiter Pay App
                        </button>
                    </div>
                </div>
            </div>

            <SignInModals
                isAm={c.isAm}
                multipleMatches={c.multipleMatches}
                pendingPin={c.pendingPin}
                onCloseMatches={() => c.setMultipleMatches(null)}
                onSelectTenantMatch={c.handleSelectTenantMatch}
                showFirstTimeModal={c.showFirstTimeModal}
                onChangeFirstTimeModal={c.setShowFirstTimeModal}
                setupCloudUrl={c.setupCloudUrl}
                setSetupCloudUrl={c.setSetupCloudUrl}
                setupEmail={c.setupEmail}
                setSetupEmail={c.setSetupEmail}
                setupPassword={c.setupPassword}
                setSetupPassword={c.setSetupPassword}
                setupDownloadImages={c.setupDownloadImages}
                setSetupDownloadImages={c.setSetupDownloadImages}
                isFirstTimeLoading={c.isFirstTimeLoading}
                onFirstTimeSetupSubmit={c.handleFirstTimeSetupSubmit}
                kioskPairPrompt={c.kioskPairPrompt}
                onCloseKioskPrompt={() => c.setKioskPairPrompt(null)}
                onConfirmPairKiosk={c.handleConfirmPairKiosk}
                onViewOnlyKiosk={c.handleViewOnlyKiosk}
            />
        </div>
    );
}
