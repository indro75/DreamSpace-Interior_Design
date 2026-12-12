import React from 'react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#5E6158] leading-relaxed">{description}</p>
      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm?.();
            onClose?.();
          }}
          className={`px-4 py-2.5 rounded-lg text-sm font-semibold text-[#FCFBF8] transition-colors ${
            destructive
              ? 'bg-[#B3503C] hover:bg-[#963F2E]'
              : 'bg-[#9A6544] hover:bg-[#8D5A3B]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
