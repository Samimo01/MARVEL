import { Badge } from "@/components/ui/badge";
import { DataPanel, type Column } from "@/components/shared/feature-page";
import { TableActions } from "@/components/shared/table-actions";
import type { User } from "@/features/users/types";
import { CheckCircleIcon, EyeIcon, LockIcon } from "@/icons";

type UserRow = User & {
  canToggleActivation: boolean;
};

export default function UserTable({
  rows,
  loading,
  onDetail,
  onToggleActivation,
}: {
  rows: UserRow[];
  loading: boolean;
  onDetail: (id: string) => void;
  onToggleActivation: (id: string, active: boolean) => void;
}) {
  const columns: Column<UserRow>[] = [
    {
      key: "name",
      label: "Utilisateur",
      render: (row) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white">
            {row.firstname} {row.lastname}
          </p>
          <p className="text-xs text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: "tel",
      label: "Téléphone",
      render: (row) => row.tel || "—",
    },
    {
      key: "active",
      label: "Statut",
      render: (row) => (
        <Badge color={row.active ? "success" : "error"}>
          {row.active ? "Actif" : "Inactif"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      label: "Création",
      render: (row) =>
        new Date(row.created_at).toLocaleDateString("fr-FR"),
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
              onClick: () => onDetail(row.id_user),
            },
            ...(row.canToggleActivation
              ? [
                  {
                    label: row.active ? "Désactiver" : "Activer",
                    icon: row.active ? <LockIcon /> : <CheckCircleIcon />,
                    variant: row.active
                      ? ("warning" as const)
                      : ("positive" as const),
                    disabled: loading,
                    onClick: () => onToggleActivation(row.id_user, !row.active),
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
      title="Tous les utilisateurs"
      description="Recherche, statut, activation et rôles"
      rows={rows}
      columns={columns}
      loading={loading}
      empty="Aucun utilisateur ne correspond aux filtres."
    />
  );
}
