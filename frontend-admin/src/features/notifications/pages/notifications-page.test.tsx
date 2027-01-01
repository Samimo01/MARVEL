import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import NotificationsPage from "@/features/notifications/pages/notifications-page";
import { renderWithToast as render } from "@/test/render-with-toast";

const mocks = vi.hoisted(() => ({
  useNotifications: vi.fn(),
  translations: {
    title: "Notifications",
    description: "Consultez les notifications.",
    filter: "Afficher",
    all: "Toutes",
    unread: "Non lues",
    read: "Lues",
    unreadCount: "{count} non lue(s)",
    markAllRead: "Tout marquer comme lu",
    markRead: "Marquer comme lu",
    delete: "Supprimer",
    untitled: "Notification",
    loading: "Chargement…",
    empty: "Aucune notification à afficher.",
    retry: "Réessayer",
    total: "{count} notification(s)",
    previous: "Précédent",
    next: "Suivant",
  },
}));

vi.mock("@/features/notifications/hooks/use-notifications", () => ({
  useNotifications: mocks.useNotifications,
}));
vi.mock("@/i18n", () => ({
  useTranslations: () => (key: keyof typeof mocks.translations, values?: { count?: number }) =>
    mocks.translations[key].replace("{count}", String(values?.count ?? "")),
}));

const notification = {
  id_notif: "notif-1",
  title: "Nouvelle mission",
  message: "Une mission vous attend.",
  sent_at: null,
  entity_type: "mission",
  entity_id: "mission-1",
  is_read: false,
  created_at: "2026-01-01T10:00:00Z",
  updated_at: "2026-01-01T10:00:00Z",
};

describe("NotificationsPage", () => {
  const actions = {
    setPage: vi.fn(),
    reload: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    actions.markRead.mockResolvedValue(undefined);
    actions.markAllRead.mockResolvedValue(undefined);
    actions.remove.mockResolvedValue(undefined);
    mocks.useNotifications.mockReturnValue({
      notifications: [notification],
      total: 25,
      totalPages: 2,
      page: 1,
      unreadCount: 1,
      loading: false,
      actionLoading: false,
      error: "",
      ...actions,
    });
  });

  function renderPage() {
    return render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );
  }

  it("shows unread count and actions for unread notifications", () => {
    renderPage();

    expect(screen.getByText("Nouvelle mission")).toBeInTheDocument();
    expect(screen.getByText("1 non lue(s)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tout marquer comme lu" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Marquer comme lu" }));
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));

    expect(actions.markRead).toHaveBeenCalledWith("notif-1");
    expect(actions.remove).toHaveBeenCalledWith("notif-1");
  });

  it("shows a success toast after marking all notifications as read", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Tout marquer comme lu" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Toutes les notifications sont lues.",
    );
    expect(actions.markAllRead).toHaveBeenCalledTimes(1);
  });

  it("filters read and unread notifications", () => {
    renderPage();

    fireEvent.change(screen.getByRole("combobox", { name: "Afficher" }), {
      target: { value: "read" },
    });
    expect(mocks.useNotifications).toHaveBeenLastCalledWith({
      pageSize: 20,
      isRead: true,
    });
  });

  it("shows empty and loading states", () => {
    mocks.useNotifications.mockReturnValue({
      ...mocks.useNotifications(),
      notifications: [],
      loading: false,
      unreadCount: 0,
    });
    const { rerender } = renderPage();
    expect(screen.getByText("Aucune notification à afficher.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tout marquer comme lu" })).not.toBeInTheDocument();

    mocks.useNotifications.mockReturnValue({
      ...mocks.useNotifications(),
      loading: true,
    });
    rerender(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");
  });

  it("supports pagination and retrying errors", () => {
    mocks.useNotifications.mockReturnValue({
      ...mocks.useNotifications(),
      error: "Notifications indisponibles.",
    });
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Notifications indisponibles.");
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));

    expect(actions.reload).toHaveBeenCalledTimes(1);
    expect(actions.setPage).toHaveBeenCalledWith(2);
  });
});
