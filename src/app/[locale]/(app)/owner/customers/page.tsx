"use client";

import CustomerBiometricsManagement from "@/domains/biometrics/ui/LazyCustomerBiometricsManagement";

export default function OwnerCustomersPage() {
    return <CustomerBiometricsManagement isOwnerView={true} />;
}
