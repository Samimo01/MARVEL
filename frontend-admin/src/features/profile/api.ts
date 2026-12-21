import { apiRequest } from "@/app/api-client";

export type ProfileUpdatePayload = {
  firstname?: string;
  lastname?: string;
  email?: string;
  tel?: string | null;
};

export type ProfileUpdateResponse = {
  id_user: string;
  firstname: string;
  lastname: string;
  nickname: string | null;
  email: string;
  tel: string | null;
  image_url: string | null;
  active: boolean;
  created_at: string;
}

export type PasswordChangePayload = {
  current_password: string;
  new_password: string;
  confirm_new_password: string;
};

export function updateCurrentProfile(payload: ProfileUpdatePayload) {
  return apiRequest<ProfileUpdateResponse>("/users/me", {
    method: "PATCH",
    body: payload,
  });
}

export function changeCurrentPassword(payload: PasswordChangePayload) {
  return apiRequest<{ message: string }>("/users/me/password", {
    method: "PATCH",
    body: payload,
  });
}
