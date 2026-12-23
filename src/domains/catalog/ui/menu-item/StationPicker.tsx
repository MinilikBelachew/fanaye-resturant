import { cn } from "@/lib/utils";
import { stationIconForName } from "./menuItemEditor";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function StationPicker({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const { t, stations, stationId, handleStationChange } = editor;
    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-foreground">
                    {t("prepStation")}
                </label>
                <span className="text-[11px] text-slate-gray">
                    {t("destinationKds")}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {stations.map(st => {
                    const Icon = stationIconForName(st.name);
                    const isSelected = stationId === st.id;
                    const label = st.name || t("stationFallback");
                    const prepMin = st.avgPrepMin || 10;

                    return (
                        <button
                            key={st.id}
                            type="button"
                            onClick={() => handleStationChange(st.id)}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1.5 rounded-[12px] border p-2.5 text-center transition-all",
                                isSelected
                                    ? "border-brand bg-accent/60 ring-1 ring-brand"
                                    : "border-hairline bg-card hover:border-slate-300 hover:bg-secondary/40",
                            )}
                        >
                            <Icon
                                className={cn(
                                    "size-5",
                                    isSelected
                                        ? "text-brand"
                                        : "text-slate-gray",
                                )}
                            />
                            <span className="text-[12px] font-medium">
                                {label}
                            </span>
                            <span className="text-[10px] text-slate-gray">
                                ~{prepMin}m
                            </span>
                        </button>
                    );
                })}
            </div>
            {stations.length === 0 ? (
                <p className="text-[12px] text-slate-gray">
                    {t("loadingStations")}
                </p>
            ) : null}
        </div>
    );
}
