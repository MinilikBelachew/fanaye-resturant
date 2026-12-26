"use client";

import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Edit2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import type {
    CustomerBiometricProfile,
    CustomerVipTier,
} from "@/context/services/biometricsApi";

export function EditCustomerDialog({
    open,
    onOpenChange,
    selectedCustomer,
    editName,
    onChangeName,
    editPhone,
    onChangePhone,
    editTier,
    onChangeTier,
    editNotes,
    onChangeNotes,
    isUpdating,
    onSubmit,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedCustomer: CustomerBiometricProfile | null;
    editName: string;
    onChangeName: (value: string) => void;
    editPhone: string;
    onChangePhone: (value: string) => void;
    editTier: CustomerVipTier;
    onChangeTier: (value: CustomerVipTier) => void;
    editNotes: string;
    onChangeNotes: (value: string) => void;
    isUpdating: boolean;
    onSubmit: (e: FormEvent) => void;
}) {
    const tBio = useTranslations("biometrics");
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Edit2 className="size-4 text-amber-500" />
                        {tBio("editDialogTitle", {
                            code: selectedCustomer?.customerCode ?? "",
                        })}
                    </DialogTitle>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {tBio("editDialogDesc")}
                    </p>
                </DialogHeader>

                <form onSubmit={onSubmit} className="space-y-3.5 py-2">
                    <div>
                        <Label className="text-xs">
                            {tBio("fullNameLabel")}
                        </Label>
                        <Input
                            value={editName}
                            onChange={e => onChangeName(e.target.value)}
                            placeholder={tBio("editNamePlaceholder")}
                            className="mt-1 text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <Label className="text-xs">
                                {tBio("phoneLabel")}
                            </Label>
                            <Input
                                value={editPhone}
                                onChange={e => onChangePhone(e.target.value)}
                                placeholder="+251 9..."
                                className="mt-1 text-sm"
                            />
                        </div>

                        <div>
                            <Label className="text-xs">
                                {tBio("vipStatusLabel")}
                            </Label>
                            <Select
                                value={editTier}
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
                    </div>

                    <div>
                        <Label className="text-xs">
                            {tBio("preferencesLabel")}
                        </Label>
                        <Textarea
                            value={editNotes}
                            onChange={e => onChangeNotes(e.target.value)}
                            placeholder={tBio("preferencesPlaceholder")}
                            rows={2}
                            className="mt-1 text-xs"
                        />
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenChange(false)}
                        >
                            {tBio("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={isUpdating}
                            className="bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            {isUpdating ? tBio("saving") : tBio("saveProfile")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
