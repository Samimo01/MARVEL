import { createContext, useContext, type ReactNode } from "react";

export type UserSession = {
  id_user: string;
  user: {
    id_user: string;
    firstname: string;
    lastname: string;
    nickname?: string | null;
    email: string;
    tel?: string | null;
    image_url?: string | null;
    active: boolean;
    created_at: string;
  };
  roles: string[];
};

const SessionContext = createContext<UserSession | null>(null);
type SessionContextValue = {
  session: UserSession;
  updateSession: (session: UserSession) => void;
};
const MutableSessionContext = createContext<SessionContextValue | null>(null);
export function SessionProvider({
  session,
  children,
  onSessionChange,
}: {
  session: UserSession;
  children: ReactNode;
  onSessionChange?: (session: UserSession) => void;
}) {
  const updateSession = (nextSession: UserSession) => {
    onSessionChange?.(nextSession);
  };
  return (
    <MutableSessionContext.Provider value={{ session, updateSession }}>
      <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
    </MutableSessionContext.Provider>
  );
}
export function useSession() {
  const value = useContext(SessionContext);
  if (!value)
    throw new Error(
      "useSession doit être utilisé dans le contexte du back-office.",
    );
  return value;
}
export function useMutableSession() {
  const value = useContext(MutableSessionContext);
  if (!value)
    throw new Error(
      "useMutableSession doit être utilisé dans le contexte du back-office.",
    );
  return value;
}
