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
import { useLocale, useTranslations } from "@/i18n";
import { GUIDE_ARTICLES } from "../../data/guide-content";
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
  const locale = useLocale();
  const [activeSectionId, setActiveSectionId] = useState("dashboard");

  const sections = GUIDE_GROUPS.flatMap((group) => group.sections);
  const activeSection =
    sections.find((section) => section.id === activeSectionId) ?? sections[0];
  const article =
    GUIDE_ARTICLES[activeSection.id]?.[locale] ??
    GUIDE_ARTICLES[activeSection.id]?.fr;

  const renderSectionButton = (section: GuideSection) => {
    const Icon =
      SECTION_ICONS[section.id as keyof typeof SECTION_ICONS] ?? BookOpen;
    const isActive = section.id === activeSection.id;

    return (
      <button
        key={`${section.id}-${section.titleKey}`}
        type="button"
        onClick={() => setActiveSectionId(section.id)}
        aria-pressed={isActive}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors ${
          isActive
            ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
        }`}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">{t(section.labelKey)}</span>
        {isActive && (
          <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <>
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

        <article
          className="min-h-72 rounded-2xl border border-gray-200 bg-white p-5 lg:p-7 dark:border-gray-800 dark:bg-white/3"
          lang={locale}
          dir={locale === "ar" ? "rtl" : "ltr"}
        >
          <header className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300">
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
          </header>

          {article && (
            <div className="max-w-3xl space-y-7">
              <p className="text-sm leading-7 text-gray-600 dark:text-gray-300">
                {article.introduction}
              </p>

              <section>
                <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">
                  {article.stepsTitle}
                </h3>
                <ol className="space-y-3">
                  {article.steps.map((step, index) => (
                    <li
                      key={`${activeSection.id}-step-${index}`}
                      className="flex gap-3 text-sm leading-7 text-gray-600 dark:text-gray-300"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                <h3 className="mb-1 text-sm font-semibold text-amber-900 dark:text-amber-300">
                  {article.noteTitle}
                </h3>
                <p className="text-sm leading-6 text-amber-900/90 dark:text-amber-200/90">
                  {article.note}
                </p>
              </aside>
            </div>
          )}
        </article>
      </div>
    </>
  );
}
