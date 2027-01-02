import { Card, CardContent } from "@/components/ui/card";
import type { Budget } from "@/features/treasury/types";
import { useLocale, useTranslations } from "@/i18n";

export default function BudgetCards({ budget }: { budget: Budget }) {
  const t = useTranslations("treasury");
  const locale = useLocale();
  const items = [
    { label: t("budget.donations"), value: budget.total_donations },
    { label: t("budget.otherIncome"), value: budget.total_income },
    { label: t("budget.expenses"), value: budget.total_expenses },
    { label: t("budget.balance"), value: budget.balance },
  ];
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent>
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">
              {Number(item.value).toLocaleString(locale)} {t("currency")}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
