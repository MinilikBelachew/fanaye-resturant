"use client";

import type { FormEvent, ReactNode } from "react";
import { Eye, EyeOff, KeyRound, Lock, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PlatformStaffMember } from "@/context/services/superAdminApi";

interface TenantOption {
    id: string;
    name: string;
}

interface RoleOption {
    value: string;
    label: string;
}

interface StaffModalShellProps {
    maxWidthClass: string;
    icon: ReactNode;
    title: string;
    subtitle?: string;
    onClose: () => void;
    children: ReactNode;
}

function StaffModalShell({
    maxWidthClass,
    icon,
    title,
    subtitle,
    onClose,
    children,
}: StaffModalShellProps) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
            <div className="fixed inset-0" onClick={onClose} />
            <div
                className={`relative z-10 w-full ${maxWidthClass} rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95`}
            >
                <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                    <div className="flex items-center gap-2">
                        <div className="size-8 rounded-lg bg-secondary text-foreground flex items-center justify-center border border-border/60">
                            {icon}
                        </div>
                        <div>
                            <h3 className="font-bold text-[15px] text-foreground">
                                {title}
                            </h3>
                            {subtitle && (
                                <p className="text-[12px] text-slate-gray">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

interface SecretToggleInputProps {
    value: string;
    onChange: (val: string) => void;
    show: boolean;
    onToggleShow: () => void;
    showTitle: string;
    hideTitle: string;
    placeholder: string;
    className?: string;
    isNumericPin?: boolean;
    required?: boolean;
}

function SecretToggleInput({
    value,
    onChange,
    show,
    onToggleShow,
    showTitle,
    hideTitle,
    placeholder,
    className,
    isNumericPin,
    required,
}: SecretToggleInputProps) {
    return (
        <div className="relative">
            <Input
                type={show ? "text" : "password"}
                inputMode={isNumericPin ? "numeric" : undefined}
                pattern={isNumericPin ? "[0-9]*" : undefined}
                maxLength={isNumericPin ? 4 : undefined}
                autoComplete={isNumericPin ? "new-password" : undefined}
                value={value}
                onChange={e =>
                    onChange(
                        isNumericPin
                            ? e.target.value.replace(/\D/g, "")
                            : e.target.value,
                    )
                }
                placeholder={placeholder}
                required={required}
                className={className}
            />
            <button
                type="button"
                onClick={onToggleShow}
                className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                title={show ? hideTitle : showTitle}
            >
                {show ? (
                    <EyeOff className="size-4" />
                ) : (
                    <Eye className="size-4" />
                )}
            </button>
        </div>
    );
}

interface SuperAdminStaffModalsProps {
    t: (key: string) => string;
    tCommon: (key: string) => string;
    tenantsList: TenantOption[];
    roleOptions: RoleOption[];
    isCreateOpen: boolean;
    onCloseCreate: () => void;
    newStaffTenantId: string;
    setNewStaffTenantId: (val: string) => void;
    newStaffName: string;
    setNewStaffName: (val: string) => void;
    newStaffRole: string;
    setNewStaffRole: (val: string) => void;
    newStaffPin: string;
    setNewStaffPin: (val: string) => void;
    showNewStaffPin: boolean;
    onToggleShowNewStaffPin: () => void;
    newStaffEmail: string;
    setNewStaffEmail: (val: string) => void;
    newStaffPhone: string;
    setNewStaffPhone: (val: string) => void;
    creatingStaff: boolean;
    onCreateStaff: (e: FormEvent) => Promise<void>;
    pinTarget: PlatformStaffMember | null;
    onClosePin: () => void;
    pinValue: string;
    setPinValue: (val: string) => void;
    showPinValue: boolean;
    onToggleShowPinValue: () => void;
    resettingPin: boolean;
    onSavePin: () => Promise<void>;
    passwordTarget: PlatformStaffMember | null;
    onClosePassword: () => void;
    passwordValue: string;
    setPasswordValue: (val: string) => void;
    showPasswordValue: boolean;
    onToggleShowPasswordValue: () => void;
    resettingPassword: boolean;
    onSavePassword: () => Promise<void>;
}

export function SuperAdminStaffModals({
    t,
    tCommon,
    tenantsList,
    roleOptions,
    isCreateOpen,
    onCloseCreate,
    newStaffTenantId,
    setNewStaffTenantId,
    newStaffName,
    setNewStaffName,
    newStaffRole,
    setNewStaffRole,
    newStaffPin,
    setNewStaffPin,
    showNewStaffPin,
    onToggleShowNewStaffPin,
    newStaffEmail,
    setNewStaffEmail,
    newStaffPhone,
    setNewStaffPhone,
    creatingStaff,
    onCreateStaff,
    pinTarget,
    onClosePin,
    pinValue,
    setPinValue,
    showPinValue,
    onToggleShowPinValue,
    resettingPin,
    onSavePin,
    passwordTarget,
    onClosePassword,
    passwordValue,
    setPasswordValue,
    showPasswordValue,
    onToggleShowPasswordValue,
    resettingPassword,
    onSavePassword,
}: SuperAdminStaffModalsProps) {
    return (
        <>
            {isCreateOpen && (
                <StaffModalShell
                    maxWidthClass="max-w-md"
                    icon={<UserPlus className="size-4" />}
                    title={t("staff.modalCreateTitle")}
                    onClose={onCloseCreate}
                >
                    <form
                        onSubmit={onCreateStaff}
                        className="space-y-3.5 text-[13px]"
                    >
                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelRestaurantTenant")}{" "}
                                <span className="text-primary">*</span>
                            </label>
                            <select
                                value={newStaffTenantId}
                                onChange={e =>
                                    setNewStaffTenantId(e.target.value)
                                }
                                required
                                className="w-full h-10 rounded-[10px] border border-hairline bg-card px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                                <option value="" disabled>
                                    {t("staff.selectRestaurant")}
                                </option>
                                {tenantsList.map(tenant => (
                                    <option key={tenant.id} value={tenant.id}>
                                        {tenant.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelFullName")}{" "}
                                <span className="text-primary">*</span>
                            </label>
                            <Input
                                value={newStaffName}
                                onChange={e => setNewStaffName(e.target.value)}
                                placeholder={t("staff.placeholderFullName")}
                                required
                                className="h-10 rounded-[10px]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelRole")}{" "}
                                <span className="text-primary">*</span>
                            </label>
                            <select
                                value={newStaffRole}
                                onChange={e => setNewStaffRole(e.target.value)}
                                required
                                className="w-full h-10 rounded-[10px] border border-hairline bg-card px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary capitalize"
                            >
                                {roleOptions.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelQuickAccessPin")}{" "}
                                <span className="text-primary">*</span>
                            </label>
                            <SecretToggleInput
                                value={newStaffPin}
                                onChange={setNewStaffPin}
                                show={showNewStaffPin}
                                onToggleShow={onToggleShowNewStaffPin}
                                showTitle={t("showPin")}
                                hideTitle={t("hidePin")}
                                placeholder={t("staff.placeholderPin4Digit")}
                                className="h-10 rounded-[10px] pr-10 font-mono tracking-wider"
                                isNumericPin
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelEmailAddress")}{" "}
                                <span className="text-slate-gray font-normal">
                                    {t("optional")}
                                </span>
                            </label>
                            <Input
                                type="email"
                                value={newStaffEmail}
                                onChange={e => setNewStaffEmail(e.target.value)}
                                placeholder={t("staff.placeholderEmail")}
                                className="h-10 rounded-[10px]"
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelPhoneNumber")}{" "}
                                <span className="text-slate-gray font-normal">
                                    {t("optional")}
                                </span>
                            </label>
                            <Input
                                type="tel"
                                value={newStaffPhone}
                                onChange={e => setNewStaffPhone(e.target.value)}
                                placeholder={t("staff.placeholderPhone")}
                                className="h-10 rounded-[10px]"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onCloseCreate}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="submit"
                                disabled={creatingStaff}
                                className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold"
                            >
                                {creatingStaff
                                    ? t("creating")
                                    : t("staff.createStaff")}
                            </Button>
                        </div>
                    </form>
                </StaffModalShell>
            )}

            {pinTarget && (
                <StaffModalShell
                    maxWidthClass="max-w-sm"
                    icon={<KeyRound className="size-4" />}
                    title={t("staff.modalChangePinTitle")}
                    subtitle={`${pinTarget.displayName} (${pinTarget.tenantName})`}
                    onClose={onClosePin}
                >
                    <div className="space-y-4 text-[13px]">
                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelNewNumericPin")}
                            </label>
                            <SecretToggleInput
                                value={pinValue}
                                onChange={setPinValue}
                                show={showPinValue}
                                onToggleShow={onToggleShowPinValue}
                                showTitle={t("showPin")}
                                hideTitle={t("hidePin")}
                                placeholder={t("staff.placeholderEnterPin")}
                                className="h-10 rounded-[10px] pr-10 font-mono tracking-wider text-[15px]"
                                isNumericPin
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClosePin}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                disabled={resettingPin || pinValue.length < 4}
                                onClick={() => void onSavePin()}
                                className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold"
                            >
                                {resettingPin
                                    ? t("saving")
                                    : t("staff.updatePin")}
                            </Button>
                        </div>
                    </div>
                </StaffModalShell>
            )}

            {passwordTarget && (
                <StaffModalShell
                    maxWidthClass="max-w-sm"
                    icon={<Lock className="size-4" />}
                    title={t("staff.modalResetPasswordTitle")}
                    subtitle={passwordTarget.displayName}
                    onClose={onClosePassword}
                >
                    <div className="space-y-4 text-[13px]">
                        <div className="space-y-1">
                            <label className="font-medium text-foreground">
                                {t("staff.labelNewPassword")}
                            </label>
                            <SecretToggleInput
                                value={passwordValue}
                                onChange={setPasswordValue}
                                show={showPasswordValue}
                                onToggleShow={onToggleShowPasswordValue}
                                showTitle={t("showPassword")}
                                hideTitle={t("hidePassword")}
                                placeholder={t("staff.placeholderNewPassword")}
                                className="h-10 rounded-[10px] pr-10"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClosePassword}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                disabled={
                                    resettingPassword ||
                                    passwordValue.length < 6
                                }
                                onClick={() => void onSavePassword()}
                                className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary-deep text-[13px] font-semibold"
                            >
                                {resettingPassword
                                    ? t("saving")
                                    : t("staff.updatePassword")}
                            </Button>
                        </div>
                    </div>
                </StaffModalShell>
            )}
        </>
    );
}
