"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import {
    Building2,
    CakeSlice,
    ChefHat,
    Coffee,
    MapPin,
    UserCheck,
    UtensilsCrossed,
    Wine,
} from "lucide-react";
import { useListPaymentBankCatalogQuery } from "@/context/services/paymentBanksApi";
import { useListPlatformPlansQuery } from "@/context/services/platformPlansApi";
import { useCreateSuperAdminTenantMutation } from "@/context/services/superAdminApi";
import { toast } from "@/lib/toast";
import {
    buildProvisionCompanySchema,
    buildProvisionLocationSchema,
    buildProvisionManagerSchema,
    buildProvisionTenantSchema,
    provisionTenantDefaults,
    type ProvisionTenantValues,
} from "@/lib/validators/provisionTenant";

export const CITIES = [
    "Addis Ababa",
    "Hawassa",
    "Adama",
    "Bahir Dar",
    "Dire Dawa",
];

export type CreateTenantStepId = "company" | "location" | "manager" | "ops";

export const CREATE_TENANT_FIELD_CLASS =
    "h-9 rounded-[10px] border-hairline bg-card text-[13px] focus-visible:border-foreground/30 focus-visible:ring-foreground/10";

const STEP_FIELDS: Record<CreateTenantStepId, (keyof ProvisionTenantValues)[]> =
    {
        company: ["name", "legalName", "concept", "planCode"],
        location: [
            "branchName",
            "branchCode",
            "city",
            "area",
            "address",
            "hours",
            "serviceMode",
        ],
        manager: [
            "ownerName",
            "ownerEmail",
            "ownerPhone",
            "ownerPassword",
            "managerName",
            "managerEmail",
            "managerPhone",
            "managerPassword",
        ],
        ops: ["tableCount", "activeStations", "enabledPaymentBankKeys"],
    };

export function toggleAtLeastOne(
    current: string[],
    item: string,
): string[] | null {
    if (current.includes(item)) {
        if (current.length === 1) return null;
        return current.filter(id => id !== item);
    }
    return [...current, item];
}

export function useCreateTenantWizard({
    open,
    onClose,
    onSuccess,
}: {
    open: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}) {
    const t = useTranslations("tenancy");
    const tValidation = useTranslations("validation");
    const [createTenant, { isLoading }] = useCreateSuperAdminTenantMutation();
    const { data: plansRes, isLoading: plansLoading } =
        useListPlatformPlansQuery(undefined, { skip: !open });
    const catalog = useMemo(() => plansRes?.data ?? [], [plansRes?.data]);
    const { data: banksRes } = useListPaymentBankCatalogQuery(undefined, {
        skip: !open,
    });
    const paymentBanks = banksRes?.data ?? [];

    const [activeTab, setActiveTab] = useState<CreateTenantStepId>("company");
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [customName, setCustomName] = useState("");
    const [customStations, setCustomStations] = useState<
        { code: string; name: string }[]
    >([]);

    const form = useForm<ProvisionTenantValues>({
        defaultValues: provisionTenantDefaults,
        mode: "onTouched",
    });

    const STATIONS_PRESET = useMemo(
        () => [
            {
                id: "KITCHEN" as const,
                label: t("stationsPreset.kitchen"),
                icon: ChefHat,
            },
            {
                id: "BARISTA" as const,
                label: t("stationsPreset.barista"),
                icon: Coffee,
            },
            {
                id: "CAKES" as const,
                label: t("stationsPreset.cakes"),
                icon: CakeSlice,
            },
            {
                id: "SOFT_DRINKS" as const,
                label: t("stationsPreset.softDrinks"),
                icon: Wine,
            },
        ],
        [t],
    );

    const STEPS = useMemo(
        () =>
            [
                {
                    id: "company" as const,
                    label: t("create.steps.company.label"),
                    short: t("create.steps.company.short"),
                    icon: Building2,
                    title: t("create.steps.company.title"),
                    description: t("create.steps.company.description"),
                },
                {
                    id: "location" as const,
                    label: t("create.steps.location.label"),
                    short: t("create.steps.location.short"),
                    icon: MapPin,
                    title: t("create.steps.location.title"),
                    description: t("create.steps.location.description"),
                },
                {
                    id: "manager" as const,
                    label: t("create.steps.manager.label"),
                    short: t("create.steps.manager.short"),
                    icon: UserCheck,
                    title: t("create.steps.manager.title"),
                    description: t("create.steps.manager.description"),
                },
                {
                    id: "ops" as const,
                    label: t("create.steps.ops.label"),
                    short: t("create.steps.ops.short"),
                    icon: UtensilsCrossed,
                    title: t("create.steps.ops.title"),
                    description: t("create.steps.ops.description"),
                },
            ] as const,
        [t],
    );

    const CONCEPT_OPTIONS = useMemo(
        () =>
            [
                { value: "Casual Dining", label: t("concepts.casualDining") },
                {
                    value: "Fine Dining & Wine Bar",
                    label: t("concepts.fineDiningWineBar"),
                },
                {
                    value: "Cafe & Roastery",
                    label: t("concepts.cafeRoastery"),
                },
                { value: "Grill & Bistro", label: t("concepts.grillBistro") },
                {
                    value: "Lounge & Nightclub",
                    label: t("concepts.loungeNightclub"),
                },
                { value: "Fast Casual", label: t("concepts.fastCasual") },
            ] as const,
        [t],
    );

    const values = form.watch();
    const stepIndex = STEPS.findIndex(step => step.id === activeTab);
    const currentStep = STEPS[stepIndex] ?? STEPS[0];
    const progress = ((stepIndex + 1) / STEPS.length) * 100;

    useEffect(() => {
        if (!open) return;
        form.reset(provisionTenantDefaults);
        setActiveTab("company");
        setErrorMsg(null);
        setCustomName("");
        setCustomStations([]);
    }, [open, form]);

    useEffect(() => {
        if (!open || catalog.length === 0) return;
        const current = form.getValues("planCode");
        if (!catalog.some(plan => plan.code === current)) {
            form.setValue("planCode", catalog[0].code, {
                shouldValidate: true,
            });
        }
    }, [open, catalog, form]);

    function stationCodeFromName(name: string): string {
        const used = new Set([
            ...STATIONS_PRESET.map(s => s.id),
            ...customStations.map(s => s.code),
        ]);
        const base =
            name
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, "_")
                .replace(/^_|_$/g, "")
                .slice(0, 20) || "STATION";
        let code = base;
        let n = 2;
        while (used.has(code)) {
            code = `${base}_${n}`;
            n += 1;
        }
        return code;
    }

    function addCustomStation(
        selected: string[],
        setSelected: (next: string[]) => void,
    ) {
        const name = customName.trim();
        if (name.length < 2) {
            setErrorMsg(t("create.fields.stationNameMinError"));
            return;
        }
        const code = stationCodeFromName(name);
        setCustomStations(prev => [...prev, { code, name }]);
        setSelected([...selected, code]);
        setCustomName("");
        setErrorMsg(null);
    }

    function removeCustomStation(
        code: string,
        selected: string[],
        setSelected: (next: string[]) => void,
    ) {
        setCustomStations(prev => prev.filter(s => s.code !== code));
        const next = selected.filter(id => id !== code);
        if (next.length === 0) return;
        setSelected(next);
    }

    function autofillFromBrand(brandName: string) {
        form.setValue("name", brandName, { shouldDirty: true });
        if (!form.getValues("branchName")?.trim() && brandName.trim()) {
            form.setValue(
                "branchName",
                `${brandName.trim()}${t("create.flagshipSuffix")}`,
            );
        }
        if (!form.getValues("branchCode")?.trim() && brandName.trim()) {
            const prefix = brandName
                .trim()
                .slice(0, 3)
                .toUpperCase()
                .replace(/[^A-Z]/g, "ADD");
            form.setValue("branchCode", `${prefix}-1`);
        }
        if (!form.getValues("address")?.trim() && brandName.trim()) {
            form.setValue(
                "address",
                `${brandName.trim()}, ${form.getValues("area") || "Bole"}, ${form.getValues("city") || "Addis Ababa"}`,
            );
        }
    }

    async function goNext() {
        setErrorMsg(null);
        const fields = STEP_FIELDS[activeTab];
        const valid = await form.trigger(fields);
        if (!valid) {
            const first = fields
                .map(name => form.getFieldState(name).error?.message)
                .find(Boolean);
            setErrorMsg(first || t("create.checkCompanyFields"));
            return;
        }

        if (activeTab === "company") {
            const parsed = buildProvisionCompanySchema(tValidation).safeParse(
                form.getValues(),
            );
            if (!parsed.success) {
                setErrorMsg(
                    parsed.error.issues[0]?.message ||
                        t("create.checkCompanyFields"),
                );
                return;
            }
            setActiveTab("location");
            return;
        }

        if (activeTab === "location") {
            const parsed = buildProvisionLocationSchema(tValidation).safeParse(
                form.getValues(),
            );
            if (!parsed.success) {
                setErrorMsg(
                    parsed.error.issues[0]?.message ||
                        t("create.checkBranchFields"),
                );
                return;
            }
            setActiveTab("manager");
            return;
        }

        if (activeTab === "manager") {
            const parsed = buildProvisionManagerSchema(tValidation).safeParse(
                form.getValues(),
            );
            if (!parsed.success) {
                setErrorMsg(
                    parsed.error.issues[0]?.message ||
                        t("create.checkManagerFields"),
                );
                return;
            }
            setActiveTab("ops");
        }
    }

    function goBack() {
        setErrorMsg(null);
        if (activeTab === "location") setActiveTab("company");
        if (activeTab === "manager") setActiveTab("location");
        if (activeTab === "ops") setActiveTab("manager");
    }

    async function onSubmit(data: ProvisionTenantValues) {
        if (activeTab !== "ops") {
            void goNext();
            return;
        }

        setErrorMsg(null);
        const parsed = buildProvisionTenantSchema(tValidation).safeParse(data);
        if (!parsed.success) {
            const message =
                parsed.error.issues[0]?.message || t("checkFormFields");
            setErrorMsg(message);
            toast.error(message);
            for (const issue of parsed.error.issues) {
                const path = issue.path[0];
                if (typeof path === "string") {
                    form.setError(path as keyof ProvisionTenantValues, {
                        message: issue.message,
                    });
                }
            }
            return;
        }

        const payload = parsed.data;
        try {
            await createTenant({
                name: payload.name.trim(),
                legalName: payload.legalName?.trim() || undefined,
                concept: payload.concept.trim(),
                planCode: payload.planCode,
                city: payload.city.trim(),
                area: payload.area.trim(),
                address: payload.address.trim(),
                phone: payload.managerPhone.trim(),
                email:
                    payload.ownerEmail?.trim() ||
                    payload.managerEmail?.trim() ||
                    `hello@${
                        payload.name
                            .trim()
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "") || "restaurant"
                    }.et`,
                ownerName: payload.ownerName.trim(),
                ownerEmail: payload.ownerEmail?.trim() || undefined,
                ownerPhone: payload.ownerPhone.trim(),
                ownerPassword: payload.ownerPassword,
                managerName: payload.managerName.trim(),
                managerEmail: payload.managerEmail?.trim() || undefined,
                managerPhone: payload.managerPhone.trim(),
                managerPassword: payload.managerPassword,
                branchName: payload.branchName.trim(),
                branchCode: payload.branchCode?.trim() || undefined,
                hours: payload.hours.trim(),
                serviceMode: payload.serviceMode,
                tableCount:
                    payload.serviceMode === "BAKERY" ? 1 : payload.tableCount,
                activeStations:
                    payload.serviceMode === "BAKERY"
                        ? ["COUNTER"]
                        : payload.activeStations,
                customStations:
                    customStations.length > 0 ? customStations : undefined,
                enabledPaymentBankKeys: payload.enabledPaymentBankKeys,
            }).unwrap();

            toast.success(t("tenantProvisioned"), payload.name.trim());
            onSuccess?.();
            onClose();
        } catch (err: unknown) {
            const errObj = err as {
                data?: {
                    message?: string | string[];
                    errors?: Record<string, string>;
                };
            };
            const message = Array.isArray(errObj?.data?.message)
                ? errObj.data.message.join(", ")
                : errObj?.data?.message || t("failedToProvisionTenant");
            setErrorMsg(message);
            toast.error(message);
        }
    }

    return {
        t,
        form,
        values,
        activeTab,
        setActiveTab,
        errorMsg,
        setErrorMsg,
        isLoading,
        plansLoading,
        catalog,
        paymentBanks,
        STEPS,
        CONCEPT_OPTIONS,
        STATIONS_PRESET,
        stepIndex,
        currentStep,
        progress,
        customName,
        setCustomName,
        customStations,
        autofillFromBrand,
        addCustomStation,
        removeCustomStation,
        goNext,
        goBack,
        onSubmit,
    };
}
