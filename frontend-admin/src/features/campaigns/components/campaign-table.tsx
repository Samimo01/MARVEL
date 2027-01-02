import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Campaign } from "@/features/campaigns/types";
import { useLocale, useTranslations } from "@/i18n";
import {
  EyeIcon,
  MinusIcon,
  PencilIcon,
  TrashBinIcon,
  UploadIcon,
  XIcon,
} from "@/icons";

type CampaignRow = Campaign & {
  canPublish: boolean;
  canClose: boolean;
  canDeactivate: boolean;
  canEdit: boolean;
};

export default function CampaignTable({
  rows,
  loading,
  onPublish,
  onClose,
  onDetail,
  onEdit,
  onDeactivate,
  onDelete,
}: {
  rows: CampaignRow[];
  loading: boolean;
  onPublish: (id: string) => void;
  onClose: (id: string) => void;
  onDetail: (id: string) => void;
  onEdit: (row: CampaignRow) => void;
  onDeactivate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const t = useTranslations("campaigns");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    draft: "draft",
    in_progress: "inProgress",
    published: "published",
    success: "completed",
    closed: "closed",
    invisible: "inactive",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };

  const columns: Column<CampaignRow>[] = [
    {
      key: "title",
      label: t("table.campaign"),
      render: (row) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white">
            {row.title}
          </p>
          <p className="max-w-sm truncate text-xs text-gray-400">
            {row.description}
          </p>
        </div>
      ),
    },
    {
      key: "goal",
      label: t("table.goal"),
      render: (row) =>
        row.goal
          ? `${new Intl.NumberFormat(locale).format(Number(row.goal))} ${t("currency")}`
          : "—",
    },
    {
      key: "status",
      label: t("table.status"),
      render: (row) => (
        <StatusPill
          value={translateStatus(row.status)}
          colorValue={row.status}
        />
      ),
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
              onClick: () => onDetail(row.id_campaign),
            },
            ...(row.canEdit
              ? [
                  {
                    label: t("actions.edit"),
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(row),
                  },
                ]
              : []),
            ...(row.canPublish
              ? [
                  {
                    label: t("actions.publish"),
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onPublish(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canClose
              ? [
                  {
                    label: t("actions.close"),
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onClose(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canDeactivate
              ? [
                  {
                    label: t("actions.deactivate"),
                    icon: <MinusIcon />,
                    variant: "warning" as const,
                    onClick: () => onDeactivate(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canEdit
              ? [
                  {
                    label: t("actions.delete"),
                    icon: <TrashBinIcon />,
                    variant: "destructive" as const,
                    onClick: () => onDelete(row.id_campaign),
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
