import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import type { Mission } from "@/features/missions/types";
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
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="text-xs text-gray-600"
            onClick={() => onDetail(r.id_mission)}
          >
            Détail / inscriptions
          </button>
          {r.canManage && (
            <button
              type="button"
              className="text-xs text-brand-600"
              onClick={() => onEdit(r)}
            >
              Modifier
            </button>
          )}
          {r.canPublish && (
            <button
              type="button"
              className="text-xs text-brand-600"
              onClick={() => onPublish(r.id_mission)}
            >
              Publier
            </button>
          )}
          {r.canComplete && r.canCancel && (
            <>
              <button
                type="button"
                className="text-xs text-green-600"
                onClick={() => onComplete(r.id_mission)}
              >
                Terminer
              </button>
              <button
                type="button"
                className="text-xs text-red-600"
                onClick={() => onCancel(r.id_mission)}
              >
                Annuler
              </button>
            </>
          )}
          {r.canDelete && (
            <button
              type="button"
              className="text-xs text-red-600"
              onClick={() => onDelete(r.id_mission)}
            >
              Supprimer
            </button>
          )}
        </div>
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
