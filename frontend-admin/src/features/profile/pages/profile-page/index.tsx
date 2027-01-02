// import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { PageMeta } from "@/components/shared/page-meta";
// import AddressSection from "./address";
import DangerZone from "./danger";
import PersonalInformationSection from "./personal-information";
import SecuritySection from "./security";
import { useTranslations } from "@/i18n";

export default function ProfilePage() {
  const t = useTranslations("profile");
  return (
    <div>
      <PageMeta
        title={t("page.title")}
        description={t("page.description")}
      />
      <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
        <h3 className="mb-5 text-lg font-semibold text-gray-800 lg:mb-7 dark:text-white/90">
          {t("page.title")}
        </h3>
        <div className="space-y-6">
          <PersonalInformationSection />
          {/* <AddressSection /> */}
          <SecuritySection />
          <DangerZone />
        </div>
      </div>
    </div>
  );
}
