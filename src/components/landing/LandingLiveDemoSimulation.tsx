"use client";

import { useState } from "react";
import Image from "next/image";
import {
    Smartphone,
    ChefHat,
    Coffee,
    ShieldCheck,
    Receipt,
    CheckCircle2,
    Clock,
    RefreshCw,
    Bell,
    Check,
    Sparkles,
    Flame,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

type StationKey = "waiter" | "kitchen" | "barista" | "tinaverify" | "cashier";

export default function LandingLiveDemoSimulation() {
    const [activeStation, setActiveStation] = useState<StationKey>("kitchen");
    const t = useTranslations("stations");
    const td = useTranslations("landingExtra.liveDemo");

    const kitchenItems = [
        {
            id: 1,
            name: td("item1Name"),
            qty: 2,
            mod: td("item1Mod"),
            status: "preparing",
            time: td("item1Time"),
            urgent: false,
            img: "/media/pasta.jpg",
        },
        {
            id: 2,
            name: td("item2Name"),
            qty: 1,
            mod: td("item2Mod"),
            status: "ready",
            time: td("item2Time"),
            urgent: false,
            img: "/media/burger.jpg",
        },
        {
            id: 3,
            name: td("item3Name"),
            qty: 2,
            mod: td("item3Mod"),
            status: "preparing",
            time: td("item3Time"),
            urgent: true,
            img: "/media/pizza.jpg",
        },
    ];
    const [bumpingState, setBumpingState] = useState<Record<number, string>>(
        {},
    );
    const resolvedKitchenItems = kitchenItems.map(item => ({
        ...item,
        status: bumpingState[item.id] ?? item.status,
    }));
    const [isSimulating, setIsSimulating] = useState(false);

    const stations = [
        {
            id: "waiter" as StationKey,
            label: t("waiterTab"),
            icon: Smartphone,
            tag: td("tagWaiter"),
            desc: td("descWaiter"),
        },
        {
            id: "kitchen" as StationKey,
            label: t("kitchenTab"),
            icon: ChefHat,
            tag: td("tagKitchen"),
            desc: td("descKitchen"),
        },
        {
            id: "barista" as StationKey,
            label: t("baristaTab"),
            icon: Coffee,
            tag: td("tagBarista"),
            desc: td("descBarista"),
        },
        {
            id: "tinaverify" as StationKey,
            label: t("tinaVerifyTab"),
            icon: ShieldCheck,
            tag: td("tagTinaVerify"),
            desc: td("descTinaVerify"),
        },
        {
            id: "cashier" as StationKey,
            label: t("cashierTab"),
            icon: Receipt,
            tag: td("tagCashier"),
            desc: td("descCashier"),
        },
    ];

    const handleBumpItem = (id: number) => {
        const currentItem = resolvedKitchenItems.find(item => item.id === id);
        if (!currentItem) return;
        setBumpingState(prev => ({
            ...prev,
            [id]: currentItem.status === "ready" ? "preparing" : "ready",
        }));
    };

    const handleRunSimulation = () => {
        setIsSimulating(true);
        setTimeout(() => {
            setIsSimulating(false);
        }, 1000);
    };

    return (
        <section id="stations" className="relative py-12 md:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                {/* Header Section */}
                <div className="text-center max-w-2xl mx-auto">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/60 px-3 py-0.5 text-[11px] font-medium text-muted-foreground">
                        <Sparkles className="size-3 text-muted-foreground" />
                        <span>{t("badge")}</span>
                    </div>
                    <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                        {t("titlePrefix")}{" "}
                        <span className="font-serif italic font-normal text-foreground/80">
                            {t("titleHighlight")}
                        </span>
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
                        {t("description")}
                    </p>
                </div>

                {/* Station Selection Tabs */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                    {stations.map(station => {
                        const Icon = station.icon;
                        const isActive = activeStation === station.id;
                        return (
                            <button
                                key={station.id}
                                type="button"
                                onClick={() => setActiveStation(station.id)}
                                className={cn(
                                    "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer border",
                                    isActive
                                        ? "border-foreground/30 bg-foreground text-background shadow-xs"
                                        : "border-border/70 bg-card/70 text-muted-foreground hover:bg-secondary hover:text-foreground",
                                )}
                            >
                                <Icon
                                    className={cn(
                                        "size-3.5",
                                        isActive
                                            ? "text-background"
                                            : "text-muted-foreground",
                                    )}
                                />
                                <span>{station.label}</span>
                                <span
                                    className={cn(
                                        "rounded px-1.5 py-0.2 text-[9px]",
                                        isActive
                                            ? "bg-background/20 text-background"
                                            : "bg-secondary text-muted-foreground",
                                    )}
                                >
                                    {station.tag}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Main Interactive Station Mockup Window */}
                <div className="mt-6 rounded-2xl border border-border/80 bg-card/85 backdrop-blur-xl overflow-hidden">
                    {/* Futuristic OS Window Header Bar */}
                    <div className="flex items-center justify-between border-b border-border/60 bg-secondary/30 px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                            <div className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                                <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                                <span className="size-2 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                            </div>
                            <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-foreground animate-pulse" />
                                fanaye.live://station/
                                <span className="text-foreground font-semibold">
                                    {activeStation}
                                </span>
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleRunSimulation}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-secondary transition-colors"
                            >
                                <RefreshCw
                                    className={cn(
                                        "size-3 text-muted-foreground",
                                        isSimulating && "animate-spin",
                                    )}
                                />
                                <span>{t("simulateBtn")}</span>
                            </button>
                            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">
                                {t("realtimeSync")}
                            </span>
                        </div>
                    </div>

                    {/* Window Content Container */}
                    <div className="p-4 sm:p-5 min-h-[380px] flex flex-col justify-between">
                        {/* 1. WAITER POS VIEW */}
                        {activeStation === "waiter" && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-9 items-center justify-center rounded-xl bg-secondary text-foreground font-bold text-sm border border-border">
                                            T-08
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-bold text-foreground text-sm">
                                                    {td("waiterTableTitle")}
                                                </h3>
                                                <span className="rounded-full bg-secondary px-2 py-0.2 text-[10px] font-semibold text-foreground">
                                                    {td("guestsCount", {
                                                        count: 4,
                                                    })}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">
                                                {td("waiterSessionLine")}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-[11px] text-foreground">
                                        {td("autoRoutingBadge")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <div className="rounded-xl border border-border/70 bg-background/50 p-3 space-y-2">
                                        <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground pb-1.5 border-b border-border/40">
                                            <span>{td("kitchenDispatch")}</span>
                                            <span className="text-foreground font-mono">
                                                {td("itemsCount", { count: 2 })}
                                            </span>
                                        </div>
                                        <div className="space-y-1.5 text-xs">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <p className="font-medium text-foreground">
                                                        {td(
                                                            "trufflePastaShort",
                                                        )}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("trufflePastaMod")}
                                                    </p>
                                                </div>
                                                <span className="rounded bg-secondary px-1 py-0.2 text-[9px] text-muted-foreground">
                                                    {td("cookingTime")}
                                                </span>
                                            </div>
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <p className="font-medium text-foreground">
                                                        {td("wagyuBurgerShort")}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("wagyuBurgerMod")}
                                                    </p>
                                                </div>
                                                <span className="rounded bg-secondary px-1 py-0.2 text-[9px] text-foreground">
                                                    {td("readyBadge")}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border/70 bg-background/50 p-3 space-y-2">
                                        <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground pb-1.5 border-b border-border/40">
                                            <span>{td("baristaDrinks")}</span>
                                            <span className="text-foreground font-mono">
                                                {td("itemsCount", { count: 2 })}
                                            </span>
                                        </div>
                                        <div className="space-y-1.5 text-xs">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <p className="font-medium text-foreground">
                                                        {td("oatFlatWhite")}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("extraShot")}
                                                    </p>
                                                </div>
                                                <span className="rounded bg-secondary px-1 py-0.2 text-[9px] text-foreground">
                                                    {td("readyBadge")}
                                                </span>
                                            </div>
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <p className="font-medium text-foreground">
                                                        {td("berryMacchiato")}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("coldFoam")}
                                                    </p>
                                                </div>
                                                <span className="rounded bg-secondary px-1 py-0.2 text-[9px] text-foreground">
                                                    {td("readyBadge")}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border/70 bg-background/50 p-3 flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground pb-1.5 border-b border-border/40">
                                                <span>
                                                    {td("checkSettlement")}
                                                </span>
                                                <span className="text-foreground font-mono">
                                                    {td("readyBadge")}
                                                </span>
                                            </div>
                                            <div className="mt-2 space-y-1 text-[11px]">
                                                <div className="flex justify-between text-muted-foreground">
                                                    <span>
                                                        {td("subtotal")}
                                                    </span>
                                                    <span className="font-mono text-foreground">
                                                        $124.50
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-muted-foreground">
                                                    <span>
                                                        {td("serviceCharge")}
                                                    </span>
                                                    <span className="font-mono text-foreground">
                                                        $12.45
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-xs font-bold text-foreground pt-1 border-t border-border/40">
                                                    <span>
                                                        {td("totalCheck")}
                                                    </span>
                                                    <span className="font-mono text-foreground">
                                                        $136.95
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveStation("tinaverify")
                                            }
                                            className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-foreground py-1.5 text-xs font-semibold text-background transition hover:bg-foreground/90"
                                        >
                                            <ShieldCheck className="size-3.5" />
                                            <span>
                                                {td("collectTinaVerify")}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2. KITCHEN KDS VIEW */}
                        {activeStation === "kitchen" && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <ChefHat className="size-4 text-foreground" />
                                        <h3 className="font-bold text-foreground text-xs sm:text-sm">
                                            {td("kdsHeading")}
                                        </h3>
                                    </div>
                                    <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        <Clock className="size-3" />{" "}
                                        {td("avgPrepBadge")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {resolvedKitchenItems.map(item => (
                                        <div
                                            key={item.id}
                                            className={cn(
                                                "flex flex-col justify-between rounded-xl border p-3 transition-colors",
                                                item.status === "ready"
                                                    ? "border-border bg-secondary/60"
                                                    : item.urgent
                                                      ? "border-border bg-secondary/60"
                                                      : "border-border/80 bg-background/60",
                                            )}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between text-[11px] font-medium">
                                                    <span
                                                        className={cn(
                                                            "rounded px-1.5 py-0.2 font-mono text-[10px]",
                                                            item.urgent
                                                                ? "bg-foreground text-background"
                                                                : "bg-secondary text-foreground",
                                                        )}
                                                    >
                                                        {td("qtyPrefix")}{" "}
                                                        {item.qty}
                                                    </span>
                                                    <span className="flex items-center gap-1 text-muted-foreground font-mono text-[10px]">
                                                        <Clock className="size-2.5" />{" "}
                                                        {item.time}
                                                    </span>
                                                </div>

                                                <div className="mt-2.5 flex items-center gap-2.5">
                                                    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border">
                                                        <Image
                                                            src={item.img}
                                                            alt={item.name}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-foreground text-xs leading-snug">
                                                            {item.name}
                                                        </h4>
                                                        <p className="text-[10px] text-foreground font-medium">
                                                            {item.mod}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleBumpItem(item.id)
                                                }
                                                className={cn(
                                                    "mt-3 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                                                    item.status === "ready"
                                                        ? "bg-foreground text-background hover:bg-foreground/90"
                                                        : "bg-secondary hover:bg-foreground hover:text-background text-foreground border border-border",
                                                )}
                                            >
                                                {item.status === "ready" ? (
                                                    <>
                                                        <Check className="size-3.5" />
                                                        <span>
                                                            {td(
                                                                "readyAtHotpass",
                                                            )}
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Bell className="size-3.5" />
                                                        <span>
                                                            {td(
                                                                "markItemReady",
                                                            )}
                                                        </span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 3. BARISTA VIEW */}
                        {activeStation === "barista" && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <Coffee className="size-4 text-muted-foreground" />
                                        <h3 className="font-bold text-foreground text-xs sm:text-sm">
                                            {td("baristaHeading")}
                                        </h3>
                                    </div>
                                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-medium text-foreground">
                                        {td("queueAvgBadge")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="rounded-xl border border-border bg-secondary/60 p-3 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                                                <span className="font-bold text-foreground">
                                                    T-08 • #1042
                                                </span>
                                                <span>{td("time45sAgo")}</span>
                                            </div>
                                            <div className="mt-2 flex items-center gap-2">
                                                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border">
                                                    <Image
                                                        src="/media/latte.jpg"
                                                        alt={td("latteAlt")}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div>
                                                    <h4 className="text-xs font-bold text-foreground">
                                                        {td(
                                                            "doubleOatFlatWhite",
                                                        )}
                                                    </h4>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("oatMilkExtraShot")}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center justify-between text-[10px] font-medium text-foreground pt-2 border-t border-border">
                                            <span className="flex items-center gap-1">
                                                <CheckCircle2 className="size-3" />{" "}
                                                {td("dispatched")}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {td("waiterAlerted")}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border/80 bg-background/50 p-3 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                                                <span className="font-bold text-foreground">
                                                    T-14 • #1045
                                                </span>
                                                <span>
                                                    {td("time2m10sAgo")}
                                                </span>
                                            </div>
                                            <div className="mt-2 flex items-center gap-2">
                                                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border">
                                                    <Image
                                                        src="/media/macchiato.jpg"
                                                        alt={td("macchiatoAlt")}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div>
                                                    <h4 className="text-xs font-bold text-foreground">
                                                        {td("caramelMacchiato")}
                                                    </h4>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("vanillaColdFoam")}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="mt-3 w-full rounded-lg bg-secondary hover:bg-foreground hover:text-background py-1.5 text-[11px] font-semibold text-foreground transition"
                                        >
                                            {td("markDrinkReady")}
                                        </button>
                                    </div>

                                    <div className="rounded-xl border border-border/80 bg-background/50 p-3 flex flex-col justify-between">
                                        <div>
                                            <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                                                <span className="font-bold text-foreground">
                                                    T-03 • #1046
                                                </span>
                                                <span>{td("justNow")}</span>
                                            </div>
                                            <div className="mt-2 flex items-center gap-2">
                                                <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border">
                                                    <Image
                                                        src="/media/cheesecake.jpg"
                                                        alt={td("pastryAlt")}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div>
                                                    <h4 className="text-xs font-bold text-foreground">
                                                        {td(
                                                            "pistachioCheesecake",
                                                        )}
                                                    </h4>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {td("bakeryCounter")}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="mt-3 w-full rounded-lg bg-secondary hover:bg-foreground hover:text-background py-1.5 text-[11px] font-semibold text-foreground transition"
                                        >
                                            {td("markReady")}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. TINAVERIFY */}
                        {activeStation === "tinaverify" && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck className="size-4 text-foreground" />
                                        <h3 className="font-bold text-foreground text-xs sm:text-sm">
                                            {td("tinaVerifyHeading")}
                                        </h3>
                                    </div>
                                    <span className="rounded-full bg-secondary border border-border px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                        {td("antiFraudActive")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                    <div className="rounded-xl border border-border/80 bg-background/60 p-4 space-y-3">
                                        <div className="flex items-center justify-between text-[11px]">
                                            <span className="font-mono text-muted-foreground">
                                                {td("transferSlipLabel")}
                                            </span>
                                            <span className="font-semibold text-foreground flex items-center gap-1">
                                                <CheckCircle2 className="size-3" />{" "}
                                                {td("bankConfirmed")}
                                            </span>
                                        </div>

                                        <div className="rounded-lg border border-border bg-secondary/30 p-2.5 space-y-1.5 font-mono text-[11px]">
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {td("txRefLabel")}
                                                </span>
                                                <span className="font-bold text-foreground">
                                                    FT24090889218
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {td("senderLabel")}
                                                </span>
                                                <span className="text-foreground">
                                                    {td("senderName")}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-muted-foreground">
                                                    {td("amountPaidLabel")}
                                                </span>
                                                <span className="font-bold text-foreground font-mono">
                                                    $136.95
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleRunSimulation}
                                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-foreground py-2 text-xs font-semibold text-background hover:bg-foreground/90 transition"
                                        >
                                            <RefreshCw
                                                className={cn(
                                                    "size-3",
                                                    isSimulating &&
                                                        "animate-spin",
                                                )}
                                            />
                                            <span>{td("revalidateBtn")}</span>
                                        </button>
                                    </div>

                                    <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-border">
                                        <Image
                                            src="/images/landing/tinaverify_audit.jpg"
                                            alt={td("tinaVerifyConsoleAlt")}
                                            fill
                                            className="object-cover"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent flex items-end p-3">
                                            <p className="text-[11px] font-mono text-white font-medium">
                                                {td("cryptoLockedMsg")}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 5. CASHIER VIEW */}
                        {activeStation === "cashier" && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
                                    <div className="flex items-center gap-2">
                                        <Receipt className="size-4 text-foreground" />
                                        <h3 className="font-bold text-foreground text-xs sm:text-sm">
                                            {td("cashierHeading")}
                                        </h3>
                                    </div>
                                    <span className="rounded-lg bg-secondary px-2.5 py-0.5 text-[10px] font-mono text-foreground">
                                        {td("shiftBadge")}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                    <div className="rounded-xl border border-border/80 bg-background/50 p-3">
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            {td("openTableChecks")}
                                        </span>
                                        <div className="mt-1.5 flex items-baseline gap-1.5">
                                            <span className="text-xl font-bold text-foreground font-mono">
                                                {td("checksCount")}
                                            </span>
                                        </div>
                                        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                                            <div className="flex justify-between">
                                                <span>{td("table02")}</span>
                                                <span className="font-mono text-foreground">
                                                    $82.00
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>{td("table08")}</span>
                                                <span className="font-mono text-foreground">
                                                    $136.95{" "}
                                                    {td("settledSuffix")}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border/80 bg-background/50 p-3">
                                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            {td("recordedCashDrops")}
                                        </span>
                                        <div className="mt-1.5 flex items-baseline gap-1.5">
                                            <span className="text-xl font-bold text-foreground font-mono">
                                                $940.00
                                            </span>
                                        </div>
                                        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                                            <div className="flex justify-between">
                                                <span>{td("drop12")}</span>
                                                <span className="font-mono text-foreground">
                                                    $320.00 ✓
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>{td("drop13")}</span>
                                                <span className="font-mono text-foreground">
                                                    $620.00 ✓
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border bg-secondary/50 p-3 flex flex-col justify-between">
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
                                                {td("operationalClose")}
                                            </span>
                                            <p className="mt-1 text-[11px] text-muted-foreground">
                                                {td("operationalCloseDesc")}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className="mt-2 w-full rounded-lg bg-foreground py-1.5 text-xs font-semibold text-background hover:bg-foreground/90 transition"
                                        >
                                            {td("generateShiftReport")}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Interactive Timeline Bar */}
                        <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                                <Flame className="size-3.5 text-foreground" />
                                <span>{td("timelineLabel")}</span>
                                <span className="font-medium text-foreground">
                                    {td("timelineFlow")}
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                {stations.map(s => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() => setActiveStation(s.id)}
                                        className={cn(
                                            "size-2 rounded-full transition-all cursor-pointer",
                                            activeStation === s.id
                                                ? "w-5 bg-foreground"
                                                : "bg-muted-foreground/30 hover:bg-muted-foreground/60",
                                        )}
                                        aria-label={td("goToStationAria", {
                                            label: s.label,
                                        })}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
