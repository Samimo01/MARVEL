import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataPanel, type Column } from "@/components/shared/feature-page";
import type { User } from "@/features/users/types";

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
        <div className="flex gap-2">
          <Button size="xs" variant="outline" onClick={() => onDetail(row.id_user)}>
            Détail
          </Button>
          {row.canToggleActivation && (
            <Button
              size="xs"
              variant={row.active ? "destructive" : "default"}
              disabled={loading}
              onClick={() => onToggleActivation(row.id_user, !row.active)}
            >
              {row.active ? "Désactiver" : "Activer"}
            </Button>
          )}
        </div>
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
