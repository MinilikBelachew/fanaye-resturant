"use client";

import {
    AlertCircle,
    Plus,
    RefreshCw,
    Upload,
    Users,
    Video,
    VideoOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CustomerDirectoryViews } from "./customer-management/CustomerDirectoryViews";
import { CustomerKpiAndToolbar } from "./customer-management/CustomerKpiAndToolbar";
import { EditCustomerDialog } from "./customer-management/EditCustomerDialog";
import { EnrollCustomerDialog } from "./customer-management/EnrollCustomerDialog";
import { LiveCameraScannerCard } from "./customer-management/LiveCameraScannerCard";
import { TestScanPhotoDialog } from "./customer-management/TestScanPhotoDialog";
import { getVipPerks } from "./customer-management/biometricsHelpers";
import { useCustomerBiometrics } from "./customer-management/useCustomerBiometrics";

export { getVipPerks };

interface CustomerBiometricsManagementProps {
    isOwnerView?: boolean;
}

export default function CustomerBiometricsManagement({
    isOwnerView = false,
}: CustomerBiometricsManagementProps) {
    const bio = useCustomerBiometrics(isOwnerView);

    return (
        <div
            className={`space-y-6 max-w-7xl mx-auto ${bio.isTheaterMode ? "p-2 sm:p-4" : "p-4 sm:p-6"}`}
        >
            {/* Top Header & Unified Control Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg">
                            <Users className="size-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                                Customer Intelligence &amp; Face Recognition
                                {isOwnerView && (
                                    <Badge className="bg-purple-600 text-white text-[10px] font-mono">
                                        Owner Central
                                    </Badge>
                                )}
                            </h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                {isOwnerView
                                    ? "Brand-wide customer recognition across all restaurant branches, VIP loyalty, and executive intelligence."
                                    : "Real-time entrance camera recognition, automatic VIP discounts, visit debouncing, and hospitality preferences."}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                        variant={
                            bio.isLiveCameraActive ? "destructive" : "default"
                        }
                        size="sm"
                        onClick={() => {
                            if (bio.isLiveCameraActive) {
                                bio.stopLiveCamera();
                            } else {
                                void bio.startLiveCamera();
                            }
                        }}
                        className={`gap-2 text-white font-medium shadow transition-all ${
                            bio.isLiveCameraActive
                                ? "bg-rose-600 hover:bg-rose-700"
                                : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-700/20"
                        }`}
                    >
                        {bio.isLiveCameraActive ? (
                            <>
                                <VideoOff className="size-4" />
                                Stop Live Camera
                            </>
                        ) : (
                            <>
                                <Video className="size-4" />
                                Start Live Camera
                            </>
                        )}
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            bio.setTestPhoto(null);
                            bio.setTestPhotoPreview(null);
                            bio.setTestScanResult(null);
                            bio.setIsTestScanOpen(true);
                        }}
                        className="gap-2 border-slate-300 dark:border-slate-700 text-xs"
                    >
                        <Upload className="size-3.5 text-blue-500" />
                        Upload Test Photo
                    </Button>

                    <Button
                        size="sm"
                        onClick={() => {
                            bio.resetCreateForm();
                            bio.setIsCreateOpen(true);
                        }}
                        className="gap-2 bg-amber-600 hover:bg-amber-700 text-white text-xs"
                    >
                        <Plus className="size-3.5" />
                        Enroll Customer
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => bio.refetch()}
                        disabled={bio.isFetching}
                        title="Refresh"
                        className="size-8"
                    >
                        <RefreshCw
                            className={`size-4 ${bio.isFetching ? "animate-spin" : ""}`}
                        />
                    </Button>
                </div>
            </div>

            {bio.isLiveCameraActive && (
                <LiveCameraScannerCard
                    isAm={bio.isAm}
                    isTheaterMode={bio.isTheaterMode}
                    setIsTheaterMode={bio.setIsTheaterMode}
                    videoDevices={bio.videoDevices}
                    selectedDeviceId={bio.selectedDeviceId}
                    onDeviceChange={bio.handleDeviceChange}
                    soundEnabled={bio.soundEnabled}
                    setSoundEnabled={bio.setSoundEnabled}
                    autoScanEnabled={bio.autoScanEnabled}
                    setAutoScanEnabled={bio.setAutoScanEnabled}
                    onCaptureSnapshot={() => void bio.captureLiveSnapshot()}
                    isScanning={bio.isScanning}
                    liveVideoRef={bio.liveVideoRef}
                    liveCanvasRef={bio.liveCanvasRef}
                    scanPulse={bio.scanPulse}
                    lastActivityTime={bio.lastActivityTime}
                    liveScanResult={bio.liveScanResult}
                    activePerks={bio.activePerks}
                    onOpenEdit={bio.handleOpenEdit}
                />
            )}

            {bio.cameraError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="size-4 text-rose-500 shrink-0" />
                    <span>{bio.cameraError}</span>
                </div>
            )}

            <CustomerKpiAndToolbar
                isAm={bio.isAm}
                isOwnerView={isOwnerView}
                stats={bio.stats}
                search={bio.search}
                onChangeSearch={value => {
                    bio.setSearch(value);
                    bio.setPage(1);
                }}
                selectedBranchFilter={bio.selectedBranchFilter}
                onChangeBranchFilter={value => {
                    bio.setSelectedBranchFilter(value);
                    bio.setPage(1);
                }}
                branches={bio.branches}
                tierFilter={bio.tierFilter}
                onChangeTierFilter={value => {
                    bio.setTierFilter(value);
                    bio.setPage(1);
                }}
                viewMode={bio.viewMode}
                setViewMode={bio.setViewMode}
            />

            <CustomerDirectoryViews
                viewMode={bio.viewMode}
                items={bio.data?.items || []}
                isLoading={bio.isLoading}
                onStartLiveCamera={() => void bio.startLiveCamera()}
                onOpenEdit={bio.handleOpenEdit}
                onDelete={(id, name) => void bio.handleDelete(id, name)}
            />

            <EditCustomerDialog
                open={bio.isEditOpen}
                onOpenChange={bio.setIsEditOpen}
                isAm={bio.isAm}
                selectedCustomer={bio.selectedCustomer}
                editName={bio.editName}
                onChangeName={bio.setEditName}
                editPhone={bio.editPhone}
                onChangePhone={bio.setEditPhone}
                editTier={bio.editTier}
                onChangeTier={bio.setEditTier}
                editNotes={bio.editNotes}
                onChangeNotes={bio.setEditNotes}
                isUpdating={bio.isUpdating}
                onSubmit={bio.handleSaveEdit}
            />

            <EnrollCustomerDialog
                open={bio.isCreateOpen}
                onOpenChange={bio.setIsCreateOpen}
                onResetForm={bio.resetCreateForm}
                isAm={bio.isAm}
                createPhoto={bio.createPhoto}
                createPhotoPreview={bio.createPhotoPreview}
                onClearPhoto={() => {
                    bio.setCreatePhoto(null);
                    bio.setCreatePhotoPreview(null);
                }}
                onPickPhotoFile={f => {
                    bio.setCreatePhoto(f);
                    bio.setCreatePhotoPreview(URL.createObjectURL(f));
                }}
                fileInputRef={bio.fileInputRef}
                isCreateCameraActive={bio.isCreateCameraActive}
                createVideoRef={bio.createVideoRef}
                createCanvasRef={bio.createCanvasRef}
                onStartCreateCamera={() => void bio.startCreateCamera()}
                onTakeCreateSnapshot={bio.takeCreateSnapshot}
                onStopCreateCamera={bio.stopCreateCamera}
                createName={bio.createName}
                onChangeName={bio.setCreateName}
                createPhone={bio.createPhone}
                onChangePhone={bio.setCreatePhone}
                createTier={bio.createTier}
                onChangeTier={bio.setCreateTier}
                createNotes={bio.createNotes}
                onChangeNotes={bio.setCreateNotes}
                isCreating={bio.isCreating}
                onSubmit={bio.handleSaveCreate}
            />

            <TestScanPhotoDialog
                open={bio.isTestScanOpen}
                onOpenChange={bio.setIsTestScanOpen}
                testPhoto={bio.testPhoto}
                testPhotoPreview={bio.testPhotoPreview}
                testScanResult={bio.testScanResult}
                testFileInputRef={bio.testFileInputRef}
                onPickTestPhoto={f => {
                    bio.setTestPhoto(f);
                    bio.setTestPhotoPreview(URL.createObjectURL(f));
                    bio.setTestScanResult(null);
                }}
                onReset={() => {
                    bio.setTestPhoto(null);
                    bio.setTestPhotoPreview(null);
                    bio.setTestScanResult(null);
                }}
                isScanning={bio.isScanning}
                onRunScan={() => void bio.handleRunTestScan()}
            />
        </div>
    );
}
