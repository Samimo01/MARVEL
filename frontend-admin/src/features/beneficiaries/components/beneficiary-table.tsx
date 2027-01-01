import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { BeneficiaryFile } from "@/features/beneficiaries/types";
import { CheckCircleIcon, EyeIcon, LockIcon, XIcon } from "@/icons";
import { useLocale, useTranslations } from "@/i18n";

export default function BeneficiaryTable({
  rows,
  loading,
  canManage,
  onDetail,
  onSuspend,
  onReactivate,
  onClose,
}: {
  rows: BeneficiaryFile[];
  loading: boolean;
  canManage: boolean;
  onDetail: (row: BeneficiaryFile) => void;
  onSuspend: (row: BeneficiaryFile) => void;
  onReactivate: (row: BeneficiaryFile) => void;
  onClose: (row: BeneficiaryFile) => void;
}) {
  const t = useTranslations("beneficiaries");
  const locale = useLocale();
  const columns: Column<BeneficiaryFile>[] = [
    {
      key: "id_ben_file",
      label: t("table.reference"),
      render: (row) => row.id_ben_file.slice(0, 8),
    },
    {
      key: "beneficiary",
      label: t("table.beneficiary"),
      render: (row) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white">
            {row.beneficiary.firstname} {row.beneficiary.lastname}
          </p>
          <p className="text-xs text-gray-400">{row.beneficiary.email}</p>
        </div>
      ),
    },
    {
      key: "address",
      label: t("table.location"),
      render: (row) => row.origin_request.address ?? "—",
    },
    {
      key: "status",
      label: t("table.status"),
      render: (row) => {
        const statusKey =
          row.status === "activated"
            ? "active"
            : row.status === "Suspended"
              ? "suspended"
              : "closed";
        return (
          <StatusPill
            value={t(`statuses.${statusKey}`)}
            colorValue={row.status}
          />
        );
      },
    },
    {
      key: "created_at",
      label: t("table.createdAt"),
      render: (row) => new Date(row.created_at).toLocaleDateString(locale),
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
              onClick: () => onDetail(row),
            },
            ...(canManage && row.status === "activated"
              ? [
                  {
                    label: t("actions.suspend"),
                    icon: <LockIcon />,
                    variant: "warning" as const,
                    onClick: () => onSuspend(row),
                  },
                ]
              : []),
            ...(canManage && row.status === "Suspended"
              ? [
                  {
                    label: t("actions.reactivate"),
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onReactivate(row),
                  },
                ]
              : []),
            ...(canManage && row.status !== "Closed"
              ? [
                  {
                    label: t("actions.close"),
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onClose(row),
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
