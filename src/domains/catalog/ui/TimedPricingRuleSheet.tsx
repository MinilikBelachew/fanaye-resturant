"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useAdminMenuItemsQuery,
    useAdminMenuMetaQuery,
    useCreateMenuPriceRuleMutation,
    useUpdateMenuPriceRuleMutation,
} from "@/context/services/menuApi";
import type { CreateMenuPriceRuleBody } from "@/domains/catalog/domain/menuApi";
import {
    isMenuPriceAdjustmentKind,
    isMenuPriceScopeKind,
    type IsoWeekday,
    MENU_PRICE_ADJUSTMENT_KINDS,
    MENU_PRICE_SCHEDULE_KINDS,
    MENU_PRICE_SCOPE_KINDS,
    menuPriceRuleToForm,
    type MenuPriceRule,
} from "@/domains/catalog/domain/timedPricing";
import DualCalendarDateField from "@/components/custom/molecules/DualCalendarDateField";
import TwelveHourTimePicker from "@/components/custom/molecules/TwelveHourTimePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatToYmd, parseYmdToLocalDate } from "@/lib/ethiopian-calendar";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function pad2(n: number) {
    return String(n).padStart(2, "0");
}

function isoToYmd(iso?: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return formatToYmd(d);
}

function isoToHm(iso?: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function mergeDateAndTime(
    ymd: string | null | undefined,
    hm: string | null | undefined,
    fallbackHm: string,
): string | undefined {
    if (!ymd) return undefined;
    const match = /^(\d{1,2}):(\d{2})/.exec((hm || fallbackHm).trim());
    const hours = match ? Number(match[1]) : 0;
    const minutes = match ? Number(match[2]) : 0;
    const d = parseYmdToLocalDate(ymd);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
}

const DAY_OPTIONS: ReadonlyArray<{ value: IsoWeekday; label: string }> = [
    { value: 1, label: "Mon" },
    { value: 2, label: "Tue" },
    { value: 3, label: "Wed" },
    { value: 4, label: "Thu" },
    { value: 5, label: "Fri" },
    { value: 6, label: "Sat" },
    { value: 7, label: "Sun" },
];

const EMPTY_FORM: CreateMenuPriceRuleBody = {
    name: "",
    scheduleKind: "RECURRING",
    daysOfWeek: [1, 2, 3, 4, 5],
    startLocalTime: "16:00",
    endLocalTime: "18:00",
    adjustmentKind: "PERCENT_OFF",
    adjustmentValue: 20,
    scopeKind: "ALL_ITEMS",
    priority: 0,
    status: "ACTIVE",
};

const ADJUSTMENT_LABEL_KEY: Record<
    CreateMenuPriceRuleBody["adjustmentKind"],
    | "adjPercentOff"
    | "adjPercentOn"
    | "adjAmountOff"
    | "adjAmountOn"
    | "adjFixed"
> = {
    PERCENT_OFF: "adjPercentOff",
    PERCENT_ON: "adjPercentOn",
    AMOUNT_OFF: "adjAmountOff",
    AMOUNT_ON: "adjAmountOn",
    FIXED_PRICE: "adjFixed",
};

export default function TimedPricingRuleSheet({
    open,
    rule,
    onClose,
}: {
    open: boolean;
    rule?: MenuPriceRule | null;
    onClose: () => void;
}) {
    const t = useTranslations("managerTimedPricing");
    const { data: meta } = useAdminMenuMetaQuery(undefined, { skip: !open });
    const { data: itemsRes } = useAdminMenuItemsQuery(undefined, {
        skip: !open,
    });
    const [createRule, { isLoading: creating }] =
        useCreateMenuPriceRuleMutation();
    const [updateRule, { isLoading: updating }] =
        useUpdateMenuPriceRuleMutation();

    const [form, setForm] = useState<CreateMenuPriceRuleBody>(EMPTY_FORM);
    const [prices, setPrices] = useState<Record<string, string>>({});
    const perItem =
        form.scopeKind === "ITEMS" && form.adjustmentKind === "FIXED_PRICE";
    const categories = meta?.data.categories ?? [];
    const items = itemsRes?.data ?? [];
    const saving = creating || updating;
    const editing = Boolean(rule?.id);

    useEffect(() => {
        if (!open) return;
        setForm(rule ? menuPriceRuleToForm(rule) : EMPTY_FORM);
        setPrices(
            Object.fromEntries(
                rule?.adjustmentKind === "FIXED_PRICE"
                    ? rule.targets.flatMap(target =>
                          target.menuItemId
                              ? [
                                    [
                                        target.menuItemId,
                                        target.fixedPrice ??
                                            rule.adjustmentValue,
                                    ],
                                ]
                              : [],
                      )
                    : [],
            ),
        );
    }, [open, rule]);

    function toggleDay(day: IsoWeekday) {
        const current = form.daysOfWeek ?? [];
        setForm(s => ({
            ...s,
            daysOfWeek: current.includes(day)
                ? current.filter(d => d !== day)
                : ([...current, day] as IsoWeekday[]).sort((a, b) => a - b),
        }));
    }

    function toastPriceRuleError(err: unknown) {
        const errors =
            err && typeof err === "object"
                ? (
                      err as {
                          data?: { errors?: Record<string, string> };
                      }
                  ).data?.errors
                : undefined;
        if (errors?.endsAt === "must_be_after_startsAt") {
            toast.error(t("endAfterStart"));
            return;
        }
        if (errors?.startsAt === "required" || errors?.endsAt === "required") {
            toast.error(t("startsEndsRequired"));
            return;
        }
        if (errors?.daysOfWeek === "required") {
            toast.error(t("daysRequired"));
            return;
        }
        if (
            errors?.startLocalTime === "required" ||
            errors?.endLocalTime === "required"
        ) {
            toast.error(t("localTimesRequired"));
            return;
        }
        if (errors?.adjustmentValue === "max_100") {
            toast.error(t("percentMax"));
            return;
        }
        toast.fromUnknown(err, t("toastError"));
    }

    async function onSave() {
        if (!form.name.trim()) {
            toast.error(t("nameRequired"));
            return;
        }
        if (form.scheduleKind === "ONE_OFF") {
            if (!form.startsAt || !form.endsAt) {
                toast.error(t("startsEndsRequired"));
                return;
            }
            if (
                new Date(form.startsAt).getTime() >=
                new Date(form.endsAt).getTime()
            ) {
                toast.error(t("endAfterStart"));
                return;
            }
        }
        if (form.scheduleKind === "RECURRING") {
            if (!form.daysOfWeek?.length) {
                toast.error(t("daysRequired"));
                return;
            }
            if (!form.startLocalTime || !form.endLocalTime) {
                toast.error(t("localTimesRequired"));
                return;
            }
        }
        const body = { ...form };
        if (perItem) {
            const ids = form.menuItemIds ?? [];
            if (
                !ids.length ||
                ids.some(
                    id =>
                        !/^\d+(?:\.\d{1,2})?$/.test(prices[id] ?? "") ||
                        Number(prices[id]) > Number.MAX_SAFE_INTEGER / 100,
                )
            ) {
                toast.error(t("invalidItemPrice"));
                return;
            }
            body.itemPrices = Object.fromEntries(
                ids.map(id => [id, Number(prices[id])]),
            );
            body.adjustmentValue = body.itemPrices[ids[0]];
        }
        try {
            if (rule?.id) {
                await updateRule({ id: rule.id, body }).unwrap();
                toast.success(t("toastUpdated"));
            } else {
                await createRule(body).unwrap();
                toast.success(t("toastCreated"));
            }
            onClose();
        } catch (err) {
            toastPriceRuleError(err);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
            <div className="absolute inset-0" onClick={onClose} aria-hidden />
            <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-hairline bg-card shadow-xl animate-in slide-in-from-right duration-200">
                <div className="border-b border-hairline px-5 py-4 sm:px-6">
                    <h2 className="text-[18px] font-semibold">
                        {editing ? t("editTitle") : t("createTitle")}
                    </h2>
                    <p className="mt-1 text-[13px] text-slate-gray">
                        {t("createHint")}
                    </p>
                </div>
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
                    <div>
                        <Label>{t("fieldName")}</Label>
                        <Input
                            className="mt-1.5"
                            value={form.name}
                            onChange={e =>
                                setForm(s => ({
                                    ...s,
                                    name: e.target.value,
                                }))
                            }
                        />
                    </div>

                    <div>
                        <Label>{t("fieldSchedule")}</Label>
                        <div className="mt-1.5 flex gap-2">
                            {MENU_PRICE_SCHEDULE_KINDS.map(kind => (
                                <button
                                    key={kind}
                                    type="button"
                                    className={cn(
                                        "flex-1 rounded-lg border px-3 py-2 text-[13px]",
                                        form.scheduleKind === kind
                                            ? "border-foreground bg-secondary"
                                            : "border-hairline",
                                    )}
                                    onClick={() =>
                                        setForm(s => ({
                                            ...s,
                                            scheduleKind: kind,
                                        }))
                                    }
                                >
                                    {kind === "RECURRING"
                                        ? t("recurring")
                                        : t("oneOff")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {form.scheduleKind === "RECURRING" ? (
                        <>
                            <div>
                                <Label>{t("fieldDays")}</Label>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {DAY_OPTIONS.map(day => (
                                        <button
                                            key={day.value}
                                            type="button"
                                            className={cn(
                                                "rounded-md border px-2.5 py-1 text-[12px]",
                                                form.daysOfWeek?.includes(
                                                    day.value,
                                                )
                                                    ? "border-foreground bg-secondary"
                                                    : "border-hairline",
                                            )}
                                            onClick={() => toggleDay(day.value)}
                                        >
                                            {day.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>{t("fieldStart")}</Label>
                                    <TwelveHourTimePicker
                                        className="mt-1.5"
                                        value={form.startLocalTime ?? "16:00"}
                                        onChange={hm =>
                                            setForm(s => ({
                                                ...s,
                                                startLocalTime: hm ?? "16:00",
                                            }))
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>{t("fieldEnd")}</Label>
                                    <TwelveHourTimePicker
                                        className="mt-1.5"
                                        value={form.endLocalTime ?? "18:00"}
                                        onChange={hm =>
                                            setForm(s => ({
                                                ...s,
                                                endLocalTime: hm ?? "18:00",
                                            }))
                                        }
                                    />
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <Label>{t("fieldStartDate")}</Label>
                                <DualCalendarDateField
                                    className="mt-1.5"
                                    value={isoToYmd(form.startsAt)}
                                    onChange={ymd =>
                                        setForm(s => ({
                                            ...s,
                                            startsAt: mergeDateAndTime(
                                                ymd,
                                                isoToHm(s.startsAt) ?? "16:00",
                                                "16:00",
                                            ),
                                        }))
                                    }
                                />
                            </div>
                            <div>
                                <Label>{t("fieldStartTime")}</Label>
                                <TwelveHourTimePicker
                                    className="mt-1.5"
                                    value={isoToHm(form.startsAt) ?? "16:00"}
                                    onChange={hm =>
                                        setForm(s => ({
                                            ...s,
                                            startsAt: mergeDateAndTime(
                                                isoToYmd(s.startsAt) ??
                                                    formatToYmd(new Date()),
                                                hm,
                                                "16:00",
                                            ),
                                        }))
                                    }
                                />
                            </div>
                            <div>
                                <Label>{t("fieldEndDate")}</Label>
                                <DualCalendarDateField
                                    className="mt-1.5"
                                    value={isoToYmd(form.endsAt)}
                                    onChange={ymd =>
                                        setForm(s => ({
                                            ...s,
                                            endsAt: mergeDateAndTime(
                                                ymd,
                                                isoToHm(s.endsAt) ?? "18:00",
                                                "18:00",
                                            ),
                                        }))
                                    }
                                />
                            </div>
                            <div>
                                <Label>{t("fieldEndTime")}</Label>
                                <TwelveHourTimePicker
                                    className="mt-1.5"
                                    value={isoToHm(form.endsAt) ?? "18:00"}
                                    onChange={hm =>
                                        setForm(s => ({
                                            ...s,
                                            endsAt: mergeDateAndTime(
                                                isoToYmd(s.endsAt) ??
                                                    formatToYmd(new Date()),
                                                hm,
                                                "18:00",
                                            ),
                                        }))
                                    }
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <Label>{t("fieldAdjustment")}</Label>
                        <select
                            className="mt-1.5 h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                            value={form.adjustmentKind}
                            onChange={e => {
                                const value = e.target.value;
                                if (!isMenuPriceAdjustmentKind(value)) return;
                                setForm(s => ({
                                    ...s,
                                    adjustmentKind: value,
                                }));
                            }}
                        >
                            {MENU_PRICE_ADJUSTMENT_KINDS.map(kind => (
                                <option key={kind} value={kind}>
                                    {t(ADJUSTMENT_LABEL_KEY[kind])}
                                </option>
                            ))}
                        </select>
                        {!perItem && (
                            <Input
                                type="number"
                                min={0}
                                step="0.01"
                                className="mt-2"
                                value={form.adjustmentValue}
                                onChange={e =>
                                    setForm(s => ({
                                        ...s,
                                        adjustmentValue: Number(e.target.value),
                                    }))
                                }
                            />
                        )}
                    </div>

                    <div>
                        <Label>{t("fieldScope")}</Label>
                        <select
                            className="mt-1.5 h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                            value={form.scopeKind}
                            onChange={e => {
                                const value = e.target.value;
                                if (!isMenuPriceScopeKind(value)) return;
                                setForm(s => ({
                                    ...s,
                                    scopeKind: value,
                                    menuItemIds: [],
                                    menuCategoryIds: [],
                                }));
                            }}
                        >
                            {MENU_PRICE_SCOPE_KINDS.map(kind => (
                                <option key={kind} value={kind}>
                                    {kind === "ALL_ITEMS"
                                        ? t("scopeAll")
                                        : kind === "CATEGORIES"
                                          ? t("scopeCategoriesPick")
                                          : t("scopeItemsPick")}
                                </option>
                            ))}
                        </select>
                    </div>

                    {form.scopeKind === "CATEGORIES" ? (
                        <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-hairline p-2">
                            {categories.map(cat => {
                                const checked =
                                    form.menuCategoryIds?.includes(cat.id) ??
                                    false;
                                return (
                                    <label
                                        key={cat.id}
                                        className="flex items-center gap-2 text-[13px]"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                                setForm(s => {
                                                    const cur =
                                                        s.menuCategoryIds ?? [];
                                                    return {
                                                        ...s,
                                                        menuCategoryIds: checked
                                                            ? cur.filter(
                                                                  id =>
                                                                      id !==
                                                                      cat.id,
                                                              )
                                                            : [...cur, cat.id],
                                                    };
                                                })
                                            }
                                        />
                                        {cat.name}
                                    </label>
                                );
                            })}
                        </div>
                    ) : null}

                    {form.scopeKind === "ITEMS" ? (
                        <div className="max-h-80 overflow-y-auto rounded-lg border border-hairline">
                            {perItem && (
                                <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_24%_30%] items-center gap-2 bg-card p-2 text-xs font-semibold">
                                    <span>{t("priceItem")}</span>
                                    <span className="text-right">
                                        {t("normalPrice")}
                                    </span>
                                    <span className="text-right">
                                        {t("timedPrice")}
                                    </span>
                                </div>
                            )}
                            {items.map(item => {
                                const checked =
                                    form.menuItemIds?.includes(item.id) ??
                                    false;
                                return (
                                    <div
                                        key={item.id}
                                        className={
                                            perItem
                                                ? "grid grid-cols-[minmax(0,1fr)_24%_30%] items-center gap-2 border-t border-hairline p-2 text-[13px]"
                                                : "p-2 text-[13px]"
                                        }
                                    >
                                        <label className="flex min-w-0 items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() =>
                                                    setForm(s => {
                                                        const cur =
                                                            s.menuItemIds ?? [];
                                                        return {
                                                            ...s,
                                                            menuItemIds: checked
                                                                ? cur.filter(
                                                                      id =>
                                                                          id !==
                                                                          item.id,
                                                                  )
                                                                : [
                                                                      ...cur,
                                                                      item.id,
                                                                  ],
                                                        };
                                                    })
                                                }
                                            />
                                            <span className="min-w-0 break-words">
                                                {item.name}
                                            </span>
                                        </label>
                                        {perItem && (
                                            <>
                                                <span className="text-right tabular-nums">
                                                    {item.price}{" "}
                                                    <small>
                                                        {item.currencyCode}
                                                    </small>
                                                </span>
                                                <Input
                                                    type="number"
                                                    inputMode="decimal"
                                                    min={0}
                                                    step="0.01"
                                                    disabled={!checked}
                                                    required={checked}
                                                    aria-label={
                                                        item.name +
                                                        " " +
                                                        t("timedPrice")
                                                    }
                                                    className="min-w-0 text-right tabular-nums"
                                                    value={
                                                        checked
                                                            ? (prices[
                                                                  item.id
                                                              ] ?? "")
                                                            : ""
                                                    }
                                                    onChange={e => {
                                                        const value =
                                                            e.target.value;
                                                        setPrices(prev => ({
                                                            ...prev,
                                                            [item.id]: value,
                                                        }));
                                                    }}
                                                />
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : null}
                </div>
                <div className="flex gap-2 border-t border-hairline px-5 py-4 sm:px-6">
                    <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={onClose}
                    >
                        {t("cancel")}
                    </Button>
                    <Button
                        type="button"
                        className="flex-1"
                        disabled={saving}
                        onClick={() => void onSave()}
                    >
                        {t("save")}
                    </Button>
                </div>
            </aside>
        </div>
    );
}
