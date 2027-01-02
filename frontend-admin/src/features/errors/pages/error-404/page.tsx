import { PageMeta } from "@/components/shared/page-meta";
import Error404 from "./index";
import { useTranslations } from "@/i18n";

export default function Error404Page() {
  const t = useTranslations("errors.notFound");
  return (
    <div>
      <PageMeta
        title={t("metaTitle")}
        description={t("description")}
      />
      <Error404 />
    </div>
  );
}
