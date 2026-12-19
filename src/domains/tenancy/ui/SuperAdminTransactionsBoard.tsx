"use client";

import { useEffect, useMemo, useState } from "react";
import { Receipt, RefreshCw, Search, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import {
    type PlatformTransactionItem,
    useGetSuperAdminTenantOptionsQuery,
    useGetSuperAdminTransactionsQuery,
} from "@/context/services/superAdminApi";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { cn } from "@/lib/utils";

function toYmd(d: Date): string {
    return d.toISOString().slice(0, 10);
}

function daysAgoYmd(days: number): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - days);
    return toYmd(d);
}

function formatWhen(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function channelLabel(row: PlatformTransactionItem) {
    if (row.method === "CASH") return "Cash";
    const key = (row.bankProvider || row.transferChannel || "").toLowerCase();
    if (!key) return "Transfer";
    return paymentBankLabel(key);
}

export default function SuperAdminTransactionsBoard() {
    const todayStr = useMemo(() => toYmd(new Date()), []);
    const [tenantId, setTenantId] = useState("");
    const [branchId, setBranchId] = useState("");
    const [datePreset, setDatePreset] = useState<
        "today" | "yesterday" | "7d" | "30d" | "custom"
    >("7d");
    const [startDate, setStartDate] = useState(() => daysAgoYmd(6));
    const [endDate, setEndDate] = useState(() => toYmd(new Date()));
    const [method, setMethod] = useState<"ALL" | "CASH" | "TRANSFER">("ALL");
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);
    const limit = 25;

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
        return () => clearTimeout(t);
    }, [search]);

    useEffect(() => {
        setPage(1);
    }, [tenantId, branchId, startDate, endDate, method, debouncedSearch]);

    useEffect(() => {
        if (datePreset === "custom") return;
        if (datePreset === "today") {
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (datePreset === "yesterday") {
            const y = daysAgoYmd(1);
            setStartDate(y);
            setEndDate(y);
        } else if (datePreset === "7d") {
            setStartDate(daysAgoYmd(6));
            setEndDate(todayStr);
        } else if (datePreset === "30d") {
            setStartDate(daysAgoYmd(29));
            setEndDate(todayStr);
        }
    }, [datePreset, todayStr]);

    const { data: tenantsRes, isLoading: tenantsLoading } =
        useGetSuperAdminTenantOptionsQuery();
    const tenants = useMemo(() => tenantsRes?.data ?? [], [tenantsRes?.data]);

    const branches = useMemo(() => {
        if (!tenantId) {
            return tenants.flatMap(t =>
                (t.branchesList ?? []).map(b => ({
                    ...b,
                    tenantName: t.name,
                })),
            );
        }
        const t = tenants.find(x => x.id === tenantId);
        return (t?.branchesList ?? []).map(b => ({
            ...b,
            tenantName: t?.name ?? "",
        }));
    }, [tenants, tenantId]);

    useEffect(() => {
        if (!branchId) return;
        if (!branches.some(b => b.id === branchId)) {
            setBranchId("");
        }
    }, [branches, branchId]);

    const query = useMemo(
        () => ({
            ...(tenantId ? { tenantId } : {}),
            ...(branchId ? { branchId } : {}),
            startDate,
            endDate,
            ...(method !== "ALL" ? { method } : {}),
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
            page,
            limit,
        }),
        [tenantId, branchId, startDate, endDate, method, debouncedSearch, page],
    );

    const { data, isFetching, isLoading, refetch } =
        useGetSuperAdminTransactionsQuery(query);

    const rows = data?.data ?? [];
    const pagination = data?.pagination;
    const summary = data?.summary;

    const columns: DataTableColumn<PlatformTransactionItem>[] = [
        {
            id: "paidAt",
            header: "When",
            sortValue: row => new Date(row.paidAt).getTime(),
            cell: row => (
                <div className="text-xs">
                    <div className="font-medium text-foreground">
                        {formatWhen(row.paidAt)}
                    </div>
                    <div className="font-mono text-[10.5px] text-muted-foreground">
                        {row.businessDate}
                    </div>
                </div>
            ),
        },
        {
            id: "tenant",
            header: "Tenant",
            sortValue: row => row.tenantName,
            cell: row => (
                <div className="min-w-[120px]">
                    <div className="text-[13px] font-semibold text-foreground">
                        {row.tenantName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                        {row.branchName}
                    </div>
                </div>
            ),
        },
        {
            id: "bill",
            header: "Bill",
            sortValue: row => row.billNumber ?? "",
            cell: row => (
                <span className="font-mono text-xs font-medium">
                    {row.billNumber ?? "—"}
                </span>
            ),
        },
        {
            id: "channel",
            header: "Channel",
            sortValue: row => channelLabel(row),
            cell: row => (
                <Badge
                    variant="outline"
                    className={cn(
                        "text-[10.5px] font-medium",
                        row.method === "CASH"
                            ? "border-amber-500/25 bg-amber-500/10 text-amber-800"
                            : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
                    )}
                >
                    {channelLabel(row)}
                </Badge>
            ),
        },
        {
            id: "amount",
            header: "Amount",
            sortValue: row => row.amount,
            className: "text-right",
            headerClassName: "text-right",
            cell: row => (
                <span className="font-mono text-[13px] font-semibold tabular-nums">
                    {formatEtb(row.amount)}
                </span>
            ),
        },
        {
            id: "collector",
            header: "Collected by",
            sortValue: row => row.collectorName ?? "",
            cell: row => (
                <span className="text-xs text-foreground">
                    {row.collectorName ?? "—"}
                </span>
            ),
        },
        {
            id: "status",
            header: "Status",
            sortValue: row => row.status,
            cell: row => (
                <span className="rounded-md bg-secondary/70 px-1.5 py-0.5 font-mono text-[10.5px]">
                    {row.status}
                </span>
            ),
        },
        {
            id: "reference",
            header: "Reference",
            sortValue: row => row.reference ?? "",
            cell: row => (
                <span className="font-mono text-[11px] text-muted-foreground">
                    {row.reference ?? "—"}
                </span>
            ),
        },
    ];

    const totalPages = pagination?.totalPages ?? 1;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-2.5 rounded-xl border border-hairline bg-card p-3.5">
                <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-gray">
                        Tenant
                    </label>
                    <select
                        className="h-9 min-w-[180px] rounded-lg border border-input bg-background px-2.5 text-[13px]"
                        value={tenantId}
                        disabled={tenantsLoading}
                        onChange={e => {
                            setTenantId(e.target.value);
                            setBranchId("");
                        }}
                    >
                        <option value="">All tenants</option>
                        {tenants.map(t => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-gray">
                        Branch
                    </label>
                    <select
                        className="h-9 min-w-[160px] rounded-lg border border-input bg-background px-2.5 text-[13px]"
                        value={branchId}
                        onChange={e => setBranchId(e.target.value)}
                    >
                        <option value="">All branches</option>
                        {branches.map(b => (
                            <option key={b.id} value={b.id}>
                                {tenantId
                                    ? b.name
                                    : `${b.tenantName} · ${b.name}`}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-gray">
                        Range
                    </label>
                    <div className="flex flex-wrap gap-1">
                        {(
                            [
                                ["today", "Today"],
                                ["yesterday", "Yesterday"],
                                ["7d", "7d"],
                                ["30d", "30d"],
                                ["custom", "Custom"],
                            ] as const
                        ).map(([id, label]) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setDatePreset(id)}
                                className={cn(
                                    "h-9 rounded-lg border px-2.5 text-[12px] font-medium",
                                    datePreset === id
                                        ? "border-foreground bg-secondary"
                                        : "border-hairline bg-card hover:bg-secondary/60",
                                )}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {datePreset === "custom" ? (
                    <div className="flex items-end gap-2">
                        <div className="space-y-1">
                            <label className="text-[11px] font-medium text-slate-gray">
                                From
                            </label>
                            <Input
                                type="date"
                                className="h-9 w-[140px]"
                                value={startDate}
                                onChange={e => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[11px] font-medium text-slate-gray">
                                To
                            </label>
                            <Input
                                type="date"
                                className="h-9 w-[140px]"
                                value={endDate}
                                onChange={e => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                ) : null}

                <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-gray">
                        Method
                    </label>
                    <select
                        className="h-9 rounded-lg border border-input bg-background px-2.5 text-[13px]"
                        value={method}
                        onChange={e =>
                            setMethod(
                                e.target.value as "ALL" | "CASH" | "TRANSFER",
                            )
                        }
                    >
                        <option value="ALL">All methods</option>
                        <option value="CASH">Cash</option>
                        <option value="TRANSFER">Transfer</option>
                    </select>
                </div>

                <div className="space-y-1 min-w-[200px] flex-1">
                    <label className="text-[11px] font-medium text-slate-gray">
                        Search
                    </label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            className="h-9 pl-8"
                            placeholder="Bill #, waiter, tenant, bank…"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-1.5"
                    disabled={isFetching}
                    onClick={() => void refetch()}
                >
                    <RefreshCw
                        className={cn("size-3.5", isFetching && "animate-spin")}
                    />
                    Refresh
                </Button>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-hairline bg-card p-3.5">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-gray">
                        <Wallet className="size-3.5" />
                        Total collected
                    </div>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                        {formatEtb(summary?.totalAmount ?? 0)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                        {summary?.count ?? 0} payments in range
                    </p>
                </div>
                <div className="rounded-xl border border-hairline bg-card p-3.5">
                    <div className="text-[11px] font-medium text-slate-gray">
                        Cash
                    </div>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                        {formatEtb(summary?.cashAmount ?? 0)}
                    </p>
                </div>
                <div className="rounded-xl border border-hairline bg-card p-3.5">
                    <div className="text-[11px] font-medium text-slate-gray">
                        Transfer / digital
                    </div>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                        {formatEtb(summary?.transferAmount ?? 0)}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border border-hairline bg-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Receipt className="size-4 text-brand" />
                        <h3 className="text-sm font-semibold">Transactions</h3>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                        Page {pagination?.page ?? page} of {totalPages} ·{" "}
                        {pagination?.total ?? 0} total
                    </span>
                </div>

                <DataTable<PlatformTransactionItem>
                    columns={columns}
                    data={rows}
                    rowKey={row => row.id}
                    searchPlaceholder={null}
                    serverSide
                    pagination={{
                        page,
                        totalPages,
                        total: pagination?.total ?? 0,
                        limit,
                        onPageChange: p => setPage(p),
                    }}
                    empty={
                        <div className="py-12 text-center text-xs text-muted-foreground">
                            {isLoading
                                ? "Loading transactions…"
                                : "No payments found for these filters."}
                        </div>
                    }
                />
            </div>
        </div>
    );
}
