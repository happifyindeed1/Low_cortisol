export interface TriageItem {
  id: string;
  user_id: string;
  source: string;
  title: string;
  summary: string | null;
  perks: string[];
  downsides: string[];
  event_date: string | null;
  source_url: string | null;
  status: string;
  created_at: string;
}

export interface ApproveBridgeResponse {
  ok: true;
  eventId: string | null;
  startTime: string | null;
}
