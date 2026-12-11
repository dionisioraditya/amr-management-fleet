import React from 'react';
import type { FacilityMap } from '@/types';
import {
    MAP_BRUSH_OPTIONS,
    MAP_EDITOR_TOOL_OPTIONS,
    type MapBrushMode,
    type MapBrushShape,
    type MapEditorTool,
} from '@/types/map-editor';
import { MapEditorSmartCleanupCard } from './MapEditorSmartCleanupCard';

interface MapEditorSidebarProps {
    map: FacilityMap;
    activeTool: MapEditorTool;
    onActiveToolChange: (tool: MapEditorTool) => void;
    brushMode: MapBrushMode;
    onBrushModeChange: (mode: MapBrushMode) => void;
    brushSize: number;
    onBrushSizeChange: (size: number) => void;
    brushShape: MapBrushShape;
    onBrushShapeChange: (shape: MapBrushShape) => void;
    despeckleMaxPx: number;
    onDespeckleMaxPxChange: (val: number) => void;
    onAutoDespeckle: () => void;
    isImageLoaded: boolean;
    canUndo: boolean;
    canRedo: boolean;
    historyCursor: number;
    historyCount: number;
    onUndo: () => void;
    onRedo: () => void;
    isDirty: boolean;
    isSaving: boolean;
    onSave: () => void;
    onClose: () => void;
}

export function MapEditorSidebar({
    map,
    activeTool,
    onActiveToolChange,
    brushMode,
    onBrushModeChange,
    brushSize,
    onBrushSizeChange,
    brushShape,
    onBrushShapeChange,
    despeckleMaxPx,
    onDespeckleMaxPxChange,
    onAutoDespeckle,
    isImageLoaded,
    canUndo,
    canRedo,
    historyCursor,
    historyCount,
    onUndo,
    onRedo,
    isDirty,
    isSaving,
    onSave,
    onClose,
}: MapEditorSidebarProps) {
    const brushMeters = (brushSize * (map.resolution || 0.05)).toFixed(2);
    const totalUndoSteps = Math.max(0, historyCount - 1);

    return (
        <div className="flex flex-col gap-space-md p-margin-lg">
            {/* Header Card */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="font-label-sm text-[10px] font-semibold tracking-wider text-primary uppercase">
                                MAP PIXEL EDITOR
                            </span>
                            {isDirty && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-800">
                                    UNSAVED
                                </span>
                            )}
                        </div>
                        <h1 className="font-headline-md text-lg font-bold tracking-tight text-on-surface uppercase">
                            {map.name}
                        </h1>
                        <p className="mt-0.5 font-mono text-[10px] text-tertiary">
                            {map.width_px ?? '—'}×{map.height_px ?? '—'} px • Res {map.resolution}m/px
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-surface-container-low px-2.5 py-1.5 font-label-sm text-xs font-semibold text-on-surface transition hover:bg-surface-container-high"
                    >
                        <span className="material-symbols-outlined text-[16px]">
                            arrow_back
                        </span>
                        <span>Back</span>
                    </button>
                </div>
            </div>

            {/* Drawing Tool Selector */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
                <div className="mb-2 flex items-center justify-between">
                    <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                        Drawing Tool
                    </span>
                    {activeTool === 'line' && (
                        <span className="font-mono text-[10px] font-semibold text-primary">
                            Shift: snap 0°/45°/90°
                        </span>
                    )}
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-surface-container-low p-1">
                    {MAP_EDITOR_TOOL_OPTIONS.map((opt) => (
                        <button
                            key={opt.tool}
                            type="button"
                            onClick={() => onActiveToolChange(opt.tool)}
                            className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1.5 font-label-sm text-[11px] transition ${
                                activeTool === opt.tool
                                    ? 'bg-primary font-bold text-white shadow-2xs'
                                    : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[15px]">{opt.icon}</span>
                            <span>{opt.label} ({opt.shortcut})</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* 3-State ROS 2 Occupancy Brush Selector */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
                <div className="mb-2.5 font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                    ROS 2 Occupancy Brush
                </div>
                <div className="space-y-2">
                    {MAP_BRUSH_OPTIONS.map((opt) => {
                        const active = brushMode === opt.mode;

                        return (
                            <button
                                key={opt.mode}
                                type="button"
                                onClick={() => onBrushModeChange(opt.mode)}
                                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                                    active
                                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                        : 'border-slate-200/80 bg-surface-container-low/50 hover:border-slate-300'
                                }`}
                            >
                                <span
                                    className={`h-6 w-6 shrink-0 rounded-md ${opt.swatchClass}`}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-headline-sm text-xs font-bold text-on-surface">
                                            {opt.label}
                                        </span>
                                        <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[9px] font-bold text-tertiary">
                                            VAL {opt.rosValue}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 font-body-sm text-[11px] text-tertiary">
                                        {opt.desc}
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Brush Size & Shape */}
            {activeTool !== 'rect' && activeTool !== 'fill' && (
                <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                            {activeTool === 'line' ? 'Line Thickness' : 'Brush Geometry'}
                        </span>
                        <span className="font-mono text-xs font-bold text-on-surface">
                            {brushSize} px ({brushMeters}m)
                        </span>
                    </div>
                    <input
                        type="range"
                        min={1}
                        max={30}
                        step={1}
                        value={brushSize}
                        onChange={(e) => onBrushSizeChange(Number(e.target.value))}
                        className="w-full cursor-pointer accent-primary"
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-label-sm text-xs text-tertiary">Tip Shape</span>
                        <div className="flex items-center gap-1 rounded-lg bg-surface-container-low p-1">
                            {(['circle', 'square'] as const).map((shape) => (
                                <button
                                    key={shape}
                                    type="button"
                                    onClick={() => onBrushShapeChange(shape)}
                                    className={`cursor-pointer rounded-md px-3 py-1 font-label-sm text-xs capitalize transition ${
                                        brushShape === shape
                                            ? 'bg-primary font-bold text-white shadow-2xs'
                                            : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    {shape}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <MapEditorSmartCleanupCard
                despeckleMaxPx={despeckleMaxPx}
                onDespeckleMaxPxChange={onDespeckleMaxPxChange}
                onAutoDespeckle={onAutoDespeckle}
                isImageLoaded={isImageLoaded}
                isSaving={isSaving}
            />

            {/* History & Save */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
                <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                        History & Persistence
                    </span>
                    <span className="font-mono text-[10px] text-tertiary">
                        Step {historyCursor}/{totalUndoSteps}
                    </span>
                </div>
                <div className="mb-3 grid grid-cols-2 gap-2">
                    <button type="button" disabled={!canUndo} onClick={onUndo} className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-container-low px-3 py-2 font-label-sm text-xs font-semibold text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40">
                        <span className="material-symbols-outlined text-[16px]">undo</span>
                        <span>Undo</span>
                    </button>
                    <button type="button" disabled={!canRedo} onClick={onRedo} className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-container-low px-3 py-2 font-label-sm text-xs font-semibold text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40">
                        <span className="material-symbols-outlined text-[16px]">redo</span>
                        <span>Redo</span>
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" disabled={isSaving || !isDirty} onClick={onSave} className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-label-md text-xs font-bold tracking-wider text-white uppercase shadow-xs transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50">
                        <span className="material-symbols-outlined text-[16px]">save</span>
                        <span>{isSaving ? 'Syncing...' : 'Save (.png + .pgm)'}</span>
                    </button>
                    <button type="button" disabled={isSaving} onClick={onClose} className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2.5 font-label-md text-xs font-semibold text-on-surface-variant transition hover:bg-surface-container-low">
                        Cancel
                    </button>
                </div>
            </div>
            <div className="rounded-xl border border-slate-200/60 bg-white/80 px-3.5 py-2.5 font-mono text-[10px] text-tertiary">
                <div>• B / L / R / G: Brush, Line, Box Fill, Flood Fill (Shift = 45°/90°)</div>
                <div>• Scroll: Zoom • Space + Drag / Middle Click: Pan</div>
                <div>• Ctrl+Z / Ctrl+Shift+Z: Undo / Redo stroke</div>
            </div>
        </div>
    );
}
