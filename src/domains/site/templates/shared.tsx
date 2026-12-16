"use client";
import { asApiError } from "@/lib/apiError";

import { useState } from "react";
import {
    CheckCircle2,
    Clock,
    Instagram,
    Mail,
    MapPin,
    Phone,
    Star,
    Utensils,
} from "lucide-react";
import { useSubmitWebsiteFeedbackMutation } from "@/context/services/feedbackApi";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import type { SiteTemplateRenderProps } from "./restaurantTemplates";

function resolveMediaUrl(raw?: string | null): string {
    if (!raw) return "/images/dining_table_round.jpg";
    return filePublicUrl(raw) || raw;
}

function DishImageOrPlaceholder({
    imageUrl,
    alt,
    className = "h-full w-full object-cover",
    placeholderClassName = "bg-[#FFE6C8]/60 text-[#B27647]",
    iconClassName = "size-8 opacity-65",
}: {
    imageUrl?: string | null;
    alt: string;
    className?: string;
    placeholderClassName?: string;
    iconClassName?: string;
}) {
    const [failed, setFailed] = useState(false);
    const resolved = imageUrl ? filePublicUrl(imageUrl) || imageUrl : "";

    if (!resolved || failed) {
        return (
            <div
                className={`h-full w-full flex flex-col items-center justify-center ${placeholderClassName}`}
                aria-label={alt}
            >
                <Utensils className={iconClassName} />
            </div>
        );
    }

    return (
        <img
            src={resolved}
            alt={alt}
            className={className}
            onError={() => setFailed(true)}
        />
    );
}

function SocialLinks({
    profile,
    isDark = false,
}: {
    profile: SiteTemplateRenderProps["profile"];
    isDark?: boolean;
}) {
    const links = [
        { label: "Instagram", href: profile?.instagram },
        { label: "Facebook", href: profile?.facebook },
        { label: "TikTok", href: profile?.tiktok },
        { label: "Telegram", href: profile?.telegram },
    ].filter(l => Boolean(l.href && l.href.trim()));

    if (links.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2 mt-4">
            {links.map(l => (
                <a
                    key={l.label}
                    href={l.href!}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isDark
                            ? "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                            : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
                    }`}
                >
                    <Instagram className="size-3" />
                    <span>{l.label}</span>
                </a>
            ))}
        </div>
    );
}

function SharedContactFooter({
    tenantName,
    profile,
    accentColor,
    isDark = false,
    bgClass = "bg-stone-950 text-stone-100",
}: {
    tenantName: string;
    profile?: SiteTemplateRenderProps["profile"];
    accentColor: string;
    isDark?: boolean;
    bgClass?: string;
}) {
    const addressLine = [profile?.address, profile?.city]
        .filter(Boolean)
        .join(", ");

    return (
        <footer id="contact" className={bgClass}>
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                    <h3 className="text-xl font-bold tracking-tight">
                        {tenantName}
                    </h3>
                    <p
                        className={`mt-2 text-sm leading-relaxed ${
                            isDark ? "text-slate-400" : "opacity-75"
                        }`}
                    >
                        {profile?.tagline ||
                            "Crafted fresh daily. Visit us for dine-in or pickup."}
                    </p>
                    <SocialLinks profile={profile} isDark />
                </div>

                <div className="space-y-3 text-sm">
                    <p
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: accentColor }}
                    >
                        Visit & Hours
                    </p>
                    {addressLine ? (
                        <div className="flex items-start gap-2.5 opacity-90">
                            <MapPin className="size-4 shrink-0 mt-0.5" />
                            <span>{addressLine}</span>
                        </div>
                    ) : null}
                    {profile?.hours ? (
                        <div className="flex items-start gap-2.5 opacity-90">
                            <Clock className="size-4 shrink-0 mt-0.5" />
                            <span>{profile.hours}</span>
                        </div>
                    ) : null}
                </div>

                <div className="space-y-3 text-sm">
                    <p
                        className="text-xs font-bold uppercase tracking-widest"
                        style={{ color: accentColor }}
                    >
                        Contact
                    </p>
                    {profile?.phone ? (
                        <a
                            href={`tel:${profile.phone}`}
                            className="flex items-center gap-2.5 opacity-90 hover:opacity-100"
                        >
                            <Phone className="size-4 shrink-0" />
                            <span>{profile.phone}</span>
                        </a>
                    ) : null}
                    {profile?.email ? (
                        <a
                            href={`mailto:${profile.email}`}
                            className="flex items-center gap-2.5 opacity-90 hover:opacity-100"
                        >
                            <Mail className="size-4 shrink-0" />
                            <span>{profile.email}</span>
                        </a>
                    ) : null}
                </div>
            </div>
            <div className="border-t border-white/10 py-5 text-center text-xs opacity-60">
                © {new Date().getFullYear()} {tenantName}. Powered by Restorch.
            </div>
        </footer>
    );
}

function ensureBrightAccent(hex?: string | null, fallback = "#f37d2f"): string {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex.trim())) return fallback;
    const clean = hex.trim().slice(1);
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.35 ? fallback : hex.trim();
}

function InlineWebsiteReviewForm({
    slug,
    tenantName,
    accent,
    theme = "steakhouse",
}: {
    slug?: string | null;
    tenantName: string;
    accent: string;
    theme?: "steakhouse" | "sofra";
}) {
    const safeAccent = ensureBrightAccent(accent, "#f37d2f");
    const isSofra = theme === "sofra";
    const [submitReview, { isLoading }] = useSubmitWebsiteFeedbackMutation();
    const [rating, setRating] = useState<number>(5);
    const [hovered, setHovered] = useState<number>(0);
    const [customerName, setCustomerName] = useState("");
    const [comment, setComment] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!slug) {
            setError("Publish your website first to accept live reviews.");
            return;
        }
        setError("");
        try {
            await submitReview({
                slug,
                body: {
                    rating,
                    customerName: customerName.trim() || undefined,
                    comment: comment.trim() || undefined,
                },
            }).unwrap();
            setSubmitted(true);
            setCustomerName("");
            setComment("");
        } catch (err: unknown) {
            setError(
                asApiError(err).data?.message ||
                    "Could not submit review. Try again.",
            );
        }
    };

    return (
        <div
            className={
                isSofra
                    ? "bg-[#131d1c] text-white p-6 sm:p-10 border border-white/10"
                    : "rounded-3xl border border-[#362013]/15 bg-[#362013] text-[#EFE7DA] p-5 @sm:p-8"
            }
        >
            {submitted ? (
                <div className="py-6 text-center space-y-3">
                    <CheckCircle2
                        className="mx-auto size-10"
                        style={{ color: safeAccent }}
                    />
                    <h3
                        className={
                            isSofra
                                ? "sofra-serif text-2xl sm:text-3xl text-white"
                                : "text-xl font-black uppercase tracking-tight"
                        }
                    >
                        Thank You for Rating {tenantName}!
                    </h3>
                    <p className="text-xs text-white/75 max-w-sm mx-auto">
                        Your review has been received and will appear on the
                        website once approved by the owner.
                    </p>
                    <button
                        type="button"
                        onClick={() => setSubmitted(false)}
                        className={
                            isSofra
                                ? "mt-2 border border-white/25 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/10 cursor-pointer"
                                : "mt-2 rounded-full border border-[#EFE7DA]/25 px-4 py-1.5 text-xs font-bold hover:bg-white/10"
                        }
                    >
                        Write Another Review
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p
                                className="text-xs font-semibold uppercase tracking-[0.2em]"
                                style={{ color: safeAccent }}
                            >
                                LEAVE A REVIEW
                            </p>
                            <h3
                                className={
                                    isSofra
                                        ? "sofra-serif text-2xl sm:text-3xl text-white mt-1"
                                        : "text-xl font-black uppercase tracking-tight"
                                }
                            >
                                {isSofra
                                    ? "Rate Your Experience"
                                    : "RATE YOUR EXPERIENCE"}
                            </h3>
                        </div>

                        <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map(star => {
                                const active = star <= (hovered || rating);
                                return (
                                    <button
                                        key={star}
                                        type="button"
                                        onMouseEnter={() => setHovered(star)}
                                        onMouseLeave={() => setHovered(0)}
                                        onClick={() => setRating(star)}
                                        className="p-1 transition hover:scale-110 cursor-pointer"
                                        aria-label={`Rate ${star} stars`}
                                    >
                                        <Star
                                            className={`size-6 ${
                                                active
                                                    ? "fill-amber-400 text-amber-400"
                                                    : "text-white/25"
                                            }`}
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <input
                            type="text"
                            value={customerName}
                            onChange={e => setCustomerName(e.target.value)}
                            placeholder="Your name (optional)"
                            className={
                                isSofra
                                    ? "sm:col-span-4 border border-[#f37d2f]/40 bg-[#0b1514] px-4 py-3 text-sm text-white placeholder:text-white/45 outline-none focus:border-[#f37d2f]"
                                    : "sm:col-span-4 rounded-xl border border-[#EFE7DA]/20 bg-[#23150E] px-3.5 py-2.5 text-xs text-[#EFE7DA] placeholder:text-[#EFE7DA]/45 outline-none focus:border-[#EFE7DA]/50"
                            }
                        />
                        <input
                            type="text"
                            value={comment}
                            onChange={e => setComment(e.target.value)}
                            placeholder="Share what you loved about the food or service..."
                            className={
                                isSofra
                                    ? "sm:col-span-6 border border-[#f37d2f]/40 bg-[#0b1514] px-4 py-3 text-sm text-white placeholder:text-white/45 outline-none focus:border-[#f37d2f]"
                                    : "sm:col-span-6 rounded-xl border border-[#EFE7DA]/20 bg-[#23150E] px-3.5 py-2.5 text-xs text-[#EFE7DA] placeholder:text-[#EFE7DA]/45 outline-none focus:border-[#EFE7DA]/50"
                            }
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className={
                                isSofra
                                    ? "sm:col-span-2 px-5 py-3 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                                    : "sm:col-span-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            }
                            style={{ backgroundColor: safeAccent }}
                        >
                            {isLoading ? "Sending..." : "Submit"}
                        </button>
                    </div>

                    {error ? (
                        <p className="text-xs text-rose-300">{error}</p>
                    ) : null}
                </form>
            )}
        </div>
    );
}

export {
    resolveMediaUrl,
    DishImageOrPlaceholder,
    SocialLinks,
    SharedContactFooter,
    ensureBrightAccent,
    InlineWebsiteReviewForm,
};
