import { PageMeta } from "@/components/shared/page-meta";
import { useTranslations } from "@/i18n";

export default function GuidePage() {
  const t = useTranslations("sidebar.widget");

  return (
    <div>
      <PageMeta title={t("title")} description={t("description")} />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          {t("description")}
        </p>
      </div>
    </div>
  );
}
