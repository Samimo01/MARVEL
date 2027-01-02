import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { AlertIcon, CheckCircleIcon } from "@/icons";
import { cn } from "@/utils";

export type ToastType = "success" | "error";

export type ToastNotice = {
  type: ToastType;
  message: string;
};

type ToastEntry = ToastNotice & { id: number };
type ShowToast = (notice: ToastNotice) => void;

const ToastContext = createContext<ShowToast | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback<ShowToast>((notice) => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { ...notice, id }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-99999 flex max-h-[calc(100vh-2rem)] flex-col items-end gap-3 overflow-y-auto sm:inset-x-auto sm:end-4 sm:w-96"
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={dismissToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return { showToast };
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastEntry;
  onDismiss: (id: number) => void;
}) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const exitTimeout = window.setTimeout(() => setIsExiting(true), 5_000);
    const dismissTimeout = window.setTimeout(
      () => onDismiss(toast.id),
      5_200,
    );
    return () => {
      window.clearTimeout(exitTimeout);
      window.clearTimeout(dismissTimeout);
    };
  }, [onDismiss, toast.id]);

  const isSuccess = toast.type === "success";
  const Icon = isSuccess ? CheckCircleIcon : AlertIcon;

  return (
    <Alert
      role={isSuccess ? "status" : "alert"}
      className={cn(
        "pointer-events-auto w-full gap-1.5 rounded-xl px-4 py-3 shadow-theme-lg motion-reduce:animate-none",
        isExiting
          ? "animate-out fade-out-0 slide-out-to-bottom-2 duration-200 ease-in"
          : "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ease-out",
      )}
      variant={isSuccess ? "success" : "destructive"}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <AlertTitle className="min-w-0 break-words">{toast.message}</AlertTitle>
    </Alert>
  );
}
