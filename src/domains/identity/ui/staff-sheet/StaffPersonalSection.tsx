"use client";

import {
    Camera,
    Check,
    Eye,
    EyeOff,
    Lock,
    Trash2,
    Truck,
    Upload,
    User,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DualCalendarDateField from "@/components/custom/molecules/DualCalendarDateField";
import { Input } from "@/components/ui/input";
import { EthiopianPhoneInput } from "@/components/ui/ethiopian-phone-input";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import type { StaffPersonalSectionProps } from "./staffSheetSectionProps";

export type { StaffPersonalSectionProps };

export default function StaffPersonalSection({
    t,
    isAmharic,
    photoPreviewUrl,
    nameValue,
    uploadingPhoto,
    handlePhotoFileChange,
    form,
    setPhotoPreviewUrl,
    role,
    isEditMode,
    editingStaff,
    showPassword,
    showPin,
    setShowPassword,
    setShowPin,
    allRoles,
}: StaffPersonalSectionProps) {
    return (
        <>
            <div className="space-y-4">
                <div className="flex items-center justify-between pb-1 border-b border-hairline/60">
                    <h3 className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
                        {t("personalRoleDetails")}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-400">
                        {isAmharic ? "ደረጃ 1 ከ 3" : "Step 1 of 3"}
                    </span>
                </div>

                <div className="rounded-2xl border border-hairline bg-gradient-to-br from-card to-secondary/30 p-4 shadow-2xs transition-all">
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                        <div className="relative group shrink-0">
                            <div className="relative size-20 sm:size-24 overflow-hidden rounded-2xl border-2 border-hairline/80 bg-secondary/50 shadow-xs transition-all duration-200 group-hover:border-primary/50 group-hover:shadow-md">
                                {photoPreviewUrl ? (
                                    <img
                                        src={photoPreviewUrl}
                                        alt={nameValue || "Staff"}
                                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex size-full flex-col items-center justify-center gap-1 text-slate-gray">
                                        <User className="size-8 stroke-[1.5] text-slate-400 dark:text-slate-500" />
                                        <span className="text-[10px] font-medium text-muted-foreground">
                                            {isAmharic ? "ፎቶ የለም" : "No photo"}
                                        </span>
                                    </div>
                                )}

                                {uploadingPhoto && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 backdrop-blur-xs text-white">
                                        <RestorchSpinner className="size-6 text-primary" />
                                        <span className="text-[10px] font-medium tracking-tight">
                                            {t("uploadingPhoto")}
                                        </span>
                                    </div>
                                )}

                                {!uploadingPhoto && (
                                    <label className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1 bg-black/45 backdrop-blur-[2px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-white">
                                        <Camera className="size-5" />
                                        <span className="text-[10px] font-semibold">
                                            {photoPreviewUrl
                                                ? t("replacePhoto")
                                                : t("uploadPhoto")}
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            className="sr-only"
                                            disabled={uploadingPhoto}
                                            onChange={handlePhotoFileChange}
                                        />
                                    </label>
                                )}
                            </div>

                            {photoPreviewUrl && !uploadingPhoto && (
                                <div className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs ring-2 ring-card">
                                    <Check className="size-3 stroke-[2.5]" />
                                </div>
                            )}
                        </div>

                        <div className="min-w-0 flex-1 text-center sm:text-left space-y-2">
                            <div>
                                <div className="flex items-center justify-center sm:justify-start gap-2">
                                    <p className="text-[13px] font-semibold text-foreground">
                                        {t("staffPhoto")}
                                    </p>
                                    {photoPreviewUrl ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            {isAmharic
                                                ? "ፎቶ ተጭኗል"
                                                : "Photo uploaded"}
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                            {isAmharic ? "አማራጭ" : "Optional"}
                                        </span>
                                    )}
                                </div>
                                <p className="text-[12px] text-muted-foreground mt-0.5">
                                    {t("staffPhotoHint")} · JPG, PNG, WEBP (Max
                                    5MB)
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:bg-secondary/70 hover:border-border">
                                    <Upload className="size-3.5 text-primary" />
                                    <span>
                                        {uploadingPhoto
                                            ? t("uploadingPhoto")
                                            : photoPreviewUrl
                                              ? t("replacePhoto")
                                              : t("uploadPhoto")}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        className="sr-only"
                                        disabled={uploadingPhoto}
                                        onChange={handlePhotoFileChange}
                                    />
                                </label>

                                {photoPreviewUrl ? (
                                    <button
                                        type="button"
                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 text-[12px] font-medium text-rose-600 dark:text-rose-400 transition-colors hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-900/50"
                                        onClick={() => {
                                            form.setValue("photoId", "", {
                                                shouldDirty: true,
                                            });
                                            setPhotoPreviewUrl(null);
                                        }}
                                    >
                                        <Trash2 className="size-3.5" />
                                        <span>{t("removePhoto")}</span>
                                    </button>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>

                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("fullName")}{" "}
                                <span className="text-primary">*</span>
                            </FormLabel>
                            <FormControl>
                                <Input
                                    placeholder={t("fullNamePlaceholder")}
                                    className="h-10 rounded-[10px]"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    {t("phoneNumber")}
                                    {role === "driver" ? (
                                        <span className="text-primary ml-1">
                                            *
                                        </span>
                                    ) : null}
                                </FormLabel>
                                <FormControl>
                                    <EthiopianPhoneInput
                                        id="staff-phone"
                                        name={field.name}
                                        ref={field.ref}
                                        value={field.value || ""}
                                        onChange={val => {
                                            const digits = val.replace(
                                                /\D/g,
                                                "",
                                            );
                                            if (digits.length <= 3) {
                                                field.onChange("");
                                            } else {
                                                field.onChange(val);
                                            }
                                        }}
                                        onBlur={field.onBlur}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    {[
                        "manager",
                        "owner",
                        "store_manager",
                        "fnb_manager",
                        "MANAGER",
                        "OWNER_ADMIN",
                        "STORE_MANAGER",
                        "FNB_MANAGER",
                    ].includes(role) ? (
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>
                                        Login Password{" "}
                                        {!isEditMode ||
                                        (isEditMode &&
                                            editingStaff?.role !== "manager" &&
                                            editingStaff?.role !== "owner" &&
                                            editingStaff?.role !==
                                                "store_manager" &&
                                            editingStaff?.role !==
                                                "fnb_manager") ? (
                                            <span className="text-primary">
                                                *
                                            </span>
                                        ) : null}
                                    </FormLabel>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                                        <FormControl>
                                            <Input
                                                type={
                                                    showPassword
                                                        ? "text"
                                                        : "password"
                                                }
                                                autoComplete="new-password"
                                                placeholder={
                                                    isEditMode &&
                                                    (editingStaff?.role ===
                                                        "manager" ||
                                                        editingStaff?.role ===
                                                            "owner" ||
                                                        editingStaff?.role ===
                                                            "store_manager" ||
                                                        editingStaff?.role ===
                                                            "fnb_manager")
                                                        ? "Leave blank to keep current"
                                                        : "Enter strong password (min 8 chars)"
                                                }
                                                className="h-10 rounded-[10px] pl-9 pr-10"
                                                {...field}
                                                value={field.value || ""}
                                            />
                                        </FormControl>
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() =>
                                                setShowPassword(prev => !prev)
                                            }
                                            className="absolute top-2.5 right-3 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                            title={
                                                showPassword
                                                    ? "Hide password"
                                                    : "Show password"
                                            }
                                        >
                                            {showPassword ? (
                                                <EyeOff className="size-4" />
                                            ) : (
                                                <Eye className="size-4" />
                                            )}
                                        </button>
                                    </div>
                                    <p className="text-[11.5px] text-slate-gray">
                                        {isEditMode
                                            ? "Only fill this if you want to reset their password. Must be at least 8 chars with uppercase, lowercase, and numbers."
                                            : "Must be at least 8 characters with uppercase, lowercase, and numbers."}
                                    </p>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    ) : (
                        <FormField
                            control={form.control}
                            name="pin"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>
                                        {t("quickAccessPin")}{" "}
                                        {!isEditMode ? (
                                            <span className="text-primary">
                                                *
                                            </span>
                                        ) : null}
                                    </FormLabel>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-gray" />
                                        <FormControl>
                                            <Input
                                                type={
                                                    showPin
                                                        ? "text"
                                                        : "password"
                                                }
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                maxLength={4}
                                                autoComplete="new-password"
                                                placeholder={
                                                    isEditMode
                                                        ? t(
                                                              "pinPlaceholderEdit",
                                                          )
                                                        : t("pinPlaceholder")
                                                }
                                                className="h-10 rounded-[10px] pl-9 pr-10 font-mono tracking-wider"
                                                {...field}
                                                onChange={e => {
                                                    const val =
                                                        e.target.value.replace(
                                                            /\D/g,
                                                            "",
                                                        );
                                                    field.onChange(val);
                                                }}
                                            />
                                        </FormControl>
                                        <button
                                            type="button"
                                            tabIndex={-1}
                                            onClick={() =>
                                                setShowPin(prev => !prev)
                                            }
                                            className="absolute top-2.5 right-3 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                            title={
                                                showPin
                                                    ? t("hidePin")
                                                    : t("showPin")
                                            }
                                        >
                                            {showPin ? (
                                                <EyeOff className="size-4" />
                                            ) : (
                                                <Eye className="size-4" />
                                            )}
                                        </button>
                                    </div>
                                    {isEditMode ? (
                                        <p className="text-[12px] text-slate-gray">
                                            {t("pinResetHint")}
                                        </p>
                                    ) : null}
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    )}
                </div>

                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("email")}{" "}
                                <span className="text-primary">*</span>
                            </FormLabel>
                            <FormControl>
                                <Input
                                    type="email"
                                    placeholder={t("emailPlaceholder")}
                                    className="h-10 rounded-[10px]"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="hireDate"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("hireDate")}</FormLabel>
                            <FormControl>
                                <DualCalendarDateField
                                    id="staff-hireDate"
                                    value={field.value || null}
                                    onChange={ymd => field.onChange(ymd ?? "")}
                                    className="w-full"
                                    placeholder={t("hireDateHint")}
                                />
                            </FormControl>
                            <p className="text-[12px] text-slate-gray">
                                {t("hireDateHint")}
                            </p>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("restaurantRole")}{" "}
                                <span className="text-primary">*</span>
                            </FormLabel>
                            <div
                                id="staff-role"
                                data-field="role"
                                tabIndex={-1}
                                className="grid grid-cols-1 gap-2 sm:grid-cols-2 outline-none"
                            >
                                {allRoles.map(entry => {
                                    const selected = field.value === entry.id;
                                    return (
                                        <button
                                            key={entry.id}
                                            type="button"
                                            onClick={() =>
                                                field.onChange(entry.id)
                                            }
                                            className={cn(
                                                "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                                                selected
                                                    ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-medium shadow-xs"
                                                    : "border-hairline bg-card/60 text-slate-gray hover:bg-muted",
                                            )}
                                        >
                                            <div className="flex w-full items-center justify-between">
                                                <span
                                                    className={cn(
                                                        "text-[13px] font-semibold",
                                                        selected
                                                            ? "text-white dark:text-zinc-950"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {entry.label}
                                                </span>
                                                {selected ? (
                                                    <span className="size-2 rounded-full bg-white dark:bg-zinc-950" />
                                                ) : null}
                                            </div>
                                            <span
                                                className={cn(
                                                    "mt-1 text-[11px] leading-tight",
                                                    selected
                                                        ? "text-white/80 dark:text-zinc-950/80"
                                                        : "text-slate-gray",
                                                )}
                                            >
                                                {entry.description}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            {role === "driver" ? (
                <div className="space-y-4 rounded-2xl border border-primary-border bg-primary/[0.04] p-4.5 dark:border-primary-border dark:bg-primary/[0.07]">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-primary">
                            <Truck className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-[14px] font-semibold text-foreground">
                                Driver Fleet & Transit Registration
                            </h4>
                            <p className="text-[12px] text-slate-gray">
                                Drivers operate company-wide across all branches
                                for inter-branch stock transfers and warehouse
                                pickups.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
                        <FormField
                            control={form.control}
                            name="licencePlate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>
                                        Licence Plate{" "}
                                        <span className="text-primary">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="e.g. AA-3-B12345"
                                            className="h-10 rounded-[10px] font-mono uppercase tracking-wider"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="vehicleDesc"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Vehicle Model & Type</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="e.g. Toyota Hilux Van (White)"
                                            className="h-10 rounded-[10px]"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="rounded-xl border border-hairline bg-card/70 px-3.5 py-2.5 text-[12px] text-slate-gray flex items-center justify-between">
                        <span>
                            Assigned runs are delivered via the mobile Driver
                            Portal at{" "}
                            <span className="font-semibold text-foreground">
                                /driver
                            </span>
                            .
                        </span>
                    </div>
                </div>
            ) : null}
        </>
    );
}
