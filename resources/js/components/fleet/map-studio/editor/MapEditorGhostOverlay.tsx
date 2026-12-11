import React from 'react';
import {
    ROS_OCCUPANCY_VALUE,
    type MapBrushMode,
    type MapBrushShape,
    type MapEditorTool,
    type MapShapeDraft,
} from '@/types/map-editor';

interface MapEditorGhostOverlayProps {
    activeTool: MapEditorTool;
    shapeDraft: MapShapeDraft | null;
    brushMode: MapBrushMode;
    brushSize: number;
    brushShape: MapBrushShape;
    canvasWidth: number;
    canvasHeight: number;
    pan: { x: number; y: number };
    zoom: number;
}

export function MapEditorGhostOverlay({
    activeTool,
    shapeDraft,
    brushMode,
    brushSize,
    brushShape,
    canvasWidth,
    canvasHeight,
    pan,
    zoom,
}: MapEditorGhostOverlayProps) {
    if (!shapeDraft || activeTool === 'brush' || activeTool === 'fill' || !canvasWidth || !canvasHeight) {
        return null;
    }

    const val = ROS_OCCUPANCY_VALUE[brushMode];
    const fill = `rgba(${val}, ${val}, ${val}, 0.5)`;
    const minX = Math.min(shapeDraft.start.x, shapeDraft.end.x);
    const minY = Math.min(shapeDraft.start.y, shapeDraft.end.y);
    const boxW = Math.abs(shapeDraft.end.x - shapeDraft.start.x) + 1;
    const boxH = Math.abs(shapeDraft.end.y - shapeDraft.start.y) + 1;

    return (
        <svg
            width={canvasWidth}
            height={canvasHeight}
            style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
            }}
            className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible"
        >
            {activeTool === 'line' ? (
                <>
                    <line
                        x1={shapeDraft.start.x + 0.5}
                        y1={shapeDraft.start.y + 0.5}
                        x2={shapeDraft.end.x + 0.5}
                        y2={shapeDraft.end.y + 0.5}
                        stroke={fill}
                        strokeWidth={brushSize}
                        strokeLinecap={brushShape === 'circle' ? 'round' : 'square'}
                    />
                    <line
                        x1={shapeDraft.start.x + 0.5}
                        y1={shapeDraft.start.y + 0.5}
                        x2={shapeDraft.end.x + 0.5}
                        y2={shapeDraft.end.y + 0.5}
                        stroke="#1d4ed8"
                        strokeWidth={1.5}
                        strokeDasharray="4 3"
                        vectorEffect="non-scaling-stroke"
                    />
                </>
            ) : (
                <rect
                    x={minX}
                    y={minY}
                    width={boxW}
                    height={boxH}
                    fill={fill}
                    stroke="#1d4ed8"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    vectorEffect="non-scaling-stroke"
                />
            )}
        </svg>
    );
}
