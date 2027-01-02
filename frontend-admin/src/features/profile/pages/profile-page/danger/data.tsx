import { LogOutIcon, TrashBinIcon } from "@/icons";
import type { DangerActionItem } from "./types";

export const defaultDangerActions: DangerActionItem[] = [
  {
    id: "logout-all",
    variant: "outline",
    icon: <LogOutIcon className="size-5 rtl:rotate-180" />,
  },
  {
    id: "delete-account",
    variant: "danger-outline",
    icon: <TrashBinIcon className="size-5" />,
  },
];
