"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    CheckCircle2,
    Edit3,
    Eye,
    EyeOff,
    Play,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    useCreateHelpVideoMutation,
    useDeleteHelpVideoMutation,
    useListSuperAdminHelpVideosQuery,
    useSeedDefaultHelpVideosMutation,
    useUpdateHelpVideoMutation,
    type HelpTutorialVideo,
} from "@/context/services/helpVideosApi";
import { asApiError } from "@/lib/apiError";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    extractClientYoutubeVideoId,
    HELP_ROLE_OPTIONS,
    HELP_ROLE_PRESETS,
    HELP_VIDEO_CATEGORIES,
    roleLabelForCode,
    youtubeEmbedUrl,
    youtubeThumbnailUrl,
} from "../domain/helpVideosCatalog";

interface VideoFormState {
    youtubeUrl: string;
    title: string;
    titleAm: string;
    description: string;
    descriptionAm: string;
    category: string;
    durationLabel: string;
    targetRoles: string[];
    isActive: boolean;
    sortOrder: number;
}

const EMPTY_FORM: VideoFormState = {
    youtubeUrl: "",
    title: "",
    titleAm: "",
    description: "",
    descriptionAm: "",
    category: "OVERVIEW_REPORTS",
    durationLabel: "",
    targetRoles: ["OWNER_ADMIN", "MANAGER"],
    isActive: true,
    sortOrder: 0,
};

export default function SuperAdminHelpVideosBoard() {
    const t = useTranslations("helpVideos");
    const locale = useLocale();
    const isAmharic = locale === "am";

    const { data, isLoading, isError, refetch } =
        useListSuperAdminHelpVideosQuery();
    const [createVideo, { isLoading: isCreating }] =
        useCreateHelpVideoMutation();
    const [updateVideo, { isLoading: isUpdating }] =
        useUpdateHelpVideoMutation();
    const [deleteVideo] = useDeleteHelpVideoMutation();
    const [seedDefaults, { isLoading: isSeeding }] =
        useSeedDefaultHelpVideosMutation();

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<string>("ALL_ROLES");
    const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
    const [statusFilter, setStatusFilter] = useState<
        "ALL" | "ACTIVE" | "INACTIVE"
    >("ALL");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<VideoFormState>(EMPTY_FORM);
    const [formError, setFormError] = useState<string | null>(null);
    const [previewVideo, setPreviewVideo] = useState<HelpTutorialVideo | null>(
        null,
    );

    const items = useMemo(() => data?.items ?? [], [data?.items]);
    const activeCount = useMemo(
        () => items.filter(i => i.isActive).length,
        [items],
    );
    const inactiveCount = items.length - activeCount;

    const filteredItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter(item => {
            if (statusFilter === "ACTIVE" && !item.isActive) return false;
            if (statusFilter === "INACTIVE" && item.isActive) return false;
            if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
                return false;
            }
            if (roleFilter !== "ALL_ROLES") {
                const matchesRole =
                    item.targetRoles.includes(roleFilter) ||
                    item.targetRoles.includes("ALL");
                if (!matchesRole) return false;
            }
            if (!q) return true;
            return (
                item.title.toLowerCase().includes(q) ||
                (item.titleAm?.toLowerCase().includes(q) ?? false) ||
                item.youtubeVideoId.toLowerCase().includes(q)
            );
        });
    }, [items, search, roleFilter, categoryFilter, statusFilter]);

    const categoryLabel = (cat: string) => {
        if (t.has(`categories.${cat}`)) {
            return t(`categories.${cat}`);
        }
        return cat;
    };

    const previewParsedId = useMemo(
        () => extractClientYoutubeVideoId(form.youtubeUrl),
        [form.youtubeUrl],
    );

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...EMPTY_FORM,
            sortOrder: items.length + 1,
        });
        setFormError(null);
        setShowForm(true);
    };

    const openEdit = (video: HelpTutorialVideo) => {
        setEditingId(video.id);
        setForm({
            youtubeUrl: video.youtubeUrl,
            title: video.title,
            titleAm: video.titleAm ?? "",
            description: video.description ?? "",
            descriptionAm: video.descriptionAm ?? "",
            category: video.category,
            durationLabel: video.durationLabel ?? "",
            targetRoles:
                video.targetRoles.length > 0
                    ? [...video.targetRoles]
                    : ["OWNER_ADMIN", "MANAGER"],
            isActive: video.isActive,
            sortOrder: video.sortOrder,
        });
        setFormError(null);
        setShowForm(true);
    };

    const toggleRole = (code: string) => {
        setForm(prev => {
            if (code === "ALL") {
                const hasAll = prev.targetRoles.includes("ALL");
                return {
                    ...prev,
                    targetRoles: hasAll ? ["OWNER_ADMIN", "MANAGER"] : ["ALL"],
                };
            }
            const withoutAll = prev.targetRoles.filter(r => r !== "ALL");
            const exists = withoutAll.includes(code);
            const next = exists
                ? withoutAll.filter(r => r !== code)
                : [...withoutAll, code];
            return {
                ...prev,
                targetRoles:
                    next.length > 0 ? next : ["OWNER_ADMIN", "MANAGER"],
            };
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!previewParsedId) {
            setFormError(t("superAdmin.invalidYoutubeUrl"));
            return;
        }
        if (form.targetRoles.length === 0) {
            setFormError(t("superAdmin.selectRoleError"));
            return;
        }

        const payload = {
            youtubeUrl: form.youtubeUrl.trim(),
            title: form.title.trim(),
            titleAm: form.titleAm.trim() || null,
            description: form.description.trim() || null,
            descriptionAm: form.descriptionAm.trim() || null,
            category: form.category,
            durationLabel: form.durationLabel.trim() || null,
            targetRoles: form.targetRoles,
            isActive: form.isActive,
            sortOrder: Number(form.sortOrder) || 0,
        };

        try {
            if (editingId) {
                await updateVideo({ id: editingId, body: payload }).unwrap();
                toast.success(t("superAdmin.updatedToast"));
            } else {
                await createVideo(payload).unwrap();
                toast.success(t("superAdmin.createdToast"));
            }
            setShowForm(false);
            setEditingId(null);
        } catch (err: unknown) {
            setFormError(
                asApiError(err).data?.message || t("superAdmin.saveFailed"),
            );
        }
    };

    const handleToggleActive = async (video: HelpTutorialVideo) => {
        try {
            await updateVideo({
                id: video.id,
                body: { isActive: !video.isActive },
            }).unwrap();
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message || t("superAdmin.saveFailed"),
            );
        }
    };

    const handleDelete = async (video: HelpTutorialVideo) => {
        if (
            !window.confirm(
                t("superAdmin.deleteConfirm", { title: video.title }),
            )
        ) {
            return;
        }
        try {
            await deleteVideo(video.id).unwrap();
            toast.success(t("superAdmin.deletedToast"));
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message || t("superAdmin.saveFailed"),
            );
        }
    };

    const handleSeedMissing = async () => {
        try {
            const res = await seedDefaults().unwrap();
            toast.success(t("superAdmin.seededToast", { count: res.inserted }));
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message || t("superAdmin.saveFailed"),
            );
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-xl border border-hairline bg-card px-3 py-1.5 font-medium text-foreground">
                        {t("superAdmin.totalCount", { count: items.length })}
                    </span>
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                        {t("superAdmin.activeCount", { count: activeCount })}
                    </span>
                    <span className="rounded-xl border border-hairline bg-secondary px-3 py-1.5 font-medium text-muted-foreground">
                        {t("superAdmin.inactiveCount", {
                            count: inactiveCount,
                        })}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSeeding}
                        onClick={() => void handleSeedMissing()}
                        className="h-9 gap-1.5 text-xs"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isSeeding && "animate-spin",
                            )}
                        />
                        <span>{t("superAdmin.syncPlaylistBtn")}</span>
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={openCreate}
                        className="h-9 gap-1.5 bg-brand text-xs text-white hover:bg-brand/90"
                    >
                        <Plus className="size-3.5" />
                        <span>{t("superAdmin.addVideoBtn")}</span>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-hairline bg-card p-3 sm:grid-cols-4">
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-9 w-full rounded-xl border border-hairline bg-background pr-3 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none"
                    />
                </div>

                <select
                    value={roleFilter}
                    onChange={e => setRoleFilter(e.target.value)}
                    className="h-9 rounded-xl border border-hairline bg-background px-2.5 text-xs text-foreground outline-none"
                >
                    <option value="ALL_ROLES">
                        {t("superAdmin.filterAllRoles")}
                    </option>
                    {HELP_ROLE_OPTIONS.filter(r => r.code !== "ALL").map(r => (
                        <option key={r.code} value={r.code}>
                            {isAmharic ? r.labelAm : r.labelEn}
                        </option>
                    ))}
                </select>

                <select
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                    className="h-9 rounded-xl border border-hairline bg-background px-2.5 text-xs text-foreground outline-none"
                >
                    <option value="ALL">{t("allCategories")}</option>
                    {HELP_VIDEO_CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>
                            {categoryLabel(cat)}
                        </option>
                    ))}
                </select>

                <select
                    value={statusFilter}
                    onChange={e =>
                        setStatusFilter(
                            e.target.value as "ALL" | "ACTIVE" | "INACTIVE",
                        )
                    }
                    className="h-9 rounded-xl border border-hairline bg-background px-2.5 text-xs text-foreground outline-none"
                >
                    <option value="ALL">{t("superAdmin.statusAll")}</option>
                    <option value="ACTIVE">
                        {t("superAdmin.statusActive")}
                    </option>
                    <option value="INACTIVE">
                        {t("superAdmin.statusInactive")}
                    </option>
                </select>
            </div>

            {isLoading ? (
                <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-hairline bg-card">
                    <RestorchSpinner className="size-5 text-brand" />
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-destructive-border bg-destructive-soft py-10 text-center text-xs text-destructive">
                    <p>{t("loadError")}</p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void refetch()}
                    >
                        {t("retry")}
                    </Button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
                    <div className="divide-y divide-hairline">
                        {filteredItems.map(video => (
                            <div
                                key={video.id}
                                className={cn(
                                    "flex flex-col gap-3 p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                                    !video.isActive && "opacity-65",
                                )}
                            >
                                <div className="flex min-w-0 items-start gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewVideo(video)}
                                        className="group relative h-16 w-28 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-slate-900"
                                        title={t("superAdmin.previewBtn")}
                                    >
                                        <img
                                            src={youtubeThumbnailUrl(
                                                video.youtubeVideoId,
                                            )}
                                            alt={video.title}
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                            <Play className="size-5 fill-current" />
                                        </span>
                                        {video.durationLabel ? (
                                            <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 font-mono text-[9.5px] text-white">
                                                {video.durationLabel}
                                            </span>
                                        ) : null}
                                    </button>

                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                #{video.sortOrder}
                                            </span>
                                            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-medium text-brand">
                                                {categoryLabel(video.category)}
                                            </span>
                                            <h3 className="text-sm font-semibold text-foreground">
                                                {video.title}
                                            </h3>
                                        </div>

                                        {video.titleAm ? (
                                            <p className="text-xs text-muted-foreground">
                                                {video.titleAm}
                                            </p>
                                        ) : null}

                                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                            {video.targetRoles.map(role => (
                                                <span
                                                    key={role}
                                                    className="rounded-md border border-hairline bg-background px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                                                >
                                                    {roleLabelForCode(
                                                        role,
                                                        isAmharic,
                                                    )}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleToggleActive(video)
                                        }
                                        className={cn(
                                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                                            video.isActive
                                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                                : "border-hairline bg-secondary text-muted-foreground",
                                        )}
                                    >
                                        {video.isActive ? (
                                            <>
                                                <Eye className="size-3.5" />
                                                <span>
                                                    {t(
                                                        "superAdmin.statusActive",
                                                    )}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <EyeOff className="size-3.5" />
                                                <span>
                                                    {t(
                                                        "superAdmin.statusInactive",
                                                    )}
                                                </span>
                                            </>
                                        )}
                                    </button>

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openEdit(video)}
                                        className="h-8 gap-1 px-2.5 text-xs"
                                    >
                                        <Edit3 className="size-3.5" />
                                        <span>{t("superAdmin.editBtn")}</span>
                                    </Button>

                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => void handleDelete(video)}
                                        className="h-8 gap-1 border-destructive-border px-2.5 text-xs text-destructive hover:bg-destructive-soft"
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))}

                        {filteredItems.length === 0 ? (
                            <div className="px-6 py-12 text-center text-xs text-muted-foreground">
                                {t("noMatches")}
                            </div>
                        ) : null}
                    </div>
                </div>
            )}

            {showForm ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-6">
                    <form
                        onSubmit={handleSubmit}
                        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
                            <h3 className="text-sm font-semibold text-foreground">
                                {editingId
                                    ? t("superAdmin.editModalTitle")
                                    : t("superAdmin.addModalTitle")}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="cursor-pointer rounded-full p-1.5 text-muted-foreground hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs">
                            {formError ? (
                                <div className="rounded-xl border border-destructive-border bg-destructive-soft px-3 py-2 text-xs text-destructive">
                                    {formError}
                                </div>
                            ) : null}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                                <div className="space-y-1 sm:col-span-8">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.youtubeUrlLabel")}
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.youtubeUrl}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                youtubeUrl: e.target.value,
                                            }))
                                        }
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                    {previewParsedId ? (
                                        <p className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                                            <CheckCircle2 className="size-3" />
                                            ID: {previewParsedId}
                                        </p>
                                    ) : null}
                                </div>

                                <div className="sm:col-span-4">
                                    {previewParsedId ? (
                                        <div className="aspect-video w-full overflow-hidden rounded-lg border border-hairline bg-black">
                                            <img
                                                src={youtubeThumbnailUrl(
                                                    previewParsedId,
                                                )}
                                                alt="Preview"
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-hairline bg-secondary/40 text-[10.5px] text-muted-foreground">
                                            {t("superAdmin.thumbnailPreview")}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.titleEnLabel")}
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.title}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                title: e.target.value,
                                            }))
                                        }
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.titleAmLabel")}
                                    </label>
                                    <input
                                        type="text"
                                        value={form.titleAm}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                titleAm: e.target.value,
                                            }))
                                        }
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.categoryLabel")}
                                    </label>
                                    <select
                                        value={form.category}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                category: e.target.value,
                                            }))
                                        }
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-2.5 text-xs text-foreground outline-none"
                                    >
                                        {HELP_VIDEO_CATEGORIES.map(cat => (
                                            <option key={cat} value={cat}>
                                                {categoryLabel(cat)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.durationLabel")}
                                    </label>
                                    <input
                                        type="text"
                                        value={form.durationLabel}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                durationLabel: e.target.value,
                                            }))
                                        }
                                        placeholder="4:35"
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.sortOrderLabel")}
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={form.sortOrder}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                sortOrder:
                                                    Number(e.target.value) || 0,
                                            }))
                                        }
                                        className="h-9 w-full rounded-xl border border-hairline bg-background px-3 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.descEnLabel")}
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={form.description}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                description: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-xl border border-hairline bg-background p-2.5 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="font-medium text-muted-foreground">
                                        {t("superAdmin.descAmLabel")}
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={form.descriptionAm}
                                        onChange={e =>
                                            setForm(f => ({
                                                ...f,
                                                descriptionAm: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-xl border border-hairline bg-background p-2.5 text-xs text-foreground outline-none focus:border-brand"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 rounded-xl border border-hairline bg-secondary/20 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground">
                                        {t("superAdmin.targetRolesLabel")}
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                        {HELP_ROLE_PRESETS.map(preset => (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() =>
                                                    setForm(f => ({
                                                        ...f,
                                                        targetRoles: [
                                                            ...preset.roles,
                                                        ],
                                                    }))
                                                }
                                                className="cursor-pointer rounded-md border border-hairline bg-background px-2 py-0.5 text-[10.5px] font-medium text-foreground hover:border-brand/50"
                                            >
                                                {isAmharic
                                                    ? preset.labelAm
                                                    : preset.labelEn}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-3">
                                    {HELP_ROLE_OPTIONS.map(role => {
                                        const checked =
                                            form.targetRoles.includes(
                                                role.code,
                                            );
                                        return (
                                            <label
                                                key={role.code}
                                                className={cn(
                                                    "flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors",
                                                    checked
                                                        ? "border-brand/40 bg-brand/10 font-medium text-brand"
                                                        : "border-hairline bg-background text-muted-foreground hover:text-foreground",
                                                )}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        toggleRole(role.code)
                                                    }
                                                    className="accent-brand"
                                                />
                                                <span>
                                                    {isAmharic
                                                        ? role.labelAm
                                                        : role.labelEn}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={e =>
                                        setForm(f => ({
                                            ...f,
                                            isActive: e.target.checked,
                                        }))
                                    }
                                    className="accent-brand"
                                />
                                <span>{t("superAdmin.activeCheckbox")}</span>
                            </label>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setShowForm(false)}
                            >
                                {t("superAdmin.cancelBtn")}
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isCreating || isUpdating}
                                className="gap-1.5 bg-brand text-white hover:bg-brand/90"
                            >
                                {isCreating || isUpdating ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : null}
                                <span>{t("superAdmin.saveBtn")}</span>
                            </Button>
                        </div>
                    </form>
                </div>
            ) : null}

            {previewVideo ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-hairline bg-card shadow-2xl">
                        <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                            <h3 className="text-sm font-semibold text-foreground">
                                {previewVideo.title}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPreviewVideo(null)}
                                className="cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                        <div className="aspect-video w-full bg-black">
                            <iframe
                                src={youtubeEmbedUrl(
                                    previewVideo.youtubeVideoId,
                                )}
                                title={previewVideo.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="h-full w-full border-0"
                            />
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
