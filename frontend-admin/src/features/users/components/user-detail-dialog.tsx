import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UserDetail } from "@/features/users/types";

export default function UserDetailDialog({
  open,
  onOpenChange,
  user,
  loading,
  error,
  roles,
  activeRoles,
  actionLoading,
  onRoleUpdate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserDetail | null;
  loading: boolean;
  error: string;
  roles: string[];
  activeRoles: string[];
  actionLoading: boolean;
  onRoleUpdate: (role: string, type: "assigned" | "revoked") => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] overflow-y-auto sm:w-full sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {user ? `${user.firstname} ${user.lastname}` : "Détail utilisateur"}
          </DialogTitle>
          <DialogDescription>
            Informations du compte, état et affectations de rôles.
          </DialogDescription>
        </DialogHeader>
        {loading && <p role="status">Chargement…</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {user && !loading && (
          <div className="space-y-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">Adresse e-mail</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Téléphone</dt>
                <dd>{user.tel || "—"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Statut</dt>
                <dd>
                  <Badge color={user.active ? "success" : "error"}>
                    {user.active ? "Actif" : "Inactif"}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Création</dt>
                <dd>{new Date(user.created_at).toLocaleString("fr-FR")}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-3 font-semibold">Rôles</h3>
              <div className="space-y-2">
                {roles.map((role) => {
                  const active = activeRoles.includes(role);
                  return (
                    <div
                      key={role}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-0 dark:border-gray-800"
                    >
                      <div>
                        <p className="text-sm font-medium">{role}</p>
                        <p className="text-xs text-gray-500">
                          {active ? "Attribué" : "Non attribué"}
                        </p>
                      </div>
                      <Button
                        size="xs"
                        variant={active ? "destructive" : "outline"}
                        disabled={actionLoading}
                        onClick={() =>
                          onRoleUpdate(role, active ? "revoked" : "assigned")
                        }
                      >
                        {active ? "Révoquer" : "Attribuer"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="mb-3 font-semibold">Activité liée</h3>
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <p>Campagnes : {user.campaigns.length}</p>
                <p>Missions : {user.mission_sign_ins.length}</p>
                <p>Dons financiers : {user.financial_donations.length}</p>
                <p>Dons en nature : {user.natural_donations.length}</p>
                <p>Collectes : {user.collections.length}</p>
                <p>Opérations : {user.treasury_operations.length}</p>
              </div>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
