"use client";

import type { FormEvent, RefObject } from "react";
import { useTranslations } from "next-intl";
import { Camera, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { CustomerVipTier } from "@/context/services/biometricsApi";

export function EnrollCustomerDialog({
    open,
    onOpenChange,
    onResetForm,
    createPhoto,
    createPhotoPreview,
    onClearPhoto,
    onPickPhotoFile,
    fileInputRef,
    isCreateCameraActive,
    createVideoRef,
    createCanvasRef,
    onStartCreateCamera,
    onTakeCreateSnapshot,
    onStopCreateCamera,
    createName,
    onChangeName,
    createPhone,
    onChangePhone,
    createTier,
    onChangeTier,
    createNotes,
    onChangeNotes,
    isCreating,
    onSubmit,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onResetForm: () => void;
    createPhoto: File | null;
    createPhotoPreview: string | null;
    onClearPhoto: () => void;
    onPickPhotoFile: (file: File) => void;
    fileInputRef: RefObject<HTMLInputElement | null>;
    isCreateCameraActive: boolean;
    createVideoRef: RefObject<HTMLVideoElement | null>;
    createCanvasRef: RefObject<HTMLCanvasElement | null>;
    onStartCreateCamera: () => void;
    onTakeCreateSnapshot: () => void;
    onStopCreateCamera: () => void;
    createName: string;
    onChangeName: (value: string) => void;
    createPhone: string;
    onChangePhone: (value: string) => void;
    createTier: CustomerVipTier;
    onChangeTier: (value: CustomerVipTier) => void;
    createNotes: string;
    onChangeNotes: (value: string) => void;
    isCreating: boolean;
    onSubmit: (e: FormEvent) => void;
}) {
    const tBio = useTranslations("biometrics");
    return (
        <Dialog
            open={open}
            onOpenChange={nextOpen => {
                onOpenChange(nextOpen);
                if (!nextOpen) onResetForm();
            }}
        >
            <DialogContent className="sm:max-w-lg bg-white dark:bg-slate-900">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Plus className="size-4 text-amber-500" />
                        {tBio("enrollDialogTitle")}
                    </DialogTitle>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {tBio("enrollDialogDesc")}
                    </p>
                </DialogHeader>

                <form onSubmit={onSubmit} className="space-y-4 py-2">
                    <div>
                        <Label className="text-xs">
                            {tBio("portraitLabel")}
                        </Label>

                        <div className="mt-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 text-center bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center min-h-[160px]">
                            {createPhotoPreview ? (
                                <div className="relative">
                                    <img
                                        src={createPhotoPreview}
                                        alt={tBio("previewAlt")}
                                        className="size-36 rounded-xl object-cover shadow"
                                    />
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        onClick={onClearPhoto}
                                        className="absolute -top-2 -right-2 size-6 p-0 rounded-full"
                                    >
                                        &times;
                                    </Button>
                                </div>
                            ) : isCreateCameraActive ? (
                                <div className="space-y-2">
                                    <div className="relative size-40 rounded-xl overflow-hidden bg-black mx-auto">
                                        <video
                                            ref={createVideoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full h-full object-cover mirror"
                                            style={{
                                                transform: "scaleX(-1)",
                                            }}
                                        />
                                        <canvas
                                            ref={createCanvasRef}
                                            className="hidden"
                                        />
                                    </div>
                                    <div className="flex gap-2 justify-center">
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={onTakeCreateSnapshot}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
                                        >
                                            <Camera className="size-3.5" />
                                            {tBio("snapPhoto")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={onStopCreateCamera}
                                            className="text-xs"
                                        >
                                            {tBio("cancel")}
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    <Camera className="size-8 text-slate-400 mx-auto" />
                                    <p className="text-xs text-slate-500">
                                        {tBio("webcamPrompt")}
                                    </p>
                                    <div className="flex items-center justify-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={onStartCreateCamera}
                                            className="gap-1.5 text-xs border-slate-300 dark:border-slate-700"
                                        >
                                            <Camera className="size-3.5 text-amber-500" />
                                            {tBio("useCamera")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                            className="gap-1.5 text-xs border-slate-300 dark:border-slate-700"
                                        >
                                            <Upload className="size-3.5 text-blue-500" />
                                            {tBio("chooseFile")}
                                        </Button>
                                    </div>
                                </div>
                            )}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (f) onPickPhotoFile(f);
                                }}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs">
                                {tBio("enrollNameLabel")}
                            </Label>
                            <Input
                                value={createName}
                                onChange={e => onChangeName(e.target.value)}
                                placeholder={tBio("enrollNamePlaceholder")}
                                className="mt-1 text-sm"
                            />
                        </div>
                        <div>
                            <Label className="text-xs">
                                {tBio("phoneLabel")}
                            </Label>
                            <Input
                                value={createPhone}
                                onChange={e => onChangePhone(e.target.value)}
                                placeholder={tBio("optional")}
                                className="mt-1 text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs">
                                {tBio("vipStatusLabel")}
                            </Label>
                            <Select
                                value={createTier}
                                onValueChange={val =>
                                    onChangeTier(val as CustomerVipTier)
                                }
                            >
                                <SelectTrigger className="mt-1 text-sm">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="REGULAR">
                                        {tBio("tierRegular")}
                                    </SelectItem>
                                    <SelectItem value="VIP">
                                        {tBio("tierVip")}
                                    </SelectItem>
                                    <SelectItem value="VVIP">
                                        {tBio("tierVvip")}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label className="text-xs">
                                {tBio("initialNotesLabel")}
                            </Label>
                            <Input
                                value={createNotes}
                                onChange={e => onChangeNotes(e.target.value)}
                                placeholder={tBio("initialNotesPlaceholder")}
                                className="mt-1 text-sm"
                            />
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                onOpenChange(false);
                                onResetForm();
                            }}
                        >
                            {tBio("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isCreating || !createPhoto}
                            className="bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            {isCreating
                                ? tBio("extractingVector")
                                : tBio("enrollCustomer")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
