"use client";

import { useParams } from "next/navigation";
import TimedPricingDetail from "@/domains/catalog/ui/TimedPricingDetail";

export default function ManagerTimedPricingDetailPage() {
    const params = useParams<{ id: string }>();
    return <TimedPricingDetail ruleId={String(params.id ?? "")} />;
}
