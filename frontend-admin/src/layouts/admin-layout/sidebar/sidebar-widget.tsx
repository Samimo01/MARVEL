import { Link } from "react-router";
import { useTranslations } from "@/i18n";

export default function SidebarWidget() {
  const t = useTranslations("sidebar.widget");

  return (
    <Link
      to="/guide"
      className="mx-auto block w-full rounded-xl bg-orange-500 px-3 py-3 text-center text-white shadow-theme-xs transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:bg-orange-500 dark:hover:bg-orange-600"
      aria-label={t("title")}
    >
      <h3 className="mb-2 font-semibold text-white">
        {t("title")}
      </h3>
    </Link>
  );
}
