"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function passwordLiveChecks(password: string) {
    return [
        {
            id: "length",
            ok: password.length >= 8,
        },
        {
            id: "letter",
            ok: /[A-Za-z]/.test(password),
        },
        {
            id: "number",
            ok: /\d/.test(password),
        },
    ] as const;
}

export function PasswordLiveChecks({ value }: { value: string }) {
    const tAuth = useTranslations("auth");
    const checks = passwordLiveChecks(value);
    return (
        <ul className="mt-1.5 space-y-0.5">
            {checks.map(check => (
                <li
                    key={check.id}
                    className={cn(
                        "flex items-center gap-1.5 text-[11px]",
                        check.ok ? "text-foreground" : "text-slate-gray",
                    )}
                >
                    <span
                        className={cn(
                            "flex size-3.5 items-center justify-center rounded-full border",
                            check.ok
                                ? "border-foreground bg-foreground text-background"
                                : "border-hairline",
                        )}
                    >
                        {check.ok ? (
                            <Check className="size-2.5 stroke-[3]" />
                        ) : null}
                    </span>
                    {tAuth(`passwordChecks.${check.id}`)}
                </li>
            ))}
        </ul>
    );
}
