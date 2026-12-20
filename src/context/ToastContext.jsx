import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'info', title = '', message, duration = 3500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);

      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = 'Success') =>
      showToast({ type: 'success', title, message }),
    error: (message, title = 'Error') =>
      showToast({ type: 'error', title, message, duration: 4500 }),
    info: (message, title = 'Info') =>
      showToast({ type: 'info', title, message }),
  };

  const openModal = useCallback(
    ({
      type = 'success',
      title,
      message,
      confirmText = 'OK',
      cancelText = null,
      onConfirm = null,
    }) => {
      setModal({ type, title, message, confirmText, cancelText, onConfirm });
    },
    []
  );

  const closeModal = useCallback(() => setModal(null), []);

  return (
    <ToastContext.Provider value={{ toast, showToast, openModal, closeModal }}>
      {children}

      {/* Toast Stack (Top-Right) */}
      <div className="pointer-events-none fixed right-4 top-4 z-[9999] flex w-full max-w-sm flex-col gap-2.5">
        {toasts.map((item) => {
          const isSuccess = item.type === 'success';
          const isError = item.type === 'error';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl backdrop-blur-md transition-all ${
                isSuccess
                  ? 'border-success/40 bg-base-100/95 text-base-content'
                  : isError
                  ? 'border-error/40 bg-base-100/95 text-base-content'
                  : 'border-info/40 bg-base-100/95 text-base-content'
              }`}
            >
              {isSuccess && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              )}
              {isError && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-error" />}
              {!isSuccess && !isError && (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-info" />
              )}

              <div className="min-w-0 flex-1">
                {item.title && (
                  <p className="text-xs font-bold tracking-wide">{item.title}</p>
                )}
                <p className="text-xs text-base-content/80">{item.message}</p>
              </div>

              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="text-base-content/50 hover:text-base-content"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Optional Status / Confirm Modal */}
      {modal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-base-300 bg-base-100 p-6 shadow-2xl">
            <div className="mb-3 flex items-center gap-2.5">
              {modal.type === 'success' && (
                <CheckCircle2 className="h-6 w-6 text-success" />
              )}
              {modal.type === 'error' && <XCircle className="h-6 w-6 text-error" />}
              {modal.type !== 'success' && modal.type !== 'error' && (
                <Info className="h-6 w-6 text-info" />
              )}
              <h3 className="text-lg font-bold">{modal.title}</h3>
            </div>

            <p className="text-sm text-base-content/75">{modal.message}</p>

            <div className="mt-6 flex justify-end gap-2">
              {modal.cancelText && (
                <button
                  type="button"
                  onClick={closeModal}
                  className="btn btn-ghost btn-sm"
                >
                  {modal.cancelText}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const cb = modal.onConfirm;
                  closeModal();
                  if (cb) cb();
                }}
                className={`btn btn-sm ${
                  modal.type === 'error' ? 'btn-error' : 'btn-primary'
                }`}
              >
                {modal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
};
