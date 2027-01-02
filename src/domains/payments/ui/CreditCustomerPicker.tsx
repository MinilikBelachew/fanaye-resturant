"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useCreditCustomersQuery,
    type CreditCustomer,
} from "@/context/services/creditApi";

export default function CreditCustomerPicker({
    onPick,
    disabled,
}: {
    onPick: (customer: CreditCustomer) => void;
    disabled?: boolean;
}) {
    const t = useTranslations("credit");
    const [q, setQ] = useState("");
    const [debounced, setDebounced] = useState("");
    const [page, setPage] = useState(1);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebounced(q.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [q]);

    const { data, isFetching } = useCreditCustomersQuery({
        q: debounced || undefined,
        status: "ACTIVE",
        page,
        limit: 8,
    });

    return (
        <div className="space-y-2">
            <Input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={t("searchCustomers")}
                disabled={disabled}
            />
            <div className="max-h-48 space-y-1 overflow-y-auto">
                {(data?.data ?? []).map(customer => (
                    <button
                        key={customer.customerId}
                        type="button"
                        disabled={disabled}
                        onClick={() => onPick(customer)}
                        className="flex w-full items-start justify-between gap-2 rounded-lg border border-hairline bg-card px-2.5 py-2 text-left hover:bg-secondary/50"
                    >
                        <span>
                            <span className="block text-[12px] font-medium text-foreground">
                                {customer.name}
                            </span>
                            <span className="block text-[11px] text-muted-foreground">
                                {customer.phone}
                                {customer.tinNumber
                                    ? ` · TIN ${customer.tinNumber}`
                                    : ""}
                            </span>
                        </span>
                    </button>
                ))}
                {!isFetching && (data?.data.length ?? 0) === 0 ? (
                    <p className="px-1 py-2 text-[12px] text-muted-foreground">
                        {t("noCustomers")}
                    </p>
                ) : null}
            </div>
            {(data?.totalPages ?? 1) > 1 ? (
                <div className="flex items-center justify-between">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                        {t("prev")}
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                        {page} / {data?.totalPages ?? 1}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page >= (data?.totalPages ?? 1)}
                        onClick={() => setPage(p => p + 1)}
                    >
                        {t("next")}
                    </Button>
                </div>
            ) : null}
        </div>
    );
}
