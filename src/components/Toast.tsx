interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div className="toast-banner no-print" role="status" aria-live="polite">
      {message}
    </div>
  );
}
