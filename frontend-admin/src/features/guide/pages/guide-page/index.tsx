import { useState } from "react";
import {
  BookOpen,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardList,
  HandCoins,
  HeartHandshake,
  LayoutDashboard,
  Megaphone,
  Package,
  ReceiptText,
  Settings2,
  Truck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

import { PageMeta } from "@/components/shared/page-meta";
import { useTranslations } from "@/i18n";
import { GUIDE_GROUPS, type GuideSection } from "../../data/guide-sections";

const SECTION_ICONS = {
  dashboard: LayoutDashboard,
  campaigns: Megaphone,
  events: ClipboardList,
  "financial-donations": HandCoins,
  "natural-donations": HeartHandshake,
  collects: Truck,
  missions: Users,
  requests: ClipboardList,
  stock: Package,
  beneficiaries: UserRound,
  distributions: HeartHandshake,
  treasury: Wallet,
  receipts: ReceiptText,
  users: Settings2,
  notifications: BookOpen,
  profile: UserRound,
} as const;

export default function GuidePage() {
  const t = useTranslations();
  const [activeSectionId, setActiveSectionId] = useState("dashboard");

  const sections = GUIDE_GROUPS.flatMap((group) => group.sections);
  const activeSection =
    sections.find((section) => section.id === activeSectionId) ?? sections[0];

  const renderSectionButton = (section: GuideSection) => {
    const Icon =
      SECTION_ICONS[section.id as keyof typeof SECTION_ICONS] ?? BookOpen;
    const isActive = section.id === activeSection.id;

    return (
      <button
        key={`${section.id}-${section.titleKey}`}
        type="button"
        onClick={() => setActiveSectionId(section.id)}
        aria-current={isActive ? "page" : undefined}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
          isActive
            ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
        }`}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">{t(section.labelKey)}</span>
        {isActive && <ChevronRight className="size-4 shrink-0" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <div>
      <PageMeta
        title={`${t("sidebar.widget.title")} | ${t(activeSection.titleKey)}`}
        description={t(activeSection.descriptionKey)}
      />

      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <BookOpen className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              {t("sidebar.widget.title")}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {t(activeSection.titleKey)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside
          aria-label={t("sidebar.widget.title")}
          className="h-fit rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-white/3"
        >
          <div className="mb-3 flex items-center gap-2 px-3 pt-2 text-sm font-semibold text-gray-800 dark:text-white/90">
            <BookOpen className="size-4" aria-hidden="true" />
            {t("sidebar.widget.title")}
          </div>

          <nav className="space-y-5">
            {GUIDE_GROUPS.map((group) => (
              <div key={group.id}>
                <h2 className="mb-1 px-3 text-xs font-semibold tracking-wide text-gray-400 uppercase">
                  {t(group.titleKey)}
                </h2>
                <div className="space-y-1">
                  {group.sections.map(renderSectionButton)}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <section className="min-h-72 rounded-2xl border border-gray-200 bg-white p-5 lg:p-7 dark:border-gray-800 dark:bg-white/3">
          <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300">
              <ChartNoAxesCombined className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                {t(activeSection.titleKey)}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {t(activeSection.labelKey)}
              </p>
            </div>
          </div>

          <p className="max-w-3xl text-sm leading-7 text-gray-600 dark:text-gray-300">
            {t(activeSection.descriptionKey)}
          </p>
        </section>
      </div>
    </div>
  );
}
