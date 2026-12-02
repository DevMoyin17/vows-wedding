export type Reply = {
  id: string;
  name: string;
  phone: string | null;
  choice: "accepts" | "declines";
  attendingCount: number;
  note: string | null;
  source: "personal" | "shared";
  guestId: string | null;
  updatedAt: string;
};

/** Headline numbers for the dashboard. */
export function replyTotals(replies: Reply[]) {
  const accepted = replies.filter((r) => r.choice === "accepts");
  return {
    replies: replies.length,
    accepted: accepted.length,
    declined: replies.length - accepted.length,
    seats: accepted.reduce((sum, r) => sum + r.attendingCount, 0),
  };
}
