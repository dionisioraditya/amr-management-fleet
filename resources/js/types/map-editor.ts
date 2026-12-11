export type MapBrushMode = 'free' | 'occupied' | 'unknown';

export type MapBrushShape = 'circle' | 'square';

export interface MapPixelCoord {
    x: number;
    y: number;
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
