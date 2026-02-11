import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    _supabase = createClient(url, key);
  }
  return _supabase;
}

export type CallStatus =
  | "exists"
  | "doesnt_exist"
  | "no_answer"
  | "wrong_number"
  | "has_website";

export interface Company {
  kvk_nummer: string;
  naam: string;
  plaats: string | null;
  postcode: string | null;
  straat: string | null;
  company_type: string | null;
  sbi_codes: string;
  has_web_presence: boolean;
  check_details: string;
  phone_number: string | null;
  call_status: CallStatus | null;
  call_notes: string | null;
  called_at: string | null;
}
