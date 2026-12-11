/**
 * Removes isolated dark occupied-pixel clusters (SLAM LiDAR speckles)
 * whose 8-connected pixel count is <= maxClusterSize.
 */
export function despeckleOccupiedNoise(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    maxClusterSize: number,
    occupiedThresh = 100,
    replaceValue = 254,
): { removedClusters: number; removedPixels: number } {
    const total = width * height;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let removedClusters = 0;
    let removedPixels = 0;

    for (let start = 0; start < total; start++) {
        if (visited[start] || data[start * 4] > occupiedThresh) continue;

        let head = 0;
        let tail = 0;
        queue[tail++] = start;
        visited[start] = 1;

        while (head < tail) {
            const cur = queue[head++];
            const cx = cur % width;
            const cy = (cur - cx) / width;

            for (let dy = -1; dy <= 1; dy++) {
                const ny = cy + dy;
                if (ny < 0 || ny >= height) continue;
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) continue;
                    const nx = cx + dx;
                    if (nx < 0 || nx >= width) continue;
                    const next = ny * width + nx;
                    if (!visited[next] && data[next * 4] <= occupiedThresh) {
                        visited[next] = 1;
                        queue[tail++] = next;
                    }
                }
            }
        }

        if (tail <= maxClusterSize) {
            removedClusters++;
            removedPixels += tail;
            for (let i = 0; i < tail; i++) {
                const idx = queue[i] * 4;
                data[idx] = replaceValue;
                data[idx + 1] = replaceValue;
                data[idx + 2] = replaceValue;
                data[idx + 3] = 255;
            }
        }
    }

    return { removedClusters, removedPixels };
}

/**
 * 4-connected iterative flood fill starting at (startX, startY),
 * replacing pixels within tolerance of the target grayscale value.
 */
export function floodFillRegion(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    startX: number,
    startY: number,
    fillGrayValue: number,
    tolerance = 20,
): number {
    if (startX < 0 || startY < 0 || startX >= width || startY >= height) return 0;

    const startIdx = startY * width + startX;
    const targetGray = data[startIdx * 4];
    if (Math.abs(targetGray - fillGrayValue) <= 2) return 0;

    const total = width * height;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    queue[tail++] = startIdx;
    visited[startIdx] = 1;

    while (head < tail) {
        const cur = queue[head++];
        const pIdx = cur * 4;
        data[pIdx] = fillGrayValue;
        data[pIdx + 1] = fillGrayValue;
        data[pIdx + 2] = fillGrayValue;
        data[pIdx + 3] = 255;

        const cx = cur % width;
        const cy = (cur - cx) / width;
        const neighbors = [
            cx > 0 ? cur - 1 : -1,
            cx + 1 < width ? cur + 1 : -1,
            cy > 0 ? cur - width : -1,
            cy + 1 < height ? cur + width : -1,
        ];

        for (const next of neighbors) {
            if (next < 0 || visited[next]) continue;
            if (Math.abs(data[next * 4] - targetGray) <= tolerance) {
                visited[next] = 1;
                queue[tail++] = next;
            }
        }
    }

    return tail;
}
