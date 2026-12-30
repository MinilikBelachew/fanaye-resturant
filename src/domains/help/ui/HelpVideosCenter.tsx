"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Clock3, Play, PlayCircle, Search, WifiOff } from "lucide-react";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { Button } from "@/components/ui/button";
import {
    useListRoleHelpVideosQuery,
    type HelpTutorialVideo,
} from "@/context/services/helpVideosApi";
import { cn } from "@/lib/utils";
import {
    roleLabelForCode,
    youtubeEmbedUrl,
    youtubeThumbnailUrl,
} from "../domain/helpVideosCatalog";

function displayVideoTitle(
    video: HelpTutorialVideo,
    isAmharic: boolean,
): string {
    if (isAmharic && video.titleAm?.trim()) {
        return video.titleAm.trim();
    }
    return video.title;
}

function displayVideoDesc(
    video: HelpTutorialVideo,
    isAmharic: boolean,
): string | null {
    if (isAmharic && video.descriptionAm?.trim()) {
        return video.descriptionAm.trim();
    }
    return video.description?.trim() || null;
}

export default function HelpVideosCenter() {
    const t = useTranslations("helpVideos");
    const locale = useLocale();
    const isAmharic = locale === "am";

    const { data, isLoading, isError, refetch } = useListRoleHelpVideosQuery();
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
    const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
    const [isOnline, setIsOnline] = useState(() =>
        typeof navigator !== "undefined" ? navigator.onLine : true,
    );

    useEffect(() => {
        const goOnline = () => setIsOnline(true);
        const goOffline = () => setIsOnline(false);
        window.addEventListener("online", goOnline);
        window.addEventListener("offline", goOffline);
        return () => {
            window.removeEventListener("online", goOnline);
            window.removeEventListener("offline", goOffline);
        };
    }, []);

    const items = useMemo(() => data?.items ?? [], [data?.items]);

    const categories = useMemo(() => {
        const set = new Set<string>();
        items.forEach(item => {
            if (item.category) set.add(item.category);
        });
        return Array.from(set);
    }, [items]);

    const categoryLabel = (cat: string) => {
        if (t.has(`categories.${cat}`)) {
            return t(`categories.${cat}`);
        }
        return cat;
    };

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter(video => {
            if (
                selectedCategory !== "ALL" &&
                video.category !== selectedCategory
            ) {
                return false;
            }
            if (!q) return true;
            const catText = (
                t.has(`categories.${video.category}`)
                    ? t(`categories.${video.category}`)
                    : video.category
            ).toLowerCase();
            return (
                video.title.toLowerCase().includes(q) ||
                (video.titleAm?.toLowerCase().includes(q) ?? false) ||
                (video.description?.toLowerCase().includes(q) ?? false) ||
                (video.descriptionAm?.toLowerCase().includes(q) ?? false) ||
                catText.includes(q) ||
                video.targetRoles.some(r =>
                    roleLabelForCode(r, isAmharic).toLowerCase().includes(q),
                )
            );
        });
    }, [items, selectedCategory, search, t, isAmharic]);

    const activeVideo = useMemo(() => {
        if (filteredItems.length === 0) return null;
        if (selectedVideoId) {
            const match = filteredItems.find(v => v.id === selectedVideoId);
            if (match) return match;
        }
        return filteredItems[0];
    }, [filteredItems, selectedVideoId]);

    if (isLoading) {
        return (
            <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-hairline bg-card p-8">
                <RestorchLoader size="md" label={t("loading")} />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive-border bg-destructive-soft px-6 py-12 text-center">
                <p className="text-sm font-medium text-destructive">
                    {t("loadError")}
                </p>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void refetch()}
                >
                    {t("retry")}
                </Button>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-hairline bg-card px-6 py-14 text-center">
                <PlayCircle className="size-10 text-muted-foreground/60" />
                <p className="text-sm font-semibold text-foreground">
                    {t("emptyTitle")}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                    {t("emptyDesc")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {!isOnline ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                    <WifiOff className="size-4 shrink-0" />
                    <span>{t("offlineNotice")}</span>
                </div>
            ) : null}

            <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none"
                    />
                </div>

                {categories.length > 1 ? (
                    <select
                        value={selectedCategory}
                        onChange={e => setSelectedCategory(e.target.value)}
                        aria-label={t("allCategories")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand sm:w-64"
                    >
                        <option value="ALL">
                            {t("allCategories")} ({items.length})
                        </option>
                        {categories.map(cat => {
                            const count = items.filter(
                                i => i.category === cat,
                            ).length;
                            return (
                                <option key={cat} value={cat}>
                                    {categoryLabel(cat)} ({count})
                                </option>
                            );
                        })}
                    </select>
                ) : null}
            </div>

            {filteredItems.length === 0 || !activeVideo ? (
                <div className="rounded-2xl border border-dashed border-hairline bg-card px-6 py-12 text-center text-xs text-muted-foreground">
                    {t("noMatches")}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-3 lg:col-span-8">
                        <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
                            <div className="aspect-video w-full bg-black">
                                <iframe
                                    key={activeVideo.youtubeVideoId}
                                    src={youtubeEmbedUrl(
                                        activeVideo.youtubeVideoId,
                                    )}
                                    title={displayVideoTitle(
                                        activeVideo,
                                        isAmharic,
                                    )}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                    className="h-full w-full border-0"
                                />
                            </div>

                            <div className="space-y-2 p-4 sm:p-5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-medium text-brand">
                                        {categoryLabel(activeVideo.category)}
                                    </span>
                                    {activeVideo.durationLabel ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-hairline px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
                                            <Clock3 className="size-3" />
                                            {activeVideo.durationLabel}
                                        </span>
                                    ) : null}
                                </div>

                                <h2 className="text-base font-semibold text-foreground sm:text-lg">
                                    {displayVideoTitle(activeVideo, isAmharic)}
                                </h2>

                                {displayVideoDesc(activeVideo, isAmharic) ? (
                                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                        {displayVideoDesc(
                                            activeVideo,
                                            isAmharic,
                                        )}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4">
                        <div className="flex max-h-[640px] flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
                            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                                <span className="text-xs font-semibold text-foreground">
                                    {t("playlistHeading")}
                                </span>
                                <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                                    {filteredItems.length}
                                </span>
                            </div>

                            <div className="flex-1 divide-y divide-hairline overflow-y-auto">
                                {filteredItems.map((video, idx) => {
                                    const selected =
                                        video.id === activeVideo.id;
                                    return (
                                        <button
                                            key={video.id}
                                            type="button"
                                            onClick={() =>
                                                setSelectedVideoId(video.id)
                                            }
                                            className={cn(
                                                "flex w-full cursor-pointer items-start gap-3 p-3 text-left transition-colors",
                                                selected
                                                    ? "bg-brand-soft/60"
                                                    : "hover:bg-secondary/60",
                                            )}
                                        >
                                            <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-900">
                                                <img
                                                    src={youtubeThumbnailUrl(
                                                        video.youtubeVideoId,
                                                    )}
                                                    alt={displayVideoTitle(
                                                        video,
                                                        isAmharic,
                                                    )}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover"
                                                />
                                                {video.durationLabel ? (
                                                    <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 py-0.2 font-mono text-[9.5px] font-medium text-white">
                                                        {video.durationLabel}
                                                    </span>
                                                ) : null}
                                                {selected ? (
                                                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                                                        <Play className="size-4 fill-current" />
                                                    </span>
                                                ) : null}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <p
                                                    className={cn(
                                                        "line-clamp-2 text-xs font-medium",
                                                        selected
                                                            ? "font-semibold text-brand"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {idx + 1}.{" "}
                                                    {displayVideoTitle(
                                                        video,
                                                        isAmharic,
                                                    )}
                                                </p>
                                                <p className="text-[10.5px] text-muted-foreground">
                                                    {categoryLabel(
                                                        video.category,
                                                    )}
                                                </p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
