"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import {
    AlertCircle,
    Camera,
    Check,
    CheckCircle2,
    Clock,
    Crown,
    Edit2,
    Maximize2,
    Minimize2,
    Plus,
    Radio,
    RefreshCw,
    Sparkles,
    Star,
    Tag,
    UserCheck,
    Volume2,
    VolumeX,
    Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { CustomerBiometricProfile } from "@/context/services/biometricsApi";
import type { BiometricScanResult } from "./biometricsHelpers";

type ActivePerks = {
    tierLabel: string;
    discountLabel: string;
    badgeColor: string;
    nextTierText: string;
    progressPercent: number;
};

export function LiveCameraScannerCard({
    isTheaterMode,
    setIsTheaterMode,
    videoDevices,
    selectedDeviceId,
    onDeviceChange,
    soundEnabled,
    setSoundEnabled,
    autoScanEnabled,
    setAutoScanEnabled,
    onCaptureSnapshot,
    isScanning,
    liveVideoRef,
    liveCanvasRef,
    scanPulse,
    lastActivityTime,
    liveScanResult,
    activePerks,
    onOpenEdit,
}: {
    isTheaterMode: boolean;
    setIsTheaterMode: (value: boolean) => void;
    videoDevices: MediaDeviceInfo[];
    selectedDeviceId: string;
    onDeviceChange: (id: string) => void;
    soundEnabled: boolean;
    setSoundEnabled: (value: boolean) => void;
    autoScanEnabled: boolean;
    setAutoScanEnabled: (value: boolean) => void;
    onCaptureSnapshot: () => void;
    isScanning: boolean;
    liveVideoRef: RefObject<HTMLVideoElement | null>;
    liveCanvasRef: RefObject<HTMLCanvasElement | null>;
    scanPulse: boolean;
    lastActivityTime: string | null;
    liveScanResult: BiometricScanResult | null;
    activePerks: ActivePerks | null;
    onOpenEdit: (c: CustomerBiometricProfile) => void;
}) {
    const tBio = useTranslations("biometrics");
    return (
        <Card
            className={`border-2 border-emerald-500/80 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 ${isTheaterMode ? "ring-4 ring-emerald-500/20" : ""}`}
        >
            <div className="p-4 sm:p-5">
                {/* HUD Header Toolbar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                        <span className="relative flex size-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full size-3 bg-emerald-500"></span>
                        </span>
                        <div>
                            <h3 className="font-bold text-base tracking-wide flex items-center gap-2">
                                {tBio("liveFeedTitle")}
                                <Badge
                                    variant="outline"
                                    className="border-emerald-500 text-emerald-400 font-mono text-[10px]"
                                >
                                    YuNet + MiniFASNet + SFace
                                </Badge>
                            </h3>
                            <p className="text-xs text-slate-400">
                                {tBio("liveFeedDesc")}
                            </p>
                        </div>
                    </div>

                    {/* HUD Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                        {videoDevices.length > 1 && (
                            <Select
                                value={selectedDeviceId}
                                onValueChange={onDeviceChange}
                            >
                                <SelectTrigger className="h-8 text-xs bg-slate-900 border-slate-700 text-slate-200 w-36">
                                    <SelectValue
                                        placeholder={tBio("cameraPlaceholder")}
                                    />
                                </SelectTrigger>
                                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                                    {videoDevices.map((d, idx) => (
                                        <SelectItem
                                            key={d.deviceId || idx}
                                            value={d.deviceId}
                                            className="text-xs"
                                        >
                                            {d.label ||
                                                `${tBio("cameraPlaceholder")} ${idx + 1}`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            title={
                                soundEnabled
                                    ? tBio("audioEnabledTitle")
                                    : tBio("audioMutedTitle")
                            }
                            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800"
                        >
                            {soundEnabled ? (
                                <Volume2 className="size-4 text-emerald-400" />
                            ) : (
                                <VolumeX className="size-4 text-slate-500" />
                            )}
                        </Button>

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setIsTheaterMode(!isTheaterMode)}
                            title={
                                isTheaterMode
                                    ? tBio("exitTheater")
                                    : tBio("expandTheater")
                            }
                            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800"
                        >
                            {isTheaterMode ? (
                                <Minimize2 className="size-4" />
                            ) : (
                                <Maximize2 className="size-4" />
                            )}
                        </Button>

                        <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer text-slate-300 hover:text-white px-2 py-1 bg-slate-900/60 rounded border border-slate-800">
                            <input
                                type="checkbox"
                                checked={autoScanEnabled}
                                onChange={e =>
                                    setAutoScanEnabled(e.target.checked)
                                }
                                className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 size-3.5"
                            />
                            <span>{tBio("autoScan")}</span>
                        </label>

                        {/* Instant Snap Button */}
                        <Button
                            size="sm"
                            onClick={onCaptureSnapshot}
                            disabled={isScanning}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5 h-8 px-3 shadow"
                        >
                            <Zap className="size-3.5 fill-current" />
                            {isScanning
                                ? tBio("scanningBtn")
                                : tBio("instantSnapBtn")}
                        </Button>
                    </div>
                </div>

                {/* Split View: Video Stream + Live VIP Intelligence Card */}
                <div
                    className={`grid grid-cols-1 lg:grid-cols-12 gap-5 mt-4 items-stretch ${isTheaterMode ? "min-h-[480px]" : ""}`}
                >
                    {/* Video Stream Container */}
                    <div className="lg:col-span-7 relative rounded-xl overflow-hidden bg-black aspect-video max-h-[420px] border border-slate-800 flex items-center justify-center shadow-inner">
                        <video
                            ref={liveVideoRef}
                            autoPlay
                            playsInline
                            muted
                            onLoadedMetadata={() => {
                                if (liveVideoRef.current) {
                                    liveVideoRef.current.play().catch(() => {});
                                }
                            }}
                            className="w-full h-full object-cover"
                            style={{ transform: "scaleX(-1)" }}
                        />
                        <canvas ref={liveCanvasRef} className="hidden" />

                        {/* HUD Crosshairs */}
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-8">
                            <div
                                className={`size-48 sm:size-56 border-2 border-dashed rounded-2xl transition-all duration-300 flex items-center justify-center ${
                                    scanPulse
                                        ? "border-emerald-400 scale-105 shadow-[0_0_25px_rgba(16,185,129,0.7)]"
                                        : "border-emerald-500/35"
                                }`}
                            >
                                <div className="size-4 border-t-2 border-l-2 border-emerald-400 absolute top-2 left-2" />
                                <div className="size-4 border-t-2 border-r-2 border-emerald-400 absolute top-2 right-2" />
                                <div className="size-4 border-b-2 border-l-2 border-emerald-400 absolute bottom-2 left-2" />
                                <div className="size-4 border-b-2 border-r-2 border-emerald-400 absolute bottom-2 right-2" />
                            </div>
                        </div>

                        <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-mono flex items-center gap-2 border border-slate-700/60">
                            <Radio className="size-3 text-emerald-400 animate-pulse" />
                            <span>{tBio("liveStreamBadge")}</span>
                        </div>

                        {lastActivityTime && (
                            <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-0.5 rounded text-[10px] font-mono text-slate-300 border border-slate-800">
                                {tBio("lastRecognitionPrefix")}{" "}
                                {lastActivityTime}
                            </div>
                        )}
                    </div>

                    {/* Live Recognition & VIP Perks Intelligence Card */}
                    <div className="lg:col-span-5 bg-slate-900/95 rounded-xl p-4 sm:p-5 border border-slate-800 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
                                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                                    <Sparkles className="size-3.5 text-amber-400" />
                                    {tBio("liveIntelligenceTitle")}
                                </span>
                                {isScanning && (
                                    <span className="text-emerald-400 font-mono text-[11px] flex items-center gap-1">
                                        <RefreshCw className="size-3 animate-spin" />
                                        {tBio("extractingEmbedding")}
                                    </span>
                                )}
                            </div>

                            {liveScanResult ? (
                                <div className="mt-3 space-y-3">
                                    {liveScanResult.error ? (
                                        <div className="p-3.5 bg-rose-950/40 border border-rose-800 rounded-xl text-rose-300 text-xs space-y-1">
                                            <p className="font-semibold flex items-center gap-1.5">
                                                <AlertCircle className="size-4 text-rose-400" />
                                                {liveScanResult.message ||
                                                    tBio("faceScanningError")}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                                {tBio("antiSpoofingHint")}
                                            </p>
                                        </div>
                                    ) : liveScanResult.status ===
                                      "NO_FACE_DETECTED" ? (
                                        <div className="p-5 bg-slate-950/60 border border-slate-800/80 rounded-xl text-slate-400 text-xs text-center space-y-2">
                                            <Radio className="size-6 text-emerald-500/70 animate-pulse mx-auto" />
                                            <p className="font-medium text-slate-300">
                                                {tBio("searchingView")}
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                                {tBio("autoIdentifiedHint")}
                                            </p>
                                        </div>
                                    ) : liveScanResult.status ===
                                      "RETURNING" ? (
                                        <div className="p-4 bg-emerald-950/40 border border-emerald-700/60 rounded-xl text-emerald-200 text-xs space-y-3 shadow-lg">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-sm text-emerald-300 flex items-center gap-1.5">
                                                    <CheckCircle2 className="size-4 text-emerald-400" />
                                                    {tBio("returningVerified")}
                                                </span>
                                                <span className="font-bold px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-xs flex items-center gap-1">
                                                    <Star className="size-3 fill-current text-amber-400" />
                                                    {tBio("visitNumberPrefix", {
                                                        number:
                                                            liveScanResult
                                                                .customer
                                                                ?.totalVisits ??
                                                            0,
                                                    })}
                                                </span>
                                            </div>

                                            {/* Customer Avatar & Identity */}
                                            <div className="flex items-center gap-3">
                                                <div className="size-14 rounded-xl overflow-hidden bg-slate-800 border-2 border-emerald-500/60 shrink-0 shadow">
                                                    {liveScanResult.customer
                                                        ?.avatarUrl ? (
                                                        <img
                                                            src={
                                                                liveScanResult
                                                                    .customer
                                                                    .avatarUrl
                                                            }
                                                            alt={tBio(
                                                                "faceSnapshotAlt",
                                                            )}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <UserCheck className="size-8 text-emerald-400 m-auto mt-2.5" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="text-white text-base font-bold">
                                                        {liveScanResult.customer
                                                            ?.displayName ||
                                                            liveScanResult
                                                                .customer
                                                                ?.customerCode}
                                                    </div>
                                                    <div className="text-[11px] font-mono text-slate-400">
                                                        #
                                                        {
                                                            liveScanResult
                                                                .customer
                                                                ?.customerCode
                                                        }
                                                    </div>
                                                </div>
                                            </div>

                                            {/* VIP Tier & Discount Status Callout */}
                                            {activePerks && (
                                                <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <Badge
                                                            className={`${activePerks.badgeColor} text-[11px] font-semibold gap-1`}
                                                        >
                                                            <Crown className="size-3" />
                                                            {
                                                                activePerks.tierLabel
                                                            }
                                                        </Badge>
                                                        <span className="text-amber-400 font-bold text-xs flex items-center gap-1">
                                                            <Tag className="size-3" />
                                                            {
                                                                activePerks.discountLabel
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <div className="flex justify-between text-[10px] text-slate-400">
                                                            <span>
                                                                {tBio(
                                                                    "loyaltyProgression",
                                                                )}
                                                            </span>
                                                            <span className="text-slate-300 font-medium">
                                                                {
                                                                    activePerks.nextTierText
                                                                }
                                                            </span>
                                                        </div>
                                                        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                                            <div
                                                                className="bg-gradient-to-r from-amber-500 to-emerald-400 h-1.5 rounded-full transition-all duration-500"
                                                                style={{
                                                                    width: `${activePerks.progressPercent}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Debounced Session Notice */}
                                            <div className="flex items-center gap-2 text-[11px]">
                                                {liveScanResult.isNewDiningSession ===
                                                false ? (
                                                    <span className="px-2 py-0.5 bg-blue-500/10 text-blue-300 border border-blue-500/30 rounded flex items-center gap-1">
                                                        <Clock className="size-3" />
                                                        {tBio(
                                                            "currentMealDebounce",
                                                        )}
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 rounded flex items-center gap-1">
                                                        <Check className="size-3" />
                                                        {tBio(
                                                            "newVisitIncremented",
                                                        )}
                                                    </span>
                                                )}
                                            </div>

                                            {liveScanResult.customer?.notes && (
                                                <div className="p-2 bg-slate-900/80 rounded border border-slate-800 text-[11px] text-amber-200">
                                                    <strong className="text-amber-400">
                                                        {tBio(
                                                            "preferencesPrefix",
                                                        )}
                                                    </strong>{" "}
                                                    {
                                                        liveScanResult.customer
                                                            .notes
                                                    }
                                                </div>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    if (
                                                        liveScanResult.customer
                                                    ) {
                                                        onOpenEdit(
                                                            liveScanResult.customer,
                                                        );
                                                    }
                                                }}
                                                className="w-full mt-1 border-emerald-600/60 text-emerald-300 hover:bg-emerald-950/40 text-xs h-7 gap-1.5"
                                            >
                                                <Edit2 className="size-3" />
                                                {tBio("editProfilePreferences")}
                                            </Button>
                                        </div>
                                    ) : liveScanResult.status === "NEW" ? (
                                        <div className="p-4 bg-blue-950/40 border border-blue-700/60 rounded-xl text-blue-200 text-xs space-y-3 shadow-lg">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-sm text-blue-300 flex items-center gap-1.5">
                                                    <UserCheck className="size-4 text-blue-400" />
                                                    {tBio("newGuestEnrolled")}
                                                </span>
                                                <span className="font-bold px-2.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded-full text-xs">
                                                    {tBio("firstVisitBadge")}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="size-14 rounded-xl overflow-hidden bg-slate-800 border-2 border-blue-500/60 shrink-0 shadow">
                                                    {liveScanResult.customer
                                                        ?.avatarUrl ? (
                                                        <img
                                                            src={
                                                                liveScanResult
                                                                    .customer
                                                                    .avatarUrl
                                                            }
                                                            alt={tBio(
                                                                "faceSnapshotAlt",
                                                            )}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <UserCheck className="size-8 text-blue-400 m-auto mt-2.5" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-white text-sm">
                                                        {tBio(
                                                            "generatedCodePrefix",
                                                        )}{" "}
                                                        <strong className="font-mono text-amber-400 text-base">
                                                            #
                                                            {
                                                                liveScanResult
                                                                    .customer
                                                                    ?.customerCode
                                                            }
                                                        </strong>
                                                    </p>
                                                    <p className="text-[11px] text-slate-300 mt-0.5">
                                                        {tBio(
                                                            "snapshotRecordedHint",
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            {liveScanResult.customer && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => {
                                                        if (
                                                            liveScanResult.customer
                                                        ) {
                                                            onOpenEdit(
                                                                liveScanResult.customer,
                                                            );
                                                        }
                                                    }}
                                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs h-8 gap-1.5"
                                                >
                                                    <Plus className="size-3.5" />
                                                    {tBio("attachNameVip")}
                                                </Button>
                                            )}
                                        </div>
                                    ) : null}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-slate-500 space-y-1.5">
                                    <Camera className="size-8 mx-auto text-slate-600 mb-1" />
                                    <p className="text-xs font-medium text-slate-400">
                                        {tBio("waitingForFace")}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        {tBio("waitingHint")}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
                            <span>{tBio("antiSpoofingFooter")}</span>
                            <span>{tBio("matchThresholdFooter")}</span>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}
