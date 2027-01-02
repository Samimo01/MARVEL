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
import { translateRoleName, useLocale, useTranslations } from "@/i18n";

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
  const t = useTranslations("users");
  const locale = useLocale();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-[calc(100%-1rem)] overflow-y-auto sm:w-full sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {user
              ? `${user.firstname} ${user.lastname}`
              : t("detail.title")}
          </DialogTitle>
          <DialogDescription>
            {t("detail.description")}
          </DialogDescription>
        </DialogHeader>
        {loading && <p role="status">{t("feedback.loading")}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {user && !loading && (
          <div className="space-y-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">{t("detail.email")}</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.phone")}</dt>
                <dd>{user.tel || "—"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.status")}</dt>
                <dd>
                  <Badge color={user.active ? "success" : "error"}>
                    {user.active
                      ? t("statuses.active")
                      : t("statuses.inactive")}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">{t("detail.createdAt")}</dt>
                <dd>{new Date(user.created_at).toLocaleString(locale)}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-3 font-semibold">{t("detail.roles")}</h3>
              <div className="space-y-2">
                {roles.map((role) => {
                  const active = activeRoles.includes(role);
                  return (
                    <div
                      key={role}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-0 dark:border-gray-800"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {translateRoleName(role, t)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {active
                            ? t("roles.assigned")
                            : t("roles.unassigned")}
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
                        {active ? t("actions.revoke") : t("actions.assign")}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h3 className="mb-3 font-semibold">{t("detail.activity")}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <p>{t("activity.campaigns", { count: user.campaigns.length })}</p>
                <p>{t("activity.missions", { count: user.mission_sign_ins.length })}</p>
                <p>
                  {t("activity.financialDonations", {
                    count: user.financial_donations.length,
                  })}
                </p>
                <p>
                  {t("activity.naturalDonations", {
                    count: user.natural_donations.length,
                  })}
                </p>
                <p>{t("activity.collects", { count: user.collections.length })}</p>
                <p>
                  {t("activity.operations", {
                    count: user.treasury_operations.length,
                  })}
                </p>
              </div>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
