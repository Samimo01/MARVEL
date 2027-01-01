import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { HorizontalDotsIcon } from "@/icons";
import { useTranslations } from "@/i18n";
import { cn } from "@/utils";

export type TableActionVariant =
  | "neutral"
  | "primary"
  | "positive"
  | "warning"
  | "destructive";

export type TableAction = {
  label: string;
  tooltip?: string;
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: TableActionVariant;
};

const VISIBLE_ACTION_LIMIT = 4;

function actionColor(variant: TableActionVariant = "neutral") {
  switch (variant) {
    case "primary":
      return "text-brand-600 hover:bg-brand-50 hover:text-brand-700 dark:text-brand-400 dark:hover:bg-brand-500/10 dark:hover:text-brand-300";
    case "positive":
      return "text-green-600 hover:bg-green-50 hover:text-green-700 dark:text-green-400 dark:hover:bg-green-500/10 dark:hover:text-green-300";
    case "warning":
      return "text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-500/10 dark:hover:text-amber-300";
    case "destructive":
      return "text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/10 dark:hover:text-red-300";
    default:
      return "text-gray-600 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white";
  }
}

function TableActionButton({ action }: { action: TableAction }) {
  const label = action.tooltip ?? action.label;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={action.label}
            title={label}
            disabled={action.disabled}
            onClick={action.onClick}
            className={cn(
              "size-8 rounded-md [&_svg:not([class*='size-'])]:size-4",
              actionColor(action.variant),
            )}
          />
        }
      >
        {action.icon}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function TableActions({ actions }: { actions: TableAction[] }) {
  const t = useTranslations("common");
  if (actions.length === 0) return null;

  const visibleActions = actions.slice(0, VISIBLE_ACTION_LIMIT);
  const overflowActions = actions.slice(VISIBLE_ACTION_LIMIT);

  return (
    <div
      role="group"
      aria-label={t("rowActions")}
      className="flex min-w-max flex-wrap items-center gap-1"
    >
      {visibleActions.map((action) => (
        <TableActionButton key={action.label} action={action} />
      ))}
      {overflowActions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={t("moreActions")}
                title={t("moreActions")}
                className="size-8 rounded-md text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
              />
            }
          >
            <HorizontalDotsIcon className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 min-w-0 p-1">
            {overflowActions.map((action) => (
              <DropdownMenuItem
                key={action.label}
                disabled={action.disabled}
                variant={
                  action.variant === "destructive" ? "destructive" : "default"
                }
                className={cn(
                  action.variant === "primary" &&
                    "text-brand-600 dark:text-brand-400",
                  action.variant === "positive" &&
                    "text-green-600 dark:text-green-400",
                  action.variant === "warning" &&
                    "text-amber-600 dark:text-amber-400",
                )}
                onClick={action.onClick}
              >
                {action.icon}
                <span>{action.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
