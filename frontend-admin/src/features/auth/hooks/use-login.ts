import { useState } from "react";
import { ApiError } from "@/app/api-client";
import { BACKOFFICE_ROLES, hasAnyRole } from "@/app/auth/permissions";
import { getCurrentSession, login, logout } from "@/features/auth/api";
import type { LoginPayload } from "@/features/auth/types";
import { useTranslations } from "@/i18n";

export function useLogin() {
  const t = useTranslations("auth");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const signIn = async (payload: LoginPayload) => {
    setPending(true);
    setError("");

    try {
      await login(payload);

      // The login endpoint sets an HttpOnly cookie; the session is then
      // retrieved separately to verify that this account may use the back-office.
      const session = await getCurrentSession();
      if (!hasAnyRole(session.roles ?? [], BACKOFFICE_ROLES)) {
        let sessionClosed = true;
        try {
          await logout();
        } catch {
          sessionClosed = false;
        }

        setError(
          sessionClosed
            ? t("errors.noBackofficeRole")
            : t("errors.roleAndLogoutFailure"),
        );
        return false;
      }

      return true;
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 422) {
        setError(
          t("errors.invalidInput"),
        );
      } else if (caught instanceof ApiError && caught.status === 401) {
        setError(t("errors.invalidCredentials"));
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : t("errors.connectionUnavailable"),
        );
      }
      return false;
    } finally {
      setPending(false);
    }
  };

  return { pending, error, signIn };
}
