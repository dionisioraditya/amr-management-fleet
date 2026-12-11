import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { canvasToPngBlob, drawBrushStroke } from '@/lib/map-editor/pixel-brush';
import type { FacilityMap } from '@/types';
import {
    ROS_OCCUPANCY_VALUE,
    type MapBrushMode,
    type MapBrushShape,
    type MapPixelCoord,
} from '@/types/map-editor';

const MAX_HISTORY_SNAPSHOTS = 30;

interface UseMapPixelEditorOptions {
    onMapSaved: (updatedMap: FacilityMap) => void;
}

function cloneImageData(src: ImageData): ImageData {
    return new ImageData(new Uint8ClampedArray(src.data), src.width, src.height);
}

export function useMapPixelEditor({ onMapSaved }: UseMapPixelEditorOptions) {
    const [editingMap, setEditingMap] = useState<FacilityMap | null>(null);
    const [brushMode, setBrushMode] = useState<MapBrushMode>('free');
    const [brushSize, setBrushSize] = useState<number>(4);
    const [brushShape, setBrushShape] = useState<MapBrushShape>('circle');
    const [isDirty, setIsDirty] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const [historyCursor, setHistoryCursor] = useState(0);
    const [historyCount, setHistoryCount] = useState(0);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const historyRef = useRef<ImageData[]>([]);
    const cursorRef = useRef<number>(0);
    const isDrawingRef = useRef(false);
    const lastPixelRef = useRef<MapPixelCoord | null>(null);
    const workingImageRef = useRef<ImageData | null>(null);

    const syncHistoryState = useCallback((cursor: number, count: number) => {
        cursorRef.current = cursor;
        setHistoryCursor(cursor);
        setHistoryCount(count);
    }, []);

    // Load map image into canvas and capture initial undo snapshot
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

        return () => {
            cancelled = true;
        };
    }, [editingMap, syncHistoryState]);

    const applySnapshotAt = useCallback(
        (targetIndex: number) => {
            const canvas = canvasRef.current;
            const snapshot = historyRef.current[targetIndex];
            const ctx = canvas?.getContext('2d', { willReadFrequently: true });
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

    useEffect(() => {
        if (!editingMap) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey)) return;
            const key = e.key.toLowerCase();
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            } else if ((key === 'z' && e.shiftKey) || key === 'y') {
                e.preventDefault();
                redo();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [editingMap, undo, redo]);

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

    const beginStroke = useCallback(
        (px: number, py: number) => {
            if (!isImageLoaded) return;
            isDrawingRef.current = true;
            const pt = { x: px, y: py };
            lastPixelRef.current = pt;
            paintSegment(pt, pt);
        },
        [isImageLoaded, paintSegment],
    );

    const continueStroke = useCallback(
        (px: number, py: number) => {
            if (!isDrawingRef.current || !lastPixelRef.current) return;
            const next = { x: px, y: py };
            paintSegment(lastPixelRef.current, next);
            lastPixelRef.current = next;
        },
        [paintSegment],
    );

    const endStroke = useCallback(() => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        lastPixelRef.current = null;
        const buffer = workingImageRef.current;
        if (!buffer) return;

        const nextHistory = historyRef.current.slice(0, cursorRef.current + 1);
        nextHistory.push(cloneImageData(buffer));
        if (nextHistory.length > MAX_HISTORY_SNAPSHOTS) nextHistory.shift();
        historyRef.current = nextHistory;
        syncHistoryState(nextHistory.length - 1, nextHistory.length);
        setIsDirty(true);
    }, [syncHistoryState]);

    const openEditor = useCallback((map: FacilityMap) => {
        if (!map.image_url) {
            toast.warning('Pixel editor is only available for raster (.pgm/.png) maps.');
            return;
        }
        setEditingMap(map);
        setIsDirty(false);
    }, []);

    const closeEditor = useCallback(() => {
        setEditingMap(null);
        setIsDirty(false);
        setIsImageLoaded(false);
        historyRef.current = [];
        workingImageRef.current = null;
        syncHistoryState(0, 0);
    }, [syncHistoryState]);

    const saveEditedMap = useCallback(async () => {
        if (!editingMap || !canvasRef.current) return;
        setIsSaving(true);
        try {
            const blob = await canvasToPngBlob(canvasRef.current);
            const formData = new FormData();
            formData.append('image', blob, 'map_edit.png');

            const response = await fetch(`/api/maps/${editingMap.id}/raster`, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: formData,
            });
            const json = await response.json();

            if (!response.ok || !json.data) {
                toast.error(json?.message ?? 'Failed to save edited map raster.');
                return;
            }

            toast.success(json.message ?? 'Map raster saved & synced to .pgm.');
            onMapSaved(json.data);
            setEditingMap(json.data);
            setIsDirty(false);
            router.reload({ only: ['maps', 'selectedMap'] });
        } catch {
            toast.error('Network error while saving edited map.');
        } finally {
            setIsSaving(false);
        }
    }, [editingMap, onMapSaved]);

    return {
        editingMap, canvasRef, brushMode, setBrushMode, brushSize, setBrushSize,
        brushShape, setBrushShape, isDirty, isSaving, isImageLoaded,
        canUndo: historyCursor > 0, canRedo: historyCursor < historyCount - 1,
        historyCursor, historyCount, openEditor, closeEditor,
        beginStroke, continueStroke, endStroke, undo, redo, saveEditedMap,
    };
}
