import { Button } from "@/components/ui/button";

type TablePaginationProps = {
  summary: string;
  previousLabel: string;
  nextLabel: string;
  previousDisabled: boolean;
  nextDisabled: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export function TablePagination({
  summary,
  previousLabel,
  nextLabel,
  previousDisabled,
  nextDisabled,
  onPrevious,
  onNext,
}: TablePaginationProps) {
  return (
    <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-gray-200 pt-4 text-sm text-gray-500 sm:flex-row sm:items-center dark:border-gray-800 dark:text-gray-400">
      <p>{summary}</p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={previousDisabled}
          onClick={onPrevious}
        >
          {previousLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={nextDisabled}
          onClick={onNext}
        >
          {nextLabel}
        </Button>
      </div>
    </div>
  );
}
