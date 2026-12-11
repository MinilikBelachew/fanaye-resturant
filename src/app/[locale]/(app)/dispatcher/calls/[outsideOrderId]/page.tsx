import DispatcherCallDetail from "@/domains/floor/ui/DispatcherCallDetail";

export default async function DispatcherCallPage({
    params,
}: {
    params: Promise<{ outsideOrderId: string }>;
}) {
    const { outsideOrderId } = await params;
    return <DispatcherCallDetail outsideOrderId={outsideOrderId} />;
}
