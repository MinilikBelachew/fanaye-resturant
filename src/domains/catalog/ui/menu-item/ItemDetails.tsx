import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function ItemDetails({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const {
        t,
        tCommon,
        name,
        setName,
        description,
        setDescription,
        price,
        setPrice,
        expectedPrepMinutes,
        setExpectedPrepMinutes,
        requiresPreparation,
    } = editor;
    return (
        <div className="space-y-3.5">
            <div>
                <div className="flex items-center justify-between">
                    <label className="text-[13px] font-medium text-foreground">
                        {t("itemName")}{" "}
                        <span className="text-destructive">*</span>
                    </label>
                    <span
                        className={cn(
                            "text-[11px]",
                            name.length >= 80
                                ? "font-semibold text-destructive"
                                : "text-slate-gray",
                        )}
                    >
                        {name.length}/80
                    </span>
                </div>
                <Input
                    required
                    maxLength={80}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder={t("itemNamePlaceholder")}
                    className="mt-1 h-10 rounded-[10px] bg-card text-[13px]"
                />
            </div>

            <div>
                <div className="flex items-center justify-between">
                    <label className="text-[13px] font-medium text-foreground">
                        {t("description")}
                    </label>
                    <span
                        className={cn(
                            "text-[11px]",
                            description.length >= 250
                                ? "font-semibold text-destructive"
                                : "text-slate-gray",
                        )}
                    >
                        {description.length}/250
                    </span>
                </div>
                <textarea
                    maxLength={250}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={2}
                    placeholder={t("descriptionPlaceholder")}
                    className="mt-1 w-full rounded-[10px] border border-input bg-card p-2.5 text-[13px] outline-none transition-colors focus:border-brand focus:ring-1 focus:ring-brand"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-[13px] font-medium text-foreground">
                        {t("basePrice")}{" "}
                        <span className="text-destructive">*</span>
                    </label>
                    <div className="relative mt-1">
                        <span className="absolute inset-y-0 left-3 flex items-center text-[12px] font-medium text-slate-gray">
                            {tCommon("currency")}
                        </span>
                        <Input
                            required
                            type="number"
                            min="0"
                            step="1"
                            value={price}
                            onChange={e => setPrice(e.target.value)}
                            className="h-10 rounded-[10px] bg-card pl-11 text-[14px] font-medium"
                        />
                    </div>
                </div>

                {requiresPreparation ? (
                    <div>
                        <label className="text-[13px] font-medium text-foreground">
                            {t("prepTime")}
                        </label>
                        <div className="mt-1 flex items-center gap-1.5">
                            <Input
                                type="number"
                                min="1"
                                max="120"
                                value={expectedPrepMinutes}
                                onChange={e => {
                                    const val = e.target.value;
                                    if (val === "") {
                                        setExpectedPrepMinutes("");
                                    } else {
                                        const num = parseInt(val, 10);
                                        setExpectedPrepMinutes(
                                            isNaN(num) ? "" : num,
                                        );
                                    }
                                }}
                                onBlur={() => {
                                    if (
                                        expectedPrepMinutes === "" ||
                                        Number(expectedPrepMinutes) < 1
                                    ) {
                                        setExpectedPrepMinutes(5);
                                    } else if (
                                        Number(expectedPrepMinutes) > 120
                                    ) {
                                        setExpectedPrepMinutes(120);
                                    }
                                }}
                                className="h-10 rounded-[10px] bg-card text-[13px]"
                            />
                            <div className="flex gap-1 shrink-0">
                                {[5, 10, 15].map(min => (
                                    <button
                                        key={min}
                                        type="button"
                                        onClick={() =>
                                            setExpectedPrepMinutes(min)
                                        }
                                        className={cn(
                                            "rounded-full border px-2 py-1 text-[11px] font-medium transition-colors",
                                            Number(expectedPrepMinutes) === min
                                                ? "border-brand bg-brand text-white"
                                                : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {min}m
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
