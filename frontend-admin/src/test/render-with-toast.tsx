import type { ReactElement } from "react";
import {
  render as testingLibraryRender,
  type RenderOptions,
} from "@testing-library/react";
import { ToastProvider } from "@/components/shared/toast-provider";

export function renderWithToast(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) {
  return testingLibraryRender(ui, {
    ...options,
    wrapper: ({ children }) => <ToastProvider>{children}</ToastProvider>,
  });
}
