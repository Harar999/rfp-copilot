/**
 * Inspired by react-hot-toast library
 */
import { useState, useEffect, createContext, useContext, ReactNode } from "react";

export type ToastProps = {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
  duration?: number;
};

export type ToastContextType = {
  toast: (props: Omit<ToastProps, "id">) => string;
  dismiss: (toastId?: string) => void;
  toasts: ToastProps[];
};

export const TOAST_DURATION = 5000;

let count = 0;
function generateId() {
  return `toast-${count++}`;
}

// Create context with a default value
const ToastContext = createContext<ToastContextType>({
  toast: () => "",
  dismiss: () => {},
  toasts: [],
});

// Hook to use the toast context
export const useToast = () => useContext(ToastContext);

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const dismiss = (toastId?: string) => {
    setToasts((prevToasts) =>
      toastId
        ? prevToasts.filter((toast) => toast.id !== toastId)
        : []
    );
  };

  const toast = ({
    title,
    description,
    variant = "default",
    duration = TOAST_DURATION,
  }: Omit<ToastProps, "id">) => {
    const id = generateId();

    setToasts((prevToasts) => [...prevToasts, { id, title, description, variant, duration }]);

    return id;
  };

  // Auto-dismiss toasts after their duration
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    toasts.forEach((toast) => {
      if (toast.duration) {
        const timer = setTimeout(() => {
          dismiss(toast.id);
        }, toast.duration);

        timers.push(timer);
      }
    });

    return () => {
      timers.forEach(timer => clearTimeout(timer));
    };
  }, [toasts]);

  return (
    <ToastContext.Provider value={{ toast, dismiss, toasts }}>
      {children}

      <div className="fixed bottom-0 right-0 z-50 flex flex-col items-end p-4 gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-md p-4 bg-white shadow-md border ${
              toast.variant === "destructive" ? "border-red-400" : "border-gray-200"
            } flex flex-col gap-1 max-w-[350px] animate-in slide-in-from-right-full fade-in`}
            role="alert"
          >
            {toast.title && (
              <div className={`font-medium ${
                toast.variant === "destructive" ? "text-red-600" : "text-gray-900"
              }`}>
                {toast.title}
              </div>
            )}
            {toast.description && (
              <div className="text-sm text-gray-600">{toast.description}</div>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
