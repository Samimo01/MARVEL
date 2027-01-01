import {
  DataPanel,
  StatusPill,
  type Column,
} from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { ProcessingRequestListItem } from "@/features/requests/types";
import { requestId } from "@/features/requests/hooks/use-requests";
import {
  CheckCircleIcon,
  ChatIcon,
  ClockIcon,
  EyeIcon,
  XIcon,
} from "@/icons";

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
          <TableActions
            actions={[
              {
                label: "Détail",
                icon: <EyeIcon />,
                onClick: () => onDetail(row),
              },
              ...(row.request.status === "Submissive"
                ? [
                    {
                      label: "Prendre en charge",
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
                      label: "Approuver",
                      icon: <CheckCircleIcon />,
                      variant: "positive" as const,
                      disabled: actionLoading,
                      onClick: () => onApprove(row),
                    },
                    {
                      label: "Refuser",
                      icon: <XIcon />,
                      variant: "destructive" as const,
                      disabled: actionLoading,
                      onClick: () => onReject(row),
                    },
                    {
                      label: "Demander un complément",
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
      title="Demandes"
      description="Demandes d'aide et de bénévolat accessibles au personnel de collecte"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucune demande ne correspond aux filtres."
    />
  );
}
