import { BookOpen } from "lucide-react";
import { Link } from "react-router";
import { useTranslations } from "@/i18n";

export default function SidebarWidget() {
  const t = useTranslations("sidebar.widget");

  return (
    <Link
      to="/guide"
      className="mx-auto flex items-center gap-3 rounded-2xl bg-gray-50 px-4 py-4 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:bg-white/3 dark:hover:bg-white/6"
      aria-label={t("title")}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <BookOpen className="size-4" aria-hidden="true" />
      </div>
      <span className="text-sm font-semibold text-gray-900 dark:text-white">
        {t("title")}
      </span>
    </Link>
  );
}
