import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { NaturalDonation } from "@/features/natural-donations/types";
import { useLocale, useTranslations } from "@/i18n";
import {
  CalendarIcon,
  CheckCircleIcon,
  BoxTappedIcon,
  EyeIcon,
  XIcon,
} from "@/icons";

type NaturalDonationRow = NaturalDonation & {
  canValidate: boolean;
  canReject: boolean;
  canStockIn: boolean;
  canPlan: boolean;
};

export default function NaturalDonationTable({
  rows,
  loading,
  onValidate,
  onReject,
  onStockIn,
  onDetail,
  onPlan,
}: {
  rows: NaturalDonationRow[];
  loading: boolean;
  onValidate: (id: string) => void;
  onReject: (id: string) => void;
  onStockIn: (id: string) => void;
  onDetail: (id: string) => void;
  onPlan: (row: NaturalDonationRow) => void;
}) {
  const t = useTranslations("naturalDonations");
  const locale = useLocale();
  const statusKeys: Record<string, string> = {
    declare: "declared",
    collection_planned: "collectionPlanned",
    valid: "validated",
    refuse: "refused",
    in_stock: "inStock",
  };
  const translateStatus = (status: string) => {
    const key = statusKeys[status.toLowerCase()];
    return key ? t(`statuses.${key}`) : status;
  };
  const modeKeys: Record<string, string> = {
    deposit: "deposit",
    collect: "collect",
    drop_off: "dropOff",
  };
  const translateMode = (mode: string | null | undefined) => {
    if (!mode) return "—";
    const key = modeKeys[mode.toLowerCase()];
    return key ? t(`recoveryModes.${key}`) : mode;
  };

  const columns: Column<NaturalDonationRow>[] = [
    {
      key: "id_don_n",
      label: t("table.reference"),
      render: (r) => (
        <span className="font-mono text-xs">{r.id_don_n.slice(0, 8)}…</span>
      ),
    },
    {
      key: "recovery_mode",
      label: t("table.recoveryMode"),
      render: (r) => translateMode(r.recovery_mode),
    },
    { key: "collection_address", label: t("table.address") },
    {
      key: "created_at",
      label: t("table.date"),
      render: (r) => new Date(r.created_at).toLocaleDateString(locale),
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
              onClick: () => onDetail(r.id_don_n),
            },
            ...(r.canValidate
              ? [
                  {
                    label: t("actions.validate"),
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onValidate(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canReject
              ? [
                  {
                    label: t("actions.reject"),
                    icon: <XIcon />,
                    variant: "destructive" as const,
                    onClick: () => onReject(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canStockIn
              ? [
                  {
                    label: t("actions.stockIn"),
                    icon: <BoxTappedIcon />,
                    variant: "primary" as const,
                    onClick: () => onStockIn(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canPlan
              ? [
                  {
                    label: t("actions.plan"),
                    icon: <CalendarIcon />,
                    variant: "primary" as const,
                    onClick: () => onPlan(r),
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
