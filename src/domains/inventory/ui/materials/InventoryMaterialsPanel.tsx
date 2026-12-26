"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import {
    useDeleteInventoryMaterialMutation,
    useListInventoryMaterialsQuery,
    type InventoryMaterial,
} from "@/context/services/inventoryApi";
import { useAppAbility } from "@/domains/identity/domain/ability";
import { toast } from "@/lib/toast";
import { AdjustBalanceModal } from "./materials-panel/AdjustBalanceModal";
import { ArchiveMaterialDialog } from "./materials-panel/ArchiveMaterialDialog";
import { MaterialFormModal } from "./materials-panel/MaterialFormModal";
import { MaterialsTableSection } from "./materials-panel/MaterialsTableSection";

export function InventoryMaterialsPanel() {
    const t = useTranslations("inventory.materials");
    const { can } = useAppAbility();
    const canManageMaterials = can("manage", "InventoryMaterial");
    const branchId = useAppSelector(state => state.identity.session?.branchId);
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState("");
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingMaterial, setEditingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [adjustingMaterial, setAdjustingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [archivingMaterial, setArchivingMaterial] =
        useState<InventoryMaterial | null>(null);
    const [isArchiving, setIsArchiving] = useState(false);

    const [page, setPage] = useState(1);
    const queryArgs = useMemo(
        () => ({
            category: selectedCategory || undefined,
            q: searchQuery.trim() || undefined,
            page,
            limit: 25,
            branchId: branchId || undefined,
        }),
        [selectedCategory, searchQuery, branchId, page],
    );

    const { data, isLoading, isFetching, refetch } =
        useListInventoryMaterialsQuery(queryArgs, { skip: !branchId });
    const [deleteMaterial] = useDeleteInventoryMaterialMutation();

    async function confirmArchive() {
        if (!archivingMaterial) return;
        setIsArchiving(true);
        try {
            await deleteMaterial(archivingMaterial.id).unwrap();
            toast.success(t("archivedToast", { name: archivingMaterial.name }));
            setArchivingMaterial(null);
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                t("archiveFailedToast");
            toast.error(message);
        } finally {
            setIsArchiving(false);
        }
    }

    const materials = useMemo(() => data?.data ?? [], [data?.data]);

    const stats = data?.summary ?? {
        totalItems: 0,
        totalOnHand: 0,
        totalIssued: 0,
        totalLost: 0,
    };

    return (
        <div className="space-y-4">
            <MaterialsTableSection
                stats={stats}
                selectedCategory={selectedCategory}
                onChangeCategory={category => {
                    setPage(1);
                    setSelectedCategory(category);
                }}
                searchQuery={searchQuery}
                onChangeSearchQuery={query => {
                    setPage(1);
                    setSearchQuery(query);
                }}
                onRefresh={() => void refetch()}
                isFetching={isFetching}
                canManageMaterials={canManageMaterials}
                onOpenAdd={() => setIsAddOpen(true)}
                isLoading={isLoading}
                materials={materials}
                page={page}
                totalCount={data?.meta.total ?? 0}
                setPage={setPage}
                onAdjustStock={setAdjustingMaterial}
                onEditMaterial={setEditingMaterial}
                onArchiveMaterial={setArchivingMaterial}
            />

            {isAddOpen && (
                <MaterialFormModal
                    isOpen={isAddOpen}
                    onSaved={() => void refetch()}
                    onClose={() => setIsAddOpen(false)}
                />
            )}

            {editingMaterial && (
                <MaterialFormModal
                    isOpen={Boolean(editingMaterial)}
                    material={editingMaterial}
                    onSaved={() => void refetch()}
                    onClose={() => setEditingMaterial(null)}
                />
            )}

            {adjustingMaterial && (
                <AdjustBalanceModal
                    material={adjustingMaterial}
                    onClose={() => setAdjustingMaterial(null)}
                />
            )}

            {archivingMaterial ? (
                <ArchiveMaterialDialog
                    material={archivingMaterial}
                    isArchiving={isArchiving}
                    onCancel={() => setArchivingMaterial(null)}
                    onConfirm={() => void confirmArchive()}
                />
            ) : null}
        </div>
    );
}

export default InventoryMaterialsPanel;
