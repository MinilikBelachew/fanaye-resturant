"use client";

import { useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import {
    AlertTriangle,
    Globe,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Search,
    Store,
    Trash2,
    User,
    X,
} from "lucide-react";
import {
    useCreateVendorMutation,
    useDeleteVendorMutation,
    useListVendorsQuery,
    useUpdateVendorMutation,
    useGetInventoryNetworkStatusQuery,
    useListInventoryLocationsQuery,
    type InventoryVendor,
} from "@/context/services/inventoryApi";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useAppSelector } from "@/context/hooks";
import { InventoryNiceSelect } from "@/domains/inventory/ui/board/InventoryFormControls";
import { toast } from "@/lib/toast";

export function InventoryVendorsPanel() {
    const t = useTranslations("inventory.vendors");
    const vendorTypes = useMemo(
        () => [
            { value: "FARM", label: t("types.FARM") },
            { value: "SUPPLIER", label: t("types.SUPPLIER") },
            { value: "MARKET", label: t("types.MARKET") },
            {
                value: "CENTRAL_WAREHOUSE",
                label: t("types.CENTRAL_WAREHOUSE"),
            },
        ],
        [t],
    );

    const staff = useAppSelector(selectCurrentStaff);
    const { data: networkRes } = useGetInventoryNetworkStatusQuery();
    const network = networkRes?.data;
    const canOperateCentral =
        network?.canOperateCentral ??
        (staff?.role === "owner" || staff?.role === "store_manager");

    const { data: locationsRes } = useListInventoryLocationsQuery();
    const locations = locationsRes?.data ?? [];
    const branchStores = locations.filter(l => l.type === "BRANCH_STORE");
    const myBranchStore = !canOperateCentral ? (branchStores[0] ?? null) : null;
    const defaultBranchId = myBranchStore?.branchId ?? "";

    const { data: branchesRes } = useListBranchesQuery();
    const branches = useMemo(
        () => branchesRes?.data ?? [],
        [branchesRes?.data],
    );

    const [page, setPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState("ALL");
    const [scopeFilter, setScopeFilter] = useState("ALL");
    const { data: vendorsRes, isLoading } = useListVendorsQuery({
        page,
        limit: 25,
        q: searchQuery.trim() || undefined,
        type: typeFilter === "ALL" ? undefined : typeFilter,
        scope: scopeFilter.startsWith("BRANCH:") ? "BRANCH_ONLY" : scopeFilter,
        branchId: scopeFilter.startsWith("BRANCH:")
            ? scopeFilter.slice(7)
            : undefined,
    });
    const vendors = useMemo(() => vendorsRes?.data ?? [], [vendorsRes?.data]);
    const vendorMeta = vendorsRes?.meta;

    const [createVendor, { isLoading: isCreating }] = useCreateVendorMutation();
    const [updateVendor, { isLoading: isUpdating }] = useUpdateVendorMutation();
    const [deleteVendor, { isLoading: isDeleting }] = useDeleteVendorMutation();

    const [isSideSheetOpen, setIsSideSheetOpen] = useState(false);
    const [editingVendor, setEditingVendor] = useState<InventoryVendor | null>(
        null,
    );
    const [deletingVendor, setDeletingVendor] =
        useState<InventoryVendor | null>(null);

    const [formData, setFormData] = useState({
        type: "FARM",
        name: "",
        contactPerson: "",
        phone: "",
        address: "",
        branchId: "",
    });

    const scopeOptions = useMemo(() => {
        const opts = [
            {
                value: "ALL",
                label: t("scopeAllOption"),
            },
            {
                value: "CENTRAL",
                label: t("scopeCentralOnlyOption"),
            },
        ];
        branches.forEach(b => {
            opts.push({
                value: `BRANCH:${b.id}`,
                label: `📍 ${b.name}${b.displayCode ? ` (${b.displayCode})` : ""}`,
            });
        });
        return opts;
    }, [branches, t]);

    const filteredVendors = vendors;
    const companyWideCount = vendorMeta?.central ?? 0;
    const branchSpecificCount = (vendorMeta?.total ?? 0) - companyWideCount;

    function openCreate() {
        setEditingVendor(null);
        setFormData({
            type: "FARM",
            name: "",
            contactPerson: "",
            phone: "",
            address: "",
            branchId: defaultBranchId,
        });
        setIsSideSheetOpen(true);
    }

    function openEdit(vendor: InventoryVendor) {
        setEditingVendor(vendor);
        setFormData({
            type: vendor.type,
            name: vendor.name,
            contactPerson: vendor.contactPerson ?? "",
            phone: vendor.phone ?? "",
            address: vendor.address ?? "",
            branchId: vendor.branchId ?? "",
        });
        setIsSideSheetOpen(true);
    }

    function closeSideSheet() {
        setIsSideSheetOpen(false);
        setEditingVendor(null);
    }

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        const trimmedName = formData.name.trim();
        if (!trimmedName) {
            toast.error(t("nameRequired"));
            return;
        }

        try {
            const branchIdPayload = formData.branchId
                ? formData.branchId
                : null;
            if (editingVendor) {
                await updateVendor({
                    id: editingVendor.id,
                    body: {
                        type: formData.type,
                        name: trimmedName,
                        contactPerson:
                            formData.contactPerson.trim() || undefined,
                        phone: formData.phone.trim() || undefined,
                        address: formData.address.trim() || undefined,
                        branchId: branchIdPayload,
                    },
                }).unwrap();
                toast.success(t("toastUpdated", { name: trimmedName }));
            } else {
                await createVendor({
                    type: formData.type,
                    name: trimmedName,
                    contactPerson: formData.contactPerson.trim() || undefined,
                    phone: formData.phone.trim() || undefined,
                    address: formData.address.trim() || undefined,
                    branchId: branchIdPayload,
                }).unwrap();
                toast.success(t("toastCreated", { name: trimmedName }));
            }
            closeSideSheet();
        } catch (err) {
            toast.fromUnknown(err, t("toastSaveFailed"));
        }
    }

    async function confirmDelete() {
        if (!deletingVendor) return;
        try {
            await deleteVendor(deletingVendor.id).unwrap();
            toast.success(t("toastDeleted", { name: deletingVendor.name }));
            setDeletingVendor(null);
        } catch (err) {
            toast.fromUnknown(err, t("toastDeleteFailed"));
        }
    }

    return (
        <div className="space-y-4">
            {/* Scope summary — flat, light weight */}
            <div className="grid grid-cols-1 gap-4 border-t border-hairline pt-4 sm:grid-cols-3">
                <div>
                    <p className="text-[13px] text-slate-gray">
                        {t("totalSuppliers")}
                    </p>
                    <p className="mt-1 text-[24px] font-medium tabular-nums tracking-tight text-foreground">
                        {vendorMeta?.total ?? 0}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {t("allRegistered")}
                    </p>
                </div>
                <div>
                    <p className="text-[13px] text-slate-gray">
                        {t("companyWideTitle")}
                    </p>
                    <p className="mt-1 text-[24px] font-medium tabular-nums tracking-tight text-foreground">
                        {companyWideCount}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {t("availableAllLocations")}
                    </p>
                </div>
                <div>
                    <p className="text-[13px] text-slate-gray">
                        {t("branchSpecificTitle")}
                    </p>
                    <p className="mt-1 text-[24px] font-medium tabular-nums tracking-tight text-foreground">
                        {branchSpecificCount}
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-gray">
                        {t("scopedSpecificBranches")}
                    </p>
                </div>
            </div>

            {/* Top Action Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => {
                                setSearchQuery(e.target.value);
                                setPage(1);
                            }}
                            placeholder={t("searchPlaceholder")}
                            className="h-10 w-full rounded-md border border-hairline bg-background pl-9 pr-3 text-[13px] text-foreground placeholder:text-slate-gray shadow-none focus:outline-none focus:ring-1 focus:ring-amber-500/40"
                        />
                    </div>

                    <div className="w-56 min-w-[180px]">
                        <InventoryNiceSelect
                            value={scopeFilter}
                            placeholder={t("filterByScope")}
                            onChange={value => {
                                setScopeFilter(value);
                                setPage(1);
                            }}
                            options={scopeOptions}
                        />
                    </div>

                    <div className="w-48 min-w-[160px]">
                        <InventoryNiceSelect
                            value={typeFilter}
                            placeholder={t("allVendorTypes")}
                            onChange={value => {
                                setTypeFilter(value);
                                setPage(1);
                            }}
                            options={[
                                {
                                    value: "ALL",
                                    label: t("allTypes"),
                                },
                                ...vendorTypes,
                            ]}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-medium text-white shadow-none transition-colors hover:opacity-90"
                >
                    <Plus className="size-4" />
                    <span>{t("addVendor")}</span>
                </button>
            </div>

            {/* Table — flat */}
            <div className="border-t border-hairline">
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[14px]">
                        <thead>
                            <tr className="border-b border-hairline text-[12px] font-medium uppercase tracking-wide text-slate-gray">
                                <th className="px-2 py-3">{t("colVendor")}</th>
                                <th className="px-2 py-3">{t("colScope")}</th>
                                <th className="px-2 py-3">{t("colType")}</th>
                                <th className="px-2 py-3">{t("colContact")}</th>
                                <th className="px-2 py-3">{t("colPhone")}</th>
                                <th className="px-2 py-3">{t("colAddress")}</th>
                                <th className="px-2 py-3 text-right">
                                    {t("colActions")}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="py-12 text-center text-slate-gray"
                                    >
                                        <RestorchSpinner className="mx-auto size-6 text-emerald-600 mb-2" />
                                        <span>{t("loading")}</span>
                                    </td>
                                </tr>
                            ) : filteredVendors.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="py-12 text-center text-slate-gray"
                                    >
                                        <Store className="mx-auto size-10 stroke-[1.2] opacity-30 text-emerald-600 mb-2" />
                                        <p className="text-[14px] font-medium text-foreground">
                                            {t("emptyTitle")}
                                        </p>
                                        <p className="text-[12px] text-slate-gray mt-0.5">
                                            {t("emptyDesc")}
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                filteredVendors.map(vendor => (
                                    <tr
                                        key={vendor.id}
                                        className="hover:bg-secondary/40 transition-colors"
                                    >
                                        <td className="px-2 py-3.5">
                                            <span className="font-medium text-foreground">
                                                {vendor.name}
                                            </span>
                                        </td>
                                        <td className="px-2 py-3.5 text-slate-gray">
                                            {vendor.branchId &&
                                            vendor.branch ? (
                                                <span className="inline-flex items-center gap-1 text-[12px]">
                                                    <MapPin className="size-3 text-slate-gray" />
                                                    <span>
                                                        {vendor.branch.name}
                                                        {vendor.branch
                                                            .displayCode
                                                            ? ` (${vendor.branch.displayCode})`
                                                            : ""}
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-[12px]">
                                                    <Globe className="size-3 text-slate-gray" />
                                                    <span>
                                                        {t("companyWideBadge")}
                                                    </span>
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-2 py-3.5 text-[12px] text-slate-gray">
                                            {vendorTypes.find(
                                                vt => vt.value === vendor.type,
                                            )?.label ?? vendor.type}
                                        </td>
                                        <td className="px-2 py-3.5 text-slate-gray">
                                            {vendor.contactPerson ? (
                                                <div className="flex items-center gap-1.5">
                                                    <User className="size-3.5 opacity-60" />
                                                    <span>
                                                        {vendor.contactPerson}
                                                    </span>
                                                </div>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td className="px-2 py-3.5 text-slate-gray">
                                            {vendor.phone ? (
                                                <a
                                                    href={`tel:${vendor.phone}`}
                                                    className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline"
                                                >
                                                    <Phone className="size-3.5" />
                                                    <span>{vendor.phone}</span>
                                                </a>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td className="max-w-xs truncate px-2 py-3.5 text-slate-gray">
                                            {vendor.address ? (
                                                <div className="flex items-center gap-1.5">
                                                    <MapPin className="size-3.5 shrink-0 opacity-60" />
                                                    <span className="truncate">
                                                        {vendor.address}
                                                    </span>
                                                </div>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td className="px-2 py-3.5 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openEdit(vendor)
                                                    }
                                                    className="p-1.5 rounded-lg text-slate-gray hover:text-foreground hover:bg-secondary transition-colors"
                                                    title={t("editTooltip")}
                                                >
                                                    <Pencil className="size-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDeletingVendor(
                                                            vendor,
                                                        )
                                                    }
                                                    className="p-1.5 rounded-lg text-slate-gray hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                                    title={t("deleteTooltip")}
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {(vendorMeta?.totalPages ?? 1) > 1 ? (
                    <div className="flex items-center justify-between border-t border-hairline px-4 py-3 text-[12px] text-slate-gray">
                        <span>
                            {t("pageOf", {
                                page: vendorMeta?.page ?? page,
                                totalPages: vendorMeta?.totalPages ?? 1,
                            })}
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("prev")}
                            </button>
                            <button
                                type="button"
                                disabled={page >= (vendorMeta?.totalPages ?? 1)}
                                onClick={() =>
                                    setPage(p =>
                                        Math.min(
                                            vendorMeta?.totalPages ?? 1,
                                            p + 1,
                                        ),
                                    )
                                }
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("next")}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Slide-Over Side Sheet for Add / Edit */}
            {isSideSheetOpen && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div className="flex-1" onClick={closeSideSheet} />
                    <aside className="relative flex h-full w-full max-w-md flex-col bg-card border-l border-hairline shadow-2xl animate-in slide-in-from-right duration-300">
                        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                    <Store className="size-4.5" />
                                </div>
                                <h3 className="text-[16px] font-bold text-foreground">
                                    {editingVendor
                                        ? t("editHeader")
                                        : t("addHeader")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeSideSheet}
                                className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSave}
                            className="flex-1 overflow-y-auto p-6 space-y-4"
                        >
                            {/* Scope / Branch Selection */}
                            <div className="space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground flex items-center justify-between">
                                    <span>{t("scopeBranchLabel")}</span>
                                    <span className="text-[11px] font-normal text-slate-gray">
                                        {formData.branchId
                                            ? t("scopeBranchSpecificBadge")
                                            : t("scopeCompanyWideBadge")}
                                    </span>
                                </span>
                                <InventoryNiceSelect
                                    value={formData.branchId || "CENTRAL"}
                                    placeholder={t("selectScope")}
                                    onChange={v =>
                                        setFormData(s => ({
                                            ...s,
                                            branchId: v === "CENTRAL" ? "" : v,
                                        }))
                                    }
                                    options={[
                                        {
                                            value: "CENTRAL",
                                            label: t("centralAllBranchesLabel"),
                                            hint: t("centralAllBranchesHint"),
                                        },
                                        ...branches.map(b => ({
                                            value: b.id,
                                            label: `📍 ${b.name}${b.displayCode ? ` (${b.displayCode})` : ""}`,
                                            hint: t("localBranchHint"),
                                        })),
                                    ]}
                                />
                                <p className="text-[11px] text-slate-gray leading-relaxed">
                                    {formData.branchId
                                        ? t("branchScopeHelp")
                                        : t("centralScopeHelp")}
                                </p>
                            </div>

                            <div className="space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("vendorCategoryLabel")}
                                </span>
                                <InventoryNiceSelect
                                    value={formData.type}
                                    placeholder={t("selectVendorType")}
                                    onChange={v =>
                                        setFormData(s => ({ ...s, type: v }))
                                    }
                                    options={vendorTypes}
                                />
                            </div>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("vendorNameLabel")}{" "}
                                    <span className="text-rose-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            name: e.target.value,
                                        }))
                                    }
                                    placeholder={t("vendorNamePlaceholder")}
                                    required
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("contactPersonLabel")}
                                </span>
                                <input
                                    type="text"
                                    value={formData.contactPerson}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            contactPerson: e.target.value,
                                        }))
                                    }
                                    placeholder={t("contactPersonPlaceholder")}
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("phoneLabel")}
                                </span>
                                <input
                                    type="text"
                                    value={formData.phone}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            phone: e.target.value,
                                        }))
                                    }
                                    placeholder="e.g. +251 91 123 4567"
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("addressLabel")}
                                </span>
                                <textarea
                                    rows={3}
                                    value={formData.address}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            address: e.target.value,
                                        }))
                                    }
                                    placeholder={t("addressPlaceholder")}
                                    className="w-full rounded-xl border border-hairline bg-background p-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                            </label>

                            <div className="pt-4 flex justify-end gap-2 border-t border-hairline">
                                <button
                                    type="button"
                                    onClick={closeSideSheet}
                                    className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                                >
                                    {t("cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreating || isUpdating}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 text-[13px] font-semibold shadow-xs disabled:opacity-60 transition-colors"
                                >
                                    {(isCreating || isUpdating) && (
                                        <RestorchSpinner className="size-4 " />
                                    )}
                                    <span>
                                        {editingVendor
                                            ? t("updateVendor")
                                            : t("saveVendor")}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingVendor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md rounded-2xl border border-hairline bg-card p-6 shadow-2xl space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 shrink-0">
                                <AlertTriangle className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-[16px] font-bold text-foreground">
                                    {t("deleteTitle")}
                                </h3>
                                <p className="text-[12px] text-slate-gray mt-0.5">
                                    {t("deleteConfirmMsg", {
                                        name: deletingVendor.name,
                                    })}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setDeletingVendor(null)}
                                className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                            >
                                {t("keepCancel")}
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={confirmDelete}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 text-[13px] font-semibold shadow-xs disabled:opacity-60 transition-colors"
                            >
                                {isDeleting && (
                                    <RestorchSpinner className="size-4 " />
                                )}
                                <span>{t("deleteConfirmBtn")}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
