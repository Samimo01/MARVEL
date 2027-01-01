import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { Campaign } from "@/features/campaigns/types";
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
  const columns: Column<CampaignRow>[] = [
    {
      key: "title",
      label: "Campagne",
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
      label: "Objectif",
      render: (row) =>
        row.goal ? `${Number(row.goal).toLocaleString("fr-FR")} DA` : "—",
    },
    {
      key: "status",
      label: "Statut",
      render: (row) => <StatusPill value={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <TableActions
          actions={[
            {
              label: "Détail",
              icon: <EyeIcon />,
              onClick: () => onDetail(row.id_campaign),
            },
            ...(row.canEdit
              ? [
                  {
                    label: "Modifier",
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(row),
                  },
                ]
              : []),
            ...(row.canPublish
              ? [
                  {
                    label: "Publier",
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onPublish(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canClose
              ? [
                  {
                    label: "Clôturer",
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onClose(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canDeactivate
              ? [
                  {
                    label: "Désactiver",
                    icon: <MinusIcon />,
                    variant: "warning" as const,
                    onClick: () => onDeactivate(row.id_campaign),
                  },
                ]
              : []),
            ...(row.canEdit
              ? [
                  {
                    label: "Supprimer",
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
      title="Toutes les campagnes"
      description="Campagnes accessibles à votre rôle"
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
