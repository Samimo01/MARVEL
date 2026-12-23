import { useCallback, useEffect, useState } from "react";
import {
  getUserDetail,
  listRoles,
  listUsers,
  listUserRoleAssignments,
  setUserRole,
  updateUserActivation,
} from "@/features/users/api";
import type { RoleAssignment, User } from "@/features/users/types";

const PAGE_SIZE = 20;

export function useUserRoles() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [assignments, setAssignments] = useState<RoleAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [offset, setOffset] = useState(0);
  const [selectedId, setSelectedId] = useState("");

  const reloadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const active =
        activeFilter === "all"
          ? undefined
          : activeFilter === "active";
      setUsers(
        await listUsers({
          search: search.trim(),
          active,
          limit: PAGE_SIZE,
          offset,
        }),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erreur.");
    } finally {
      setLoading(false);
    }
  }, [activeFilter, offset, search]);

  const loadRoles = useCallback(async () => {
    try {
      setRoles(await listRoles());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erreur.");
    }
  }, []);

  useEffect(() => {
    void reloadUsers();
  }, [reloadUsers]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const searchUserRoles = useCallback(async (id: string) => {
    setSelectedId(id);
    setLoading(true);
    setError("");
    try {
      setAssignments(await listUserRoleAssignments(id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erreur.");
    } finally {
      setLoading(false);
    }
  }, []);

  const update = useCallback(
    async (role: string, type: "assigned" | "revoked") => {
      await setUserRole(selectedId, role, type);
      await searchUserRoles(selectedId);
    },
    [selectedId, searchUserRoles],
  );

  const setActivation = useCallback(
    async (id: string, active: boolean) => {
      setLoading(true);
      setError("");
      try {
        await updateUserActivation(id, active);
        await reloadUsers();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Erreur.");
        throw caught;
      } finally {
        setLoading(false);
      }
    },
    [reloadUsers],
  );

  const getDetail = useCallback(
    (id: string) => getUserDetail(id),
    [],
  );

  const latestAssignments = Object.values(
    assignments.reduce<Record<string, RoleAssignment>>((latest, assignment) => {
      const current = latest[assignment.role_name];
      if (
        !current ||
        new Date(assignment.created_at) > new Date(current.created_at)
      )
        latest[assignment.role_name] = assignment;
      return latest;
    }, {}),
  );
  const activeRoles = latestAssignments
    .filter((assignment) => assignment.assignment_type === "assigned")
    .map((assignment) => assignment.role_name);

  return {
    users,
    roles,
    assignments,
    activeRoles,
    loading,
    error,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    offset,
    setOffset,
    pageSize: PAGE_SIZE,
    reloadUsers,
    searchUserRoles,
    setActivation,
    getDetail,
    update,
  };
}
