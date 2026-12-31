"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Search } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    InventoryNiceSelect,
    PrimaryActionButton,
} from "@/domains/inventory/ui/board/InventoryFormControls";
import { ItemThumbnail } from "@/domains/inventory/ui/materials/ItemImagePicker";
import {
    IMAGE_KEY_TO_URL,
    filePublicUrl,
    imageForDish,
} from "@/domains/catalog/application/menuImages";
import {
    useCreateInventoryFoodLogMutation,
    useListInventoryFoodLogMenuQuery,
    useListInventoryFoodLogsQuery,
    useListInventoryFoodLogWorkersQuery,
} from "@/context/services/inventoryApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function formatWhen(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString();
}

function foodImageSrc(item: {
    name: string;
    imageUrl?: string | null;
    imageKey?: string | null;
}) {
    return (
        filePublicUrl(item.imageUrl) ||
        (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ||
        imageForDish(item.name) ||
        null
    );
}

export default function InventoryFoodLogBoard() {
    const t = useTranslations("inventory");
    const menuQuery = useListInventoryFoodLogMenuQuery();
    const workersQuery = useListInventoryFoodLogWorkersQuery();
    const logsQuery = useListInventoryFoodLogsQuery({ limit: 40 });
    const [createLog, createState] = useCreateInventoryFoodLogMutation();

    const [search, setSearch] = useState("");
    const [categoryId, setCategoryId] = useState("all");
    const [menuItemId, setMenuItemId] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [workerId, setWorkerId] = useState("");
    const [reason, setReason] = useState("STAFF_MEAL");
    const [note, setNote] = useState("");
    const [tried, setTried] = useState(false);

    const items = menuQuery.data?.data.items ?? [];
    const categories = (menuQuery.data?.data.categories ?? []).filter(
        category => category.count > 0,
    );
    const workers = workersQuery.data?.data ?? [];
    const logs = logsQuery.data?.data ?? [];

    const visibleItems = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter(item => {
            if (categoryId !== "all" && item.categoryId !== categoryId) {
                return false;
            }
            if (q && !item.name.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [items, categoryId, search]);

    const selected = items.find(item => item.id === menuItemId) ?? null;

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setTried(true);
        if (!menuItemId || quantity < 1) return;
        try {
            await createLog({
                menuItemId,
                quantity,
                ...(workerId ? { workerMembershipId: workerId } : {}),
                reason: reason === "MISSING" ? "MISSING" : "STAFF_MEAL",
                note: note.trim() || undefined,
            }).unwrap();
            toast.success(
                t("foodLog.saved"),
                selected ? `${quantity} × ${selected.name}` : undefined,
            );
            setMenuItemId("");
            setQuantity(1);
            setNote("");
            setTried(false);
        } catch (err) {
            toast.fromUnknown(err, t("foodLog.saveFailed"));
        }
    }

    if (menuQuery.isLoading || workersQuery.isLoading) {
        return (
            <div className="flex min-h-[240px] items-center justify-center">
                <RestorchSpinner />
            </div>
        );
    }

    if (menuQuery.isError) {
        return (
            <p className="rounded-2xl border border-hairline p-4 text-[13px] text-slate-gray">
                {t("foodLog.loadFailed")}
            </p>
        );
    }

    return (
        <div className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
                <section className="space-y-3 rounded-2xl border border-hairline bg-card/40 p-4">
                    <div>
                        <h2 className="text-[15px] font-semibold">
                            {t("foodLog.pickFood")}
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            {t("foodLog.pickFoodHint")}
                        </p>
                    </div>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-gray" />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={t("foodLog.searchFood")}
                            className="h-10 w-full rounded-xl border border-hairline bg-background pl-9 pr-3 text-[13px] outline-none"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            onClick={() => setCategoryId("all")}
                            className={cn(
                                "rounded-full border px-3 py-1 text-[12px] font-medium transition",
                                categoryId === "all"
                                    ? "border-brand bg-brand text-white"
                                    : "border-hairline bg-background hover:border-brand/40",
                            )}
                        >
                            {t("foodLog.allCategories")}
                        </button>
                        {categories.map(category => (
                            <button
                                key={category.id}
                                type="button"
                                onClick={() => setCategoryId(category.id)}
                                className={cn(
                                    "rounded-full border px-3 py-1 text-[12px] font-medium transition",
                                    categoryId === category.id
                                        ? "border-brand bg-brand text-white"
                                        : "border-hairline bg-background hover:border-brand/40",
                                )}
                            >
                                {category.name}
                                <span className="ml-1 opacity-70">
                                    {category.count}
                                </span>
                            </button>
                        ))}
                    </div>
                    {visibleItems.length === 0 ? (
                        <p className="py-8 text-center text-[13px] text-slate-gray">
                            {t("foodLog.noFood")}
                        </p>
                    ) : (
                        <div className="grid max-h-[480px] gap-2 overflow-y-auto sm:grid-cols-2">
                            {visibleItems.map(item => {
                                const active = item.id === menuItemId;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setMenuItemId(item.id)}
                                        className={cn(
                                            "flex items-center gap-3 rounded-2xl border p-2.5 text-left transition",
                                            active
                                                ? "border-brand bg-brand/5 shadow-sm"
                                                : "border-hairline bg-background hover:border-brand/40",
                                        )}
                                    >
                                        <ItemThumbnail
                                            src={foodImageSrc(item)}
                                            name={item.name}
                                            className="size-14"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-semibold">
                                                {item.name}
                                            </span>
                                            <span className="mt-0.5 block truncate text-[11px] text-slate-gray">
                                                {item.categoryName ||
                                                    t("foodLog.uncategorized")}
                                                {!item.canDeplete
                                                    ? ` · ${t("foodLog.noRecipe")}`
                                                    : ""}
                                            </span>
                                        </span>
                                        {active ? (
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                                                <Check className="size-3.5" />
                                            </span>
                                        ) : null}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </section>

                <form
                    onSubmit={onSubmit}
                    className="space-y-3 rounded-2xl border border-hairline bg-card/40 p-4"
                >
                    <h2 className="text-[15px] font-semibold">
                        {t("foodLog.logTitle")}
                    </h2>
                    <div className="rounded-2xl border border-hairline bg-background p-3">
                        {selected ? (
                            <div className="flex items-center gap-3">
                                <ItemThumbnail
                                    src={foodImageSrc(selected)}
                                    name={selected.name}
                                    className="size-16"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-[14px] font-semibold">
                                        {selected.name}
                                    </p>
                                    <p className="truncate text-[12px] text-slate-gray">
                                        {selected.categoryName ||
                                            t("foodLog.uncategorized")}
                                    </p>
                                    {!selected.canDeplete ? (
                                        <p className="mt-1 text-[12px] text-rose-600">
                                            {t("foodLog.noRecipeHint")}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                        ) : (
                            <span className="text-[13px] text-slate-gray">
                                {t("foodLog.selectFoodFirst")}
                            </span>
                        )}
                        {tried && !menuItemId ? (
                            <p className="mt-1 text-[12px] text-rose-600">
                                {t("foodLog.errPickFood")}
                            </p>
                        ) : null}
                    </div>

                    <label className="block space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("fieldQuantity")}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                className="h-10 w-10 rounded-xl border border-hairline text-[16px]"
                                onClick={() =>
                                    setQuantity(q => Math.max(1, q - 1))
                                }
                            >
                                −
                            </button>
                            <input
                                type="number"
                                min={1}
                                max={50}
                                value={quantity}
                                onChange={e =>
                                    setQuantity(
                                        Math.min(
                                            50,
                                            Math.max(
                                                1,
                                                Number(e.target.value) || 1,
                                            ),
                                        ),
                                    )
                                }
                                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-center text-[13px] outline-none"
                            />
                            <button
                                type="button"
                                className="h-10 w-10 rounded-xl border border-hairline text-[16px]"
                                onClick={() =>
                                    setQuantity(q => Math.min(50, q + 1))
                                }
                            >
                                +
                            </button>
                        </div>
                    </label>

                    <label className="block space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("foodLog.worker")}
                            <span className="ml-1 font-normal">
                                ({t("foodLog.optional")})
                            </span>
                        </span>
                        <InventoryNiceSelect
                            value={workerId}
                            placeholder={t("foodLog.pickWorker")}
                            options={workers.map(worker => ({
                                value: worker.id,
                                label: worker.name,
                                hint: worker.jobTitle ?? undefined,
                            }))}
                            onChange={setWorkerId}
                        />
                        {workerId ? (
                            <button
                                type="button"
                                onClick={() => setWorkerId("")}
                                className="text-[11px] font-medium text-slate-gray underline-offset-2 hover:underline"
                            >
                                {t("foodLog.clearWorker")}
                            </button>
                        ) : (
                            <p className="text-[11px] text-slate-gray">
                                {t("foodLog.workerOptionalHint")}
                            </p>
                        )}
                    </label>

                    <div className="space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("fieldReason")}
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    ["STAFF_MEAL", "foodLog.reasonStaffMeal"],
                                    ["MISSING", "foodLog.reasonMissing"],
                                ] as const
                            ).map(([value, labelKey]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => setReason(value)}
                                    className={cn(
                                        "h-10 rounded-xl border px-2 text-[12px] font-medium transition",
                                        reason === value
                                            ? "border-brand bg-brand/10 text-foreground"
                                            : "border-hairline bg-background text-slate-gray",
                                    )}
                                >
                                    {t(labelKey)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <label className="block space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("foodLog.note")}
                            <span className="ml-1 font-normal">
                                ({t("foodLog.optional")})
                            </span>
                        </span>
                        <input
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            maxLength={255}
                            placeholder={t("foodLog.notePlaceholder")}
                            className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] outline-none"
                        />
                    </label>

                    <p className="text-[12px] text-slate-gray">
                        {t("foodLog.noPaymentHint")}
                    </p>
                    <PrimaryActionButton
                        loading={createState.isLoading}
                        disabled={!menuItemId}
                    >
                        {t("foodLog.submit")}
                    </PrimaryActionButton>
                </form>
            </div>

            <section className="rounded-2xl border border-hairline p-4">
                <h2 className="mb-3 text-[15px] font-semibold">
                    {t("foodLog.recent")}
                </h2>
                {logsQuery.isLoading ? (
                    <div className="flex justify-center py-8">
                        <RestorchSpinner />
                    </div>
                ) : logs.length === 0 ? (
                    <p className="py-6 text-center text-[13px] text-slate-gray">
                        {t("foodLog.empty")}
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                            <thead className="text-[11px] uppercase tracking-wide text-slate-gray">
                                <tr>
                                    <th className="pb-2 pr-3 font-medium">
                                        {t("foodLog.colFood")}
                                    </th>
                                    <th className="pb-2 pr-3 font-medium">
                                        {t("fieldQuantity")}
                                    </th>
                                    <th className="pb-2 pr-3 font-medium">
                                        {t("foodLog.worker")}
                                    </th>
                                    <th className="pb-2 pr-3 font-medium">
                                        {t("fieldReason")}
                                    </th>
                                    <th className="pb-2 pr-3 font-medium">
                                        {t("foodLog.colLoggedBy")}
                                    </th>
                                    <th className="pb-2 font-medium">
                                        {t("foodLog.colWhen")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map(log => (
                                    <tr
                                        key={log.id}
                                        className="border-t border-hairline"
                                    >
                                        <td className="py-2 pr-3">
                                            {log.menuItemName}
                                            {log.note ? (
                                                <span className="mt-0.5 block text-[11px] text-slate-gray">
                                                    {log.note}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="py-2 pr-3 tabular-nums">
                                            {log.quantity}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {log.workerName || "—"}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {log.reason === "MISSING"
                                                ? t("foodLog.reasonMissing")
                                                : t("foodLog.reasonStaffMeal")}
                                        </td>
                                        <td className="py-2 pr-3">
                                            {log.loggedByName || "—"}
                                        </td>
                                        <td className="py-2 whitespace-nowrap text-slate-gray">
                                            {formatWhen(log.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
