"use client";

import { Plus, Users } from "lucide-react";
import { SuperAdminTalentPoolTab } from "./super-admin/SuperAdminTalentPoolTab";
import { SuperAdminTalentRequestsTab } from "./super-admin/SuperAdminTalentRequestsTab";
import { SuperAdminTalentSheet } from "./super-admin/SuperAdminTalentSheet";
import { useSuperAdminTalent } from "./super-admin/useSuperAdminTalent";

export default function SuperAdminTalentBoard() {
    const tState = useSuperAdminTalent();
    const { t, poolData, reqData } = tState;
    const reqCounts = reqData?.counts;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => tState.setTab("pool")}
                        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                            tState.tab === "pool"
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                    >
                        <Users className="h-4 w-4" />
                        {t("board.talentPoolTab")} ({poolData?.counts?.ALL ?? 0}
                        )
                    </button>
                    <button
                        type="button"
                        onClick={() => tState.setTab("requests")}
                        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                            tState.tab === "requests"
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:bg-muted"
                        }`}
                    >
                        {t("board.hireRequestsTab")} ({reqCounts?.ALL ?? 0})
                    </button>
                </div>

                {tState.tab === "pool" ? (
                    <button
                        type="button"
                        onClick={tState.openCreateSheet}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                    >
                        <Plus className="h-4 w-4" />
                        {t("board.addTalent")}
                    </button>
                ) : null}
            </div>

            {tState.tab === "pool" ? (
                <SuperAdminTalentPoolTab tState={tState} />
            ) : (
                <SuperAdminTalentRequestsTab tState={tState} />
            )}

            <SuperAdminTalentSheet tState={tState} />
        </div>
    );
}
