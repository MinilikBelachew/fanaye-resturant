"use client";
import { asApiError } from "@/lib/apiError";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    ArrowRight,
    Banknote,
    Calendar,
    CheckCircle2,
    Coins,
    CreditCard,
    Pencil,
    RefreshCw,
    Wallet,
    X,
} from "lucide-react";
import {
    useReconciliationPreviewQuery,
    useSetOpeningFloatMutation,
    useSubmitReconciliationMutation,
} from "@/context/services/reconciliationApi";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

type DatePreset = "today" | "yesterday" | "custom";

function DateFilterBar({
    preset,
    from,
    to,
    onPreset,
    onFrom,
    onTo,
}: {
    preset: DatePreset;
    from: string;
    to: string;
    onPreset: (p: DatePreset) => void;
    onFrom: (v: string) => void;
    onTo: (v: string) => void;
}) {
    const tRecon = useTranslations("cashierRecon");
    return (
        <div className="flex flex-wrap items-center gap-2">
            {(["today", "yesterday", "custom"] as DatePreset[]).map(p => (
                <button
                    key={p}
                    type="button"
                    onClick={() => onPreset(p)}
                    className={cn(
                        "h-8 rounded-xl border px-3 text-[12px] font-medium transition-colors",
                        preset === p
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                    )}
                >
                    {p === "today"
                        ? tRecon("presetToday")
                        : p === "yesterday"
                          ? tRecon("presetYesterday")
                          : tRecon("presetCustom")}
                </button>
            ))}
            {preset === "custom" && (
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Calendar className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <Input
                            type="date"
                            value={from}
                            onChange={e => onFrom(e.target.value)}
                            className="h-8 rounded-xl pl-8 text-[12px]"
                        />
                    </div>
                    <ArrowRight className="size-3.5 text-slate-gray" />
                    <div className="relative">
                        <Calendar className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <Input
                            type="date"
                            value={to}
                            onChange={e => onTo(e.target.value)}
                            className="h-8 rounded-xl pl-8 text-[12px]"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function Section({
    icon: Icon,
    iconBg,
    title,
    description,
    action,
    children,
}: {
    icon: React.ElementType;
    iconBg: string;
    title: string;
    description: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-2xl border border-hairline bg-card shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
                <div className="flex items-center gap-3">
                    <div
                        className={cn(
                            "flex size-9 items-center justify-center rounded-xl",
                            iconBg,
                        )}
                    >
                        <Icon className="size-4" />
                    </div>
                    <div>
                        <p className="text-[14px] font-semibold text-foreground">
                            {title}
                        </p>
                        <p className="text-[11px] text-slate-gray">
                            {description}
                        </p>
                    </div>
                </div>
                {action}
            </div>
            <div className="p-5">{children}</div>
        </div>
    );
}

function Row({
    label,
    value,
    sub,
    accent,
    bold,
    rightAction,
}: {
    label: string;
    value: string;
    sub?: string;
    accent?: boolean;
    bold?: boolean;
    rightAction?: React.ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-3 py-2.5">
            <div>
                <p
                    className={cn(
                        "text-[13px]",
                        bold
                            ? "font-semibold text-foreground"
                            : "text-slate-gray",
                    )}
                >
                    {label}
                </p>
                {sub && <p className="text-[11px] text-slate-gray">{sub}</p>}
            </div>
            <div className="flex items-center gap-2">
                {rightAction}
                <p
                    className={cn(
                        "tabular-nums text-[14px] font-semibold",
                        accent ? "text-brand" : "text-foreground",
                    )}
                >
                    {value}
                </p>
            </div>
        </div>
    );
}

export default function CashierReconciliationPanel() {
    const t = useTranslations("cashier");
    const tRecon = useTranslations("cashierRecon");
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const [preset, setPreset] = useState<DatePreset>("today");
    const [customFrom, setCustomFrom] = useState(fmt(today));
    const [customTo, setCustomTo] = useState(fmt(today));

    const queryArgs = useMemo(() => {
        if (preset === "yesterday") {
            const y = new Date();
            y.setDate(y.getDate() - 1);
            return { from: fmt(y), to: fmt(y) };
        }
        if (preset === "custom" && customFrom && customTo)
            return { from: customFrom, to: customTo };
        return undefined;
    }, [preset, customFrom, customTo]);

    const { data, isLoading, isError, refetch, isFetching } =
        useReconciliationPreviewQuery(queryArgs, { pollingInterval: 10000 });

    const [submit, { isLoading: submitting }] =
        useSubmitReconciliationMutation();
    const [saveOpeningFloat, { isLoading: savingFloat }] =
        useSetOpeningFloatMutation();

    const preview = data?.data;
    const [counted, setCounted] = useState("");
    const [comment, setComment] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [submitOk, setSubmitOk] = useState("");

    const [floatModalOpen, setFloatModalOpen] = useState(false);
    const [floatInput, setFloatInput] = useState("");
    const [floatError, setFloatError] = useState("");

    const expected = Number(preview?.expectedCash ?? 0);
    const countedValue = counted === "" ? expected : Number(counted);
    const variance = countedValue - expected;
    const alreadySubmitted = Boolean(preview?.existingReconciliationId);
    const needsResubmit = Boolean(preview?.needsResubmit);
    const showForm = !alreadySubmitted || needsResubmit;

    const openingFloat = Number(preview?.openingFloat ?? 0);
    const billsGrand = Number(preview?.billsGrandTotal ?? 0);
    const billsCash = Number(preview?.billsTotalCash ?? 0);
    const billsDigital = Number(preview?.billsTotalDigital ?? 0);
    const digitalVerified = Number(preview?.digitalVerified ?? 0);
    const digitalPending = Number(preview?.digitalPending ?? 0);
    const extraGapTotal = Number(preview?.extraGapTotal ?? 0);
    const extraGapByWaiter = preview?.extraGapByWaiter ?? [];
    const billsCount = preview?.billsCount ?? 0;
    const cashVariance = expected - billsCash;
    const cashMatches = Math.abs(cashVariance) < 0.01;
    const canEditFloat =
        preview?.sessionStatus === "OPEN" ||
        preview?.sessionStatus === "RECONCILIATION_PENDING";

    function openFloatModal() {
        setFloatInput(openingFloat > 0 ? String(openingFloat) : "");
        setFloatError("");
        setFloatModalOpen(true);
    }

    async function handleSaveFloat() {
        const parsed = Number(floatInput || 0);
        if (!Number.isFinite(parsed) || parsed < 0) {
            setFloatError(tRecon("floatAmountInvalid"));
            return;
        }
        setFloatError("");
        try {
            await saveOpeningFloat({ amount: parsed }).unwrap();
            setFloatModalOpen(false);
        } catch (err: unknown) {
            setFloatError(
                asApiError(err).data?.message || tRecon("floatSaveError"),
            );
        }
    }

    async function onSubmit() {
        if (!preview) return;
        setSubmitError("");
        setSubmitOk("");
        try {
            await submit({
                cashierFinancialSessionId: preview.cashierFinancialSessionId,
                countedCash: Number(counted || preview.expectedCash).toFixed(2),
                comment: comment.trim() || undefined,
            }).unwrap();
            setCounted("");
            setComment("");
            setSubmitOk(
                needsResubmit
                    ? t("updatedReconciliationSubmitted")
                    : t("reconciliationSubmitted"),
            );
        } catch (err) {
            if (err && typeof err === "object" && "data" in err) {
                const code = (err as { data?: { code?: string } }).data?.code;
                if (code === "RECONCILIATION_VARIANCE_EXPLANATION_REQUIRED") {
                    setSubmitError(t("varianceExplanationRequired"));
                    return;
                }
                if (code === "RECONCILIATION_ALREADY_SUBMITTED") {
                    setSubmitError(t("alreadySubmittedSession"));
                    return;
                }
            }
            setSubmitError(t("submitReconciliationError"));
        }
    }

    if (isLoading)
        return (
            <div className="flex min-h-[200px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                <RefreshCw className="size-4 animate-spin" />{" "}
                {tRecon("loading")}
            </div>
        );

    if (isError || !preview)
        return (
            <div className="rounded-2xl border border-hairline bg-card px-5 py-10 text-center text-[13px] text-slate-gray">
                {t("clockInToReconcile")}
            </div>
        );

    return (
        <div className="space-y-5">
            {/* Top Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3">
                <DateFilterBar
                    preset={preset}
                    from={customFrom}
                    to={customTo}
                    onPreset={setPreset}
                    onFrom={setCustomFrom}
                    onTo={setCustomTo}
                />
                <div className="flex flex-wrap items-center gap-2">
                    {canEditFloat && (
                        <button
                            type="button"
                            onClick={openFloatModal}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-[12px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                        >
                            <Coins className="size-3.5" />
                            {openingFloat > 0
                                ? tRecon("editOpeningFloat")
                                : tRecon("setOpeningFloat")}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] text-slate-gray hover:text-foreground disabled:opacity-50"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin",
                            )}
                        />
                        {tRecon("refresh")}
                    </button>
                </div>
            </div>

            {/* 4 Top Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-subtle">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-gray">
                        <span>{tRecon("expectedInDrawerKpi")}</span>
                        <Banknote className="size-4 text-emerald-600" />
                    </div>
                    <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
                        {formatEtb(expected)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-gray">
                        {tRecon("floatShort")} {formatEtb(openingFloat)} +{" "}
                        {tRecon("dropsShort")}{" "}
                        {formatEtb(Number(preview.cashDropsReceived))}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-subtle">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-gray">
                        <span>{tRecon("billsGrandTotalKpi")}</span>
                        <CreditCard className="size-4 text-brand" />
                    </div>
                    <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
                        {formatEtb(billsGrand)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-gray">
                        {tRecon("receiptsCashSubtitle", { count: billsCount })}{" "}
                        {formatEtb(billsCash)}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-subtle">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-gray">
                        <span>{tRecon("digitalAndTipKpi")}</span>
                        <Wallet className="size-4 text-sky-600" />
                    </div>
                    <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
                        {formatEtb(billsDigital)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-gray">
                        {tRecon("verifiedShort")} {formatEtb(digitalVerified)} ·{" "}
                        {tRecon("gapPlusShort")}
                        {formatEtb(extraGapTotal)}
                    </p>
                </div>

                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-subtle">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-gray">
                        <span>{tRecon("shiftReconStatusKpi")}</span>
                        <CheckCircle2
                            className={cn(
                                "size-4",
                                alreadySubmitted && !needsResubmit
                                    ? "text-emerald-600"
                                    : "text-amber-500",
                            )}
                        />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                        <Badge
                            variant={
                                alreadySubmitted && !needsResubmit
                                    ? "success"
                                    : "warning"
                            }
                        >
                            {alreadySubmitted && !needsResubmit
                                ? (preview.existingStatus ??
                                  tRecon("submittedBadge"))
                                : needsResubmit
                                  ? tRecon("recountNeededBadge")
                                  : tRecon("openBadge")}
                        </Badge>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-gray">
                        {alreadySubmitted && !needsResubmit
                            ? tRecon("readyToClockOut")
                            : tRecon("countToSubmit")}
                    </p>
                </div>
            </div>

            {/* 2-Column Main Workspace */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Left Column: Cash Drawer & Bills Breakdown */}
                <div className="space-y-5 lg:col-span-7">
                    {/* Cash Drawer */}
                    <Section
                        icon={Banknote}
                        iconBg="bg-emerald-500/10 text-emerald-600"
                        title={tRecon("cashDrawerSection")}
                        description={tRecon("cashDrawerDesc")}
                        action={
                            canEditFloat ? (
                                <button
                                    type="button"
                                    onClick={openFloatModal}
                                    className="inline-flex items-center gap-1 rounded-lg border border-hairline px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted"
                                >
                                    <Pencil className="size-3" />
                                    {tRecon("setFloatBtn")}
                                </button>
                            ) : null
                        }
                    >
                        <div className="divide-y divide-hairline">
                            <Row
                                label={tRecon("openingFloatRow")}
                                value={formatEtb(openingFloat)}
                                sub={tRecon("openingFloatSub")}
                            />
                            <Row
                                label={tRecon("cashDropsReceivedRow")}
                                value={formatEtb(
                                    Number(preview.cashDropsReceived),
                                )}
                                sub={tRecon("cashDropsReceivedSub")}
                            />
                            {Number(preview.otherInflows) > 0 && (
                                <Row
                                    label={tRecon("otherInflowsRow")}
                                    value={formatEtb(
                                        Number(preview.otherInflows),
                                    )}
                                />
                            )}
                            {Number(preview.otherOutflows) > 0 && (
                                <Row
                                    label={tRecon("otherOutflowsRow")}
                                    value={`–${formatEtb(Number(preview.otherOutflows))}`}
                                />
                            )}
                            <Row
                                label={tRecon("expectedInDrawerRow")}
                                value={formatEtb(expected)}
                                sub={tRecon("expectedInDrawerSub")}
                                bold
                                accent
                            />
                        </div>

                        {/* Cash match indicator */}
                        <div
                            className={cn(
                                "mt-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-[12px]",
                                cashMatches
                                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                    : "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
                            )}
                        >
                            {cashMatches ? (
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                            ) : (
                                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            )}
                            <div>
                                <p className="font-semibold">
                                    {cashMatches
                                        ? tRecon("drawerMatchesBills")
                                        : tRecon("drawerDiffersBills", {
                                              amount: formatEtb(
                                                  Math.abs(cashVariance),
                                              ),
                                          })}
                                </p>
                                <p className="mt-0.5 opacity-75">
                                    {cashMatches
                                        ? tRecon("drawerMatchesExplain", {
                                              bills: formatEtb(billsCash),
                                              expected: formatEtb(expected),
                                          })
                                        : cashVariance > 0
                                          ? tRecon("drawerMoreExplain")
                                          : tRecon("drawerLessExplain")}
                                </p>
                            </div>
                        </div>
                    </Section>

                    {/* Bills generated */}
                    <Section
                        icon={CreditCard}
                        iconBg="bg-brand-soft text-brand"
                        title={tRecon("billsGeneratedTitle")}
                        description={tRecon("billsGeneratedDesc", {
                            count: billsCount,
                        })}
                    >
                        <div className="divide-y divide-hairline">
                            <Row
                                label={tRecon("cashPaymentsRow")}
                                value={formatEtb(billsCash)}
                                sub={tRecon("cashPaymentsSub")}
                            />
                            <Row
                                label={tRecon("digitalPaymentsRow")}
                                value={formatEtb(billsDigital)}
                                sub={tRecon("digitalPaymentsSub")}
                            />
                            {billsDigital > 0 && (
                                <div className="divide-y divide-hairline/60 pl-4">
                                    <Row
                                        label={tRecon("digitalVerifiedRow")}
                                        value={formatEtb(digitalVerified)}
                                        sub={tRecon("digitalVerifiedSub")}
                                    />
                                    {digitalPending > 0 && (
                                        <Row
                                            label={tRecon("digitalPendingRow")}
                                            value={formatEtb(digitalPending)}
                                            sub={tRecon("digitalPendingSub")}
                                        />
                                    )}
                                </div>
                            )}
                            <Row
                                label={tRecon("grandTotalRow")}
                                value={formatEtb(billsGrand)}
                                sub={tRecon("grandTotalSub")}
                                bold
                                accent
                            />
                            <Row
                                label={tRecon("extraTipGapRow")}
                                value={
                                    extraGapTotal > 0
                                        ? `+${formatEtb(extraGapTotal)}`
                                        : formatEtb(0)
                                }
                                sub={tRecon("extraTipGapSub")}
                                bold={extraGapTotal > 0}
                            />
                        </div>
                    </Section>

                    {extraGapByWaiter.length > 0 && (
                        <Section
                            title={tRecon("extraByWaiterTitle")}
                            description={tRecon("extraByWaiterDesc")}
                            icon={CreditCard}
                            iconBg="bg-[#e85d04]/10 text-[#e85d04]"
                        >
                            <div className="divide-y divide-hairline">
                                {extraGapByWaiter.map(w => (
                                    <Row
                                        key={w.waiterMembershipId}
                                        label={w.waiterName}
                                        value={`+${formatEtb(Number(w.extraGap))}`}
                                        sub={tRecon("overTransferCount", {
                                            count: w.count,
                                        })}
                                        bold
                                    />
                                ))}
                            </div>
                        </Section>
                    )}
                </div>

                {/* Right Column: Sticky Count & Submit / Submitted Card */}
                <div className="lg:col-span-5">
                    <div className="lg:sticky lg:top-6">
                        {alreadySubmitted && !needsResubmit ? (
                            <Section
                                icon={CheckCircle2}
                                iconBg="bg-emerald-500/10 text-emerald-600"
                                title={tRecon("reconSubmittedTitle")}
                                description={tRecon("reconSubmittedDesc")}
                            >
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <p className="text-[13px] text-slate-gray">
                                            {tRecon("statusRow")}
                                        </p>
                                        <Badge variant="success">
                                            {preview.existingStatus}
                                        </Badge>
                                    </div>
                                    <div className="divide-y divide-hairline rounded-xl border border-hairline">
                                        <div className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                                            <span className="text-slate-gray">
                                                {tRecon("countedRow")}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {formatEtb(
                                                    Number(
                                                        preview.existingCountedCash ??
                                                            0,
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                                            <span className="text-slate-gray">
                                                {tRecon("expectedRow")}
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                {formatEtb(
                                                    Number(
                                                        preview.existingExpectedCash ??
                                                            0,
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                                            <span className="text-slate-gray">
                                                {tRecon("varianceRow")}
                                            </span>
                                            <span
                                                className={cn(
                                                    "font-semibold tabular-nums",
                                                    Number(
                                                        preview.existingVariance ??
                                                            0,
                                                    ) === 0
                                                        ? "text-emerald-600"
                                                        : "text-amber-600",
                                                )}
                                            >
                                                {formatEtb(
                                                    Number(
                                                        preview.existingVariance ??
                                                            0,
                                                    ),
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[12px] text-emerald-600 dark:text-emerald-400">
                                        {tRecon("canClockOutHint")}
                                    </p>
                                </div>
                            </Section>
                        ) : showForm ? (
                            <Section
                                icon={Banknote}
                                iconBg="bg-secondary text-foreground"
                                title={
                                    needsResubmit
                                        ? tRecon("recountRequiredTitle")
                                        : tRecon("countAndSubmitTitle")
                                }
                                description={
                                    needsResubmit
                                        ? tRecon("recountRequiredDesc")
                                        : tRecon("countAndSubmitDesc")
                                }
                            >
                                {needsResubmit && (
                                    <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-[12px] text-amber-800 dark:bg-amber-950/30 dark:text-amber-400">
                                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                        <p>
                                            {tRecon.rich(
                                                "moreCashRecountNotice",
                                                {
                                                    expected:
                                                        formatEtb(expected),
                                                    strong: chunks => (
                                                        <strong>
                                                            {chunks}
                                                        </strong>
                                                    ),
                                                },
                                            )}
                                        </p>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[13px] font-medium text-foreground">
                                            {tRecon("physicalCashCountedLabel")}
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-slate-gray">
                                                ETB
                                            </span>
                                            <Input
                                                value={counted}
                                                onChange={e =>
                                                    setCounted(e.target.value)
                                                }
                                                placeholder={
                                                    preview.expectedCash
                                                }
                                                inputMode="decimal"
                                                className="h-11 rounded-xl pl-12 text-[15px] font-semibold tabular-nums"
                                            />
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tRecon("blankConfirmHint", {
                                                expected: formatEtb(expected),
                                            })}
                                        </p>
                                    </div>

                                    {counted !== "" && (
                                        <div
                                            className={cn(
                                                "flex items-center justify-between rounded-xl px-4 py-3 text-[13px]",
                                                Math.abs(variance) < 0.01
                                                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30"
                                                    : "bg-amber-50 text-amber-800 dark:bg-amber-950/30",
                                            )}
                                        >
                                            <span>
                                                {tRecon("varianceLabel")}
                                            </span>
                                            <span className="font-bold tabular-nums">
                                                {variance >= 0 ? "+" : ""}
                                                {formatEtb(variance)}
                                            </span>
                                        </div>
                                    )}

                                    {Math.abs(variance) > 0.001 && (
                                        <div className="space-y-1.5">
                                            <label className="text-[13px] font-medium text-foreground">
                                                {tRecon("varianceNoteLabel")}{" "}
                                                <span className="text-destructive">
                                                    *
                                                </span>
                                            </label>
                                            <Input
                                                value={comment}
                                                onChange={e =>
                                                    setComment(e.target.value)
                                                }
                                                placeholder={t(
                                                    "variancePlaceholder",
                                                )}
                                                className="h-10 rounded-xl"
                                            />
                                            <p className="text-[11px] text-slate-gray">
                                                {tRecon("varianceRequiredHint")}
                                            </p>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        disabled={
                                            submitting ||
                                            (Math.abs(variance) > 0.001 &&
                                                !comment.trim())
                                        }
                                        onClick={() => void onSubmit()}
                                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-foreground text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                    >
                                        {submitting ? (
                                            <>
                                                <RefreshCw className="size-4 animate-spin" />{" "}
                                                {tRecon("submittingBtn")}
                                            </>
                                        ) : needsResubmit ? (
                                            t("updateReconciliation")
                                        ) : (
                                            t("submitReconciliation")
                                        )}
                                    </button>

                                    {submitError && (
                                        <p className="text-[12px] text-destructive">
                                            {submitError}
                                        </p>
                                    )}
                                    {submitOk && (
                                        <p className="text-[12px] text-emerald-600 dark:text-emerald-400">
                                            {submitOk}
                                        </p>
                                    )}
                                </div>
                            </Section>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Set Opening Float Modal */}
            {floatModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={() => setFloatModalOpen(false)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                            <div>
                                <h3 className="text-sm font-semibold text-foreground">
                                    {tRecon("setOpeningFloat")}
                                </h3>
                                <p className="text-[11px] text-slate-gray">
                                    {tRecon("floatModalDesc")}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setFloatModalOpen(false)}
                                className="rounded-lg p-1 hover:bg-muted"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            <div className="flex flex-wrap gap-2">
                                {[500, 1000, 2000, 5000].map(presetAmt => (
                                    <button
                                        key={presetAmt}
                                        type="button"
                                        onClick={() =>
                                            setFloatInput(String(presetAmt))
                                        }
                                        className="rounded-lg border border-hairline px-2.5 py-1 text-xs font-medium hover:bg-muted"
                                    >
                                        ETB {presetAmt.toLocaleString()}
                                    </button>
                                ))}
                            </div>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-gray">
                                    ETB
                                </span>
                                <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={floatInput}
                                    onChange={e =>
                                        setFloatInput(e.target.value)
                                    }
                                    placeholder="0.00"
                                    className="h-11 rounded-xl pl-12 text-sm font-semibold tabular-nums"
                                />
                            </div>
                            {floatError && (
                                <p className="text-xs text-destructive">
                                    {floatError}
                                </p>
                            )}
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setFloatModalOpen(false)}
                                className="rounded-xl border border-hairline px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
                            >
                                {tRecon("cancelBtn")}
                            </button>
                            <button
                                type="button"
                                disabled={savingFloat}
                                onClick={() => void handleSaveFloat()}
                                className="rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                            >
                                {savingFloat
                                    ? tRecon("savingBtn")
                                    : tRecon("saveFloatBtn")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
