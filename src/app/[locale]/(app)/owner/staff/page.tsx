"use client";

import { useTranslations } from "next-intl";
import StaffDirectory from "@/domains/identity/ui/staff/LazyStaffDirectory";

export default function OwnerStaffPage() {
    const tHdr = useTranslations("pageHeaders");
    return (
        <StaffDirectory
            basePath="/owner/staff"
            multiBranch={true}
            eyebrow={tHdr("businessEyebrow")}
        />
    );
}
