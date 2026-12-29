import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useUpdateAdminStaffMutation } from "@/context/services/staffApi";
import {
    useListStaffLeaveBalancesQuery,
    useSetStaffLeaveOverridesMutation,
} from "@/context/services/hrApi";
import { useListStaffPayHistoryQuery } from "@/context/services/payrollApi";
import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";
import { toast } from "@/lib/toast";

export function useStaffHr(
    membershipId: string,
    member: AdminStaffMember | undefined | null,
    refetch: () => void,
) {
    const t = useTranslations("managerStaffDetail");
    const [updateStaff, updatingStaff] = useUpdateAdminStaffMutation();
    const [hrForm, setHrForm] = useState({
        employeeCode: "",
        jobTitle: "",
        employmentType: "",
        payType: "",
        basePay: "",
        hireDate: "",
        probationEndDate: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        hrNotes: "",
        bankName: "",
        bankAccountNumber: "",
        tinNumber: "",
        pensionExempt: false,
    });
    const [overrideDraft, setOverrideDraft] = useState<Record<string, string>>(
        {},
    );
    const { data: balancesRes } = useListStaffLeaveBalancesQuery(membershipId, {
        skip: !membershipId,
    });
    const { data: payHistoryRes } = useListStaffPayHistoryQuery(membershipId, {
        skip: !membershipId,
    });
    const [setLeaveOverrides] = useSetStaffLeaveOverridesMutation();

    useEffect(() => {
        if (!member) return;
        setHrForm({
            employeeCode: member.employeeCode ?? "",
            jobTitle: member.jobTitle ?? "",
            employmentType: member.employmentType ?? "",
            payType: member.payType ?? "",
            basePay: member.basePay != null ? String(member.basePay) : "",
            hireDate: member.hireDate ?? "",
            probationEndDate: member.probationEndDate ?? "",
            emergencyContactName: member.emergencyContactName ?? "",
            emergencyContactPhone: member.emergencyContactPhone ?? "",
            hrNotes: member.hrNotes ?? "",
            bankName: member.bankName ?? "",
            bankAccountNumber: member.bankAccountNumber ?? "",
            tinNumber: member.tinNumber ?? "",
            pensionExempt: Boolean(member.pensionExempt),
        });
    }, [member]);

    useEffect(() => {
        const rows = balancesRes?.data ?? [];
        const next: Record<string, string> = {};
        for (const row of rows) {
            next[row.leaveTypeId] =
                row.overrideDays != null
                    ? String(row.overrideDays)
                    : String(row.defaultDays ?? 0);
        }
        setOverrideDraft(next);
    }, [balancesRes?.data]);

    async function onSaveHr(e: React.FormEvent) {
        e.preventDefault();
        if (!member) return;
        try {
            await updateStaff({
                membershipId: member.id,
                body: {
                    employeeCode: hrForm.employeeCode.trim() || undefined,
                    jobTitle: hrForm.jobTitle.trim() || undefined,
                    employmentType: hrForm.employmentType || undefined,
                    payType: hrForm.payType || undefined,
                    basePay:
                        hrForm.basePay !== ""
                            ? Number(hrForm.basePay)
                            : undefined,
                    hireDate: hrForm.hireDate || undefined,
                    probationEndDate: hrForm.probationEndDate || undefined,
                    emergencyContactName:
                        hrForm.emergencyContactName.trim() || undefined,
                    emergencyContactPhone:
                        hrForm.emergencyContactPhone.trim() || undefined,
                    hrNotes: hrForm.hrNotes.trim() || undefined,
                    bankName: hrForm.bankName.trim() || undefined,
                    bankAccountNumber:
                        hrForm.bankAccountNumber.trim() || undefined,
                    tinNumber: hrForm.tinNumber.trim() || undefined,
                    pensionExempt: hrForm.pensionExempt,
                },
            }).unwrap();

            const balanceRows = balancesRes?.data ?? [];
            if (balanceRows.length > 0) {
                await setLeaveOverrides({
                    membershipId: member.id,
                    overrides: balanceRows.map(row => {
                        const raw = overrideDraft[row.leaveTypeId];
                        const n = Number(raw);
                        const defaultDays = row.defaultDays ?? 0;
                        // Same as default → clear override; otherwise store override
                        if (
                            raw === "" ||
                            !Number.isFinite(n) ||
                            n === defaultDays
                        ) {
                            return {
                                leaveTypeId: row.leaveTypeId,
                                entitlementDays: null,
                            };
                        }
                        return {
                            leaveTypeId: row.leaveTypeId,
                            entitlementDays: n,
                        };
                    }),
                }).unwrap();
            }

            toast.success(t("hrSaved"));
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("hrSaveError"));
        }
    }
    return {
        hrForm,
        setHrForm,
        overrideDraft,
        setOverrideDraft,
        balancesRes,
        payHistoryRes,
        updatingStaff,
        onSaveHr,
    };
}
