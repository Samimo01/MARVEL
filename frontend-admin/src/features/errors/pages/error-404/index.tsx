import error404 from "@/assets/images/error/404.svg";
import error404Dark from "@/assets/images/error/404-dark.svg";
import GridShape from "@/components/shared/grid-shape";
import { Button } from "@/components/ui/button";
import { Link } from "react-router";
import { cn } from "@/utils";
import type { Error404Props } from "./types";
import { useTranslations } from "@/i18n";

const COPYRIGHT_YEAR = new Date().getFullYear();

export default function Error404({
  title,
  description,
  homeLinkText,
  homeHref = "/",
  className,
}: Error404Props) {
  const t = useTranslations("errors.notFound");
  return (
    <div
      className={cn(
        "relative z-1 flex min-h-screen flex-col items-center justify-center overflow-hidden p-6",
        className,
      )}
    >
      <GridShape />
      <div className="mx-auto w-full max-w-60.5 text-center sm:max-w-118">
        <h1 className="text-title-md xl:text-title-2xl mb-8 font-bold text-gray-800 dark:text-white/90">
          {title ?? t("title")}
        </h1>

        <img
          src={error404}
          alt={t("imageAlt")}
          className="dark:hidden"
          width={472}
          height={152}
        />
        <img
          src={error404Dark}
          alt={t("imageAlt")}
          className="hidden dark:block"
          width={472}
          height={152}
        />

        <p className="mt-10 mb-6 text-base text-gray-700 sm:text-lg dark:text-gray-400">
          {description ?? t("description")}
        </p>

        <Button
          size="lg"
          variant="outline"
          className="h-12.5 bg-white"
          nativeButton={false}
          render={<Link to={homeHref} />}
        >
          {homeLinkText ?? t("backHome")}
        </Button>
      </div>

      <p className="absolute inset-s-1/2 bottom-6 -translate-x-1/2 text-center text-sm text-gray-500 rtl:translate-x-1/2 dark:text-gray-400">
        &copy; {COPYRIGHT_YEAR} - MARVEL
      </p>
    </div>
  );
}
