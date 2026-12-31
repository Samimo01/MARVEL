export type RequestType = "individual" | "association" | "volunteer";
export type RequestStatus =
  | "Submissive"
  | "In_progress"
  | "Incomplete"
  | "Accept"
  | "Refuse";

export type RequestBase = {
  request_at: string;
  status: RequestStatus;
  reply_at: string | null;
  reason: string | null;
  id_user_response: string | null;
  id_user_request: string | null;
};

export type HelpRequest = RequestBase & {
  id_help_req: string;
  nature_need: string | null;
  address: string | null;
  help_request_type: string | null;
  denomination: string | null;
  registration_number: string | null;
  representative_name: string | null;
  representative_role: string | null;
  public_support: string | null;
  number_of_people: number | null;
  household_composition: string | null;
  employment_status: string | null;
  income: string | null;
};

export type VolunteerRequest = RequestBase & {
  id_volunt_req: string;
  availability: string | null;
  skills: string[];
  motivations: string | null;
};

export type ProcessingRequestListItem = {
  request_type: RequestType | "help";
  request: HelpRequest | VolunteerRequest;
};

export type ProcessingRequestListResponse = {
  items: ProcessingRequestListItem[];
  total: number;
  page: number;
  page_size: number;
};

export type SupportingDocument = {
  id_supp_doc: string;
  title: string | null;
};

export type HelpRequestDetail = {
  request_type: "help";
  request: HelpRequest;
  documents: SupportingDocument[];
};

export type VolunteerRequestDetail = {
  request_type: "volunteer";
  request: VolunteerRequest;
  documents: [];
};

export type RequestDetail = HelpRequestDetail | VolunteerRequestDetail;
