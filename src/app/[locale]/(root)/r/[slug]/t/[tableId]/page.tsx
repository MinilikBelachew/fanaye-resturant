"use client";

import { use } from "react";
import GuestTableOrderingView from "@/domains/ordering/ui/GuestTableOrderingView";

export default function GuestTableOrderingPage({
    params,
}: {
    params: Promise<{ slug: string; tableId: string }>;
}) {
    const { slug, tableId } = use(params);
    return <GuestTableOrderingView slug={slug} tableId={tableId} />;
}
