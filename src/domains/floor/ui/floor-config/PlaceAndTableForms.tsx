import { MapPin, Plus, Utensils } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { type FloorConfigState } from "./useFloorConfig";

export default function PlaceAndTableForms({
    floor,
}: {
    floor: FloorConfigState;
}) {
    const {
        t,
        locations,
        createMode,
        setCreateMode,
        placeForm,
        tableForm,
        bulkForm,
        bulkPreview,
        onCreatePlace,
        onCreateTable,
        onBulkCreateTables,
        saving,
    } = floor;
    return (
        <div className="grid gap-4 lg:grid-cols-2">
            <Form {...placeForm}>
                <form
                    onSubmit={placeForm.handleSubmit(
                        values => void onCreatePlace(values),
                    )}
                    className="space-y-3 rounded-[16px] border border-hairline bg-card p-4"
                >
                    <div className="flex items-center gap-2">
                        <MapPin className="size-4 text-brand" />
                        <div>
                            <h3 className="text-[15px] font-semibold">
                                {t("createPlace")}
                            </h3>
                            <p className="text-[12px] text-slate-gray">
                                {t("createPlaceDesc")}
                            </p>
                        </div>
                    </div>
                    <FormField
                        control={placeForm.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input
                                        placeholder={t("placePlaceholder")}
                                        className="h-10"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={placeForm.control}
                        name="isVip"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center gap-2 space-y-0">
                                <FormControl>
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={checked =>
                                            field.onChange(checked === true)
                                        }
                                    />
                                </FormControl>
                                <FormLabel className="text-[13px] font-normal">
                                    {t("markPlaceVip")}
                                </FormLabel>
                            </FormItem>
                        )}
                    />
                    <Button
                        type="submit"
                        disabled={saving}
                        className="w-full sm:w-auto"
                    >
                        <Plus className="size-4" />
                        {t("addPlace")}
                    </Button>
                </form>
            </Form>

            <div className="space-y-3 rounded-[16px] border border-hairline bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Utensils className="size-4 text-brand" />
                        <div>
                            <h3 className="text-[15px] font-semibold">
                                {t("createTable")}
                            </h3>
                            <p className="text-[12px] text-slate-gray">
                                {createMode === "one"
                                    ? t("createTableDesc")
                                    : t("createManyDesc")}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center rounded-full border border-hairline bg-surface-ivory p-0.5">
                        <button
                            type="button"
                            onClick={() => setCreateMode("one")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[12px] font-medium transition-all",
                                createMode === "one"
                                    ? "bg-foreground text-background shadow-xs font-semibold"
                                    : "text-slate-gray hover:text-foreground",
                            )}
                        >
                            {t("createModeOne")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setCreateMode("many")}
                            className={cn(
                                "rounded-full px-3 py-1 text-[12px] font-medium transition-all",
                                createMode === "many"
                                    ? "bg-foreground text-background shadow-xs font-semibold"
                                    : "text-slate-gray hover:text-foreground",
                            )}
                        >
                            {t("createModeMany")}
                        </button>
                    </div>
                </div>

                {createMode === "one" ? (
                    <Form {...tableForm}>
                        <form
                            onSubmit={tableForm.handleSubmit(
                                values => void onCreateTable(values),
                            )}
                            className="space-y-3"
                        >
                            <div className="grid gap-2 sm:grid-cols-2">
                                <FormField
                                    control={tableForm.control}
                                    name="displayNumber"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input
                                                    placeholder={t(
                                                        "tableNumberPlaceholder",
                                                    )}
                                                    className="h-10"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={tableForm.control}
                                    name="displayName"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input
                                                    placeholder={t(
                                                        "tableLabelPlaceholder",
                                                    )}
                                                    className="h-10"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <p className="text-[11px] text-slate-gray">
                                {t("tableIdentityHint")}
                            </p>
                            <FormField
                                control={tableForm.control}
                                name="locationId"
                                render={({ field }) => (
                                    <FormItem>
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
                                                {locations.length === 0 ? (
                                                    <option value="">
                                                        {t("createPlaceFirst")}
                                                    </option>
                                                ) : null}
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
                            <p className="text-[11px] text-slate-gray">
                                {t("waiterAssignHint")}
                            </p>
                            <FormField
                                control={tableForm.control}
                                name="isVip"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center gap-2 space-y-0">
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
                                        <FormLabel className="text-[13px] font-normal">
                                            {t("markTableVip")}
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />
                            <Button
                                type="submit"
                                disabled={saving || locations.length === 0}
                                className="w-full sm:w-auto"
                            >
                                <Plus className="size-4" />
                                {t("addTable")}
                            </Button>
                        </form>
                    </Form>
                ) : (
                    <Form {...bulkForm}>
                        <form
                            onSubmit={bulkForm.handleSubmit(
                                values => void onBulkCreateTables(values),
                            )}
                            className="space-y-3"
                        >
                            <FormField
                                control={bulkForm.control}
                                name="locationId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-[12px]">
                                            {t("place")}
                                        </FormLabel>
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
                                                {locations.length === 0 ? (
                                                    <option value="">
                                                        {t("createPlaceFirst")}
                                                    </option>
                                                ) : null}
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
                            <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                                <FormField
                                    control={bulkForm.control}
                                    name="startNumber"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-[12px]">
                                                {t("bulkStart")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    max={9999}
                                                    className="h-10"
                                                    value={field.value}
                                                    onBlur={field.onBlur}
                                                    name={field.name}
                                                    ref={field.ref}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value ===
                                                                ""
                                                                ? NaN
                                                                : Number(
                                                                      e.target
                                                                          .value,
                                                                  ),
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={bulkForm.control}
                                    name="count"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-[12px]">
                                                {t("bulkCount")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    max={200}
                                                    className="h-10"
                                                    value={field.value}
                                                    onBlur={field.onBlur}
                                                    name={field.name}
                                                    ref={field.ref}
                                                    onChange={e =>
                                                        field.onChange(
                                                            e.target.value ===
                                                                ""
                                                                ? NaN
                                                                : Number(
                                                                      e.target
                                                                          .value,
                                                                  ),
                                                        )
                                                    }
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={bulkForm.control}
                                    name="prefix"
                                    render={({ field }) => (
                                        <FormItem className="col-span-2 sm:col-span-1">
                                            <FormLabel className="text-[12px]">
                                                {t("bulkPrefix")}
                                            </FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder={t(
                                                        "bulkPrefixPlaceholder",
                                                    )}
                                                    className="h-10"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <p className="text-[11px] text-slate-gray">
                                {t("bulkPrefixHint")}
                            </p>
                            {bulkPreview ? (
                                <p className="rounded-[10px] border border-hairline bg-secondary/40 px-3 py-2 text-[12px] font-medium text-foreground">
                                    {t("bulkPreview", {
                                        range: bulkPreview,
                                    })}
                                </p>
                            ) : null}
                            <FormField
                                control={bulkForm.control}
                                name="isVip"
                                render={({ field }) => (
                                    <FormItem className="flex flex-row items-center gap-2 space-y-0">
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
                                        <FormLabel className="text-[13px] font-normal">
                                            {t("markBulkVip")}
                                        </FormLabel>
                                    </FormItem>
                                )}
                            />
                            <Button
                                type="submit"
                                disabled={saving || locations.length === 0}
                                className="w-full sm:w-auto"
                            >
                                <Plus className="size-4" />
                                {t("addManyTables")}
                            </Button>
                        </form>
                    </Form>
                )}
            </div>
        </div>
    );
}
