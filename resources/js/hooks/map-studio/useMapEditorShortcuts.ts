import { useEffect } from 'react';
import type { MapBrushMode, MapEditorTool } from '@/types/map-editor';

interface UseMapEditorShortcutsOptions {
    enabled: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onToolChange: (tool: MapEditorTool) => void;
    onBrushModeChange: (mode: MapBrushMode) => void;
    onBrushSizeDelta: (delta: number) => void;
    onCompareChange: (comparing: boolean) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
    const tag = (target as HTMLElement | null)?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function useMapEditorShortcuts({
    enabled,
    onUndo,
    onRedo,
    onToolChange,
    onBrushModeChange,
    onBrushSizeDelta,
    onCompareChange,
}: UseMapEditorShortcutsOptions) {
    useEffect(() => {
        if (!enabled) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (isEditableElement(e.target)) return;
            const key = e.key.toLowerCase();

            if (e.ctrlKey || e.metaKey) {
                if (key === 'z' && !e.shiftKey) { e.preventDefault(); onUndo(); }
                else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); onRedo(); }
                return;
            }

            if (key === 'b') onToolChange('brush');
            else if (key === 'l') onToolChange('line');
            else if (key === 'r') onToolChange('rect');
            else if (key === 'g') onToolChange('fill');
            else if (key === 'e') onBrushModeChange('free');
            else if (key === 'w') onBrushModeChange('occupied');
            else if (key === 'u') onBrushModeChange('unknown');
            else if (e.key === '[') onBrushSizeDelta(-1);
            else if (e.key === ']') onBrushSizeDelta(1);
            else if (key === 'c' && !e.repeat) onCompareChange(true);
        };

        const onKeyUp = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === 'c') {
                onCompareChange(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
        };
    }, [enabled, onUndo, onRedo, onToolChange, onBrushModeChange, onBrushSizeDelta, onCompareChange]);
}
