"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    Eye,
    EyeOff,
    KeyRound,
    RotateCcw,
    Save,
    ShieldCheck,
    User,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMeQuery, useUpdateMeMutation } from "@/context/services/authApi";
import {
    useGetSuperAdminTenantByIdQuery,
    useGetSuperAdminTenantOptionsQuery,
    useResetSuperAdminBranchInventoryMutation,
    useResetSuperAdminTenantTransactionsMutation,
} from "@/context/services/superAdminApi";
import { toast } from "@/lib/toast";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function SuperAdminProfilePage() {
    const t = useTranslations("superAdmin.profilePage");
    const { data: me, isLoading } = useMeQuery();
    const [updateMe, { isLoading: saving }] = useUpdateMeMutation();

    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");

    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);

    const [resetTenantId, setResetTenantId] = useState("");
    const [resetBranchId, setResetBranchId] = useState("");
    const [confirmTenantName, setConfirmTenantName] = useState("");
    const [includeManualFinance, setIncludeManualFinance] = useState(false);
    const [lastResetResult, setLastResetResult] = useState<{
        tenantName: string;
        branchName: string | null;
        totalDeleted: number;
    } | null>(null);

    const [inventoryTenantId, setInventoryTenantId] = useState("");
    const [inventoryBranchId, setInventoryBranchId] = useState("");
    const [inventoryConfirmName, setInventoryConfirmName] = useState("");
    const [resetStock, setResetStock] = useState(true);
    const [resetHistory, setResetHistory] = useState(false);
    const [lastInventoryReset, setLastInventoryReset] = useState<{
        tenantName: string;
        branchName: string;
    } | null>(null);

    const { data: tenantsRes } = useGetSuperAdminTenantOptionsQuery();
    const tenants = tenantsRes?.data ?? [];
    const selectedTenant = tenants.find(t => t.id === resetTenantId) ?? null;

    const { data: tenantDetailRes } = useGetSuperAdminTenantByIdQuery(
        resetTenantId,
        { skip: !resetTenantId },
    );
    const tenantBranches = tenantDetailRes?.data?.branchesList ?? [];

    const [resetTenantTransactions, { isLoading: resettingTenant }] =
        useResetSuperAdminTenantTransactionsMutation();

    const inventorySelectedTenant =
        tenants.find(t => t.id === inventoryTenantId) ?? null;
    const { data: inventoryTenantDetailRes } = useGetSuperAdminTenantByIdQuery(
        inventoryTenantId,
        { skip: !inventoryTenantId },
    );
    const inventoryBranches =
        inventoryTenantDetailRes?.data?.branchesList ?? [];
    const [resetBranchInventory, { isLoading: resettingInventory }] =
        useResetSuperAdminBranchInventoryMutation();

    useEffect(() => {
        if (!me?.user) return;
        setFirstName(me.user.firstName ?? "");
        setLastName(me.user.lastName ?? "");
        setEmail(me.user.email ?? "");
    }, [me]);

    async function handleSaveProfile(event: React.FormEvent) {
        event.preventDefault();
        const trimmedFirst = firstName.trim();
        const trimmedLast = lastName.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedFirst || !trimmedLast) {
            toast.error(t("nameRequiredError"));
            return;
        }
        if (!trimmedEmail || !trimmedEmail.includes("@")) {
            toast.error(t("invalidEmailError"));
            return;
        }

        const emailChanged =
            trimmedEmail !== (me?.user?.email ?? "").trim().toLowerCase();

        try {
            await updateMe({
                firstName: trimmedFirst,
                lastName: trimmedLast,
                ...(emailChanged ? { email: trimmedEmail } : {}),
            }).unwrap();
            toast.success(
                emailChanged
                    ? t("profileSavedEmailVerify")
                    : t("profileUpdatedSuccess"),
            );
        } catch (err) {
            toast.fromUnknown(err, t("profileUpdateError"));
        }
    }

    async function handleChangePassword(event: React.FormEvent) {
        event.preventDefault();
        if (!oldPassword) {
            toast.error(t("enterCurrentPasswordError"));
            return;
        }
        if (!PASSWORD_REGEX.test(newPassword)) {
            toast.error(t("passwordStrengthError"));
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error(t("passwordMismatchError"));
            return;
        }

        try {
            await updateMe({
                oldPassword,
                password: newPassword,
            }).unwrap();
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            toast.success(t("passwordUpdatedSuccess"));
        } catch (err) {
            toast.fromUnknown(err, t("passwordUpdateError"));
        }
    }

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={t("eyebrow")}
                title={t("title")}
                description={t("description")}
            />

            {isLoading ? (
                <div className="rounded-2xl border border-hairline bg-card p-6 text-[13px] text-slate-gray">
                    {t("loadingAccount")}
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                    <form
                        onSubmit={e => void handleSaveProfile(e)}
                        className="rounded-2xl border border-hairline bg-card p-5 space-y-4"
                    >
                        <div className="flex items-center gap-2.5 border-b border-hairline pb-3">
                            <User className="size-4 text-[#e85d04]" />
                            <div>
                                <h2 className="text-[15px] font-semibold">
                                    {t("detailsTitle")}
                                </h2>
                                <p className="text-[12px] text-slate-gray">
                                    {t("detailsSubtitle")}
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                    {t("firstNameLabel")}
                                </label>
                                <Input
                                    value={firstName}
                                    onChange={e => setFirstName(e.target.value)}
                                    placeholder={t("firstNamePlaceholder")}
                                    disabled={saving}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                    {t("lastNameLabel")}
                                </label>
                                <Input
                                    value={lastName}
                                    onChange={e => setLastName(e.target.value)}
                                    placeholder={t("lastNamePlaceholder")}
                                    disabled={saving}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("emailLabel")}
                            </label>
                            <Input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="admin@yourdomain.com"
                                disabled={saving}
                            />
                            <p className="mt-1 text-[11px] text-slate-gray">
                                {t("emailVerifyHint")}
                            </p>
                        </div>

                        <div className="pt-1">
                            <Button
                                type="submit"
                                disabled={saving}
                                className="gap-2"
                            >
                                <Save className="size-4" />
                                {saving ? t("savingBtn") : t("saveProfileBtn")}
                            </Button>
                        </div>
                    </form>

                    <form
                        onSubmit={e => void handleChangePassword(e)}
                        className="rounded-2xl border border-hairline bg-card p-5 space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                            <div className="flex items-center gap-2.5">
                                <ShieldCheck className="size-4 text-[#e85d04]" />
                                <div>
                                    <h2 className="text-[15px] font-semibold">
                                        {t("changePasswordTitle")}
                                    </h2>
                                    <p className="text-[12px] text-slate-gray">
                                        {t("changePasswordSubtitle")}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPasswords(v => !v)}
                                className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary/60 hover:text-foreground"
                                aria-label={
                                    showPasswords
                                        ? t("hidePasswordsAria")
                                        : t("showPasswordsAria")
                                }
                            >
                                {showPasswords ? (
                                    <EyeOff className="size-4" />
                                ) : (
                                    <Eye className="size-4" />
                                )}
                            </button>
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("currentPasswordLabel")}
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={oldPassword}
                                onChange={e => setOldPassword(e.target.value)}
                                placeholder={t("currentPasswordPlaceholder")}
                                autoComplete="current-password"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("newPasswordLabel")}
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                placeholder={t("newPasswordPlaceholder")}
                                autoComplete="new-password"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("confirmPasswordLabel")}
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={confirmPassword}
                                onChange={e =>
                                    setConfirmPassword(e.target.value)
                                }
                                placeholder={t("confirmPasswordPlaceholder")}
                                autoComplete="new-password"
                                disabled={saving}
                            />
                        </div>

                        <div className="pt-1">
                            <Button
                                type="submit"
                                disabled={saving}
                                className="gap-2"
                            >
                                <KeyRound className="size-4" />
                                {saving
                                    ? t("updatingBtn")
                                    : t("updatePasswordBtn")}
                            </Button>
                        </div>
                    </form>
                </div>
            )}

            {/* Reset Restaurant Orders & Money (Super Admin Only) */}
            <div className="mt-6 rounded-2xl border border-rose-200 bg-card p-6 shadow-subtle dark:border-rose-900/60">
                <div className="mb-4 flex items-center gap-2.5 border-b border-hairline pb-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600">
                        <AlertTriangle className="size-4" />
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold text-foreground">
                            {t("resetTitle")}
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            {t("resetSubtitle")}
                        </p>
                    </div>
                </div>

                <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl bg-muted/40 p-3 text-[12px] sm:grid-cols-2">
                    <div>
                        <p className="font-semibold text-rose-600">
                            {t("resetWillDeleteTitle")}
                        </p>
                        <p className="mt-1 text-slate-gray">
                            {t("resetWillDeleteList")}
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold text-emerald-600">
                            {t("resetKeptTitle")}
                        </p>
                        <p className="mt-1 text-slate-gray">
                            {t("resetKeptList")}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            {t("stepSelectTenant")}
                        </label>
                        <select
                            value={resetTenantId}
                            onChange={e => {
                                setResetTenantId(e.target.value);
                                setResetBranchId("");
                                setConfirmTenantName("");
                                setLastResetResult(null);
                            }}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                        >
                            <option value="">{t("chooseTenantOption")}</option>
                            {tenants.map(tenant => (
                                <option key={tenant.id} value={tenant.id}>
                                    {tenant.name} ({tenant.status})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            {t("stepSelectBranch")}
                        </label>
                        <select
                            value={resetBranchId}
                            disabled={!resetTenantId}
                            onChange={e => setResetBranchId(e.target.value)}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] disabled:opacity-50"
                        >
                            <option value="">{t("allBranchesOption")}</option>
                            {tenantBranches.map(b => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {selectedTenant && (
                    <div className="mt-4 space-y-3">
                        <label className="flex items-center gap-2 text-[12px] text-foreground">
                            <input
                                type="checkbox"
                                checked={includeManualFinance}
                                onChange={e =>
                                    setIncludeManualFinance(e.target.checked)
                                }
                                className="size-4 rounded border-hairline"
                            />
                            <span>{t("clearManualFinanceLabel")}</span>
                        </label>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("stepTypeConfirmPrefix")}{" "}
                                <span className="font-semibold text-foreground">
                                    {selectedTenant.name}
                                </span>{" "}
                                {t("stepTypeConfirmSuffix")}
                            </label>
                            <Input
                                value={confirmTenantName}
                                onChange={e =>
                                    setConfirmTenantName(e.target.value)
                                }
                                placeholder={selectedTenant.name}
                                disabled={resettingTenant}
                            />
                        </div>

                        <Button
                            type="button"
                            variant="destructive"
                            disabled={
                                resettingTenant ||
                                confirmTenantName.trim().toLowerCase() !==
                                    selectedTenant.name.trim().toLowerCase()
                            }
                            onClick={async () => {
                                try {
                                    const res = await resetTenantTransactions({
                                        tenantId: selectedTenant.id,
                                        branchId: resetBranchId || undefined,
                                        confirmTenantName:
                                            confirmTenantName.trim(),
                                        includeManualFinance,
                                    }).unwrap();
                                    const totalDeleted = Object.values(
                                        res.counts,
                                    ).reduce((s, n) => s + n, 0);
                                    setLastResetResult({
                                        tenantName: res.tenantName,
                                        branchName: res.branchName,
                                        totalDeleted,
                                    });
                                    setConfirmTenantName("");
                                    toast.success(
                                        t("resetSuccessToast", {
                                            tenant: res.tenantName,
                                            branch: res.branchName
                                                ? ` (${res.branchName})`
                                                : "",
                                            count: totalDeleted,
                                        }),
                                    );
                                } catch (err) {
                                    toast.fromUnknown(
                                        err,
                                        t("resetErrorToast"),
                                    );
                                }
                            }}
                            className="gap-2"
                        >
                            <RotateCcw className="size-4" />
                            {resettingTenant
                                ? t("resettingBtn")
                                : t("resetActionBtn")}
                        </Button>
                    </div>
                )}

                {lastResetResult && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[12px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                        {t("resetCompletedPrefix")}{" "}
                        <strong>{lastResetResult.tenantName}</strong>
                        {lastResetResult.branchName
                            ? ` (${lastResetResult.branchName})`
                            : ` ${t("resetAllBranchesParen")}`}
                        : <strong>{lastResetResult.totalDeleted}</strong>{" "}
                        {t("resetCompletedSuffix")}
                    </div>
                )}
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-card p-6 shadow-subtle dark:border-amber-900/60">
                <div className="mb-4 flex items-center gap-2.5 border-b border-hairline pb-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
                        <AlertTriangle className="size-4" />
                    </div>
                    <div>
                        <h2 className="text-[15px] font-semibold text-foreground">
                            {t("inventoryResetTitle")}
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            {t("inventoryResetSubtitle")}
                        </p>
                    </div>
                </div>

                <p className="mb-4 rounded-xl bg-muted/40 p-3 text-[12px] text-slate-gray">
                    {t("inventoryResetKept")}
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            {t("stepSelectTenant")}
                        </label>
                        <select
                            value={inventoryTenantId}
                            onChange={e => {
                                setInventoryTenantId(e.target.value);
                                setInventoryBranchId("");
                                setInventoryConfirmName("");
                                setLastInventoryReset(null);
                            }}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
                        >
                            <option value="">{t("chooseTenantOption")}</option>
                            {tenants.map(tenant => (
                                <option key={tenant.id} value={tenant.id}>
                                    {tenant.name} ({tenant.status})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            {t("stepSelectBranch")}
                        </label>
                        <select
                            value={inventoryBranchId}
                            disabled={!inventoryTenantId}
                            onChange={e => {
                                setInventoryBranchId(e.target.value);
                                setLastInventoryReset(null);
                            }}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] disabled:opacity-50"
                        >
                            <option value="">{t("chooseBranchOption")}</option>
                            {inventoryBranches.map(b => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {inventorySelectedTenant && (
                    <div className="mt-4 space-y-3">
                        <label className="flex items-center gap-2 text-[12px] text-foreground">
                            <input
                                type="checkbox"
                                checked={resetStock}
                                onChange={e => setResetStock(e.target.checked)}
                                className="size-4 rounded border-hairline"
                            />
                            <span>{t("inventoryResetStockLabel")}</span>
                        </label>
                        <label className="flex items-center gap-2 text-[12px] text-foreground">
                            <input
                                type="checkbox"
                                checked={resetHistory}
                                onChange={e =>
                                    setResetHistory(e.target.checked)
                                }
                                className="size-4 rounded border-hairline"
                            />
                            <span>{t("inventoryResetHistoryLabel")}</span>
                        </label>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                {t("stepTypeConfirmPrefix")}{" "}
                                <span className="font-semibold text-foreground">
                                    {inventorySelectedTenant.name}
                                </span>{" "}
                                {t("stepTypeConfirmSuffix")}
                            </label>
                            <Input
                                value={inventoryConfirmName}
                                onChange={e =>
                                    setInventoryConfirmName(e.target.value)
                                }
                                placeholder={inventorySelectedTenant.name}
                                disabled={resettingInventory}
                            />
                        </div>

                        <Button
                            type="button"
                            variant="destructive"
                            disabled={
                                resettingInventory ||
                                !inventoryBranchId ||
                                (!resetStock && !resetHistory) ||
                                inventoryConfirmName.trim().toLowerCase() !==
                                    inventorySelectedTenant.name
                                        .trim()
                                        .toLowerCase()
                            }
                            onClick={async () => {
                                if (!inventoryBranchId) {
                                    toast.error(t("inventoryResetNeedBranch"));
                                    return;
                                }
                                if (!resetStock && !resetHistory) {
                                    toast.error(t("inventoryResetNeedOption"));
                                    return;
                                }
                                try {
                                    const res = await resetBranchInventory({
                                        tenantId: inventorySelectedTenant.id,
                                        branchId: inventoryBranchId,
                                        confirmTenantName:
                                            inventoryConfirmName.trim(),
                                        resetStock,
                                        resetHistory,
                                    }).unwrap();
                                    setLastInventoryReset({
                                        tenantName: res.tenantName,
                                        branchName: res.branchName,
                                    });
                                    setInventoryConfirmName("");
                                    toast.success(
                                        t("inventoryResetSuccessToast", {
                                            tenant: res.tenantName,
                                            branch: res.branchName,
                                        }),
                                    );
                                } catch (err) {
                                    toast.fromUnknown(
                                        err,
                                        t("inventoryResetErrorToast"),
                                    );
                                }
                            }}
                            className="gap-2"
                        >
                            <RotateCcw className="size-4" />
                            {resettingInventory
                                ? t("resettingBtn")
                                : t("inventoryResetActionBtn")}
                        </Button>
                    </div>
                )}

                {lastInventoryReset && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[12px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                        {t("inventoryResetCompleted", {
                            tenant: lastInventoryReset.tenantName,
                            branch: lastInventoryReset.branchName,
                        })}
                    </div>
                )}
            </div>
        </DashboardFrame>
    );
}
