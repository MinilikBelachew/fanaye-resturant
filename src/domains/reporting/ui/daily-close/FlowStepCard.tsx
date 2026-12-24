"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function FlowStep({
    step,
    title,
    hint,
    state,
    stateLabel,
    children,
}: {
    step: number;
    title: string;
    hint: string;
    state: "done" | "action" | "ready";
    stateLabel: string;
    children: ReactNode;
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
            <div className="flex items-start gap-3 border-b border-hairline px-3 py-3 sm:px-4">
                <div
                    className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                        state === "done"
                            ? "bg-emerald-600 text-white"
                            : state === "action"
                              ? "bg-amber-500 text-white"
                              : "bg-foreground text-background",
                    )}
                >
                    {step}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-semibold text-foreground">
                            {title}
                        </h2>
                        <Badge
                            variant={
                                state === "done"
                                    ? "success"
                                    : state === "action"
                                      ? "warning"
                                      : "outline"
                            }
                        >
                            {stateLabel}
                        </Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-slate-gray">{hint}</p>
                </div>
            </div>
            <div className="p-3 sm:p-4">{children}</div>
        </section>
    );
}
