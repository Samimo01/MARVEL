import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUserRoles } from "@/features/users/hooks/use-user-roles";
import UserTable from "@/features/users/components/user-table";
import UserDetailDialog from "@/features/users/components/user-detail-dialog";
import type { UserDetail } from "@/features/users/types";

export default function UsersPage() {
  const {
    users,
    roles,
    activeRoles,
    loading,
    error,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    offset,
    setOffset,
    pageSize,
    reloadUsers,
    searchUserRoles,
    setActivation,
    getDetail,
    update,
  } = useUserRoles();
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailUser, setDetailUser] = useState<UserDetail | null>(null);

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError("");
    setDetailUser(null);
    try {
      const [detail] = await Promise.all([
        getDetail(id),
        searchUserRoles(id),
      ]);
      setDetailUser(detail);
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : "Impossible de charger l'utilisateur.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleActivation = async (id: string, active: boolean) => {
    if (
      !active &&
      !window.confirm("Désactiver ce compte ? Ses sessions actives seront invalidées.")
    ) {
      return;
    }
    setActionError("");
    setMessage("");
    try {
      await setActivation(id, active);
      setMessage(active ? "Compte activé." : "Compte désactivé.");
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "Impossible de modifier le compte.",
      );
    }
  };

  const changeRole = async (
    role: string,
    type: "assigned" | "revoked",
  ) => {
    if (
      type === "revoked" &&
      !window.confirm(`Révoquer le rôle ${role} ?`)
    ) {
      return;
    }
    setDetailError("");
    setActionError("");
    try {
      await update(role, type);
      if (detailUser) {
        setDetailUser(await getDetail(detailUser.id_user));
      }
      setMessage("Affectation mise à jour.");
    } catch (caught) {
      setDetailError(
        caught instanceof Error
          ? caught.message
          : "Impossible de modifier le rôle.",
      );
    }
  };

  return (
    <div>
      <PageHeading
        title="Utilisateurs"
        description="Recherchez les comptes, consultez leurs informations et gérez leurs rôles."
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setOffset(0);
          }}
          placeholder="Rechercher par nom ou adresse e-mail"
          className="sm:max-w-md"
        />
        <select
          value={activeFilter}
          onChange={(event) => {
            setActiveFilter(
              event.target.value as "all" | "active" | "inactive",
            );
            setOffset(0);
          }}
          className="h-11 rounded-[10px] border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          aria-label="Filtrer par état"
        >
          <option value="all">Tous les comptes</option>
          <option value="active">Comptes actifs</option>
          <option value="inactive">Comptes inactifs</option>
        </select>
      </div>

      {message && <p role="status" className="mb-4 text-sm text-brand-600">{message}</p>}
      {actionError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {actionError}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button type="button" onClick={() => void reloadUsers()}>
            Réessayer
          </button>
        </p>
      )}

      <UserTable
        rows={users.map((user) => ({
          ...user,
          canToggleActivation: true,
        }))}
        loading={loading}
        onDetail={(id) => void openDetail(id)}
        onToggleActivation={(id, active) =>
          void toggleActivation(id, active)
        }
      />

      <div className="mt-4 flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          disabled={offset === 0 || loading}
          onClick={() => setOffset(Math.max(0, offset - pageSize))}
        >
          Précédent
        </Button>
        <p className="text-xs text-gray-500">
          Page {Math.floor(offset / pageSize) + 1}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={users.length < pageSize || loading}
          onClick={() => setOffset(offset + pageSize)}
        >
          Suivant
        </Button>
      </div>

      <UserDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        user={detailUser}
        loading={detailLoading}
        error={detailError}
        roles={roles}
        activeRoles={activeRoles}
        actionLoading={loading}
        onRoleUpdate={(role, type) => void changeRole(role, type)}
      />
    </div>
  );
}
