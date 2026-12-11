import React from 'react';
import type {
    FacilityMap,
    KeepoutZone,
    KeepoutZoneType,
    PathCoordinate,
} from '@/types';
import { MapCatalogListCard } from './MapCatalogListCard';
import { MapOriginCalibrationCard } from './MapOriginCalibrationCard';
import { MapStudioHeaderCard } from './MapStudioHeaderCard';
import { MapStudioZoneManagerCard } from './MapStudioZoneManagerCard';

interface MapStudioCatalogSidebarProps {
    maps: FacilityMap[];
    currentMap: FacilityMap | null;
    realWidthMeters: string;
    realHeightMeters: string;
    zones: KeepoutZone[];
    selectedZone: KeepoutZone | null;
    activeTool: 'select' | 'keepout';
    draftZoneCoords: PathCoordinate[];
    currentDraftArea: number;
    zoneName: string;
    onZoneNameChange: (val: string) => void;
    zoneType: KeepoutZoneType;
    onZoneTypeChange: (val: KeepoutZoneType) => void;
    zoneSpeedLimit: string;
    onZoneSpeedLimitChange: (val: string) => void;
    isSavingZone: boolean;
    onTriggerZipSelect: () => void;
    onExportZip: (map: FacilityMap) => void;
    onToggleActiveTool: () => void;
    onSelectZone: (zone: KeepoutZone) => void;
    onClearZoneSelection: () => void;
    onSaveZone: () => void;
    onDeleteZone: (zone: KeepoutZone) => void;
    onToggleZoneActive: (zone: KeepoutZone, e: React.MouseEvent) => void;
    onSelectMap: (map: FacilityMap) => void;
    onActivateMap: (map: FacilityMap, e?: React.MouseEvent) => void;
    onDownloadYaml: (map: FacilityMap) => void;
    onEditMap: (map: FacilityMap) => void;
    onOpenPixelEditor: (map: FacilityMap) => void;
    onDeleteMap: (map: FacilityMap) => void;
}

export function MapStudioCatalogSidebar({
    maps,
    currentMap,
    realWidthMeters,
    realHeightMeters,
    zones,
    selectedZone,
    activeTool,
    draftZoneCoords,
    currentDraftArea,
    zoneName,
    onZoneNameChange,
    zoneType,
    onZoneTypeChange,
    zoneSpeedLimit,
    onZoneSpeedLimitChange,
    isSavingZone,
    onTriggerZipSelect,
    onExportZip,
    onToggleActiveTool,
    onSelectZone,
    onClearZoneSelection,
    onSaveZone,
    onDeleteZone,
    onToggleZoneActive,
    onSelectMap,
    onActivateMap,
    onDownloadYaml,
    onEditMap,
    onOpenPixelEditor,
    onDeleteMap,
}: MapStudioCatalogSidebarProps) {
    return (
        <div className="flex flex-col gap-space-md p-margin-lg">
            <MapStudioHeaderCard
                mapsCount={maps.length}
                onTriggerZipSelect={onTriggerZipSelect}
            />

            {currentMap && (
                <MapOriginCalibrationCard
                    currentMap={currentMap}
                    realWidthMeters={realWidthMeters}
                    realHeightMeters={realHeightMeters}
                    onExportZip={onExportZip}
                />
            )}

            {currentMap && (
                <MapStudioZoneManagerCard
                    zones={zones}
                    selectedZone={selectedZone}
                    activeTool={activeTool}
                    draftZoneCoords={draftZoneCoords}
                    currentDraftArea={currentDraftArea}
                    zoneName={zoneName}
                    onZoneNameChange={onZoneNameChange}
                    zoneType={zoneType}
                    onZoneTypeChange={onZoneTypeChange}
                    zoneSpeedLimit={zoneSpeedLimit}
                    onZoneSpeedLimitChange={onZoneSpeedLimitChange}
                    isSavingZone={isSavingZone}
                    onToggleActiveTool={onToggleActiveTool}
                    onSelectZone={onSelectZone}
                    onClearZoneSelection={onClearZoneSelection}
                    onSaveZone={onSaveZone}
                    onDeleteZone={onDeleteZone}
                    onToggleZoneActive={onToggleZoneActive}
                />
            )}

            <MapCatalogListCard
                maps={maps}
                currentMap={currentMap}
                onSelectMap={onSelectMap}
                onActivateMap={onActivateMap}
                onExportZip={onExportZip}
                onDownloadYaml={onDownloadYaml}
                onEditMap={onEditMap}
                onOpenPixelEditor={onOpenPixelEditor}
                onDeleteMap={onDeleteMap}
            />
        </div>
    );
}
