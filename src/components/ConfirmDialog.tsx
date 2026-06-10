import React from 'react';

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  dismissLabel?: string;
}

export default function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
  onDismiss,
  confirmLabel = '是',
  cancelLabel = '否',
  dismissLabel = '取消',
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onDismiss}>
      <div className="bg-white rounded-lg shadow-xl w-80 p-5" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm text-gray-700 mb-4">{message}</p>
        <div className="flex justify-end gap-2">
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="px-4 py-1.5 text-xs text-gray-500 border border-gray-200 rounded hover:bg-gray-50"
            >
              {dismissLabel}
            </button>
          )}
          <button
            onClick={onCancel}
            className="px-4 py-1.5 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-1.5 text-xs text-white bg-blue-600 rounded hover:bg-blue-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
