import "server-only";
import { sessionClient } from "@/lib/supabase/session";
import type { Reply } from "./totals";

export type Guest = {
  id: string;
  name: string;
  phone: string | null;
  group: string | null;
  seats: number;
  token: string;
  sentAt: string | null;
};

/**
 * Replies to one of the signed-in couple's invitations, newest first. Row
 * level security returns only their own (callers check ownership first).
 */
export async function getReplies(invitationId: string): Promise<Reply[]> {
  const supabase = await sessionClient();
  const { data, error } = await supabase
    .from("rsvps")
    .select("id, name, phone, choice, attending_count, note, source, guest_id, updated_at")
    .eq("invitation_id", invitationId)
    .order("updated_at", { ascending: false })
    .limit(2000);
  if (error) console.error("Replies failed to load:", error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    choice: r.choice,
    attendingCount: r.attending_count,
    note: r.note,
    source: r.source,
    guestId: r.guest_id,
    updatedAt: r.updated_at,
  }));
}

/** The couple's guest list (Luxe), by group then name. */
export async function getGuests(invitationId: string): Promise<Guest[]> {
  const supabase = await sessionClient();
  const { data, error } = await supabase
    .from("guests")
    .select("id, name, phone, group_label, seats_allowed, token, sent_at")
    .eq("invitation_id", invitationId)
    .order("group_label", { ascending: true, nullsFirst: false })
    .order("name", { ascending: true })
    .limit(2000);
  if (error) console.error("Guests failed to load:", error.message);
  return (data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    phone: g.phone,
    group: g.group_label,
    seats: g.seats_allowed,
    token: g.token,
    sentAt: g.sent_at,
  }));
}
