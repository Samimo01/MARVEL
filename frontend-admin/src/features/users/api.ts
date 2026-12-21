import { apiRequest } from "@/app/api-client";
import type {
  RoleAssignment,
  User,
  UserDetail,
} from "@/features/users/types";

export const listUsers = (options: {
  search?: string;
  active?: boolean;
  limit?: number;
  offset?: number;
}) =>
  apiRequest<User[]>("/users", {
    query: {
      search: options.search,
      active: options.active,
      limit: options.limit,
      offset: options.offset,
    },
  });

export const getUserDetail = (id: string) =>
  apiRequest<UserDetail>(`/users/${id}`);

export const updateUserActivation = (id: string, active: boolean) =>
  apiRequest<User>(`/users/${id}/activation`, {
    method: "PATCH",
    body: { active },
  });

export const listRoles = () => apiRequest<string[]>("/admin/roles");
export const listUserRoleAssignments = (id: string) =>
  apiRequest<RoleAssignment[]>(`/admin/users/${id}/roles`);
export const setUserRole = (
  id: string,
  role: string,
  assignment_type: "assigned" | "revoked",
) =>
  apiRequest<RoleAssignment>(`/admin/users/${id}/roles/${role}`, {
    method: "POST",
    body: { assignment_type },
  });
