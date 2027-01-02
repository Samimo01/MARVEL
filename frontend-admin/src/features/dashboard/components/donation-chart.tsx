import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "@/i18n";

type FinancialPoint = { month: string; amount: number };
type NaturalPoint = { category: string; quantity: number };

function formatMonth(month: string, locale: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(
    new Date(Number(match[1]), Number(match[2]) - 1, 1),
  );
}

export default function DonationChart({
  financial,
  natural,
  locale,
  showFinancial = true,
  showNatural = true,
  loading = false,
}: {
  financial: FinancialPoint[];
  natural: NaturalPoint[];
  locale: string;
  showFinancial?: boolean;
  showNatural?: boolean;
  loading?: boolean;
}) {
  const t = useTranslations("dashboard");
  if (!showFinancial && !showNatural) return null;

  const visibleCards = Number(showFinancial) + Number(showNatural);

  const financialOptions: ApexOptions = {
    chart: {
      toolbar: { show: false },
      fontFamily: "Outfit, sans-serif",
      redrawOnParentResize: true,
    },
    colors: ["#FF6B4A"],
    stroke: { curve: "smooth", width: 3 },
    dataLabels: { enabled: false },
    xaxis: {
      categories: financial.map((item) => formatMonth(item.month, locale)),
    },
    yaxis: {
      labels: {
        formatter: (value: number) =>
          `${new Intl.NumberFormat(locale).format(Math.round(value / 1000))} ${t("thousand")} ${t("currency")}`,
      },
    },
    tooltip: {
      y: {
        formatter: (value: number) =>
          `${new Intl.NumberFormat(locale).format(value)} ${t("currency")}`,
      },
    },
    grid: { borderColor: "#D9D2E4", strokeDashArray: 4 },
    responsive: [
      {
        breakpoint: 640,
        options: {
          chart: { height: 280 },
          xaxis: { labels: { rotate: -45 } },
          yaxis: { labels: { style: { fontSize: "10px" } } },
        },
      },
    ],
  };

  const naturalOptions: ApexOptions = {
    chart: {
      toolbar: { show: false },
      fontFamily: "Outfit, sans-serif",
      redrawOnParentResize: true,
    },
    colors: ["#73E2AC", "#A478FA", "#D9A21B", "#FF9B80", "#F7E7B6"],
    labels: natural.map((item) => item.category),
    dataLabels: {
      enabled: true,
      formatter: (percentage: number) => `${percentage.toFixed(0)}%`,
    },
    legend: { position: "bottom", horizontalAlign: "center" },
    plotOptions: { pie: { donut: { size: "62%" } } },
    tooltip: {
      y: {
        formatter: (value: number) =>
          t("naturalChart.tooltip", { count: value }),
      },
    },
    responsive: [
      {
        breakpoint: 640,
        options: {
          chart: { height: 280 },
          legend: { fontSize: "11px", itemMargin: { horizontal: 6 } },
          dataLabels: { style: { fontSize: "11px" } },
        },
      },
    ],
  };

  return (
    <div
      className={
        visibleCards === 2
          ? "grid grid-cols-1 gap-6 sm:grid-cols-2"
          : "grid grid-cols-1 gap-6"
      }
    >
      {/* Graphe Dons financiers */}
      {showFinancial && (
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{t("financialChart.title")}</CardTitle>
            <CardDescription>
              {t("financialChart.description")}
            </CardDescription>
          </CardHeader>
          <CardContent className="min-w-0 w-full overflow-hidden">
            {loading ? (
              <p role="status" className="py-16 text-center text-sm text-gray-500">
                {t("feedback.loading")}
              </p>
            ) : financial.every((item) => item.amount === 0) ? (
              <p className="py-16 text-center text-sm text-gray-500">
                {t("financialChart.empty")}
              </p>
            ) : (
              <Chart
                type="area"
                height={300}
                width="100%"
                options={financialOptions}
                series={[
                  {
                    name: t("financialChart.series"),
                    data: financial.map((item) => item.amount),
                  },
                ]}
              />
            )}
          </CardContent>
        </Card>
      )}

      {/* Répartition Dons nature */}
      {showNatural && (
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{t("naturalChart.title")}</CardTitle>
            <CardDescription>
              {t("naturalChart.description")}
            </CardDescription>
          </CardHeader>

          <CardContent className="min-w-0 w-full overflow-hidden">
            {loading ? (
              <p role="status" className="py-16 text-center text-sm text-gray-500">
                {t("feedback.loading")}
              </p>
            ) : natural.length === 0 ? (
              <p className="py-16 text-center text-sm text-gray-500">
                {t("naturalChart.empty")}
              </p>
            ) : (
              <div className="natural-donation-chart">
                <Chart
                  type="donut"
                  height={300}
                  width="100%"
                  options={naturalOptions}
                  series={natural.map((item) => item.quantity)}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
