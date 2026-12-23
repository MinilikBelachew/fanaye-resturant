import DualCalendarDateField from "@/components/custom/molecules/DualCalendarDateField";
import { Input } from "@/components/ui/input";
import { EthiopianPhoneInput } from "@/components/ui/ethiopian-phone-input";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import type { StaffPersonalSectionProps } from "../types/staffSheet.types";
import StaffPhotoUpload from "../components/StaffPhotoUpload";
import CredentialsSection from "./CredentialsSection";
import RoleAssignmentSection from "./RoleAssignmentSection";
import VehicleInfoSection from "./VehicleInfoSection";

export default function PersonalInfoSection({
    t,
    isAmharic,
    photoPreviewUrl,
    nameValue,
    uploadingPhoto,
    handlePhotoFileChange,
    form,
    setPhotoPreviewUrl,
    role,
    isEditMode,
    editingStaff,
    showPassword,
    showPin,
    setShowPassword,
    setShowPin,
    allRoles,
}: StaffPersonalSectionProps) {
    return (
        <>
            <div className="space-y-4">
                <div className="flex items-center justify-between pb-1 border-b border-hairline/60">
                    <h3 className="text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
                        {t("personalRoleDetails")}
                    </h3>
                    <span className="text-[11px] font-medium text-slate-400">
                        {isAmharic ? "ደረጃ 1 ከ 3" : "Step 1 of 3"}
                    </span>
                </div>

                <StaffPhotoUpload
                    t={t}
                    isAmharic={isAmharic}
                    photoPreviewUrl={photoPreviewUrl}
                    nameValue={nameValue}
                    uploadingPhoto={uploadingPhoto}
                    handlePhotoFileChange={handlePhotoFileChange}
                    form={form}
                    setPhotoPreviewUrl={setPhotoPreviewUrl}
                />

                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("fullName")}{" "}
                                <span className="text-primary">*</span>
                            </FormLabel>
                            <FormControl>
                                <Input
                                    placeholder={t("fullNamePlaceholder")}
                                    className="h-10 rounded-[10px]"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>
                                    {t("phoneNumber")}
                                    {role === "driver" ? (
                                        <span className="text-primary ml-1">
                                            *
                                        </span>
                                    ) : null}
                                </FormLabel>
                                <FormControl>
                                    <EthiopianPhoneInput
                                        id="staff-phone"
                                        name={field.name}
                                        ref={field.ref}
                                        value={field.value || ""}
                                        onChange={val => {
                                            const digits = val.replace(
                                                /\D/g,
                                                "",
                                            );
                                            if (digits.length <= 3) {
                                                field.onChange("");
                                            } else {
                                                field.onChange(val);
                                            }
                                        }}
                                        onBlur={field.onBlur}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <CredentialsSection
                        t={t}
                        form={form}
                        role={role}
                        isEditMode={isEditMode}
                        editingStaff={editingStaff}
                        showPassword={showPassword}
                        showPin={showPin}
                        setShowPassword={setShowPassword}
                        setShowPin={setShowPin}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("email")}{" "}
                                <span className="text-primary">*</span>
                            </FormLabel>
                            <FormControl>
                                <Input
                                    type="email"
                                    placeholder={t("emailPlaceholder")}
                                    className="h-10 rounded-[10px]"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="hireDate"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("hireDate")}</FormLabel>
                            <FormControl>
                                <DualCalendarDateField
                                    id="staff-hireDate"
                                    value={field.value || null}
                                    onChange={ymd => field.onChange(ymd ?? "")}
                                    className="w-full"
                                    placeholder={t("hireDateHint")}
                                />
                            </FormControl>
                            <p className="text-[12px] text-slate-gray">
                                {t("hireDateHint")}
                            </p>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <RoleAssignmentSection t={t} form={form} allRoles={allRoles} />
            </div>

            <VehicleInfoSection form={form} role={role} />
        </>
    );
}
