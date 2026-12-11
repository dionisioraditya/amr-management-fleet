import React from 'react';

interface MapEditorSmartCleanupCardProps {
    despeckleMaxPx: number;
    onDespeckleMaxPxChange: (val: number) => void;
    onAutoDespeckle: () => void;
    isImageLoaded: boolean;
    isSaving: boolean;
}

export function MapEditorSmartCleanupCard({
    despeckleMaxPx,
    onDespeckleMaxPxChange,
    onAutoDespeckle,
    isImageLoaded,
    isSaving,
}: MapEditorSmartCleanupCardProps) {
    return (
        <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
            <div className="mb-2 flex items-center justify-between">
                <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                    Smart SLAM Cleanup
                </span>
                <span className="font-mono text-[10px] font-semibold text-on-surface">
                    Max Speckle: {despeckleMaxPx} px
                </span>
            </div>
            <input
                type="range"
                min={1}
                max={15}
                step={1}
                value={despeckleMaxPx}
                onChange={(e) => onDespeckleMaxPxChange(Number(e.target.value))}
                className="mb-2.5 w-full cursor-pointer accent-primary"
            />
            <button
                type="button"
                disabled={!isImageLoaded || isSaving}
                onClick={onAutoDespeckle}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 font-label-sm text-xs font-bold text-primary transition hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
                <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
                <span>Auto-Despeckle Noise (&le;{despeckleMaxPx} px)</span>
            </button>
        </div>
    );
}
