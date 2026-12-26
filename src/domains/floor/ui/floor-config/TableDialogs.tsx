import { Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { type FloorConfigState } from "./useFloorConfig";

export default function TableDialogs({ floor }: { floor: FloorConfigState }) {
    const {
        t,
        tCommon,
        bulkDeleting,
        locations,
        editingTable,
        setEditingTable,
        confirmTableId,
        bulkDeleteOpen,
        setBulkDeleteOpen,
        editForm,
        selectedTables,
        onConfirmBulkDelete,
        onSaveEdit,
        onDeleteTable,
        saving,
    } = floor;
    return (
        <>
            {bulkDeleteOpen ? (
                <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center">
                    <button
                        type="button"
                        aria-label={tCommon("cancel")}
                        className="absolute inset-0 cursor-default"
                        onClick={() => setBulkDeleteOpen(false)}
                    />
                    <div className="relative w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-2xl">
                        <h3 className="text-[16px] font-semibold text-foreground">
                            {t("bulkDeleteTitle")}
                        </h3>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            {t("bulkDeleteDesc", {
                                count: selectedTables.length,
                            })}
                        </p>
                        <div className="mt-3 max-h-40 overflow-y-auto rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                            <p className="text-[12px] font-medium text-foreground">
                                {selectedTables
                                    .map(
                                        tb =>
                                            `#${tb.displayNumber || tb.displayName}`,
                                    )
                                    .join(", ")}
                            </p>
                        </div>
                        <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
                            {t("bulkDeleteWarn")}
                        </p>
                        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setBulkDeleteOpen(false)}
                                disabled={bulkDeleting}
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={bulkDeleting}
                                onClick={() => void onConfirmBulkDelete()}
                            >
                                <Trash2 className="size-4" />
                                {bulkDeleting
                                    ? t("bulkDeleting")
                                    : t("confirmBulkDelete", {
                                          count: selectedTables.length,
                                      })}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}

            {editingTable ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
                    <div
                        className="flex-1"
                        onClick={() => setEditingTable(null)}
                        aria-hidden
                    />
                    <Form {...editForm}>
                        <form
                            onSubmit={editForm.handleSubmit(
                                values => void onSaveEdit(values),
                            )}
                            className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-xl"
                        >
                            <div className="border-b border-hairline px-5 py-4">
                                <h2 className="text-[17px] font-semibold">
                                    {t("editTable")}
                                </h2>
                                <p className="text-[12px] text-slate-gray">
                                    {t("editTableDesc")}
                                </p>
                            </div>
                            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                                <FormField
                                    control={editForm.control}
                                    name="displayNumber"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                {t("tableNumber")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    className="h-10"
                                                    placeholder={t(
                                                        "tableNumberPlaceholder",
                                                    )}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={editForm.control}
                                    name="displayName"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                {t("tableLabel")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    className="h-10"
                                                    placeholder={t(
                                                        "tableLabelPlaceholder",
                                                    )}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <p className="text-[11px] text-slate-gray">
                                    {t("tableIdentityHint")}
                                </p>
                                <FormField
                                    control={editForm.control}
                                    name="locationId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("place")}</FormLabel>
                                            <FormControl>
                                                <select
                                                    value={field.value}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px]"
                                                >
                                                    {locations.map(location => (
                                                        <option
                                                            key={location.id}
                                                            value={location.id}
                                                        >
                                                            {location.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={editForm.control}
                                    name="isVip"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center gap-2 space-y-0 rounded-[10px] border border-hairline px-3 py-2.5">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={checked =>
                                                        field.onChange(
                                                            checked === true,
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-[13px] font-medium">
                                                    {t("markTableVip")}
                                                </FormLabel>
                                                <p className="text-[11px] text-slate-gray">
                                                    {t("tableVipHint")}
                                                </p>
                                            </div>
                                        </FormItem>
                                    )}
                                />
                                <p className="text-[11px] text-slate-gray">
                                    {t.rich("tableDialogHrHint", {
                                        strong: chunks => (
                                            <span className="font-semibold text-foreground">
                                                {chunks}
                                            </span>
                                        ),
                                    })}
                                </p>
                            </div>
                            <div className="flex flex-col gap-2 border-t border-hairline px-5 py-4">
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => setEditingTable(null)}
                                    >
                                        {tCommon("cancel")}
                                    </Button>
                                    <Button
                                        type="submit"
                                        className="flex-1"
                                        disabled={saving}
                                    >
                                        <Save className="size-4" />
                                        {tCommon("save")}
                                    </Button>
                                </div>
                                <Button
                                    type="button"
                                    variant={
                                        confirmTableId === editingTable.id
                                            ? "destructive"
                                            : "outline"
                                    }
                                    disabled={saving}
                                    onClick={() =>
                                        void onDeleteTable(editingTable)
                                    }
                                >
                                    <Trash2 className="size-4" />
                                    {confirmTableId === editingTable.id
                                        ? t("confirmDeleteTable")
                                        : t("deleteTable")}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </div>
            ) : null}
        </>
    );
}
