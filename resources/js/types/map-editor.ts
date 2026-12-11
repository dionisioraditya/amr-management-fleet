export type MapBrushMode = 'free' | 'occupied' | 'unknown';

export type MapBrushShape = 'circle' | 'square';

export type MapEditorTool = 'brush' | 'line' | 'rect' | 'fill';

export interface MapPixelCoord {
    x: number;
    y: number;
}

export interface MapShapeDraft {
    start: MapPixelCoord;
    end: MapPixelCoord;
}

/**
 * Standard ROS 2 Nav2 occupancy grid grayscale values:
 * - 254: Free space (white)
 * - 0:   Occupied / Wall (black)
 * - 205: Unknown space (neutral gray)
 */
export const ROS_OCCUPANCY_VALUE: Record<MapBrushMode, number> = {
    free: 254,
    occupied: 0,
    unknown: 205,
};

export const MAP_EDITOR_TOOL_OPTIONS: Array<{
    tool: MapEditorTool;
    label: string;
    shortcut: string;
    icon: string;
}> = [
    { tool: 'brush', label: 'Brush', shortcut: 'B', icon: 'brush' },
    { tool: 'line', label: 'Line', shortcut: 'L', icon: 'diagonal_line' },
    { tool: 'rect', label: 'Box Fill', shortcut: 'R', icon: 'rectangle' },
    { tool: 'fill', label: 'Fill', shortcut: 'G', icon: 'format_color_fill' },
];

export const MAP_BRUSH_OPTIONS: Array<{
    mode: MapBrushMode;
    label: string;
    rosValue: number;
    desc: string;
    swatchClass: string;
}> = [
    {
        mode: 'free',
        label: 'Eraser (Free Space)',
        rosValue: 254,
        desc: 'Clean LiDAR noise speckles & temporary obstacles',
        swatchClass: 'bg-white border border-slate-300',
    },
    {
        mode: 'occupied',
        label: 'Wall Pen (Occupied)',
        rosValue: 0,
        desc: 'Patch glass doors, mirrors & missing perimeter walls',
        swatchClass: 'bg-slate-900 border border-slate-900',
    },
    {
        mode: 'unknown',
        label: 'Unknown Mask',
        rosValue: 205,
        desc: 'Mark unmapped exterior regions as unknown',
        swatchClass: 'bg-[#cdcdcd] border border-slate-400',
    },
];
