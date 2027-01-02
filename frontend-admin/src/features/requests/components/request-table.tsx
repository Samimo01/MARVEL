import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { ProcessingRequestListItem } from "@/features/requests/types";
import { requestId } from "@/features/requests/hooks/use-requests";
import { useLocale, useTranslations } from "@/i18n";
import { CheckCircleIcon, ChatIcon, ClockIcon, EyeIcon, XIcon } from "@/icons";

export default function RequestTable({
  rows,
  loading,
  actionLoading,
  onDetail,
  onReview,
  onApprove,
  onReject,
  onComplement,
}: {
  rows: ProcessingRequestListItem[];
  loading: boolean;
  actionLoading: boolean;
  onDetail: (row: ProcessingRequestListItem) => void;
  onReview: (row: ProcessingRequestListItem) => void;
  onApprove: (row: ProcessingRequestListItem) => void;
  onReject: (row: ProcessingRequestListItem) => void;
  onComplement: (row: ProcessingRequestListItem) => void;
}) {
  const t = useTranslations("requests");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    Submissive: "submitted",
    In_progress: "inProgress",
    Incomplete: "incomplete",
    Accept: "accepted",
    Refuse: "refused",
  };
  const typeKeys: Record<string, string> = {
    individual: "individual",
    association: "association",
    volunteer: "volunteer",
    help: "help",
  };
  const columns: Column<ProcessingRequestListItem>[] = [
    {
      key: "id",
      label: t("table.reference"),
      render: (row) => requestId(row).slice(0, 8),
    },
    {
      key: "type",
      label: t("table.type"),
      render: (row) => {
        const key = typeKeys[row.request_type];
        return key ? t(`types.${key}`) : row.request_type;
      },
    },
    {
      key: "requester",
      label: t("table.requester"),
      render: (row) => row.request.id_user_request?.slice(0, 8) ?? "—",
    },
    {
      key: "request_at",
      label: t("table.submittedAt"),
      render: (row) => new Date(row.request.request_at).toLocaleString(locale),
    },
    {
      key: "status",
      label: t("table.status"),
      render: (row) => {
        const key = statusKeys[row.request.status];
        return (
          <StatusPill
            value={key ? t(`statuses.${key}`) : row.request.status}
            colorValue={row.request.status}
          />
        );
      },
    },
    {
      key: "actions",
      label: t("table.actions"),
      render: (row) => {
        return (
          <TableActions
            actions={[
              {
                label: t("actions.details"),
                icon: <EyeIcon />,
                onClick: () => onDetail(row),
              },
              ...(row.request.status === "Submissive"
                ? [
                    {
                      label: t("actions.review"),
                      icon: <ClockIcon />,
                      variant: "primary" as const,
                      disabled: actionLoading,
                      onClick: () => onReview(row),
                    },
                  ]
                : []),
              ...(row.request.status === "In_progress"
                ? [
                    {
                      label: t("actions.approve"),
                      icon: <CheckCircleIcon />,
                      variant: "positive" as const,
                      disabled: actionLoading,
                      onClick: () => onApprove(row),
                    },
                    {
                      label: t("actions.reject"),
                      icon: <XIcon />,
                      variant: "destructive" as const,
                      disabled: actionLoading,
                      onClick: () => onReject(row),
                    },
                    {
                      label: t("actions.requestComplement"),
                      icon: <ChatIcon />,
                      variant: "primary" as const,
                      disabled: actionLoading,
                      onClick: () => onComplement(row),
                    },
                  ]
                : []),
            ]}
          />
        );
      },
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
