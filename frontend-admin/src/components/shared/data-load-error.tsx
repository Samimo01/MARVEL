import { Button } from "@/components/ui/button";
import { AlertIcon, RegenerateIcon } from "@/icons";
import { cn } from "@/utils";

type DataLoadErrorProps = {
  message: string;
  retryLabel: string;
  onRetry: () => void | Promise<unknown>;
  isRetrying?: boolean;
  className?: string;
};

export function DataLoadError({
  message,
  retryLabel,
  onRetry,
  isRetrying = false,
  className,
}: DataLoadErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        "mb-4 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 shadow-theme-xs sm:flex-row sm:items-center sm:justify-between dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-200",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-300">
          <AlertIcon aria-hidden="true" className="size-5" />
        </span>
        <p className="min-w-0 flex-1 break-words pt-1 text-sm leading-5">
          {message}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 border-red-300 bg-white text-red-700 hover:border-red-400 hover:bg-red-100 hover:text-red-800 focus-visible:ring-red-500/30 dark:border-red-500/40 dark:bg-gray-900 dark:text-red-300 dark:hover:bg-red-500/10 dark:hover:text-red-200"
        disabled={isRetrying}
        onClick={() => void onRetry()}
      >
        <RegenerateIcon
          aria-hidden="true"
          className={cn("size-4", isRetrying && "animate-spin")}
        />
        {retryLabel}
      </Button>
    </div>
  );
}
