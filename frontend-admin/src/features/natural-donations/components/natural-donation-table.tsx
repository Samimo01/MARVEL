import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { NaturalDonation } from "@/features/natural-donations/types";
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
  const columns: Column<NaturalDonationRow>[] = [
    {
      key: "id_don_n",
      label: "Référence",
      render: (r) => (
        <span className="font-mono text-xs">{r.id_don_n.slice(0, 8)}…</span>
      ),
    },
    { key: "recovery_mode", label: "Mode de réception" },
    { key: "collection_address", label: "Adresse" },
    {
      key: "created_at",
      label: "Date",
      render: (r) => new Date(r.created_at).toLocaleDateString("fr-FR"),
    },
    {
      key: "status",
      label: "Statut",
      render: (r) => <StatusPill value={r.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(r.id_don_n),
            },
            ...(r.canValidate
              ? [
                  {
                    label: "Valider",
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onValidate(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canReject
              ? [
                  {
                    label: "Refuser",
                    icon: <XIcon />,
                    variant: "destructive" as const,
                    onClick: () => onReject(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canStockIn
              ? [
                  {
                    label: "Entrée en stock",
                    icon: <BoxTappedIcon />,
                    variant: "primary" as const,
                    onClick: () => onStockIn(r.id_don_n),
                  },
                ]
              : []),
            ...(r.canPlan
              ? [
                  {
                    label: "Planifier",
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
      title="Déclarations de dons en nature"
      description="Validez les dons et suivez leur réception"
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
