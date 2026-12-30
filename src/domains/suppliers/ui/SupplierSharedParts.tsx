"use client";

import {
    BadgeCheck,
    ExternalLink,
    Globe,
    Mail,
    MapPin,
    MessageCircle,
    Package,
    Phone,
    Star,
    Truck,
} from "lucide-react";
import type {
    SupplierItem,
    SupplierProductItem,
} from "@/context/services/suppliersApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export function supplierMediaUrl(
    path: string | null | undefined,
): string | null {
    if (!path) return null;
    return filePublicUrl(path) ?? path;
}

export function SupplierLogo({
    name,
    logoUrl,
    size = "md",
}: {
    name: string;
    logoUrl: string | null | undefined;
    size?: "sm" | "md" | "lg";
}) {
    const src = supplierMediaUrl(logoUrl);
    const dims =
        size === "sm"
            ? "size-9 text-[12px]"
            : size === "lg"
              ? "size-14 text-[16px]"
              : "size-12 text-[14px]";
    const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w[0]?.toUpperCase() ?? "")
        .join("");

    if (src) {
        return (
            <div
                className={cn(
                    "shrink-0 overflow-hidden rounded-xl border border-hairline bg-white p-1",
                    dims,
                )}
            >
                <img
                    src={src}
                    alt={name}
                    className="h-full w-full object-contain"
                />
            </div>
        );
    }

    return (
        <div
            className={cn(
                "flex shrink-0 items-center justify-center rounded-xl border border-hairline bg-brand-soft font-bold text-brand",
                dims,
            )}
        >
            {initials || "SP"}
        </div>
    );
}

export function DeliveryBadge({
    included,
    includedLabel,
    notIncludedLabel,
}: {
    included: boolean;
    includedLabel: string;
    notIncludedLabel: string;
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                included
                    ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : "border-hairline bg-secondary/70 text-slate-gray",
            )}
        >
            <Truck className="size-3 shrink-0" />
            <span>{included ? includedLabel : notIncludedLabel}</span>
        </span>
    );
}

export function RatingBadge({
    averageRating,
    ratingCount,
    verified,
    verifiedLabel,
    reviewsLabel,
}: {
    averageRating: number;
    ratingCount: number;
    verified?: boolean;
    verifiedLabel?: string;
    reviewsLabel?: string;
}) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {verified && verifiedLabel ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <BadgeCheck className="size-3" />
                    {verifiedLabel}
                </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                <Star className="size-3 fill-amber-500 text-amber-500" />
                <span className="tabular-nums">
                    {averageRating > 0 ? averageRating.toFixed(1) : "—"}
                </span>
                {ratingCount > 0 && reviewsLabel ? (
                    <span className="font-normal text-amber-700/80 dark:text-amber-300/80">
                        ({reviewsLabel})
                    </span>
                ) : null}
            </span>
        </div>
    );
}

export function SupplierContactStrip({
    supplier,
    callLabel,
    whatsappLabel,
    emailLabel,
    websiteLabel,
}: {
    supplier: Pick<
        SupplierItem,
        | "phone"
        | "altPhone"
        | "whatsapp"
        | "email"
        | "website"
        | "city"
        | "area"
        | "address"
        | "contactPerson"
    >;
    callLabel: string;
    whatsappLabel: string;
    emailLabel: string;
    websiteLabel: string;
}) {
    const waDigits = supplier.whatsapp?.replace(/[^0-9]/g, "") ?? "";
    const location = [supplier.area, supplier.city].filter(Boolean).join(", ");

    return (
        <div className="space-y-2 text-[12px]">
            {location || supplier.address || supplier.contactPerson ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-gray">
                    {location ? (
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5 shrink-0 text-primary" />
                            <span>{location}</span>
                        </span>
                    ) : null}
                    {supplier.contactPerson ? (
                        <span>· {supplier.contactPerson}</span>
                    ) : null}
                    {supplier.address ? (
                        <span className="truncate text-[11px]">
                            · {supplier.address}
                        </span>
                    ) : null}
                </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
                {supplier.phone ? (
                    <a
                        href={`tel:${supplier.phone.replace(/\s+/g, "")}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                        <Phone className="size-3.5 text-emerald-600" />
                        <span>{callLabel}</span>
                        <span className="text-slate-gray">
                            {supplier.phone}
                        </span>
                    </a>
                ) : null}
                {supplier.altPhone ? (
                    <a
                        href={`tel:${supplier.altPhone.replace(/\s+/g, "")}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5"
                    >
                        <Phone className="size-3.5 text-slate-gray" />
                        <span className="text-slate-gray">
                            {supplier.altPhone}
                        </span>
                    </a>
                ) : null}
                {waDigits ? (
                    <a
                        href={`https://wa.me/${waDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-[12px] font-medium text-emerald-800 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
                    >
                        <MessageCircle className="size-3.5" />
                        <span>{whatsappLabel}</span>
                    </a>
                ) : null}
                {supplier.email ? (
                    <a
                        href={`mailto:${supplier.email}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                        <Mail className="size-3.5 text-sky-600" />
                        <span>{emailLabel}</span>
                    </a>
                ) : null}
                {supplier.website ? (
                    <a
                        href={supplier.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-background px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                        <Globe className="size-3.5 text-primary" />
                        <span>{websiteLabel}</span>
                        <ExternalLink className="size-3 text-slate-gray" />
                    </a>
                ) : null}
            </div>
        </div>
    );
}

export function ProductOfferCard({
    product,
    labels,
    adminActions,
}: {
    product: SupplierProductItem;
    labels: {
        deliveryIncluded: string;
        deliveryNotIncluded: string;
        inStock: string;
        outOfStock: string;
        quoteOnRequest: string;
        offBadge: (pct: number) => string;
        marketAvgLabel: (itemName: string, avg: string) => string;
    };
    adminActions?: React.ReactNode;
}) {
    const imgSrc = supplierMediaUrl(product.photoUrl);
    const isQuote = Boolean(product.isQuoteOnly || product.effectivePrice <= 0);

    return (
        <div
            className={cn(
                "flex flex-col justify-between gap-2.5 rounded-xl border bg-background p-3 transition-colors",
                product.isActive
                    ? "border-hairline"
                    : "border-dashed border-rose-500/35 opacity-75",
            )}
        >
            <div className="flex items-start gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-hairline bg-muted">
                    {imgSrc ? (
                        <img
                            src={imgSrc}
                            alt={product.name}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-gray">
                            <Package className="size-5" />
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-start justify-between gap-1.5">
                        <h4 className="text-[13px] font-semibold leading-snug text-foreground">
                            {product.name}
                        </h4>
                        {product.hasDiscount &&
                        product.discountPercent != null ? (
                            <span className="shrink-0 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                {labels.offBadge(product.discountPercent)}
                            </span>
                        ) : null}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                        {isQuote ? (
                            <span className="rounded-md bg-amber-500/12 px-2 py-0.5 text-[12px] font-semibold text-amber-800 dark:text-amber-300">
                                {labels.quoteOnRequest}
                            </span>
                        ) : (
                            <>
                                <span className="text-[15px] font-bold tabular-nums text-foreground">
                                    {formatEtb(product.effectivePrice)}
                                </span>
                                {product.hasDiscount ? (
                                    <span className="text-[12px] tabular-nums text-slate-gray line-through">
                                        {formatEtb(product.price)}
                                    </span>
                                ) : null}
                            </>
                        )}
                        <span className="text-[11px] text-slate-gray">
                            / {product.unitLabel}
                        </span>
                    </div>

                    {product.marketItem?.averagePrice != null ? (
                        <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {labels.marketAvgLabel(
                                product.marketItem.name,
                                formatEtb(product.marketItem.averagePrice),
                            )}
                        </p>
                    ) : null}
                </div>
            </div>

            {product.description ? (
                <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-gray">
                    {product.description}
                </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/70 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <DeliveryBadge
                        included={product.deliveryIncluded}
                        includedLabel={labels.deliveryIncluded}
                        notIncludedLabel={labels.deliveryNotIncluded}
                    />
                    <span
                        className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            product.inStock
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/10 text-rose-700 dark:text-rose-300",
                        )}
                    >
                        {product.inStock ? labels.inStock : labels.outOfStock}
                    </span>
                    {product.minOrderNote ? (
                        <span className="text-[10px] text-slate-gray">
                            · {product.minOrderNote}
                        </span>
                    ) : null}
                </div>
                {adminActions}
            </div>
        </div>
    );
}
