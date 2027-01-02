import { PageMeta } from "@/components/shared/page-meta";
import { Link } from "react-router";
import { useTranslations } from "@/i18n";

export default function AccessDeniedPage() {
  const t = useTranslations("errors.accessDenied");
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/50 dark:bg-white/3">
      <PageMeta
        title={t("title")}
        description={t("description")}
      />
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600 dark:bg-red-500/10">
        !
      </div>
      <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
        {t("title")}
      </h1>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
        {t("message")}
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white"
      >
        {t("backToDashboard")}
      </Link>
    </div>
  );
}
