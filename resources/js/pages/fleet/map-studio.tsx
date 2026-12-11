import { Head } from '@inertiajs/react';
import React, { useState } from 'react';
import {
    MapEditorSidebar,
    MapPackageModal,
    MapPixelEditorCanvas,
    MapStudioCanvas,
    MapStudioCatalogSidebar,
    MapStudioRibbon,
    MapStudioWatermark,
    MapStudioZoneBanner,
} from '@/components/fleet/map-studio';
import {
    useMapPackageModal,
    useMapPixelEditor,
    useMapStudioCatalog,
    useMapStudioKeepout,
} from '@/hooks/map-studio';
import type { FacilityMap } from '@/types';

interface MapStudioProps {
    maps: FacilityMap[];
    selectedMap?: FacilityMap;
}

export default function MapStudio({
    maps,
    selectedMap: initialSelectedMap,
}: MapStudioProps) {
    // Canvas & Layer Display States
    const [activeTool, setActiveTool] = useState<'select' | 'keepout'>('select');
    const [angleConstraintMode, setAngleConstraintMode] = useState<
        'free' | 'ortho-90' | 'ortho-45'
    >('free');
    const [showSimulation, setShowSimulation] = useState(false);
    const [snapStep, setSnapStep] = useState<number>(0.05);
    const [showKeepOut, setShowKeepOut] = useState(true);
    const [showOriginDatum, setShowOriginDatum] = useState(true);
    const [occupancyViewMode, setOccupancyViewMode] = useState<
        'blueprint' | 'raw'
    >('blueprint');

    // Keep-Out Polygon Hook
    const keepout = useMapStudioKeepout({
        currentMap: initialSelectedMap ?? maps[0] ?? null,
        onStartDraw: () => {
            setShowKeepOut(true);
            setActiveTool('keepout');
        },
    });

    // Map Catalog & Operations Hook
    const catalog = useMapStudioCatalog({
        maps,
        initialSelectedMap,
        zones: keepout.zones,
        occupancyViewMode,
    });

    // Map Calibration & Zip Package Modal Hook
    const modal = useMapPackageModal({
        onMapImported: (map) => catalog.setSelectedMap(map),
        onMapUpdated: (map) => catalog.setSelectedMap(map),
    });

    // Map Pixel Editor Hook
    const pixelEditor = useMapPixelEditor({
        onMapSaved: (updated) => catalog.setSelectedMap(updated),
    });

    const handleSelectZoneAndTool = (zone: Parameters<typeof keepout.handleSelectZone>[0]) => {
        setActiveTool('select');
        keepout.handleSelectZone(zone);
    };

    const handleTogglePenTool = () => {
        if (activeTool === 'keepout') {
            setActiveTool('select');
        } else {
            keepout.handleStartDrawZone();
        }
    };

    return (
        <>
            <Head title="Map Management & Redraw Studio" />
            <input
                ref={modal.zipFileInputRef}
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                className="hidden"
                onChange={modal.handleZipFilePicked}
            />

            <div className="relative flex h-full w-full overflow-hidden bg-[#f8f9ff]">
                {pixelEditor.editingMap ? (
                    <MapPixelEditorCanvas
                        map={pixelEditor.editingMap}
                        canvasRef={pixelEditor.canvasRef}
                        isImageLoaded={pixelEditor.isImageLoaded}
                        isComparing={pixelEditor.isComparing}
                        activeTool={pixelEditor.activeTool}
                        shapeDraft={pixelEditor.shapeDraft}
                        brushMode={pixelEditor.brushMode}
                        brushSize={pixelEditor.brushSize}
                        brushShape={pixelEditor.brushShape}
                        onBeginStroke={pixelEditor.beginStroke}
                        onContinueStroke={pixelEditor.continueStroke}
                        onEndStroke={pixelEditor.endStroke}
                    />
                ) : (
                    <>
                        <MapStudioCanvas
                            currentMap={catalog.currentMap}
                            zones={keepout.zones}
                            selectedZone={keepout.selectedZone}
                            onSelectZone={handleSelectZoneAndTool}
                            onClearSelection={keepout.handleClearZoneSelection}
                            activeTool={activeTool}
                            draftZoneCoords={keepout.draftZoneCoords}
                            onAddZonePoint={keepout.handleAddZonePoint}
                            onUpdateZonePoint={keepout.handleUpdateZonePoint}
                            onCompleteZone={keepout.handleSaveZone}
                            angleConstraintMode={angleConstraintMode}
                            showSimulation={showSimulation}
                            snapStep={snapStep}
                            showKeepOut={showKeepOut}
                            showOriginDatum={showOriginDatum}
                            occupancyViewMode={occupancyViewMode}
                        />
                        <MapStudioRibbon
                            occupancyViewMode={occupancyViewMode}
                            onOccupancyModeChange={setOccupancyViewMode}
                            activeTool={activeTool}
                            onToggleActiveTool={handleTogglePenTool}
                            showOriginDatum={showOriginDatum}
                            onToggleOriginDatum={() => setShowOriginDatum((d) => !d)}
                            showKeepOut={showKeepOut}
                            onToggleKeepOut={() => setShowKeepOut((k) => !k)}
                            showSimulation={showSimulation}
                            onToggleSimulation={() => setShowSimulation((s) => !s)}
                            zonesCount={keepout.zones.length}
                            snapStep={snapStep}
                            onSnapStepChange={setSnapStep}
                            pushingNav2={catalog.pushingNav2}
                            onPushToNav2={catalog.handlePushToNav2}
                        />
                        {activeTool === 'keepout' && (
                            <MapStudioZoneBanner
                                verticesCount={keepout.draftZoneCoords.length}
                                currentDraftArea={keepout.currentDraftArea}
                                angleConstraintMode={angleConstraintMode}
                                onConstraintModeChange={setAngleConstraintMode}
                                onUndoVertex={() => keepout.setDraftZoneCoords((prev) => prev.slice(0, -1))}
                                onCancel={() => { keepout.setDraftZoneCoords([]); setActiveTool('select'); }}
                                onSaveZone={keepout.handleSaveZone}
                                isSavingZone={keepout.isSavingZone}
                            />
                        )}
                        <MapStudioWatermark
                            currentMap={catalog.currentMap}
                            realWidthMeters={catalog.realWidthMeters}
                            realHeightMeters={catalog.realHeightMeters}
                            occupancyViewMode={occupancyViewMode}
                        />
                    </>
                )}

                {/* 2. Left Floating Cockpit Panel */}
                <aside className="relative z-10 flex h-full w-full max-w-[560px] flex-col overflow-y-auto border-r border-slate-200/60 bg-white/40 backdrop-blur-sm">
                    {pixelEditor.editingMap ? (
                        <MapEditorSidebar
                            map={pixelEditor.editingMap}
                            activeTool={pixelEditor.activeTool}
                            onActiveToolChange={pixelEditor.setActiveTool}
                            brushMode={pixelEditor.brushMode}
                            onBrushModeChange={pixelEditor.setBrushMode}
                            brushSize={pixelEditor.brushSize}
                            onBrushSizeChange={pixelEditor.setBrushSize}
                            brushShape={pixelEditor.brushShape}
                            onBrushShapeChange={pixelEditor.setBrushShape}
                            despeckleMaxPx={pixelEditor.despeckleMaxPx}
                            onDespeckleMaxPxChange={pixelEditor.setDespeckleMaxPx}
                            onAutoDespeckle={pixelEditor.runAutoDespeckle}
                            isImageLoaded={pixelEditor.isImageLoaded}
                            canUndo={pixelEditor.canUndo}
                            canRedo={pixelEditor.canRedo}
                            historyCursor={pixelEditor.historyCursor}
                            historyCount={pixelEditor.historyCount}
                            onUndo={pixelEditor.undo}
                            onRedo={pixelEditor.redo}
                            isComparing={pixelEditor.isComparing}
                            onCompareChange={pixelEditor.setIsComparing}
                            isDirty={pixelEditor.isDirty}
                            isSaving={pixelEditor.isSaving}
                            isRestoring={pixelEditor.isRestoring}
                            onSave={pixelEditor.saveEditedMap}
                            onRestoreOriginal={pixelEditor.restoreOriginalMap}
                            onClose={pixelEditor.closeEditor}
                        />
                    ) : (
                        <MapStudioCatalogSidebar
                            maps={maps}
                            currentMap={catalog.currentMap}
                            realWidthMeters={catalog.realWidthMeters}
                            realHeightMeters={catalog.realHeightMeters}
                            zones={keepout.zones}
                            selectedZone={keepout.selectedZone}
                            activeTool={activeTool}
                            draftZoneCoords={keepout.draftZoneCoords}
                            currentDraftArea={keepout.currentDraftArea}
                            zoneName={keepout.zoneName}
                            onZoneNameChange={keepout.setZoneName}
                            zoneType={keepout.zoneType}
                            onZoneTypeChange={keepout.setZoneType}
                            zoneSpeedLimit={keepout.zoneSpeedLimit}
                            onZoneSpeedLimitChange={keepout.setZoneSpeedLimit}
                            isSavingZone={keepout.isSavingZone}
                            onTriggerZipSelect={modal.triggerFileManagerZipSelect}
                            onExportZip={catalog.handleExportZipPackage}
                            onToggleActiveTool={handleTogglePenTool}
                            onSelectZone={handleSelectZoneAndTool}
                            onClearZoneSelection={keepout.handleClearZoneSelection}
                            onSaveZone={keepout.handleSaveZone}
                            onDeleteZone={keepout.handleDeleteZone}
                            onToggleZoneActive={keepout.handleToggleZoneActive}
                            onSelectMap={catalog.setSelectedMap}
                            onActivateMap={catalog.handleActivateMap}
                            onDownloadYaml={catalog.handleDownloadYaml}
                            onEditMap={modal.openEditMapModal}
                            onOpenPixelEditor={(m) => { catalog.setSelectedMap(m); pixelEditor.openEditor(m); }}
                            onDeleteMap={catalog.handleDeleteMap}
                        />
                    )}
                </aside>
            </div>

            <MapPackageModal
                open={modal.mapModalOpen}
                onOpenChange={modal.setMapModalOpen}
                editingMap={modal.editingMap}
                selectedZipFile={modal.selectedZipFile}
                formName={modal.formName}
                onFormNameChange={modal.setFormName}
                formResolution={modal.formResolution}
                onFormResolutionChange={modal.setFormResolution}
                formOriginX={modal.formOriginX}
                onFormOriginXChange={modal.setFormOriginX}
                formOriginY={modal.formOriginY}
                onFormOriginYChange={modal.setFormOriginY}
                formOriginYaw={modal.formOriginYaw}
                onFormOriginYawChange={modal.setFormOriginYaw}
                savingMap={modal.savingMap}
                onTriggerZipSelect={() => modal.zipFileInputRef.current?.click()}
                onSubmit={modal.editingMap ? modal.handleSaveEditedMap : modal.handleUploadZipPackage}
            />
        </>
    );
}
