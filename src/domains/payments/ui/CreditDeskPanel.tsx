"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useConnectBillCreditMutation,
    useCreateCreditCustomerMutation,
    useCreditBillsQuery,
    useCreditCustomersQuery,
    useUpdateCreditCustomerMutation,
    type CreditBillRow,
    type CreditCustomer,
} from "@/context/services/creditApi";
import { useGetBillQuery } from "@/context/services/billingApi";
import CreditApprovalsPanel from "@/domains/payments/ui/CreditApprovalsPanel";
import CreditCustomerPicker from "@/domains/payments/ui/CreditCustomerPicker";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Tab = "approvals" | "bills" | "customers";

export default function CreditDeskPanel() {
    const t = useTranslations("credit");
    const [tab, setTab] = useState<Tab>("bills");

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
                {(
                    [
                        ["bills", t("tabBills")],
                        ["approvals", t("tabApprovals")],
                        ["customers", t("tabCustomers")],
                    ] as const
                ).map(([id, label]) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => setTab(id)}
                        className={cn(
                            "rounded-full border px-3 py-1 text-[12px]",
                            tab === id
                                ? "border-brand bg-brand-soft text-brand"
                                : "border-hairline text-muted-foreground",
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {tab === "approvals" ? <CreditApprovalsPanel /> : null}
            {tab === "bills" ? <CreditBillsTab /> : null}
            {tab === "customers" ? <CreditCustomersTab /> : null}
        </div>
    );
}

function CreditBillsTab() {
    const t = useTranslations("credit");
    const [q, setQ] = useState("");
    const [debounced, setDebounced] = useState("");
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("OPEN");
    const [selected, setSelected] = useState<CreditBillRow | null>(null);
    const [connecting, setConnecting] = useState(false);
    const [connectBill] = useConnectBillCreditMutation();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebounced(q.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [q]);

    const { data, isLoading } = useCreditBillsQuery({
        q: debounced || undefined,
        status,
        page,
        limit: 20,
    });
    const { data: billDetail } = useGetBillQuery(selected?.billId ?? "", {
        skip: !selected,
    });

    useEffect(() => {
        if (!selected) return;
        const fresh = data?.data.find(row => row.billId === selected.billId);
        if (
            fresh &&
            (fresh.creditStatus !== selected.creditStatus ||
                fresh.remaining !== selected.remaining ||
                fresh.status !== selected.status)
        ) {
            setSelected(fresh);
        }
    }, [data, selected]);

    const columns = useMemo<DataTableColumn<CreditBillRow>[]>(
        () => [
            {
                id: "bill",
                header: t("colBill"),
                cell: row => (
                    <span className="font-mono text-xs">#{row.billNumber}</span>
                ),
            },
            {
                id: "table",
                header: t("colTable"),
                cell: row => row.tableName ?? "—",
            },
            {
                id: "customer",
                header: t("colCustomer"),
                cell: row => row.customer?.name ?? t("unassigned"),
            },
            {
                id: "status",
                header: t("colStatus"),
                cell: row => row.creditStatus.replaceAll("_", " "),
            },
            {
                id: "remaining",
                header: t("colRemaining"),
                cell: row => formatEtb(Number(row.remaining)),
            },
        ],
        [t],
    );

    const connect = async (customer: CreditCustomer) => {
        if (!selected) return;
        try {
            await connectBill({
                billId: selected.billId,
                creditCustomerId: customer.customerId,
            }).unwrap();
            setConnecting(false);
            toast.success(t("connectedToast"));
        } catch (err) {
            toast.fromUnknown(err, t("connectError"));
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
                <Input
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    placeholder={t("searchBills")}
                    className="max-w-sm"
                />
                <select
                    value={status}
                    onChange={e => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                    className="h-9 rounded-md border border-hairline bg-card px-2 text-[12px]"
                >
                    <option value="OPEN">{t("filterOpen")}</option>
                    <option value="PENDING_APPROVAL">
                        {t("filterPending")}
                    </option>
                    <option value="UNASSIGNED">{t("filterUnassigned")}</option>
                    <option value="ON_CREDIT">{t("filterOnCredit")}</option>
                    <option value="SETTLED">{t("filterSettled")}</option>
                </select>
            </div>
            <DataTable
                columns={columns}
                data={data?.data ?? []}
                loading={isLoading}
                rowKey={row => row.billId}
                onRowClick={row => {
                    setSelected(row);
                    setConnecting(false);
                }}
                pagination={{
                    page,
                    totalPages: data?.totalPages ?? 1,
                    total: data?.total ?? 0,
                    limit: 20,
                    onPageChange: setPage,
                }}
                serverSide
                searchPlaceholder={null}
            />
            {selected ? (
                <div className="space-y-3 rounded-xl border border-hairline bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <p className="text-[13px] font-medium">
                                #{selected.billNumber} ·{" "}
                                {formatEtb(Number(selected.remaining))}
                            </p>
                            <p className="text-[12px] text-muted-foreground">
                                {selected.customer
                                    ? `${selected.customer.name} · ${selected.customer.phone}`
                                    : t("unassignedStatus")}
                            </p>
                        </div>
                        {selected.creditStatus !== "SETTLED" ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setConnecting(v => !v)}
                            >
                                {t("connectCustomer")}
                            </Button>
                        ) : null}
                    </div>
                    {connecting ? (
                        <CreditCustomerPicker
                            onPick={customer => void connect(customer)}
                        />
                    ) : null}
                    {billDetail &&
                    billDetail.status === "ON_CREDIT" &&
                    (selected.customer || billDetail.creditCustomerId) ? (
                        <WaiterPaymentPanel
                            bill={billDetail}
                            tableSessionId={
                                billDetail.tableSessionId ?? billDetail.billId
                            }
                        />
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

function CreditCustomersTab() {
    const t = useTranslations("credit");
    const [q, setQ] = useState("");
    const [debounced, setDebounced] = useState("");
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("ALL");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [tin, setTin] = useState("");
    const [type, setType] = useState<"PERSON" | "COMPANY">("PERSON");
    const [limit, setLimit] = useState("");
    const [createCustomer, { isLoading: creating }] =
        useCreateCreditCustomerMutation();
    const [updateCustomer] = useUpdateCreditCustomerMutation();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebounced(q.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [q]);

    const { data, isLoading } = useCreditCustomersQuery({
        q: debounced || undefined,
        status,
        page,
        limit: 20,
    });

    const columns = useMemo<DataTableColumn<CreditCustomer>[]>(
        () => [
            {
                id: "name",
                header: t("colName"),
                cell: row => row.name,
            },
            {
                id: "phone",
                header: t("colPhone"),
                cell: row => row.phone,
            },
            {
                id: "tin",
                header: t("colTin"),
                cell: row => row.tinNumber ?? "—",
            },
            {
                id: "type",
                header: t("colType"),
                cell: row => row.customerType,
            },
            {
                id: "status",
                header: t("colStatus"),
                cell: row => (
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={event => {
                            event.stopPropagation();
                            void updateCustomer({
                                customerId: row.customerId,
                                status:
                                    row.status === "ACTIVE"
                                        ? "BLOCKED"
                                        : "ACTIVE",
                            })
                                .unwrap()
                                .then(() => toast.success(t("customerUpdated")))
                                .catch(err =>
                                    toast.fromUnknown(
                                        err,
                                        t("customerUpdateError"),
                                    ),
                                );
                        }}
                    >
                        {row.status === "ACTIVE" ? t("block") : t("unblock")}
                    </Button>
                ),
            },
        ],
        [t, updateCustomer],
    );

    const submit = async () => {
        try {
            await createCustomer({
                customerType: type,
                name: name.trim(),
                phone: phone.trim(),
                tinNumber: tin.trim() || undefined,
                creditLimit: limit ? Number(limit) : undefined,
            }).unwrap();
            setName("");
            setPhone("");
            setTin("");
            setLimit("");
            toast.success(t("customerCreated"));
        } catch (err) {
            toast.fromUnknown(err, t("customerCreateError"));
        }
    };

    return (
        <div className="space-y-3">
            <div className="grid gap-2 rounded-xl border border-hairline bg-card p-3 sm:grid-cols-2 lg:grid-cols-6">
                <Input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={t("colName")}
                />
                <Input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder={t("colPhone")}
                />
                <Input
                    value={tin}
                    onChange={e => setTin(e.target.value)}
                    placeholder={t("colTin")}
                />
                <select
                    value={type}
                    onChange={e =>
                        setType(e.target.value as "PERSON" | "COMPANY")
                    }
                    className="h-9 rounded-md border border-hairline bg-card px-2 text-[12px]"
                >
                    <option value="PERSON">{t("person")}</option>
                    <option value="COMPANY">{t("company")}</option>
                </select>
                <Input
                    value={limit}
                    onChange={e => setLimit(e.target.value)}
                    placeholder={t("creditLimit")}
                />
                <Button
                    disabled={
                        creating ||
                        name.trim().length < 2 ||
                        phone.trim().length < 5
                    }
                    onClick={() => void submit()}
                >
                    {t("registerCustomer")}
                </Button>
            </div>
            <div className="flex flex-wrap gap-2">
                <Input
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    placeholder={t("searchCustomers")}
                    className="max-w-sm"
                />
                <select
                    value={status}
                    onChange={e => {
                        setStatus(e.target.value);
                        setPage(1);
                    }}
                    className="h-9 rounded-md border border-hairline bg-card px-2 text-[12px]"
                >
                    <option value="ALL">{t("filterAll")}</option>
                    <option value="ACTIVE">{t("active")}</option>
                    <option value="BLOCKED">{t("blocked")}</option>
                </select>
            </div>
            <DataTable
                columns={columns}
                data={data?.data ?? []}
                loading={isLoading}
                rowKey={row => row.customerId}
                pagination={{
                    page,
                    totalPages: data?.totalPages ?? 1,
                    total: data?.total ?? 0,
                    limit: 20,
                    onPageChange: setPage,
                }}
                serverSide
                searchPlaceholder={null}
            />
        </div>
    );
}
