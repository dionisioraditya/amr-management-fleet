import type { MapBrushShape } from '@/types/map-editor';

/**
 * Stamps a single circular or square brush footprint onto an ImageData pixel buffer.
 */
export function stampBrush(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    cx: number,
    cy: number,
    brushSize: number,
    grayValue: number,
    shape: MapBrushShape,
): void {
    const size = Math.max(1, Math.round(brushSize));
    const minOffset = -Math.floor((size - 1) / 2);
    const maxOffset = Math.ceil((size - 1) / 2);
    const radius = size / 2;
    const radiusSq = radius * radius;
    const centerShift = size % 2 === 0 ? 0.5 : 0;

    for (let dy = minOffset; dy <= maxOffset; dy++) {
        const py = cy + dy;
        if (py < 0 || py >= height) continue;

        for (let dx = minOffset; dx <= maxOffset; dx++) {
            const px = cx + dx;
            if (px < 0 || px >= width) continue;

            if (shape === 'circle' && size > 2) {
                const distX = dx - centerShift;
                const distY = dy - centerShift;
                if (distX * distX + distY * distY > radiusSq) {
                    continue;
                }
            }

            const idx = (py * width + px) * 4;
            data[idx] = grayValue;
            data[idx + 1] = grayValue;
            data[idx + 2] = grayValue;
            data[idx + 3] = 255;
        }
    }
}

/**
 * Draws a continuous interpolated brush stroke between (x0, y0) and (x1, y1)
 * so fast pointer movements leave zero gaps.
 */
export function drawBrushStroke(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    brushSize: number,
    grayValue: number,
    shape: MapBrushShape,
): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));

    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round(x0 + dx * t);
        const py = Math.round(y0 + dy * t);
        stampBrush(data, width, height, px, py, brushSize, grayValue, shape);
    }
}

/**
 * Encodes an HTMLCanvasElement into a lossless PNG Blob.
 */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(blob);
            } else {
                reject(new Error('Failed to encode map canvas to PNG.'));
            }
        }, 'image/png');
    });
}
