import type { ReactNode } from "react";
// import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function primitiveString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "bigint") {
    return String(value);
  }
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (value === null || value === undefined) return "—";
  return null;
}

function rowKey(row: unknown, index: number): string {
  const record = row as Record<string, unknown>;
  const candidate =
    record.id ??
    record.id_campaign ??
    record.id_don_f ??
    record.id_don_n ??
    record.id_collect ??
    record.id_mission;
  return primitiveString(candidate) ?? String(index);
}

export type Column<T> = {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
};
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {/* <PageBreadcrumb pageTitle={title} /> */}
        <h2 className="text-title-lg font-semibold text-gray-800 dark:text-white/90">
          {title}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}
export function DataPanel<T extends object>({
  title,
  description,
  rows,
  columns,
  loading = false,
  loadingLabel = "Chargement…",
  empty = "Aucune donnée à afficher.",
  badge,
}: {
  title: string;
  description?: string;
  rows: T[];
  columns: Column<T>[];
  loading?: boolean;
  loadingLabel?: string;
  empty?: string;
  badge?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {badge && <Badge color="info">{badge}</Badge>}
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <Table className="w-full min-w-[640px]">
          <TableHeader>
            <TableRow className="text-xs uppercase tracking-wide text-gray-500 hover:bg-transparent dark:text-gray-400 dark:hover:bg-transparent">
              {columns.map((column) => (
                <TableCell
                  key={String(column.key)}
                  isHeader
                  scope="col"
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-10 text-center text-gray-500 dark:text-gray-400"
                >
                  {loadingLabel}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent dark:hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="py-10 text-center text-gray-500 dark:text-gray-400"
                >
                  {empty}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, index) => (
                <TableRow key={rowKey(row, index)}>
                  {columns.map((column) => (
                    <TableCell key={String(column.key)}>
                      {column.render
                        ? column.render(row)
                        : primitiveString(
                            (row as Record<string, unknown>)[
                              String(column.key)
                            ],
                          ) ?? "—"}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
export function ActionButton({
  children,
  onClick,
  disabled = false,
  variant = "default",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "outline" | "destructive";
}) {
  return (
    <Button onClick={onClick} disabled={disabled} variant={variant}>
      {children}
    </Button>
  );
}
export function StatusPill({
  value,
  colorValue = value,
}: {
  value: string;
  colorValue?: string;
}) {
  const normalized = colorValue.toLowerCase();
  const color = [
    "active",
    "published",
    "publish",
    "success",
    "succeeded",
    "validated",
    "completed",
    "received",
    "confirmed",
    "available",
    "in_progress",
    "in_stock",
    "done",
    "valid",
  ].some((part) => normalized.includes(part))
    ? "success"
    : ["pending", "draft", "planned", "waiting", "declare", "valid", "low"].some(
          (part) => normalized.includes(part),
        )
      ? "warning"
      : ["rejected", "refus", "cancelled", "failed", "closed", "inactive"].some(
          (part) => normalized.includes(part),
        )
        ? "error"
        : "light";
  return (
    <Badge color={color as "success" | "warning" | "error" | "light"}>
      {value}
    </Badge>
  );
}
