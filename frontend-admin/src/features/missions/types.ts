export type Mission = {
  id_mission: string;
  title: string;
  start_at?: string | null;
  finish_at?: string | null;
  seat_number?: number | null;
  required_skills: string[];
  status: string;
  id_collect?: string | null;
  id_event?: string | null;
  place?: string | null;
  remaining_seats?: number | null;
};

export type MissionPayload = {
  title: string;
  start_at?: string | null;
  finish_at?: string | null;
  seat_number?: number | null;
  required_skills: string[];
  id_collect?: string | null;
  id_event?: string | null;
};

export type MissionSignIn = {
  id_user: string;
  id_mission: string;
  application_date: string;
  is_validated: boolean;
  is_canceled: boolean;
  canceled_at: string | null;
  validated_at: string | null;
};
