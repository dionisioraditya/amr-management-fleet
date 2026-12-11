import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { FacilityMap } from '@/types';
import {
    ROS_OCCUPANCY_VALUE,
    type MapBrushMode,
    type MapBrushShape,
    type MapEditorTool,
    type MapPixelCoord,
    type MapShapeDraft,
} from '@/types/map-editor';
import { MapEditorGhostOverlay } from './MapEditorGhostOverlay';

interface MapPixelEditorCanvasProps {
    map: FacilityMap;
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
    isImageLoaded: boolean;
    isComparing: boolean;
    activeTool: MapEditorTool;
    shapeDraft: MapShapeDraft | null;
    brushMode: MapBrushMode;
    brushSize: number;
    brushShape: MapBrushShape;
    onBeginStroke: (px: number, py: number) => void;
    onContinueStroke: (px: number, py: number, shiftKey?: boolean) => void;
    onEndStroke: () => void;
}

const SIDEBAR_OFFSET_PX = 560;

export function MapPixelEditorCanvas({
    map,
    canvasRef,
    isImageLoaded,
    isComparing,
    activeTool,
    shapeDraft,
    brushMode,
    brushSize,
    brushShape,
    onBeginStroke,
    onContinueStroke,
    onEndStroke,
}: MapPixelEditorCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [zoom, setZoom] = useState(2);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const zoomRef = useRef(zoom);
    zoomRef.current = zoom;
    const panRef = useRef(pan);
    panRef.current = pan;
    const [spacePressed, setSpacePressed] = useState(false);
    const [isPanning, setIsPanning] = useState(false);
    const [hoverClient, setHoverClient] = useState<{ x: number; y: number } | null>(null);
    const [hoverPixel, setHoverPixel] = useState<MapPixelCoord | null>(null);
    const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

    const fitCanvasToViewport = useCallback(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        if (!container || !canvas || !canvas.width || !canvas.height) return;

        const rect = container.getBoundingClientRect();
        const availableW = Math.max(320, rect.width - SIDEBAR_OFFSET_PX - 64);
        const availableH = Math.max(240, rect.height - 96);
        const clampedZoom = Math.max(0.5, Number(Math.min(availableW / canvas.width, availableH / canvas.height, 8).toFixed(2)));
        const centerX = SIDEBAR_OFFSET_PX + (rect.width - SIDEBAR_OFFSET_PX) / 2;

        setZoom(clampedZoom);
        setPan({
            x: centerX - (canvas.width * clampedZoom) / 2,
            y: rect.height / 2 - (canvas.height * clampedZoom) / 2,
        });
    }, [canvasRef]);

    useEffect(() => {
        if (isImageLoaded) fitCanvasToViewport();
    }, [isImageLoaded, fitCanvasToViewport]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' && !e.repeat) setSpacePressed(true);
        };
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                setSpacePressed(false);
                setIsPanning(false);
                panStartRef.current = null;
            }
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, []);

    const getPixelFromEvent = (e: React.MouseEvent<HTMLDivElement>): MapPixelCoord | null => {
        const canvas = canvasRef.current;
        if (!canvas || !canvas.width || !canvas.height) return null;
        const rect = canvas.getBoundingClientRect();
        const px = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
        const py = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
        return px >= 0 && py >= 0 && px < canvas.width && py < canvas.height ? { x: px, y: py } : null;
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onNativeWheel = (e: WheelEvent) => {
            e.preventDefault();
            e.stopPropagation();

            const rect = container.getBoundingClientRect();
            const currentZoom = zoomRef.current;
            const currentPan = panRef.current;

            const rawFactor =
                e.ctrlKey || e.metaKey
                    ? Math.min(1.35, Math.max(0.7, Math.exp(-e.deltaY * 0.01)))
                    : e.deltaY < 0
                      ? 1.15
                      : 1 / 1.15;
            const nextZoom = Math.min(24, Math.max(0.5, currentZoom * rawFactor));
            if (nextZoom === currentZoom) return;

            const pointerX = e.clientX - rect.left;
            const pointerY = e.clientY - rect.top;
            const ratio = nextZoom / currentZoom;

            setPan({
                x: pointerX - (pointerX - currentPan.x) * ratio,
                y: pointerY - (pointerY - currentPan.y) * ratio,
            });
            setZoom(nextZoom);
        };

        container.addEventListener('wheel', onNativeWheel, { passive: false });
        return () => container.removeEventListener('wheel', onNativeWheel);
    }, []);

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.button === 1 || (e.button === 0 && spacePressed)) {
            e.preventDefault();
            setIsPanning(true);
            panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
            return;
        }
        if (e.button !== 0) return;
        const pt = getPixelFromEvent(e);
        if (pt) onBeginStroke(pt.x, pt.y);
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) setHoverClient({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        const pt = getPixelFromEvent(e);
        setHoverPixel(pt);

        if (isPanning && panStartRef.current) {
            setPan({
                x: panStartRef.current.panX + (e.clientX - panStartRef.current.x),
                y: panStartRef.current.panY + (e.clientY - panStartRef.current.y),
            });
            return;
        }
        if (pt) onContinueStroke(pt.x, pt.y, e.shiftKey);
    };

    const handleMouseUp = () => {
        if (isPanning) {
            setIsPanning(false);
            panStartRef.current = null;
        }
        onEndStroke();
    };

    const worldX = hoverPixel && map.resolution ? (map.origin_x + hoverPixel.x * map.resolution).toFixed(2) : '—';
    const worldY =
        hoverPixel && map.height_px && map.resolution
            ? (map.origin_y + (map.height_px - hoverPixel.y) * map.resolution).toFixed(2)
            : '—';

    const cursorDiameterPx = Math.max(4, brushSize * zoom);
    const val = ROS_OCCUPANCY_VALUE[brushMode];
    const brushSwatch = `rgb(${val}, ${val}, ${val})`;

    return (
        <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => {
                setHoverClient(null);
                setHoverPixel(null);
                handleMouseUp();
            }}
            className={`absolute inset-0 z-0 touch-none overflow-hidden bg-[#eef2f9] select-none ${
                spacePressed || isPanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
            style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: '0 0',
                    imageRendering: 'pixelated',
                }}
                className="pointer-events-none block border border-slate-400 bg-white shadow-xl"
            />
            <MapEditorGhostOverlay
                activeTool={activeTool}
                shapeDraft={shapeDraft}
                brushMode={brushMode}
                brushSize={brushSize}
                brushShape={brushShape}
                canvasWidth={canvasRef.current?.width ?? map.width_px ?? 0}
                canvasHeight={canvasRef.current?.height ?? map.height_px ?? 0}
                pan={pan}
                zoom={zoom}
            />
            {isComparing && (
                <div className="pointer-events-none absolute top-4 left-[580px] right-4 z-20 flex justify-center">
                    <span className="rounded-full border border-amber-300 bg-amber-50/95 px-4 py-1.5 font-mono text-xs font-bold tracking-wider text-amber-900 shadow-md backdrop-blur-md">
                        PEEKING ORIGINAL (BEFORE EDIT)
                    </span>
                </div>
            )}
            {hoverClient && !spacePressed && !isPanning && isImageLoaded && !isComparing && activeTool !== 'rect' && activeTool !== 'fill' && (
                <div
                    className="pointer-events-none fixed z-10 border-2 border-primary shadow-[0_0_0_1px_rgba(255,255,255,0.9)]"
                    style={{
                        left: hoverClient.x + (containerRef.current?.getBoundingClientRect().left ?? 0) - cursorDiameterPx / 2,
                        top: hoverClient.y + (containerRef.current?.getBoundingClientRect().top ?? 0) - cursorDiameterPx / 2,
                        width: cursorDiameterPx,
                        height: cursorDiameterPx,
                        borderRadius: brushShape === 'circle' ? '9999px' : '2px',
                        backgroundColor: brushSwatch,
                        opacity: 0.45,
                    }}
                />
            )}

            <div className="pointer-events-auto absolute right-4 bottom-4 z-20 flex items-center gap-3 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2 font-mono text-xs text-on-surface shadow-md backdrop-blur-md">
                <span>PX: <strong>{hoverPixel ? `[${hoverPixel.x}, ${hoverPixel.y}]` : '[—, —]'}</strong></span>
                <span className="text-slate-300">|</span>
                <span>WORLD: <strong>({worldX}m, {worldY}m)</strong></span>
                <span className="text-slate-300">|</span>
                <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z / 1.25).toFixed(2))))} className="cursor-pointer rounded bg-surface-container-low px-2 py-0.5 font-bold hover:bg-surface-container-high">−</button>
                    <span className="min-w-[48px] text-center font-bold text-primary">{Math.round(zoom * 100)}%</span>
                    <button type="button" onClick={() => setZoom((z) => Math.min(24, Number((z * 1.25).toFixed(2))))} className="cursor-pointer rounded bg-surface-container-low px-2 py-0.5 font-bold hover:bg-surface-container-high">+</button>
                    <button type="button" onClick={fitCanvasToViewport} className="ml-1 cursor-pointer rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-white">Fit</button>
                </div>
            </div>
        </div>
    );
}
