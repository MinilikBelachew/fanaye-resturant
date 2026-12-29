"use client";

import Image from "next/image";
import { BadgeCheck, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import ThemeSwitcher from "@/components/theme/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useShowFloorTableImages } from "@/domains/floor/application/floorUiPrefs";
import { isStationRole, ROLE_LABELS } from "@/domains/identity/domain/role";
import {
    getPostSignOutPath,
    performSignOut,
} from "@/domains/identity/application/signOut";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useRouter } from "@/i18n/navigation";
import { getStaffAvatarUrl } from "@/lib/avatars";
import { cn } from "@/lib/utils";

function PrefSwitch({
    checked,
    onChange,
}: {
    checked: boolean;
    onChange: (val: boolean) => void;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                checked ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700",
            )}
        >
            <span
                className={cn(
                    "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                    checked ? "translate-x-4" : "translate-x-0",
                )}
            />
        </button>
    );
}

function StatCell({
    label,
    value,
    className,
}: {
    label: string;
    value: string;
    className?: string;
}) {
    return (
        <div
            className={cn("min-w-0 px-4 py-1 first:pl-0 last:pr-0", className)}
        >
            <p className="text-[11px] font-medium tracking-[0.06em] text-slate-gray uppercase">
                {label}
            </p>
            <p className="mt-1 truncate text-[15px] font-semibold text-foreground">
                {value}
            </p>
        </div>
    );
}

export default function StaffProfileBoard() {
    const t = useTranslations("staffProfile");
    const tRole = useTranslations("roleLabels");
    const staff = useAppSelector(selectCurrentStaff);
    const session = useAppSelector(state => state.identity.session);
    const dispatch = useAppDispatch();
    const router = useRouter();
    const [showTableImages, setShowTableImages] = useShowFloorTableImages();

    if (!staff) return null;

    const roleKey = staff.role as Parameters<typeof tRole>[0];
    const roleLabel =
        isStationRole(staff.role) && session?.stationName?.trim()
            ? session.stationName.trim()
            : tRole.has(roleKey)
              ? tRole(roleKey)
              : (ROLE_LABELS[staff.role] ?? staff.role);
    const email = staff.email?.trim() || "—";
    const phone = staff.phone?.trim() || "—";
    const branch = session?.branchName?.trim() || t("thisBranch");
    const onShift = Boolean(session?.shiftSessionId);
    const avatarUrl = getStaffAvatarUrl(staff.name || staff.email);
    const usesFloorCards =
        staff.role === "waiter" ||
        staff.role === "manager" ||
        staff.role === "supervisor" ||
        staff.role === "owner" ||
        staff.role === "fnb_manager";

    return (
        <section
            className={cn("mx-auto w-full space-y-5", APP_CONTENT_MAX_CLASS)}
        >
            <div>
                <p className="text-[12px] font-medium tracking-[0.08em] text-slate-gray uppercase">
                    {t("account")}
                </p>
                <h1 className="mt-1 text-[28px] font-semibold tracking-tight">
                    {t("title")}
                </h1>
                <p className="mt-1 text-[14px] text-slate-gray">
                    {t("description")}
                </p>
            </div>

            <div className="overflow-hidden rounded-[20px] border border-hairline bg-card shadow-subtle">
                <div className="relative">
                    <div
                        className="h-28 w-full bg-gradient-to-br from-sky-100 via-sky-50 to-indigo-50 dark:from-sky-950/50 dark:via-slate-900 dark:to-indigo-950/40"
                        aria-hidden
                    />
                    <div className="px-5 pb-5 sm:px-6">
                        <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
                            <div className="flex min-w-0 items-end gap-4">
                                <span className="relative size-[88px] shrink-0 overflow-hidden rounded-full border-[3px] border-card bg-secondary shadow-sm">
                                    <Image
                                        src={avatarUrl}
                                        alt=""
                                        width={88}
                                        height={88}
                                        unoptimized
                                        className="size-full object-cover"
                                    />
                                </span>
                                <div className="min-w-0 pb-1">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                        <p className="truncate text-[22px] font-semibold tracking-tight">
                                            {staff.name}
                                        </p>
                                        <BadgeCheck
                                            className="size-5 shrink-0 text-sky-500"
                                            aria-hidden
                                        />
                                    </div>
                                    <p className="mt-0.5 truncate text-[14px] text-slate-gray">
                                        {email}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-y-4 divide-x-0 border-t border-hairline pt-5 sm:grid-cols-4 sm:divide-x sm:divide-hairline">
                            <StatCell label={t("role")} value={roleLabel} />
                            <StatCell label={t("branch")} value={branch} />
                            <StatCell label={t("phone")} value={phone} />
                            <StatCell
                                label={t("shift")}
                                value={onShift ? t("onShift") : t("offShift")}
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-4 border-t border-hairline px-5 py-5 sm:px-6">
                    <div>
                        <p className="text-[15px] font-semibold">
                            {t("profileSection")}
                        </p>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("profileSectionHint")}
                        </p>
                    </div>
                    <div className="space-y-3">
                        <Input
                            value={staff.name}
                            readOnly
                            disabled
                            aria-label={t("name")}
                            className="h-11 rounded-xl bg-secondary/40 disabled:cursor-not-allowed disabled:opacity-80"
                        />
                        <Input
                            value={staff.email || ""}
                            readOnly
                            disabled
                            aria-label={t("email")}
                            className="h-11 rounded-xl bg-secondary/40 disabled:cursor-not-allowed disabled:opacity-80"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-5 sm:px-6">
                    <div className="min-w-0">
                        <p className="text-[15px] font-semibold">
                            {t("appearance")}
                        </p>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("appearanceHint")}
                        </p>
                    </div>
                    <div className="w-[180px] shrink-0">
                        <ThemeSwitcher />
                    </div>
                </div>

                {usesFloorCards ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-5 sm:px-6">
                        <div className="min-w-0">
                            <p className="text-[15px] font-semibold">
                                {t("tableImages")}
                            </p>
                            <p className="mt-0.5 text-[13px] text-slate-gray">
                                {t("tableImagesHint")}
                            </p>
                        </div>
                        <PrefSwitch
                            checked={showTableImages}
                            onChange={setShowTableImages}
                        />
                    </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-5 sm:px-6">
                    <div className="min-w-0">
                        <p className="text-[15px] font-semibold">
                            {t("logoutTitle")}
                        </p>
                        <p className="mt-0.5 text-[13px] text-slate-gray">
                            {t("logoutHint")}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        className="rounded-xl"
                        onClick={async () => {
                            const role = staff.role;
                            await performSignOut(dispatch);
                            router.push(getPostSignOutPath(role));
                        }}
                    >
                        <LogOut className="size-4" />
                        {t("logout")}
                    </Button>
                </div>
            </div>
        </section>
    );
}
