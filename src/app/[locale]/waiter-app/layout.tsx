import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Waiter Pay · Restorch",
    description:
        "Waiter mobile PWA for scanning receipts and settling table bills.",
    manifest: "/api/waiter-manifest",
};

export default function WaiterAppLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return children;
}
