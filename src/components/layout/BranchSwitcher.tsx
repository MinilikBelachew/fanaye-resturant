"use client";

import { useState } from "react";
import { Building2, ChevronDown, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useListBranchesQuery,
    useSwitchBranchMutation,
} from "@/context/services/branchesApi";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { setSession } from "@/context/slices/identitySlice";
import { api } from "@/context/services";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

export default function BranchSwitcher({
    compact = false,
    showAlways = false,
    placement = "bottom-end",
}: {
    compact?: boolean;
    showAlways?: boolean;
    placement?: "bottom-end" | "top-start";
}) {
    const t = useTranslations("owner");
    const dispatch = useAppDispatch();
    const session = useAppSelector(state => state.identity.session);
    const role = session?.roleCode;
    const [open, setOpen] = useState(false);
    const canUse =
        role === "OWNER_ADMIN" ||
        role === "MANAGER" ||
        role === "owner" ||
        role === "manager";

    const { data } = useListBranchesQuery(undefined, {
        skip: !canUse || !session?.tenantId,
    });
    const [switchBranch, { isLoading }] = useSwitchBranchMutation();

    if (!canUse || !session?.branchId) return null;

    const branches = data?.data ?? [];
    if (branches.length <= 1 && !open) {
        // compact + single branch → hide unless showAlways is set
        if (compact && !showAlways) return null;
        return (
            <div
                className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-2 py-1 text-[11px] text-slate-gray sm:gap-1.5 sm:px-2.5",
                    compact && "max-sm:px-1.5",
                )}
                title={session.branchName || t("currentBranch")}
            >
                <Building2 className="size-3 shrink-0" />
                <span
                    className={cn(
                        "max-w-[5.5rem] truncate sm:max-w-[120px]",
                        compact && "max-sm:hidden",
                    )}
                >
                    {session.branchName || t("currentBranch")}
                </span>
            </div>
        );
    }

    async function onSelect(branchId: string) {
        if (branchId === session?.branchId) {
            setOpen(false);
            return;
        }
        try {
            const context = await switchBranch({ branchId }).unwrap();
            dispatch(setSession(context));
            dispatch(api.util.resetApiState());
            setOpen(false);
            toast.success(t("branchSwitched"));
        } catch (err) {
            toast.fromUnknown(err, t("branchSwitchError"));
        }
    }

    return (
        <div className="relative">
            <button
                type="button"
                disabled={isLoading}
                onClick={() => setOpen(v => !v)}
                className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-2 py-1 text-[11px] font-medium text-foreground hover:bg-secondary/70 sm:gap-1.5 sm:px-2.5",
                    compact && "max-sm:px-1.5",
                )}
                title={session.branchName || t("currentBranch")}
            >
                <Building2 className="size-3 shrink-0 text-brand" />
                <span
                    className={cn(
                        "max-w-[5.5rem] truncate sm:max-w-[140px]",
                        compact && "max-sm:hidden",
                    )}
                >
                    {session.branchName || t("currentBranch")}
                </span>
                <ChevronDown className="hidden size-3 text-slate-gray sm:block" />
            </button>
            {open ? (
                <>
                    <button
                        type="button"
                        className="fixed inset-0 z-40 cursor-default"
                        aria-label={t("closeBranchMenu")}
                        onClick={() => setOpen(false)}
                    />
                    <div
                        className={cn(
                            "absolute z-50 min-w-[200px] overflow-hidden rounded-xl border border-hairline bg-card shadow-lg",
                            placement === "top-start"
                                ? "bottom-full left-0 mb-1"
                                : "right-0 mt-1",
                        )}
                    >
                        <p className="border-b border-hairline px-3 py-2 text-[10px] font-medium tracking-wide text-slate-gray uppercase">
                            {t("switchBranch")}
                        </p>
                        <ul className="max-h-64 overflow-y-auto py-1">
                            {branches.map(branch => {
                                const active = branch.id === session.branchId;
                                return (
                                    <li key={branch.id}>
                                        <button
                                            type="button"
                                            disabled={isLoading}
                                            onClick={() =>
                                                void onSelect(branch.id)
                                            }
                                            className={cn(
                                                "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] hover:bg-secondary/60",
                                                active && "bg-brand-soft",
                                            )}
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium">
                                                    {branch.name}
                                                </span>
                                                {branch.displayCode ? (
                                                    <span className="text-[10px] text-slate-gray">
                                                        {branch.displayCode}
                                                    </span>
                                                ) : null}
                                            </span>
                                            {active ? (
                                                <Check className="size-3.5 shrink-0 text-brand" />
                                            ) : null}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </>
            ) : null}
        </div>
    );
}
