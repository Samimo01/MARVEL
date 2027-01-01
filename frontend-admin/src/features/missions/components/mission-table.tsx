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
  const columns: Column<MissionRow>[] = [
    {
      key: "title",
      label: "Mission",
      render: (r) => (
        <div>
          <p className="font-medium">{r.title}</p>
          <p className="text-xs text-gray-400">
            {r.place ?? "Lieu à confirmer"}
          </p>
        </div>
      ),
    },
    {
      key: "start_at",
      label: "Début",
      render: (r) =>
        r.start_at
          ? new Date(r.start_at).toLocaleString("fr-FR")
          : "À planifier",
    },
    {
      key: "seat_number",
      label: "Places",
      render: (r) => r.seat_number ?? "—",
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
              label: "Détail / inscriptions",
              icon: <EyeIcon />,
              onClick: () => onDetail(r.id_mission),
            },
            ...(r.canManage
              ? [
                  {
                    label: "Modifier",
                    icon: <PencilIcon />,
                    variant: "primary" as const,
                    onClick: () => onEdit(r),
                  },
                ]
              : []),
            ...(r.canPublish
              ? [
                  {
                    label: "Publier",
                    icon: <UploadIcon />,
                    variant: "primary" as const,
                    onClick: () => onPublish(r.id_mission),
                  },
                ]
              : []),
            ...(r.canComplete && r.canCancel
              ? [
                  {
                    label: "Terminer",
                    icon: <CheckCircleIcon />,
                    variant: "positive" as const,
                    onClick: () => onComplete(r.id_mission),
                  },
                  {
                    label: "Annuler",
                    icon: <XIcon />,
                    variant: "warning" as const,
                    onClick: () => onCancel(r.id_mission),
                  },
                ]
              : []),
            ...(r.canDelete
              ? [
                  {
                    label: "Supprimer",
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
      title="Missions"
      rows={rows}
      columns={columns}
      loading={loading}
    />
  );
}
