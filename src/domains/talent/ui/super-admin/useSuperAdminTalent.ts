"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import {
    useCreateSuperAdminTalentProfileMutation,
    useListSuperAdminTalentProfilesQuery,
    useListSuperAdminTalentRequestsQuery,
    useUpdateSuperAdminTalentProfileMutation,
    useUpdateSuperAdminTalentRequestMutation,
    type TalentAvailability,
    type TalentProfile,
    type TalentProfileStatus,
    type TalentRequestStatus,
    type TalentRoleCategory,
} from "@/context/services/talentApi";
import { toast } from "@/lib/toast";

export function useSuperAdminTalent() {
    const t = useTranslations("talentExtra");
    const [tab, setTab] = useState<"pool" | "requests">("pool");

    const [poolPage, setPoolPage] = useState(1);
    const [poolStatus, setPoolStatus] = useState<"ALL" | TalentProfileStatus>(
        "ALL",
    );
    const [poolSearch, setPoolSearch] = useState("");
    const [sheetOpen, setSheetOpen] = useState(false);
    const [editing, setEditing] = useState<TalentProfile | null>(null);

    const [fullName, setFullName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [roleCategory, setRoleCategory] =
        useState<TalentRoleCategory>("CHEF");
    const [roleTitle, setRoleTitle] = useState("");
    const [location, setLocation] = useState(t("sheet.defaultLocation"));
    const [yearsExperience, setYearsExperience] = useState(2);
    const [availability, setAvailability] =
        useState<TalentAvailability>("FULL_TIME");
    const [skillsText, setSkillsText] = useState("");
    const [bio, setBio] = useState("");
    const [photoUrl, setPhotoUrl] = useState("");
    const [profileStatus, setProfileStatus] =
        useState<TalentProfileStatus>("AVAILABLE");

    const [reqPage, setReqPage] = useState(1);
    const [reqStatus, setReqStatus] = useState<"ALL" | TalentRequestStatus>(
        "ALL",
    );
    const [reqSearch, setReqSearch] = useState("");

    const { data: poolData, isLoading: isLoadingPool } =
        useListSuperAdminTalentProfilesQuery({
            page: poolPage,
            limit: 12,
            status: poolStatus === "ALL" ? undefined : poolStatus,
            search: poolSearch.trim() || undefined,
        });

    const { data: reqData, isLoading: isLoadingReq } =
        useListSuperAdminTalentRequestsQuery({
            page: reqPage,
            limit: 10,
            status: reqStatus === "ALL" ? undefined : reqStatus,
            search: reqSearch.trim() || undefined,
        });

    const [createProfile, { isLoading: isCreating }] =
        useCreateSuperAdminTalentProfileMutation();
    const [updateProfile, { isLoading: isSaving }] =
        useUpdateSuperAdminTalentProfileMutation();
    const [uploadPhoto, { isLoading: isUploadingPhoto }] =
        useUploadMenuImageMutation();
    const [updateRequest] = useUpdateSuperAdminTalentRequestMutation();

    const openCreateSheet = () => {
        setEditing(null);
        setFullName("");
        setPhone("");
        setEmail("");
        setRoleCategory("CHEF");
        setRoleTitle("");
        setLocation(t("sheet.defaultLocation"));
        setYearsExperience(2);
        setAvailability("FULL_TIME");
        setSkillsText("");
        setBio("");
        setPhotoUrl("");
        setProfileStatus("AVAILABLE");
        setSheetOpen(true);
    };

    const openEditSheet = (p: TalentProfile) => {
        setEditing(p);
        setFullName(p.fullName);
        setPhone(p.phone);
        setEmail(p.email ?? "");
        setRoleCategory(p.roleCategory);
        setRoleTitle(p.roleTitle);
        setLocation(p.location);
        setYearsExperience(p.yearsExperience);
        setAvailability(p.availability);
        setSkillsText(p.skills.join(", "));
        setBio(p.bio ?? "");
        setPhotoUrl(p.photoUrl ?? "");
        setProfileStatus(p.status);
        setSheetOpen(true);
    };

    const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await uploadPhoto(file).unwrap();
            setPhotoUrl(res.file.path);
            toast.success(t("toasts.photoUploaded"));
        } catch {
            toast.error(t("toasts.photoUploadFailed"));
        } finally {
            e.target.value = "";
        }
    };

    const handleSaveProfile = async (e: FormEvent) => {
        e.preventDefault();
        const skills = skillsText
            .split(",")
            .map(s => s.trim())
            .filter(Boolean);

        try {
            if (editing) {
                await updateProfile({
                    id: editing.id,
                    fullName,
                    phone,
                    email: email.trim() || undefined,
                    photoUrl: photoUrl.trim() || undefined,
                    roleCategory,
                    roleTitle,
                    location,
                    yearsExperience: Number(yearsExperience),
                    availability,
                    skills,
                    bio: bio.trim() || undefined,
                    status: profileStatus,
                }).unwrap();
                toast.success(t("toasts.profileUpdated"));
            } else {
                await createProfile({
                    fullName,
                    phone,
                    email: email.trim() || undefined,
                    photoUrl: photoUrl.trim() || undefined,
                    roleCategory,
                    roleTitle,
                    location,
                    yearsExperience: Number(yearsExperience),
                    availability,
                    skills,
                    bio: bio.trim() || undefined,
                }).unwrap();
                toast.success(t("toasts.profileAdded"));
            }
            setSheetOpen(false);
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ??
                t("toasts.saveFailed");
            toast.error(msg);
        }
    };

    const handleReqStatusChange = async (
        id: string,
        status: TalentRequestStatus,
    ) => {
        try {
            await updateRequest({ id, status }).unwrap();
            const statusLabel = t(`requestStatus.${status}`);
            toast.success(t("toasts.statusUpdated", { status: statusLabel }));
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ??
                t("toasts.statusUpdateFailed");
            toast.error(msg);
        }
    };

    return {
        t,
        tab,
        setTab,
        poolPage,
        setPoolPage,
        poolStatus,
        setPoolStatus,
        poolSearch,
        setPoolSearch,
        sheetOpen,
        setSheetOpen,
        editing,
        fullName,
        setFullName,
        phone,
        setPhone,
        email,
        setEmail,
        roleCategory,
        setRoleCategory,
        roleTitle,
        setRoleTitle,
        location,
        setLocation,
        yearsExperience,
        setYearsExperience,
        availability,
        setAvailability,
        skillsText,
        setSkillsText,
        bio,
        setBio,
        photoUrl,
        setPhotoUrl,
        profileStatus,
        setProfileStatus,
        reqPage,
        setReqPage,
        reqStatus,
        setReqStatus,
        reqSearch,
        setReqSearch,
        poolData,
        isLoadingPool,
        reqData,
        isLoadingReq,
        isCreating,
        isSaving,
        isUploadingPhoto,
        openCreateSheet,
        openEditSheet,
        handlePhotoChange,
        handleSaveProfile,
        handleReqStatusChange,
    };
}

export type SuperAdminTalentState = ReturnType<typeof useSuperAdminTalent>;
