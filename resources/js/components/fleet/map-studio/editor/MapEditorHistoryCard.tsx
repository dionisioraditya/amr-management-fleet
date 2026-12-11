import React from 'react';

interface MapEditorHistoryCardProps {
    canUndo: boolean;
    canRedo: boolean;
    historyCursor: number;
    historyCount: number;
    onUndo: () => void;
    onRedo: () => void;
    isComparing: boolean;
    onCompareChange: (comparing: boolean) => void;
    isDirty: boolean;
    isSaving: boolean;
    isRestoring: boolean;
    hasOriginalBackup: boolean;
    onSave: () => void;
    onRestoreOriginal: () => void;
    onClose: () => void;
}

export function MapEditorHistoryCard({
    canUndo,
    canRedo,
    historyCursor,
    historyCount,
    onUndo,
    onRedo,
    isComparing,
    onCompareChange,
    isDirty,
    isSaving,
    isRestoring,
    hasOriginalBackup,
    onSave,
    onRestoreOriginal,
    onClose,
}: MapEditorHistoryCardProps) {
    const totalUndoSteps = Math.max(0, historyCount - 1);
    const busy = isSaving || isRestoring;

    return (
        <div className="rounded-xl border border-slate-200/80 bg-white p-space-md shadow-xs">
            <div className="mb-2.5 flex items-center justify-between">
                <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                    History & Persistence
                </span>
                <span className="font-mono text-[10px] text-tertiary">
                    Step {historyCursor}/{totalUndoSteps}
                </span>
            </div>

            <div className="mb-2.5 grid grid-cols-2 gap-2">
                <button type="button" disabled={!canUndo || busy} onClick={onUndo} className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-container-low px-3 py-2 font-label-sm text-xs font-semibold text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40">
                    <span className="material-symbols-outlined text-[16px]">undo</span>
                    <span>Undo</span>
                </button>
                <button type="button" disabled={!canRedo || busy} onClick={onRedo} className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-surface-container-low px-3 py-2 font-label-sm text-xs font-semibold text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40">
                    <span className="material-symbols-outlined text-[16px]">redo</span>
                    <span>Redo</span>
                </button>
            </div>

            <button
                type="button"
                disabled={!canUndo || busy}
                onMouseDown={() => onCompareChange(true)}
                onMouseUp={() => onCompareChange(false)}
                onMouseLeave={() => onCompareChange(false)}
                onTouchStart={() => onCompareChange(true)}
                onTouchEnd={() => onCompareChange(false)}
                className={`mb-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 font-label-sm text-xs font-semibold transition select-none disabled:cursor-not-allowed disabled:opacity-40 ${
                    isComparing
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                }`}
            >
                <span className="material-symbols-outlined text-[16px]">compare</span>
                <span>{isComparing ? 'Showing Original...' : 'Hold to Peek Original (C)'}</span>
            </button>

            <div className="flex items-center gap-2">
                <button type="button" disabled={busy || !isDirty} onClick={onSave} className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 font-label-md text-xs font-bold tracking-wider text-white uppercase shadow-xs transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50">
                    <span className="material-symbols-outlined text-[16px]">save</span>
                    <span>{isSaving ? 'Syncing...' : 'Save (.png + .pgm)'}</span>
                </button>
                <button type="button" disabled={busy} onClick={onClose} className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2.5 font-label-md text-xs font-semibold text-on-surface-variant transition hover:bg-surface-container-low">
                    Cancel
                </button>
            </div>

            {hasOriginalBackup && (
                <button
                    type="button"
                    disabled={busy}
                    onClick={onRestoreOriginal}
                    className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 font-label-sm text-[11px] font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <span className="material-symbols-outlined text-[15px]">history</span>
                    <span>{isRestoring ? 'Restoring SLAM Backup...' : 'Restore Original SLAM'}</span>
                </button>
            )}
        </div>
    );
}
