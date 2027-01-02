import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { translateRoleName, useTranslations } from "@/i18n";
export default function UserRolePanel({
  roles,
  activeRoles,
  loading,
  onUpdate,
}: {
  roles: string[];
  activeRoles: string[];
  loading: boolean;
  onUpdate: (role: string, type: "assigned" | "revoked") => void;
}) {
  const t = useTranslations("users");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("roles.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {roles.map((role) => {
          const active = activeRoles.includes(role);
          return (
            <div
              key={role}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800"
            >
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-white">
                  {translateRoleName(role, t)}
                </p>
                <p className="text-xs text-gray-400">
                  {active ? t("roles.assigned") : t("roles.unassigned")}
                </p>
              </div>
              <Button
                size="sm"
                variant={active ? "destructive" : "outline"}
                disabled={loading}
                onClick={() => onUpdate(role, active ? "revoked" : "assigned")}
              >
                {active ? t("actions.revoke") : t("actions.assign")}
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
