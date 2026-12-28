import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { Button } from "@/components/ui/button";
import type { ProcessingRequestListItem } from "@/features/requests/types";
import { requestId } from "@/features/requests/hooks/use-requests";

function requestTypeLabel(type: ProcessingRequestListItem["request_type"]) {
  if (type === "individual") return "Aide individuelle";
  if (type === "association") return "Aide association";
  if (type === "volunteer") return "Bénévolat";
  return "Aide";
}

function requestStatusLabel(status: string) {
  const labels: Record<string, string> = {
    Submissive: "Soumise",
    In_progress: "En cours",
    Incomplete: "Complément demandé",
    Accept: "Acceptée",
    Refuse: "Refusée",
  };
  return labels[status] ?? status;
}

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
  const columns: Column<ProcessingRequestListItem>[] = [
    {
      key: "id",
      label: "Référence",
      render: (row) => requestId(row).slice(0, 8),
    },
    {
      key: "type",
      label: "Type",
      render: (row) => requestTypeLabel(row.request_type),
    },
    {
      key: "requester",
      label: "Demandeur",
      render: (row) => row.request.id_user_request?.slice(0, 8) ?? "—",
    },
    {
      key: "request_at",
      label: "Soumise le",
      render: (row) =>
        new Date(row.request.request_at).toLocaleString("fr-FR"),
    },
    {
      key: "status",
      label: "Statut",
      render: (row) => (
        <StatusPill value={requestStatusLabel(row.request.status)} />
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => {
        return (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="text-xs text-gray-600"
              onClick={() => onDetail(row)}
            >
              Détail
            </button>
            {row.request.status === "Submissive" && (
              <Button
                size="xs"
                disabled={actionLoading}
                onClick={() => onReview(row)}
              >
                Prendre en charge
              </Button>
            )}
            {row.request.status === "In_progress" && (
              <>
                <button
                  type="button"
                  className="text-xs font-medium text-green-600"
                  disabled={actionLoading}
                  onClick={() => onApprove(row)}
                >
                  Approuver
                </button>
                <button
                  type="button"
                  className="text-xs text-red-600"
                  disabled={actionLoading}
                  onClick={() => onReject(row)}
                >
                  Refuser
                </button>
                <button
                  type="button"
                  className="text-xs text-brand-600"
                  disabled={actionLoading}
                  onClick={() => onComplement(row)}
                >
                  Demander un complément
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataPanel
      title="Demandes"
      description="Demandes d'aide et de bénévolat accessibles au personnel de collecte"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucune demande ne correspond aux filtres."
    />
  );
}
