import type { MapPixelCoord } from '@/types/map-editor';

/**
 * Snaps a line endpoint to the nearest 45-degree increment (0°, 45°, 90°, etc.)
 * around the start coordinate when lockAngle is active.
 */
export function snapLineEndpoint(
    start: MapPixelCoord,
    end: MapPixelCoord,
    lockAngle: boolean,
): MapPixelCoord {
    if (!lockAngle) return end;

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (length === 0) return end;

    const angle = Math.atan2(dy, dx);
    const snappedAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);

    return {
        x: Math.round(start.x + Math.cos(snappedAngle) * length),
        y: Math.round(start.y + Math.sin(snappedAngle) * length),
    };
}

/**
 * Fills an inclusive pixel rectangle between start and end coordinates
 * with a uniform ROS 2 occupancy grayscale value.
 */
export function drawFilledRect(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    start: MapPixelCoord,
    end: MapPixelCoord,
    grayValue: number,
): void {
    const minX = Math.max(0, Math.min(start.x, end.x));
    const maxX = Math.min(width - 1, Math.max(start.x, end.x));
    const minY = Math.max(0, Math.min(start.y, end.y));
    const maxY = Math.min(height - 1, Math.max(start.y, end.y));

    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const idx = (y * width + x) * 4;
            data[idx] = grayValue;
            data[idx + 1] = grayValue;
            data[idx + 2] = grayValue;
            data[idx + 3] = 255;
        }
    }
}
