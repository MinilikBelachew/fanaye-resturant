"use client";

import { useEffect, useState } from "react";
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
    useResetSuperAdminTenantTransactionsMutation,
} from "@/context/services/superAdminApi";
import { toast } from "@/lib/toast";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function SuperAdminProfilePage() {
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
            toast.error("First name and last name are required.");
            return;
        }
        if (!trimmedEmail || !trimmedEmail.includes("@")) {
            toast.error("Please enter a valid email address.");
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
                    ? "Profile saved. Check your new email inbox to confirm the email change."
                    : "Profile updated.",
            );
        } catch (err) {
            toast.fromUnknown(err, "Could not update profile.");
        }
    }

    async function handleChangePassword(event: React.FormEvent) {
        event.preventDefault();
        if (!oldPassword) {
            toast.error("Enter your current password.");
            return;
        }
        if (!PASSWORD_REGEX.test(newPassword)) {
            toast.error(
                "New password must be at least 8 characters and include uppercase, lowercase, and a number.",
            );
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("New passwords do not match.");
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
            toast.success("Password updated successfully.");
        } catch (err) {
            toast.fromUnknown(
                err,
                "Could not update password. Check your current password.",
            );
        }
    }

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow="Super Admin · Account"
                title="Profile & Security"
                description="Update your display name, email address, and Super Admin password."
            />

            {isLoading ? (
                <div className="rounded-2xl border border-hairline bg-card p-6 text-[13px] text-slate-gray">
                    Loading account details...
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
                                    Profile Details
                                </h2>
                                <p className="text-[12px] text-slate-gray">
                                    Your Super Admin identity across the
                                    platform.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                    First Name
                                </label>
                                <Input
                                    value={firstName}
                                    onChange={e => setFirstName(e.target.value)}
                                    placeholder="First name"
                                    disabled={saving}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                    Last Name
                                </label>
                                <Input
                                    value={lastName}
                                    onChange={e => setLastName(e.target.value)}
                                    placeholder="Last name"
                                    disabled={saving}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                Email Address
                            </label>
                            <Input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="admin@yourdomain.com"
                                disabled={saving}
                            />
                            <p className="mt-1 text-[11px] text-slate-gray">
                                Changing email sends a confirmation link to the
                                new address before switching.
                            </p>
                        </div>

                        <div className="pt-1">
                            <Button
                                type="submit"
                                disabled={saving}
                                className="gap-2"
                            >
                                <Save className="size-4" />
                                {saving ? "Saving..." : "Save Profile"}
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
                                        Change Password
                                    </h2>
                                    <p className="text-[12px] text-slate-gray">
                                        Use at least 8 characters with
                                        uppercase, lowercase, and a number.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPasswords(v => !v)}
                                className="rounded-lg p-1.5 text-slate-gray hover:bg-secondary/60 hover:text-foreground"
                                aria-label={
                                    showPasswords
                                        ? "Hide passwords"
                                        : "Show passwords"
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
                                Current Password
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={oldPassword}
                                onChange={e => setOldPassword(e.target.value)}
                                placeholder="Enter current password"
                                autoComplete="current-password"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                New Password
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                placeholder="Enter strong new password"
                                autoComplete="new-password"
                                disabled={saving}
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                Confirm New Password
                            </label>
                            <Input
                                type={showPasswords ? "text" : "password"}
                                value={confirmPassword}
                                onChange={e =>
                                    setConfirmPassword(e.target.value)
                                }
                                placeholder="Re-enter new password"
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
                                {saving ? "Updating..." : "Update Password"}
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
                            Reset Restaurant Orders &amp; Money
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            Wipe transactional orders, bills, payments, cash
                            drops, and daily closes so a restaurant can start
                            fresh. Tables, staff, shifts, menu, and other
                            tenants stay intact.
                        </p>
                    </div>
                </div>

                <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl bg-muted/40 p-3 text-[12px] sm:grid-cols-2">
                    <div>
                        <p className="font-semibold text-rose-600">
                            Will be deleted (scoped to tenant/branch):
                        </p>
                        <p className="mt-1 text-slate-gray">
                            Orders, Order Items &amp; Modifiers, Table/Room
                            Visits, Bills, Payments, Transfer Receipts, Cash
                            Drops, Reconciliations, Daily Closes, Butchery &amp;
                            Outside Orders.
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold text-emerald-600">
                            Kept 100% untouched:
                        </p>
                        <p className="mt-1 text-slate-gray">
                            Dining Tables &amp; Floor Layout, Registered Waiters
                            &amp; Staff, Shift Schedules &amp; Assignments, Menu
                            Items, Settings, and all other tenants.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            1. Select Restaurant (Tenant)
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
                            <option value="">-- Choose a restaurant --</option>
                            {tenants.map(t => (
                                <option key={t.id} value={t.id}>
                                    {t.name} ({t.status})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                            2. Select Branch Scope
                        </label>
                        <select
                            value={resetBranchId}
                            disabled={!resetTenantId}
                            onChange={e => setResetBranchId(e.target.value)}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] disabled:opacity-50"
                        >
                            <option value="">All Branches of Tenant</option>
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
                            <span>
                                Also clear manual income &amp; expense entries
                            </span>
                        </label>

                        <div>
                            <label className="mb-1 block text-[12px] font-medium text-slate-gray">
                                3. Type{" "}
                                <span className="font-semibold text-foreground">
                                    {selectedTenant.name}
                                </span>{" "}
                                to confirm reset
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
                                        `Reset complete for ${res.tenantName}${res.branchName ? ` (${res.branchName})` : ""}: ${totalDeleted} records removed.`,
                                    );
                                } catch (err) {
                                    toast.fromUnknown(
                                        err,
                                        "Could not reset restaurant transactions.",
                                    );
                                }
                            }}
                            className="gap-2"
                        >
                            <RotateCcw className="size-4" />
                            {resettingTenant
                                ? "Resetting..."
                                : "Reset Orders & Money"}
                        </Button>
                    </div>
                )}

                {lastResetResult && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[12px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                        Reset completed for{" "}
                        <strong>{lastResetResult.tenantName}</strong>
                        {lastResetResult.branchName
                            ? ` (${lastResetResult.branchName})`
                            : " (all branches)"}
                        : <strong>{lastResetResult.totalDeleted}</strong>{" "}
                        transactional records deleted.
                    </div>
                )}
            </div>
        </DashboardFrame>
    );
}
