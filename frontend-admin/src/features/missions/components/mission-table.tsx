import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Mission } from "@/features/missions/types";
import {
  CheckCircleIcon,
  EyeIcon,
  PencilIcon,
  TrashBinIcon,
  UploadIcon,
  XIcon,
} from "@/icons";
import { useLocale, useTranslations } from "@/i18n";
type MissionRow = Mission & {
  canManage: boolean;
  canPublish: boolean;
  canComplete: boolean;
  canCancel: boolean;
  canDelete: boolean;
};
export default function MissionTable({
  rows,
  loading,
  onPublish,
  onComplete,
  onCancel,
  onDetail,
  onEdit,
  onDelete,
}: {
  rows: MissionRow[];
  loading: boolean;
  onPublish: (id: string) => void;
  onComplete: (id: string) => void;
  onCancel: (id: string) => void;
  onDetail: (id: string) => void;
  onEdit: (mission: Mission) => void;
  onDelete: (id: string) => void;
}) {
  const t = useTranslations("missions");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    draft: "draft",
    publish: "published",
    published: "published",
    complete: "completed",
    completed: "completed",
    finished: "completed",
    canceled: "canceled",
    cancelled: "canceled",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };

  const columns: Column<MissionRow>[] = [
    {
      key: "title",
      label: t("table.mission"),
      render: (r) => (
        <div>
          <p className="font-medium">{r.title}</p>
          <p className="text-xs text-gray-400">
            {r.place ?? t("table.placeToConfirm")}
          </p>
        </div>
      ),
    },
    {
      key: "start_at",
      label: t("table.start"),
      render: (r) =>
        r.start_at
          ? new Date(r.start_at).toLocaleString(locale)
          : t("table.toPlan"),
    },
    {
      key: "seat_number",
      label: t("table.seats"),
      render: (r) => r.seat_number ?? "—",
    },
    {
      key: "status",
      label: t("table.status"),
      render: (r) => (
        <StatusPill value={translateStatus(r.status)} colorValue={r.status} />
      ),
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (r) => (
        <TableActions
          actions={[
            {
              label: t("actions.details"),
              icon: <EyeIcon />,
              onClick: () => onDetail(r.id_mission),
            },
            ...(r.canManage
              ? [
                  {
                    label: t("actions.edit"),
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(r),
                  },
                ]
              : []),
            ...(r.canPublish
              ? [
                  {
                    label: t("actions.publish"),
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onPublish(r.id_mission),
                  },
                ]
              : []),
            ...(r.canComplete && r.canCancel
              ? [
                  {
                    label: t("actions.complete"),
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onComplete(r.id_mission),
                  },
                  {
                    label: t("actions.cancel"),
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onCancel(r.id_mission),
                  },
                ]
              : []),
            ...(r.canDelete
              ? [
                  {
                    label: t("actions.delete"),
                    icon: <TrashBinIcon />,
                    variant: "destructive" as const,
                    onClick: () => onDelete(r.id_mission),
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
      rows={rows}
      columns={columns}
      loading={loading}
      loadingLabel={t("feedback.loading")}
      empty={t("table.empty")}
    />
  );
}
