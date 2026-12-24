"use client";

import { ArrowLeft, ArrowRight, Check, Layers, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Form } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import {
    CreateTenantCompanyStep,
    CreateTenantLocationStep,
} from "./create-tenant/CreateTenantCompanyAndLocationSteps";
import { CreateTenantManagerStep } from "./create-tenant/CreateTenantManagerStep";
import { CreateTenantOpsStep } from "./create-tenant/CreateTenantOpsStep";
import { useCreateTenantWizard } from "./create-tenant/useCreateTenantWizard";

interface CreateTenantSheetProps {
    open: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export default function CreateTenantSheet({
    open,
    onClose,
    onSuccess,
}: CreateTenantSheetProps) {
    const w = useCreateTenantWizard({ open, onClose, onSuccess });

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <button
                type="button"
                aria-label={w.t("create.ariaClose")}
                className="fixed inset-0 bg-black/55 backdrop-blur-[3px]"
                onClick={onClose}
            />

            <aside className="relative z-10 flex h-full w-full max-w-[56rem] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                <div className="relative shrink-0 border-b border-hairline bg-card px-5 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full rounded-full bg-foreground transition-all duration-300"
                                style={{ width: `${w.progress}%` }}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={w.t("create.ariaClose")}
                            className="rounded-full p-1.5 text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                <nav className="shrink-0 border-b border-hairline px-4 py-2.5 sm:px-5">
                    <ol className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                        {w.STEPS.map((step, index) => {
                            const Icon = step.icon;
                            const done = index < w.stepIndex;
                            const current = step.id === w.activeTab;
                            return (
                                <li key={step.id}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (index > w.stepIndex) return;
                                            w.setErrorMsg(null);
                                            w.setActiveTab(step.id);
                                        }}
                                        className={cn(
                                            "flex w-full items-center gap-2 rounded-[12px] border px-2.5 py-2 text-left transition-colors",
                                            current
                                                ? "border-hairline bg-card"
                                                : done
                                                  ? "border-transparent bg-secondary/50"
                                                  : "cursor-default border-transparent opacity-60",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                                                current || done
                                                    ? "bg-foreground text-background"
                                                    : "bg-secondary text-slate-gray",
                                            )}
                                        >
                                            {done ? (
                                                <Check className="size-3 stroke-[3]" />
                                            ) : (
                                                <Icon className="size-3" />
                                            )}
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block truncate text-[11px] font-semibold text-foreground">
                                                {index + 1}. {step.short}
                                            </span>
                                            <span className="hidden truncate text-[10px] text-slate-gray sm:block">
                                                {step.label}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </nav>

                {w.errorMsg ? (
                    <div className="mx-5 mt-3 flex items-center justify-between gap-3 rounded-[12px] border border-destructive-border bg-destructive-soft px-3 py-2 text-[12px] text-destructive">
                        <span>{w.errorMsg}</span>
                        <button
                            type="button"
                            onClick={() => w.setErrorMsg(null)}
                            className="shrink-0 text-[12px] font-semibold underline"
                        >
                            {w.t("dismiss")}
                        </button>
                    </div>
                ) : null}

                <Form {...w.form}>
                    <form
                        id="create-tenant-form"
                        onSubmit={e => {
                            e.preventDefault();
                            if (w.activeTab === "ops") {
                                void w.form.handleSubmit(
                                    values => void w.onSubmit(values),
                                )();
                            }
                        }}
                        onKeyDown={e => {
                            if (
                                e.key === "Enter" &&
                                (e.target as HTMLElement).tagName === "INPUT"
                            ) {
                                e.preventDefault();
                                if (w.activeTab !== "ops") {
                                    void w.goNext();
                                } else {
                                    void w.form.handleSubmit(
                                        values => void w.onSubmit(values),
                                    )();
                                }
                            }
                        }}
                        className="app-scroll flex min-h-0 flex-1 flex-col overflow-y-auto"
                    >
                        <div className="space-y-3.5 px-5 py-4">
                            <div>
                                <p className="text-[11px] font-medium text-slate-gray">
                                    {w.t("create.stepOf", {
                                        current: w.stepIndex + 1,
                                        total: w.STEPS.length,
                                    })}
                                </p>
                                <h3 className="mt-0.5 text-[16px] font-semibold tracking-tight">
                                    {w.currentStep.title}
                                </h3>
                                <p className="mt-0.5 max-w-2xl text-[12px] text-slate-gray">
                                    {w.currentStep.description}
                                </p>
                            </div>

                            {w.activeTab === "company" ? (
                                <CreateTenantCompanyStep
                                    t={w.t}
                                    form={w.form}
                                    conceptOptions={w.CONCEPT_OPTIONS}
                                    plansLoading={w.plansLoading}
                                    catalog={w.catalog}
                                    autofillFromBrand={w.autofillFromBrand}
                                />
                            ) : null}

                            {w.activeTab === "location" ? (
                                <CreateTenantLocationStep
                                    t={w.t}
                                    form={w.form}
                                />
                            ) : null}

                            {w.activeTab === "manager" ? (
                                <CreateTenantManagerStep
                                    t={w.t}
                                    form={w.form}
                                    values={w.values}
                                />
                            ) : null}

                            {w.activeTab === "ops" ? (
                                <CreateTenantOpsStep
                                    t={w.t}
                                    form={w.form}
                                    values={w.values}
                                    stationsPreset={w.STATIONS_PRESET}
                                    customName={w.customName}
                                    setCustomName={w.setCustomName}
                                    customStations={w.customStations}
                                    addCustomStation={w.addCustomStation}
                                    removeCustomStation={w.removeCustomStation}
                                    paymentBanks={w.paymentBanks}
                                />
                            ) : null}
                        </div>
                    </form>
                </Form>

                <div className="flex shrink-0 flex-col gap-2 border-t border-hairline bg-card/90 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        type="button"
                        onClick={onClose}
                        className="order-3 rounded-full px-3 py-1.5 text-[12px] font-medium text-slate-gray hover:bg-secondary sm:order-1"
                    >
                        {w.t("cancel")}
                    </button>

                    <div className="order-1 flex items-center justify-end gap-2 sm:order-2">
                        {w.activeTab !== "company" ? (
                            <button
                                type="button"
                                onClick={w.goBack}
                                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                            >
                                <ArrowLeft className="size-3.5" />
                                {w.t("back")}
                            </button>
                        ) : null}

                        {w.activeTab !== "ops" ? (
                            <button
                                key="btn-step-next"
                                type="button"
                                onClick={() => void w.goNext()}
                                className="inline-flex h-8 min-w-[96px] items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90"
                            >
                                {w.t("next")}
                                <ArrowRight className="size-3.5" />
                            </button>
                        ) : (
                            <button
                                key="btn-step-submit"
                                type="button"
                                onClick={() => {
                                    void w.form.handleSubmit(
                                        values => void w.onSubmit(values),
                                    )();
                                }}
                                disabled={w.isLoading}
                                className="inline-flex h-8 min-w-[140px] items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                            >
                                {w.isLoading ? (
                                    <>
                                        <RestorchSpinner className="size-3.5 " />
                                        {w.t("create.provisioning")}
                                    </>
                                ) : (
                                    <>
                                        <Layers className="size-3.5" />
                                        {w.t("create.provisionTenant")}
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </aside>
        </div>
    );
}
