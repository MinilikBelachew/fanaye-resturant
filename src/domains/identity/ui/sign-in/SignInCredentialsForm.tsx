"use client";

import type { FormEvent } from "react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SignInCredentialsFormProps {
    t: (key: string) => string;
    identifier: string;
    setIdentifier: (val: string) => void;
    password: string;
    setPassword: (val: string) => void;
    showPassword: boolean;
    onToggleShowPassword: () => void;
    rememberMe: boolean;
    setRememberMe: (val: boolean) => void;
    error: string;
    setError: (err: string) => void;
    isCredLoading: boolean;
    onSubmit: (e: FormEvent) => Promise<void>;
}

export function SignInCredentialsForm({
    t,
    identifier,
    setIdentifier,
    password,
    setPassword,
    showPassword,
    onToggleShowPassword,
    rememberMe,
    setRememberMe,
    error,
    setError,
    isCredLoading,
    onSubmit,
}: SignInCredentialsFormProps) {
    return (
        <form onSubmit={onSubmit} className="space-y-3">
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
                        type={showPassword ? "text" : "password"}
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
                        onClick={onToggleShowPassword}
                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                        title={
                            showPassword ? t("hidePassword") : t("showPassword")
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
                    onChange={e => setRememberMe(e.target.checked)}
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
    );
}
