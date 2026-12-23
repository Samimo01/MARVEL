export type RoleAssignment = {
  id_role_assignment: string;
  id_user: string;
  id_role: string;
  role_name: string;
  assignment_type: "assigned" | "revoked";
  created_at: string;
};

export type User = {
  id_user: string;
  firstname: string;
  lastname: string;
  nickname: string | null;
  email: string;
  tel: string | null;
  image_url: string | null;
  active: boolean;
  created_at: string;
};

export type UserDetail = User & {
  is_email_enable: boolean;
  locked_until: string | null;
  updated_at: string;
  role_assignments: RoleAssignment[];
  campaigns: unknown[];
  mission_sign_ins: unknown[];
  financial_donations: unknown[];
  natural_donations: unknown[];
  collections: unknown[];
  treasury_operations: unknown[];
};
