"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useApproveCreditRequestMutation,
    useCreditApprovalsQuery,
    useRejectCreditRequestMutation,
} from "@/context/services/creditApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";

export default function CreditApprovalsPanel() {
    const t = useTranslations("credit");
    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const { data, isLoading } = useCreditApprovalsQuery({
        q: q.trim() || undefined,
        status: "PENDING",
        page,
        limit: 10,
    });
    const [approve, { isLoading: approving }] =
        useApproveCreditRequestMutation();
    const [reject, { isLoading: rejecting }] = useRejectCreditRequestMutation();
    const rows = data?.data ?? [];

    return (
        <section className="space-y-3 rounded-xl border border-hairline bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13px] font-medium text-foreground">
                    {t("approvalsTitle")}
                </h2>
                <Input
                    value={q}
                    onChange={e => {
                        setQ(e.target.value);
                        setPage(1);
                    }}
                    placeholder={t("searchApprovals")}
                    className="max-w-xs"
                />
            </div>
            {!isLoading && rows.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">
                    {t("noApprovals")}
                </p>
            ) : null}
            {rows.map(row => (
                <div
                    key={row.requestId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-hairline px-3 py-2"
                >
                    <div className="min-w-0">
                        <p className="text-[12px] font-medium">
                            #{row.bill.billNumber} ·{" "}
                            {formatEtb(Number(row.bill.total))}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            {row.customer.name} · {row.customer.phone}
                            {row.customer.tinNumber
                                ? ` · TIN ${row.customer.tinNumber}`
                                : ""}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            {row.requestedByName}
                            {row.bill.tableName
                                ? ` · ${row.bill.tableName}`
                                : ""}
                        </p>
                    </div>
                    <div className="flex gap-1.5">
                        <Button
                            size="sm"
                            disabled={approving || rejecting}
                            onClick={() =>
                                void approve(row.requestId)
                                    .unwrap()
                                    .then(() =>
                                        toast.success(t("approvedToast")),
                                    )
                                    .catch(err =>
                                        toast.fromUnknown(
                                            err,
                                            t("decideError"),
                                        ),
                                    )
                            }
                        >
                            {t("approve")}
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={approving || rejecting}
                            onClick={() =>
                                void reject({ requestId: row.requestId })
                                    .unwrap()
                                    .then(() =>
                                        toast.success(t("rejectedToast")),
                                    )
                                    .catch(err =>
                                        toast.fromUnknown(
                                            err,
                                            t("decideError"),
                                        ),
                                    )
                            }
                        >
                            {t("reject")}
                        </Button>
                    </div>
                </div>
            ))}
            {(data?.totalPages ?? 1) > 1 ? (
                <div className="flex items-center justify-between">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage(p => p - 1)}
                    >
                        {t("prev")}
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                        {page} / {data?.totalPages ?? 1}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= (data?.totalPages ?? 1)}
                        onClick={() => setPage(p => p + 1)}
                    >
                        {t("next")}
                    </Button>
                </div>
            ) : null}
        </section>
    );
}
