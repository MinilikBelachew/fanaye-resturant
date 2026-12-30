"use client";

import { useState, type FormEvent } from "react";
import { Search, Star, Tag, Truck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    useListSupplierCatalogOptionsQuery,
    useListTenantSuppliersQuery,
    useRateSupplierMutation,
    type SupplierItem,
} from "@/context/services/suppliersApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    DeliveryBadge,
    ProductOfferCard,
    RatingBadge,
    SupplierContactStrip,
    SupplierLogo,
} from "./SupplierSharedParts";

export default function TenantSuppliersBoard() {
    const t = useTranslations("suppliers");
    const [search, setSearch] = useState("");
    const [deliveryFilter, setDeliveryFilter] = useState<
        "all" | "included" | "excluded"
    >("all");
    const [discountOnly, setDiscountOnly] = useState(false);
    const [marketItemId, setMarketItemId] = useState("");

    const [ratingTarget, setRatingTarget] = useState<SupplierItem | null>(null);
    const [ratingScore, setRatingScore] = useState(5);
    const [ratingComment, setRatingComment] = useState("");

    const { data, isLoading } = useListTenantSuppliersQuery({
        search: search.trim() || undefined,
        deliveryIncluded:
            deliveryFilter === "all"
                ? undefined
                : deliveryFilter === "included",
        hasDiscountOnly: discountOnly || undefined,
        marketItemId: marketItemId || undefined,
    });
    const { data: catalogOptions } = useListSupplierCatalogOptionsQuery();
    const [rateSupplier, { isLoading: isSubmittingRating }] =
        useRateSupplierMutation();

    const suppliers = data?.items ?? [];

    function openRatingModal(sup: SupplierItem) {
        setRatingTarget(sup);
        setRatingScore(sup.myRating?.rating ?? 5);
        setRatingComment(sup.myRating?.comment ?? "");
    }

    async function handleSubmitRating(e: FormEvent) {
        e.preventDefault();
        if (!ratingTarget) return;
        try {
            await rateSupplier({
                id: ratingTarget.id,
                rating: ratingScore,
                comment: ratingComment.trim() || null,
            }).unwrap();
            toast.success(t("tenant.toastRated"));
            setRatingTarget(null);
        } catch (err) {
            toast.fromUnknown(err, t("tenant.errRate"));
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-hairline bg-card p-3.5">
                <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-gray" />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px]"
                    />
                </div>

                <select
                    value={marketItemId}
                    onChange={e => setMarketItemId(e.target.value)}
                    aria-label={t("tenant.filterByProduce")}
                    className="h-9 rounded-xl border border-hairline bg-background px-3 text-[12px]"
                >
                    <option value="">{t("tenant.allProduce")}</option>
                    {(catalogOptions?.marketItems ?? []).map(item => (
                        <option key={item.id} value={item.id}>
                            {item.name} ({item.unitCode})
                        </option>
                    ))}
                </select>

                <div className="flex flex-wrap items-center gap-1.5">
                    {(
                        [
                            { id: "all", label: t("tenant.filterAll") },
                            {
                                id: "included",
                                label: t("deliveryIncluded"),
                                icon: Truck,
                            },
                            {
                                id: "excluded",
                                label: t("deliveryNotIncluded"),
                            },
                        ] as const
                    ).map(pill => {
                        const active = deliveryFilter === pill.id;
                        return (
                            <button
                                key={pill.id}
                                type="button"
                                onClick={() => setDeliveryFilter(pill.id)}
                                className={cn(
                                    "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12px] font-medium transition-colors",
                                    active
                                        ? "border-foreground bg-foreground text-background"
                                        : "border-hairline bg-background text-slate-gray hover:text-foreground",
                                )}
                            >
                                {pill.label}
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => setDiscountOnly(v => !v)}
                        className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[12px] font-medium transition-colors",
                            discountOnly
                                ? "border-rose-600 bg-rose-600 text-white"
                                : "border-hairline bg-background text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Tag className="size-3" />
                        <span>{t("tenant.discountedOnly")}</span>
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-14">
                    <RestorchSpinner className="size-6" />
                </div>
            ) : suppliers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card p-10 text-center text-[13px] text-slate-gray">
                    {t("empty")}
                </div>
            ) : (
                <div className="space-y-4">
                    {suppliers.map(s => (
                        <section
                            key={s.id}
                            className="space-y-4 rounded-2xl border border-hairline bg-card p-4 sm:p-5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                    <SupplierLogo
                                        name={s.name}
                                        logoUrl={s.logoUrl}
                                        size="lg"
                                    />
                                    <div className="min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-[16px] font-bold text-foreground">
                                                {s.name}
                                            </h3>
                                            <RatingBadge
                                                averageRating={s.averageRating}
                                                ratingCount={s.ratingCount}
                                                verified={s.isVerified}
                                                verifiedLabel={t("verified")}
                                                reviewsLabel={t(
                                                    "reviewsCount",
                                                    {
                                                        count: s.ratingCount,
                                                    },
                                                )}
                                            />
                                            <DeliveryBadge
                                                included={s.deliveryIncluded}
                                                includedLabel={t(
                                                    "deliveryIncluded",
                                                )}
                                                notIncludedLabel={t(
                                                    "deliveryNotIncluded",
                                                )}
                                            />
                                        </div>
                                        {s.description ? (
                                            <p className="max-w-3xl text-[12px] leading-relaxed text-slate-gray">
                                                {s.description}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => openRatingModal(s)}
                                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 text-[12px] font-semibold text-amber-800 hover:bg-amber-500/15 dark:text-amber-300"
                                >
                                    <Star className="size-3.5 fill-amber-500 text-amber-500" />
                                    <span>
                                        {s.myRating
                                            ? t("tenant.updateRatingBtn")
                                            : t("tenant.rateSupplierBtn")}
                                    </span>
                                </button>
                            </div>

                            <SupplierContactStrip
                                supplier={s}
                                callLabel={t("call")}
                                whatsappLabel={t("whatsapp")}
                                emailLabel={t("email")}
                                websiteLabel={t("website")}
                            />

                            {s.deliveryNote ? (
                                <p className="text-[11px] text-slate-gray">
                                    {t("deliveryNotePrefix")}: {s.deliveryNote}
                                </p>
                            ) : null}

                            {s.products.length > 0 ? (
                                <div className="space-y-2 border-t border-hairline pt-3">
                                    <p className="text-[12px] font-semibold text-foreground">
                                        {t("productsCount", {
                                            count: s.products.length,
                                        })}
                                    </p>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                                        {s.products.map(p => (
                                            <ProductOfferCard
                                                key={p.id}
                                                product={p}
                                                labels={{
                                                    deliveryIncluded:
                                                        t("deliveryIncluded"),
                                                    deliveryNotIncluded: t(
                                                        "deliveryNotIncluded",
                                                    ),
                                                    inStock: t("inStock"),
                                                    outOfStock: t("outOfStock"),
                                                    quoteOnRequest:
                                                        t("quoteOnRequest"),
                                                    offBadge: pct =>
                                                        t("discountOffBadge", {
                                                            pct,
                                                        }),
                                                    marketAvgLabel: (
                                                        itemName,
                                                        avg,
                                                    ) =>
                                                        t(
                                                            "marketBenchmarkTag",
                                                            {
                                                                item: itemName,
                                                                avg,
                                                            },
                                                        ),
                                                }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </section>
                    ))}
                </div>
            )}

            {ratingTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-hairline pb-3">
                            <div>
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {t("tenant.rateTitle", {
                                        name: ratingTarget.name,
                                    })}
                                </h3>
                                <p className="text-[11px] text-slate-gray">
                                    {t("tenant.rateHint")}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setRatingTarget(null)}
                                className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={e => void handleSubmitRating(e)}
                            className="mt-4 space-y-4"
                        >
                            <div className="flex items-center justify-center gap-2">
                                {[1, 2, 3, 4, 5].map(score => (
                                    <button
                                        key={score}
                                        type="button"
                                        aria-label={`${score} star`}
                                        onClick={() => setRatingScore(score)}
                                        className="rounded-lg p-1 transition-transform hover:scale-110"
                                    >
                                        <Star
                                            className={cn(
                                                "size-7",
                                                score <= ratingScore
                                                    ? "fill-amber-500 text-amber-500"
                                                    : "text-slate-gray/40",
                                            )}
                                        />
                                    </button>
                                ))}
                            </div>

                            <label className="block space-y-1">
                                <span className="text-[12px] font-medium">
                                    {t("tenant.rateCommentLabel")}
                                </span>
                                <textarea
                                    rows={3}
                                    value={ratingComment}
                                    onChange={e =>
                                        setRatingComment(e.target.value)
                                    }
                                    placeholder={t(
                                        "tenant.rateCommentPlaceholder",
                                    )}
                                    className="w-full rounded-xl border border-hairline bg-background p-2.5 text-[12px]"
                                />
                            </label>

                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRatingTarget(null)}
                                    className="h-9 rounded-xl border border-hairline px-4 text-[12px] font-medium"
                                >
                                    {t("common.cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmittingRating}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-[12px] font-semibold text-white disabled:opacity-50"
                                >
                                    {isSubmittingRating ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : null}
                                    {t("tenant.submitRatingBtn")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
