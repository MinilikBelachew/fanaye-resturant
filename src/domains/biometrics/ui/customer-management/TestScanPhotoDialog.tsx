"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import {
    AlertCircle,
    CheckCircle2,
    Upload,
    UserCheck,
    Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { BiometricScanResult } from "./biometricsHelpers";

export function TestScanPhotoDialog({
    open,
    onOpenChange,
    testPhoto,
    testPhotoPreview,
    testScanResult,
    testFileInputRef,
    onPickTestPhoto,
    onReset,
    isScanning,
    onRunScan,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    testPhoto: File | null;
    testPhotoPreview: string | null;
    testScanResult: BiometricScanResult | null;
    testFileInputRef: RefObject<HTMLInputElement | null>;
    onPickTestPhoto: (file: File) => void;
    onReset: () => void;
    isScanning: boolean;
    onRunScan: () => void;
}) {
    const tBio = useTranslations("biometrics");
    return (
        <Dialog
            open={open}
            onOpenChange={nextOpen => {
                onOpenChange(nextOpen);
                if (!nextOpen) onReset();
            }}
        >
            <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Upload className="size-4 text-blue-500" />
                        {tBio("testScanTitle")}
                    </DialogTitle>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {tBio("testScanDesc")}
                    </p>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div
                        onClick={() => testFileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-950 transition flex flex-col items-center justify-center min-h-[140px]"
                    >
                        {testPhotoPreview ? (
                            <img
                                src={testPhotoPreview}
                                alt={tBio("previewAlt")}
                                className="size-32 rounded-xl object-cover shadow"
                            />
                        ) : (
                            <div className="space-y-1.5 text-slate-500">
                                <Upload className="size-8 mx-auto text-slate-400" />
                                <p className="text-xs font-medium">
                                    {tBio("clickSelectPhoto")}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                    {tBio("acceptedFormats")}
                                </p>
                            </div>
                        )}
                        <input
                            ref={testFileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                                const f = e.target.files?.[0];
                                if (f) onPickTestPhoto(f);
                            }}
                        />
                    </div>

                    {testScanResult && (
                        <div
                            className={`p-3.5 rounded-xl text-xs space-y-1.5 border ${
                                testScanResult.error
                                    ? "bg-rose-950/30 border-rose-800 text-rose-300"
                                    : testScanResult.status === "RETURNING"
                                      ? "bg-emerald-950/30 border-emerald-700 text-emerald-200"
                                      : "bg-blue-950/30 border-blue-700 text-blue-200"
                            }`}
                        >
                            {testScanResult.error ? (
                                <p className="font-semibold flex items-center gap-1.5">
                                    <AlertCircle className="size-4 text-rose-400" />
                                    {testScanResult.message}
                                </p>
                            ) : testScanResult.status === "RETURNING" ? (
                                <>
                                    <p className="font-bold text-sm text-emerald-300 flex items-center gap-1.5">
                                        <CheckCircle2 className="size-4 text-emerald-400" />
                                        {tBio("returningRecognized")}
                                    </p>
                                    <p className="text-slate-200 font-semibold">
                                        {testScanResult.customer?.displayName ||
                                            testScanResult.customer
                                                ?.customerCode}
                                    </p>
                                    <div className="flex gap-4 text-[11px] text-slate-300 pt-1">
                                        <span>
                                            {tBio("visitsLabel")}{" "}
                                            <strong>
                                                {
                                                    testScanResult.customer
                                                        ?.totalVisits
                                                }
                                            </strong>
                                        </span>
                                        <span>
                                            {tBio("matchLabel")}{" "}
                                            <strong>
                                                {(
                                                    (testScanResult.matchScore ??
                                                        0) * 100
                                                ).toFixed(1)}
                                                %
                                            </strong>
                                        </span>
                                        <span>
                                            {tBio("tierLabel")}{" "}
                                            <strong>
                                                {
                                                    testScanResult.customer
                                                        ?.vipTier
                                                }
                                            </strong>
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p className="font-bold text-sm text-blue-300 flex items-center gap-1.5">
                                        <UserCheck className="size-4 text-blue-400" />
                                        {tBio("newGuestEnrolled")}
                                    </p>
                                    <p className="text-slate-200">
                                        {tBio("codeLabel")}{" "}
                                        <strong className="font-mono text-amber-400">
                                            #
                                            {
                                                testScanResult.customer
                                                    ?.customerCode
                                            }
                                        </strong>
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        {tBio("assignedFirstVisit")}
                                    </p>
                                </>
                            )}
                        </div>
                    )}

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                        >
                            {tBio("close")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            disabled={!testPhoto || isScanning}
                            onClick={onRunScan}
                            className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
                        >
                            <Zap className="size-3.5 fill-current" />
                            {isScanning
                                ? tBio("scanningBtn")
                                : tBio("executeScan")}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}
