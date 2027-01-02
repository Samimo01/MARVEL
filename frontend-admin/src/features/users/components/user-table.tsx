import { Badge } from "@/components/ui/badge";
import { DataPanel, type Column } from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { User } from "@/features/users/types";
import { CheckCircleIcon, EyeIcon, LockIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";

type UserRow = User & {
  canToggleActivation: boolean;
};

export default function UserTable({
  rows,
  loading,
  onDetail,
  onToggleActivation,
}: {
  rows: UserRow[];
  loading: boolean;
  onDetail: (id: string) => void;
  onToggleActivation: (id: string, active: boolean) => void;
}) {
  const t = useTranslations("users");
  const locale = useLocale();
  const columns: Column<UserRow>[] = [
    {
      key: "name",
      label: t("table.user"),
      render: (row) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white">
            {row.firstname} {row.lastname}
          </p>
          <p className="text-xs text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: "tel",
      label: t("table.phone"),
      render: (row) => row.tel || "—",
    },
    {
      key: "active",
      label: t("table.status"),
      render: (row) => (
        <Badge color={row.active ? "success" : "error"}>
          {row.active ? t("statuses.active") : t("statuses.inactive")}
        </Badge>
      ),
    },
    {
      key: "created_at",
      label: t("table.createdAt"),
      render: (row) =>
        new Date(row.created_at).toLocaleDateString(locale),
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (row) => (
        <TableActions
          actions={[
            {
              label: t("actions.details"),
              icon: <EyeIcon />,
              onClick: () => onDetail(row.id_user),
            },
            ...(row.canToggleActivation
              ? [
                  {
                    label: row.active
                      ? t("actions.deactivate")
                      : t("actions.activate"),
                    icon: row.active ? <LockIcon /> : <CheckCircleIcon />,
                    variant: row.active
                      ? ("warning" as const)
                      : ("positive" as const),
                    disabled: loading,
                    onClick: () => onToggleActivation(row.id_user, !row.active),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <DataPanel
      title={t("table.title")}
      description={t("table.description")}
      rows={rows}
      columns={columns}
      loading={loading}
      loadingLabel={t("feedback.loading")}
      empty={t("table.empty")}
    />
  );
}
