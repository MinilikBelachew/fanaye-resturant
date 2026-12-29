import { api } from "./index";

export type CalendarPreference = "ETHIOPIAN" | "GREGORIAN";
export type PayrollMode = "SIMPLE_NET" | "ETHIOPIAN_TAX";
export type AutoDraftScope = "PER_BRANCH" | "COMPANY_WIDE";

export type PayrollEffectiveSettings = {
    branchId: string | null;
    branchName: string | null;
    tenantCalendarPreference: CalendarPreference;
    tenantPayrollMode: PayrollMode;
    branchCalendarPreferenceOverride: CalendarPreference | null;
    branchPayrollModeOverride: PayrollMode | null;
    calendarPreference: CalendarPreference;
    payrollMode: PayrollMode;
    calendarPreferenceSource: "branch" | "tenant";
    payrollModeSource: "branch" | "tenant";
    transportTaxExemptCap?: number;
    payrollAutoDraftEnabled?: boolean;
    payrollAutoDraftLeadDays?: number;
    payrollAutoDraftScope?: AutoDraftScope;
};

export type PayrollRunSummary = {
    id: string;
    status: string;
    periodStart: string;
    periodEnd: string;
    label: string | null;
    currencyCode: string;
    branchId: string | null;
    branchName: string | null;
    calendarMode: string | null;
    payrollMode: string | null;
    totalGross: number;
    totalAllowances?: number;
    totalOt: number;
    totalTips: number;
    totalIncomeTax?: number;
    totalEmployeePension?: number;
    totalEmployerPension?: number;
    totalDeductions: number;
    totalNet: number;
    approvedAt: string | null;
    paidAt: string | null;
    createdAt: string;
    lineCount: number;
};

export type PayrollLine = {
    id: string;
    runId: string;
    staffMembershipId: string;
    staffName: string;
    roleCode: string | null;
    payType: string | null;
    basePay: number | null;
    bankName?: string | null;
    bankAccountNumber?: string | null;
    tinNumber?: string | null;
    pensionExempt?: boolean;
    regularHours: number | null;
    scheduledDays?: number;
    payableDays?: number;
    workedDays?: number;
    paidLeaveDays?: number;
    unpaidLeaveDays?: number;
    absentDays?: number;
    absenceStatus?: string;
    absenceDeduction?: number;
    advanceDeduction?: number;
    shortageDeduction?: number;
    otherDeductions?: number;
    proratedNote?: string | null;
    transportAllowance?: number;
    mealAllowance?: number;
    housingAllowance?: number;
    bonusAmount?: number;
    totalAllowances?: number;
    otHours: number;
    otRate: number | null;
    otAmount: number;
    tipAmount: number;
    baseGross: number;
    taxableIncome?: number;
    incomeTax?: number;
    employeePension?: number;
    employerPension?: number;
    deductions: number;
    gross: number;
    net: number;
    payMethod: string | null;
    paidAt: string | null;
    notes: string | null;
    openShiftCount?: number;
    tenantName?: string | null;
    runLabel?: string | null;
    periodStart?: string;
    periodEnd?: string;
    runStatus?: string;
    payrollMode?: string | null;
    calendarMode?: string | null;
    currencyCode?: string;
    branchName?: string | null;
};

export type PayrollRunDetail = PayrollRunSummary & {
    transportTaxExemptCap?: number;
    lines: PayrollLine[];
};

export type StaffAdvanceRow = {
    id: string;
    staffMembershipId: string;
    staffName: string;
    branchId: string | null;
    branchName: string | null;
    amount: number;
    payMethod: string;
    givenDate: string;
    notes: string | null;
    status: string;
    payrollLineId: string | null;
    createdAt: string;
};

export type PayrollLineAdjustments = {
    absence: {
        scheduledDays: number;
        payableDays: number;
        workedDays: number;
        paidLeaveDays: number;
        unpaidLeaveDays: number;
        absentDays: number;
        absenceStatus: string;
        absenceDeduction: number;
        suggestedPerDay: number;
        suggestedAmount: number;
    };
    advances: Array<{
        id: string;
        amount: number;
        payMethod: string;
        givenDate: string;
        notes: string | null;
        status: string;
        attached: boolean;
    }>;
    shortages: Array<{
        sourceType: "CASHIER_RECON" | "DAILY_CLOSE_WAITER";
        sourceId: string;
        businessDate: string;
        branchName: string;
        amount: number;
        status: string;
        note: string | null;
        attached: boolean;
    }>;
};

export const payrollApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        getPayrollSettings: builder.query<
            { data: PayrollEffectiveSettings },
            { branchId?: string } | void
        >({
            query: arg => ({
                url: "/admin/payroll/settings",
                params:
                    arg && typeof arg === "object" && arg.branchId
                        ? { branchId: arg.branchId }
                        : undefined,
            }),
            providesTags: ["Floor", "Site"],
        }),
        updatePayrollSettings: builder.mutation<
            { data: PayrollEffectiveSettings },
            {
                branchId?: string;
                calendarPreference?: CalendarPreference;
                payrollMode?: PayrollMode;
                transportTaxExemptCap?: number;
                calendarPreferenceOverride?: CalendarPreference | null;
                payrollModeOverride?: PayrollMode | null;
                payrollAutoDraftEnabled?: boolean;
                payrollAutoDraftLeadDays?: number;
                payrollAutoDraftScope?: AutoDraftScope;
            }
        >({
            query: body => ({
                url: "/admin/payroll/settings",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Floor", "Site"],
        }),
        listPayrollAdvances: builder.query<
            { data: StaffAdvanceRow[] },
            { branchId?: string; membershipId?: string; status?: string } | void
        >({
            query: arg => ({
                url: "/admin/payroll/advances",
                params:
                    arg && typeof arg === "object"
                        ? {
                              ...(arg.branchId
                                  ? { branchId: arg.branchId }
                                  : {}),
                              ...(arg.membershipId
                                  ? { membershipId: arg.membershipId }
                                  : {}),
                              ...(arg.status ? { status: arg.status } : {}),
                          }
                        : undefined,
            }),
            providesTags: ["Floor"],
        }),
        createPayrollAdvance: builder.mutation<
            { data: StaffAdvanceRow },
            {
                staffMembershipId: string;
                amount: number;
                payMethod?: "CASH" | "BANK";
                givenDate?: string;
                branchId?: string;
                notes?: string;
            }
        >({
            query: body => ({
                url: "/admin/payroll/advances",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        cancelPayrollAdvance: builder.mutation<
            { data: { id: string; status: string } },
            string
        >({
            query: advanceId => ({
                url: `/admin/payroll/advances/${advanceId}/cancel`,
                method: "POST",
            }),
            invalidatesTags: ["Floor"],
        }),
        listPayrollRuns: builder.query<
            {
                data: PayrollRunSummary[];
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            {
                branchId?: string;
                month?: string;
                from?: string;
                to?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            query: arg => ({
                url: "/admin/payroll/runs",
                params:
                    arg && typeof arg === "object"
                        ? {
                              ...(arg.month ? { month: arg.month } : {}),
                              ...(arg.from ? { from: arg.from } : {}),
                              ...(arg.to ? { to: arg.to } : {}),
                              ...(arg.branchId
                                  ? { branchId: arg.branchId }
                                  : {}),
                              ...(arg.page ? { page: arg.page } : {}),
                              ...(arg.limit ? { limit: arg.limit } : {}),
                          }
                        : undefined,
            }),
            providesTags: ["Floor"],
        }),
        getPayrollRun: builder.query<{ data: PayrollRunDetail }, string>({
            query: runId => ({ url: `/admin/payroll/runs/${runId}` }),
            providesTags: ["Floor"],
        }),
        createPayrollRun: builder.mutation<
            { data: PayrollRunDetail },
            {
                periodStart: string;
                periodEnd: string;
                label?: string;
                branchId?: string;
            }
        >({
            query: body => ({
                url: "/admin/payroll/runs",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        prepareDuePayroll: builder.mutation<
            {
                data: {
                    createdCount: number;
                    skippedCount: number;
                    runs: PayrollRunSummary[];
                };
            },
            {
                branchId?: string;
                periodStart?: string;
                periodEnd?: string;
                label?: string;
            } | void
        >({
            query: body => ({
                url: "/admin/payroll/auto-draft/prepare",
                method: "POST",
                body: body ?? {},
            }),
            invalidatesTags: ["Floor"],
        }),
        recalculatePayrollRun: builder.mutation<
            { data: PayrollRunDetail },
            string
        >({
            query: runId => ({
                url: `/admin/payroll/runs/${runId}/recalculate`,
                method: "POST",
            }),
            invalidatesTags: ["Floor"],
        }),
        cancelPayrollRun: builder.mutation<{ data: PayrollRunSummary }, string>(
            {
                query: runId => ({
                    url: `/admin/payroll/runs/${runId}/cancel`,
                    method: "POST",
                }),
                invalidatesTags: ["Floor"],
            },
        ),
        getPayrollLineAdjustments: builder.query<
            { data: PayrollLineAdjustments },
            { runId: string; lineId: string }
        >({
            query: ({ runId, lineId }) => ({
                url: `/admin/payroll/runs/${runId}/lines/${lineId}/adjustments`,
            }),
            providesTags: ["Floor"],
        }),
        handlePayrollAbsence: builder.mutation<
            { data: PayrollLine },
            {
                runId: string;
                lineId: string;
                action: "APPLY" | "EXCUSE";
                days?: number;
                amount?: number;
            }
        >({
            query: ({ runId, lineId, ...body }) => ({
                url: `/admin/payroll/runs/${runId}/lines/${lineId}/absence`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        togglePayrollAdvance: builder.mutation<
            { data: PayrollLine },
            {
                runId: string;
                lineId: string;
                advanceId: string;
                attach: boolean;
            }
        >({
            query: ({ runId, lineId, ...body }) => ({
                url: `/admin/payroll/runs/${runId}/lines/${lineId}/advances`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        togglePayrollShortage: builder.mutation<
            { data: PayrollLine },
            {
                runId: string;
                lineId: string;
                sourceType: "CASHIER_RECON" | "DAILY_CLOSE_WAITER";
                sourceId: string;
                attach: boolean;
            }
        >({
            query: ({ runId, lineId, ...body }) => ({
                url: `/admin/payroll/runs/${runId}/lines/${lineId}/shortages`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        distributeTipPool: builder.mutation<
            { data: PayrollRunDetail },
            {
                runId: string;
                totalPoolAmount: number;
                splitBy: "EQUAL" | "DAYS_WORKED" | "HOURS_WORKED";
                lineIds?: string[];
                mode?: "REPLACE" | "ADD";
            }
        >({
            query: ({ runId, ...body }) => ({
                url: `/admin/payroll/runs/${runId}/distribute-tips`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        updatePayrollLine: builder.mutation<
            { data: PayrollLine },
            {
                runId: string;
                lineId: string;
                body: {
                    workedDays?: number;
                    regularHours?: number;
                    transportAllowance?: number;
                    mealAllowance?: number;
                    housingAllowance?: number;
                    bonusAmount?: number;
                    otHours?: number;
                    otRate?: number;
                    otAmount?: number;
                    tipAmount?: number;
                    deductions?: number;
                    payMethod?: "CASH" | "BANK";
                    notes?: string;
                };
            }
        >({
            query: ({ runId, lineId, body }) => ({
                url: `/admin/payroll/runs/${runId}/lines/${lineId}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        approvePayrollRun: builder.mutation<
            { data: PayrollRunSummary },
            string
        >({
            query: runId => ({
                url: `/admin/payroll/runs/${runId}/approve`,
                method: "POST",
            }),
            invalidatesTags: ["Floor"],
        }),
        markPayrollPaid: builder.mutation<
            { data: PayrollRunDetail },
            {
                runId: string;
                lineIds?: string[];
                payMethod?: "CASH" | "BANK";
            }
        >({
            query: ({ runId, ...body }) => ({
                url: `/admin/payroll/runs/${runId}/mark-paid`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Floor"],
        }),
        listStaffPayHistory: builder.query<
            {
                data: PayrollLine[];
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            string | { membershipId: string; page?: number; limit?: number }
        >({
            query: arg => {
                const membershipId =
                    typeof arg === "string" ? arg : arg.membershipId;
                const params =
                    typeof arg === "string"
                        ? undefined
                        : {
                              ...(arg.page ? { page: arg.page } : {}),
                              ...(arg.limit ? { limit: arg.limit } : {}),
                          };
                return {
                    url: `/admin/payroll/staff/${membershipId}/history`,
                    params,
                };
            },
            providesTags: ["Floor"],
        }),
        listMyPayslips: builder.query<
            {
                data: PayrollLine[];
                meta?: {
                    total: number;
                    page: number;
                    limit: number;
                    totalPages: number;
                };
            },
            { page?: number; limit?: number } | void
        >({
            query: arg => ({
                url: "/me/hr/payslips",
                params:
                    arg && typeof arg === "object"
                        ? {
                              ...(arg.page ? { page: arg.page } : {}),
                              ...(arg.limit ? { limit: arg.limit } : {}),
                          }
                        : undefined,
            }),
            providesTags: ["Floor"],
        }),
    }),
});

export const {
    useGetPayrollSettingsQuery,
    useUpdatePayrollSettingsMutation,
    useListPayrollAdvancesQuery,
    useCreatePayrollAdvanceMutation,
    useCancelPayrollAdvanceMutation,
    useListPayrollRunsQuery,
    useGetPayrollRunQuery,
    useCreatePayrollRunMutation,
    usePrepareDuePayrollMutation,
    useRecalculatePayrollRunMutation,
    useCancelPayrollRunMutation,
    useGetPayrollLineAdjustmentsQuery,
    useHandlePayrollAbsenceMutation,
    useTogglePayrollAdvanceMutation,
    useTogglePayrollShortageMutation,
    useDistributeTipPoolMutation,
    useUpdatePayrollLineMutation,
    useApprovePayrollRunMutation,
    useMarkPayrollPaidMutation,
    useListStaffPayHistoryQuery,
    useListMyPayslipsQuery,
} = payrollApi;
