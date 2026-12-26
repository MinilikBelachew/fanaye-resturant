"use client";

import { useTranslations } from "next-intl";
import StaffScheduleMatrix from "@/domains/identity/ui/scheduling/StaffScheduleMatrix";

export default function OwnerStaffSchedulePage() {
    const tHdr = useTranslations("pageHeaders");
    return (
        <StaffScheduleMatrix
            basePath="/owner/staff"
            multiBranch={true}
            eyebrow={tHdr("businessEyebrow")}
        />
    );
}
