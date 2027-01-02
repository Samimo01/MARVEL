import { SidebarHeader } from "@/components/ui/sidebar";
import { Link } from "react-router";

import logo from "@/assets/images/logo/logo.png";
import logoDark from "@/assets/images/logo/logo-dark.png";

import logoIcon from "@/assets/images/logo/logo-icon.png";
import logoDarkIcon from "@/assets/images/logo/logo-icon-dark.png";

interface AppSidebarHeaderProps {
  showContent: boolean;
}

export default function AppSidebarHeader({
  showContent,
}: AppSidebarHeaderProps) {
  return (
    <SidebarHeader className="px-5 py-8">
      <Link to="/" className={showContent ? undefined : "self-center"}>
        {showContent ? (
          <>
            <img
              className="h-15 w-auto shrink-0 dark:hidden"
              src={logo}
              alt="Logo"
            />
            <img
              className="hidden h-15 w-auto shrink-0 dark:block"
              src={logoDark}
              alt="Logo"
            />
          </>
        ) : (
          <>
            <img src={logoIcon} alt="Logo" className="size-10 dark:hidden" />
            <img src={logoDarkIcon} alt="Logo" className="hidden size-10 dark:block" />
          </>
        )}
      </Link>
    </SidebarHeader>
  );
}
