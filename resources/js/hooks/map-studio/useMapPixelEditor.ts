import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { canvasToPngBlob, drawBrushStroke } from '@/lib/map-editor/pixel-brush';
import { despeckleOccupiedNoise, floodFillRegion } from '@/lib/map-editor/pixel-cleanup';
import { drawFilledRect, snapLineEndpoint } from '@/lib/map-editor/pixel-shapes';
import type { FacilityMap } from '@/types';
import {
    ROS_OCCUPANCY_VALUE,
    type MapBrushMode,
    type MapBrushShape,
    type MapEditorTool,
    type MapPixelCoord,
    type MapShapeDraft,
} from '@/types/map-editor';
import { useMapEditorShortcuts } from './useMapEditorShortcuts';

const MAX_HISTORY_SNAPSHOTS = 30;

interface UseMapPixelEditorOptions {
    onMapSaved: (updatedMap: FacilityMap) => void;
}

function cloneImageData(src: ImageData): ImageData {
    return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
}

export function useMapPixelEditor({ onMapSaved }: UseMapPixelEditorOptions) {
    const [editingMap, setEditingMap] = useState<FacilityMap | null>(null);
    const [activeTool, setActiveTool] = useState<MapEditorTool>('brush');
    const [brushMode, setBrushMode] = useState<MapBrushMode>('free');
    const [brushSize, setBrushSize] = useState<number>(4);
    const [brushShape, setBrushShape] = useState<MapBrushShape>('circle');
    const [despeckleMaxPx, setDespeckleMaxPx] = useState<number>(4);
    const [shapeDraft, setShapeDraft] = useState<MapShapeDraft | null>(null);
    const [isComparing, setIsComparing] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const [historyCursor, setHistoryCursor] = useState(0);
    const [historyCount, setHistoryCount] = useState(0);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const historyRef = useRef<ImageData[]>([]);
    const cursorRef = useRef<number>(0);
    const isDrawingRef = useRef(false);
    const lastPixelRef = useRef<MapPixelCoord | null>(null);
    const shapeDraftRef = useRef<MapShapeDraft | null>(null);
    const workingImageRef = useRef<ImageData | null>(null);

    const syncHistoryState = useCallback((cursor: number, count: number) => {
        cursorRef.current = cursor;
        setHistoryCursor(cursor);
        setHistoryCount(count);
    }, []);

    useEffect(() => {
        if (!editingMap?.image_url) {
            setIsImageLoaded(false);
            historyRef.current = [];
            workingImageRef.current = null;
            syncHistoryState(0, 0);
            return;
        }

        let cancelled = false;
        setIsImageLoaded(false);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            if (cancelled || !canvasRef.current) return;
            const canvas = canvasRef.current;
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return;

            ctx.imageSmoothingEnabled = false;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);

            const initial = ctx.getImageData(0, 0, canvas.width, canvas.height);
            historyRef.current = [initial];
            workingImageRef.current = cloneImageData(initial);
            syncHistoryState(0, 1);
            setIsDirty(false);
            setIsImageLoaded(true);
        };
        img.onerror = () => {
            if (!cancelled) toast.error('Failed to load map raster image for editing.');
        };
        img.src = editingMap.image_url;
        return () => { cancelled = true; };
    }, [editingMap, syncHistoryState]);

    useEffect(() => {
        const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
        if (!ctx || !isImageLoaded) return;
        const target = isComparing ? historyRef.current[0] : workingImageRef.current;
        if (target) ctx.putImageData(target, 0, 0);
    }, [isComparing, isImageLoaded]);

    const applySnapshotAt = useCallback(
        (targetIndex: number) => {
            const snapshot = historyRef.current[targetIndex];
            const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
            if (!ctx || !snapshot) return;

            ctx.putImageData(snapshot, 0, 0);
            workingImageRef.current = cloneImageData(snapshot);
            syncHistoryState(targetIndex, historyRef.current.length);
            setIsDirty(targetIndex > 0);
        },
        [syncHistoryState],
    );

    const undo = useCallback(() => {
        if (cursorRef.current > 0) applySnapshotAt(cursorRef.current - 1);
    }, [applySnapshotAt]);

    const redo = useCallback(() => {
        if (cursorRef.current < historyRef.current.length - 1) applySnapshotAt(cursorRef.current + 1);
    }, [applySnapshotAt]);

    const handleBrushSizeDelta = useCallback((delta: number) => {
        setBrushSize((s) => Math.min(30, Math.max(1, s + delta)));
    }, []);

    useMapEditorShortcuts({
        enabled: Boolean(editingMap),
        onUndo: undo,
        onRedo: redo,
        onToolChange: setActiveTool,
        onBrushModeChange: setBrushMode,
        onBrushSizeDelta: handleBrushSizeDelta,
        onCompareChange: setIsComparing,
    });

    const pushHistorySnapshot = useCallback((buffer: ImageData) => {
        const nextHistory = historyRef.current.slice(0, cursorRef.current + 1);
        nextHistory.push(cloneImageData(buffer));
        if (nextHistory.length > MAX_HISTORY_SNAPSHOTS) nextHistory.shift();
        historyRef.current = nextHistory;
        syncHistoryState(nextHistory.length - 1, nextHistory.length);
        setIsDirty(true);
    }, [syncHistoryState]);

    const paintSegment = useCallback(
        (from: MapPixelCoord, to: MapPixelCoord) => {
            const buffer = workingImageRef.current;
            const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
            if (!ctx || !buffer) return;

            drawBrushStroke(
                buffer.data, buffer.width, buffer.height,
                from.x, from.y, to.x, to.y,
                brushSize, ROS_OCCUPANCY_VALUE[brushMode], brushShape,
            );
            ctx.putImageData(buffer, 0, 0);
        },
        [brushMode, brushSize, brushShape],
    );

    const beginStroke = useCallback((px: number, py: number) => {
        if (!isImageLoaded || isComparing) return;
        const pt = { x: px, y: py };

        if (activeTool === 'fill') {
            const buffer = workingImageRef.current;
            const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
            if (!buffer || !ctx) return;
            const filled = floodFillRegion(buffer.data, buffer.width, buffer.height, px, py, ROS_OCCUPANCY_VALUE[brushMode]);
            if (filled > 0) { ctx.putImageData(buffer, 0, 0); pushHistorySnapshot(buffer); }
            return;
        }

        isDrawingRef.current = true;
        if (activeTool === 'brush') {
            lastPixelRef.current = pt;
            paintSegment(pt, pt);
            return;
        }
        const draft = { start: pt, end: pt };
        shapeDraftRef.current = draft;
        setShapeDraft(draft);
    }, [isImageLoaded, isComparing, activeTool, brushMode, paintSegment, pushHistorySnapshot]);

    const continueStroke = useCallback((px: number, py: number, shiftKey = false) => {
        if (!isDrawingRef.current) return;
        const pt = { x: px, y: py };

        if (activeTool === 'brush') {
            if (!lastPixelRef.current) return;
            paintSegment(lastPixelRef.current, pt);
            lastPixelRef.current = pt;
            return;
        }
        if (!shapeDraftRef.current) return;
        const end = activeTool === 'line' ? snapLineEndpoint(shapeDraftRef.current.start, pt, shiftKey) : pt;
        const nextDraft = { start: shapeDraftRef.current.start, end };
        shapeDraftRef.current = nextDraft;
        setShapeDraft(nextDraft);
    }, [activeTool, paintSegment]);

    const endStroke = useCallback(() => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        lastPixelRef.current = null;
        const buffer = workingImageRef.current;
        const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
        if (!buffer || !ctx) return;

        if (activeTool !== 'brush' && shapeDraftRef.current) {
            const { start, end } = shapeDraftRef.current;
            if (activeTool === 'line') {
                drawBrushStroke(buffer.data, buffer.width, buffer.height, start.x, start.y, end.x, end.y, brushSize, ROS_OCCUPANCY_VALUE[brushMode], brushShape);
            } else {
                drawFilledRect(buffer.data, buffer.width, buffer.height, start, end, ROS_OCCUPANCY_VALUE[brushMode]);
            }
            ctx.putImageData(buffer, 0, 0);
            shapeDraftRef.current = null;
            setShapeDraft(null);
        }
        pushHistorySnapshot(buffer);
    }, [activeTool, brushMode, brushSize, brushShape, pushHistorySnapshot]);

    const openEditor = useCallback((map: FacilityMap) => {
        if (!map.image_url) { toast.warning('Pixel editor is only available for raster (.pgm/.png) maps.'); return; }
        setEditingMap(map);
        setIsComparing(false);
        setIsDirty(false);
    }, []);

    const closeEditor = useCallback(() => {
        if (isDirty && !window.confirm('You have unsaved map edits. Discard changes and exit?')) return;
        setEditingMap(null); setIsComparing(false); setShapeDraft(null); shapeDraftRef.current = null;
        setIsDirty(false); setIsImageLoaded(false);
        historyRef.current = []; workingImageRef.current = null;
        syncHistoryState(0, 0);
    }, [isDirty, syncHistoryState]);

    const saveEditedMap = useCallback(async () => {
        if (!editingMap || !canvasRef.current) return;
        setIsSaving(true);
        try {
            const blob = await canvasToPngBlob(canvasRef.current);
            const formData = new FormData();
            formData.append('image', blob, 'map_edit.png');
            const response = await fetch(`/api/maps/${editingMap.id}/raster`, { method: 'POST', headers: { Accept: 'application/json' }, body: formData });
            const json = await response.json();
            if (!response.ok || !json.data) { toast.error(json?.message ?? 'Failed to save edited map raster.'); return; }
            toast.success(json.message ?? 'Map raster saved & synced to .pgm.');
            onMapSaved(json.data); setEditingMap(json.data); setIsDirty(false);
            router.reload({ only: ['maps', 'selectedMap'] });
        } catch { toast.error('Network error while saving edited map.'); }
        finally { setIsSaving(false); }
    }, [editingMap, onMapSaved]);

    const restoreOriginalMap = useCallback(async () => {
        if (!editingMap || !window.confirm(`Restore '${editingMap.name}' to its original SLAM raster? Unsaved edits will be lost.`)) return;
        setIsRestoring(true);
        try {
            const response = await fetch(`/api/maps/${editingMap.id}/raster/restore`, { method: 'POST', headers: { Accept: 'application/json' } });
            const json = await response.json();
            if (!response.ok || !json.data) { toast.error(json?.message ?? 'Failed to restore original SLAM raster.'); return; }
            toast.success(json.message ?? 'Original SLAM raster restored.');
            onMapSaved(json.data); setEditingMap(json.data); setIsDirty(false);
            router.reload({ only: ['maps', 'selectedMap'] });
        } catch { toast.error('Network error while restoring original SLAM raster.'); }
        finally { setIsRestoring(false); }
    }, [editingMap, onMapSaved]);

    const runAutoDespeckle = useCallback(() => {
        const buffer = workingImageRef.current;
        const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
        if (!buffer || !ctx || !isImageLoaded) return;
        const { removedClusters, removedPixels } = despeckleOccupiedNoise(buffer.data, buffer.width, buffer.height, despeckleMaxPx);
        if (removedPixels > 0) {
            ctx.putImageData(buffer, 0, 0);
            pushHistorySnapshot(buffer);
            toast.success(`Cleared ${removedClusters} noise clusters (${removedPixels} px).`);
        } else {
            toast.info(`No isolated speckles <= ${despeckleMaxPx} px found.`);
        }
    }, [isImageLoaded, despeckleMaxPx, pushHistorySnapshot]);

    return {
        editingMap, canvasRef, activeTool, setActiveTool, shapeDraft,
        brushMode, setBrushMode, brushSize, setBrushSize, brushShape, setBrushShape,
        despeckleMaxPx, setDespeckleMaxPx, runAutoDespeckle,
        isComparing, setIsComparing, isDirty, isSaving, isRestoring, isImageLoaded,
        canUndo: historyCursor > 0, canRedo: historyCursor < historyCount - 1, historyCursor, historyCount,
        openEditor, closeEditor, beginStroke, continueStroke, endStroke, undo, redo, saveEditedMap, restoreOriginalMap,
    };
}
