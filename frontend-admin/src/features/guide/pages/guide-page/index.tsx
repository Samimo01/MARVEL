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

// Icônes associées à chaque section du guide.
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
  const isRtl = locale === "ar";
  const [activeSectionId, setActiveSectionId] = useState("dashboard");

  // Regroupe toutes les sections disponibles et retrouve celle sélectionnée.
  const sections = GUIDE_GROUPS.flatMap((group) => group.sections);
  const activeSection =
    sections.find((section) => section.id === activeSectionId) ?? sections[0];
  const article =
    GUIDE_ARTICLES[activeSection.id]?.[locale] ??
    GUIDE_ARTICLES[activeSection.id]?.fr;

  // Affiche un bouton de navigation pour une section du guide.
  const renderSectionButton = (section: GuideSection) => {
    const Icon =
      SECTION_ICONS[section.id as keyof typeof SECTION_ICONS] ?? BookOpen;
    const isActive = section.id === activeSection.id;

    return (
      <button
        key={section.id}
        type="button"
        onClick={() => setActiveSectionId(section.id)}
        aria-pressed={isActive}
        aria-current={isActive ? "page" : undefined}
        aria-controls="guide-article"
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
          isActive
            ? "bg-brand-50 font-medium text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
        }`}
      >
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1">{t(section.labelKey)}</span>
        {isActive && (
          <ChevronRight
            className={`size-4 shrink-0 ${isRtl ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        )}
      </button>
    );
  };

  return (
    <div lang={locale} dir={isRtl ? "rtl" : "ltr"}>
      {/* Métadonnées de la page et titre affiché dans l'onglet du navigateur. */}
      <PageMeta
        title={`${t("sidebar.widget.title")} | ${t(activeSection.titleKey)}`}
        description={t(activeSection.descriptionKey)}
      />

      {/* En-tete principal du guide. */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
            <BookOpen className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              {t("sidebar.widget.title")}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {t(activeSection.titleKey)}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation des sections et contenu de l'article. */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">

        {/* Liste des sections disponibles. */}
        <aside
          aria-label={t("sidebar.widget.title")}
          className="h-fit max-h-72 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] dark:border-gray-800 dark:bg-white/3"
        >
          <div className="mb-3 flex items-center gap-2 px-3 pt-2 text-sm font-semibold text-gray-800 dark:text-white/90">
            <BookOpen className="size-4 shrink-0" aria-hidden="true" />
            {t("sidebar.widget.title")}
          </div>

          <nav aria-label={t("sidebar.widget.title")} className="space-y-5">
            {GUIDE_GROUPS.map((group) => (
              <section key={group.id} aria-labelledby={`guide-group-${group.id}`}>
                <h2
                  id={`guide-group-${group.id}`}
                  className="mb-1 px-3 text-xs font-semibold tracking-wide text-gray-400 uppercase"
                >
                  {t(group.titleKey)}
                </h2>
                <div className="space-y-1">
                  {group.sections.map(renderSectionButton)}
                </div>
              </section>
            ))}
          </nav>
        </aside>

        {/* Article correspondant à la section sélectionnée. */}
        <article
          id="guide-article"
          aria-labelledby="guide-article-title"
          aria-live="polite"
          className="min-h-72 min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 lg:p-7 dark:border-gray-800 dark:bg-white/3"
        >
          {/* Titre et sous-titre de l'article courant. */}
          <header className="mb-6 flex min-w-0 items-center gap-3 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300">
              <ChartNoAxesCombined className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="guide-article-title"
                className="text-lg font-semibold text-gray-800 dark:text-white/90"
              >
                {t(activeSection.titleKey)}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {t(activeSection.labelKey)}
              </p>
            </div>
          </header>

          {/* Introduction, étapes guidées et note informative. */}
          {article && (
            <div className="max-w-3xl space-y-7">
              <p className="text-sm leading-7 text-gray-600 dark:text-gray-300">
                {article.introduction}
              </p>

              <section aria-labelledby="guide-steps-title">
                <h3
                  id="guide-steps-title"
                  className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90"
                >
                  {article.stepsTitle}
                </h3>
                <ol className="space-y-3">
                  {article.steps.map((step, index) => (
                    <li
                      key={`${activeSection.id}-step-${index}`}
                      className="flex items-start gap-3 text-sm leading-7 text-gray-600 dark:text-gray-300"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                        {index + 1}
                      </span>
                      <span className="min-w-0">{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <aside
                aria-labelledby="guide-note-title"
                className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5"
              >
                <h3
                  id="guide-note-title"
                  className="mb-1 text-sm font-semibold text-amber-900 dark:text-amber-300"
                >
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
    </div>
  );
}
