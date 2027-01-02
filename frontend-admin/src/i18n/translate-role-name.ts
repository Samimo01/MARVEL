import type { Translator } from "./types";

const roleKeys: Record<string, string> = {
  Administrator: "administrator",
  Collection_Manager: "collectionManager",
  Stock_Manager: "stockManager",
  Treasurer: "treasurer",
  Volunteer: "volunteer",
  Beneficiary: "beneficiary",
};

export function translateRoleName(role: string, t: Translator): string {
  const key = roleKeys[role];
  return key ? t(`roles.names.${key}`) : role;
}
