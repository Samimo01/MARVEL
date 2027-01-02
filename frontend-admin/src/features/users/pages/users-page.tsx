import { useState } from "react";
import { PageHeading } from "@/components/shared/feature-page";
import { useToast } from "@/components/shared/toast-provider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUserRoles } from "@/features/users/hooks/use-user-roles";
import UserTable from "@/features/users/components/user-table";
import UserDetailDialog from "@/features/users/components/user-detail-dialog";
import type { UserDetail } from "@/features/users/types";
import { useTranslations } from "@/i18n";

export default function UsersPage() {
  const t = useTranslations("users");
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
  const { showToast } = useToast();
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
          : t("feedback.detailLoadError"),
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleActivation = async (id: string, active: boolean) => {
    if (
      !active &&
      !window.confirm(t("confirm.deactivate"))
    ) {
      return;
    }
    try {
      await setActivation(id, active);
      showToast({
        type: "success",
        message: active
          ? t("feedback.activateSuccess")
          : t("feedback.deactivateSuccess"),
      });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.accountUpdateError"),
      });
    }
  };

  const changeRole = async (
    role: string,
    type: "assigned" | "revoked",
  ) => {
    if (
      type === "revoked" &&
      !window.confirm(t("confirm.revokeRole", { role }))
    ) {
      return;
    }
    setDetailError("");
    try {
      await update(role, type);
      if (detailUser) {
        setDetailUser(await getDetail(detailUser.id_user));
      }
      showToast({ type: "success", message: t("feedback.roleUpdateSuccess") });
    } catch (caught) {
      showToast({
        type: "error",
        message:
          caught instanceof Error
            ? caught.message
            : t("feedback.roleUpdateError"),
      });
    }
  };

  return (
    <div>
      <PageHeading
        title={t("heading.title")}
        description={t("heading.description")}
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setOffset(0);
          }}
          placeholder={t("filters.search")}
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
          aria-label={t("filters.status")}
        >
          <option value="all">{t("filters.allAccounts")}</option>
          <option value="active">{t("filters.activeAccounts")}</option>
          <option value="inactive">{t("filters.inactiveAccounts")}</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          {error}{" "}
          <button type="button" onClick={() => void reloadUsers()}>
            {t("feedback.retry")}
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
          {t("pagination.previous")}
        </Button>
        <p className="text-xs text-gray-500">
          {t("pagination.page", {
            page: Math.floor(offset / pageSize) + 1,
          })}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={users.length < pageSize || loading}
          onClick={() => setOffset(offset + pageSize)}
        >
          {t("pagination.next")}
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
