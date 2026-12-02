import { describe, expect, it } from "vitest";
import { csvCell, parseGuests } from "@/lib/guests/csv";
import { replyTotals, type Reply } from "@/lib/guests/totals";

describe("guest import", () => {
  it("reads names, phones, groups and seats, skipping a header", () => {
    const r = parseGuests("Name,Phone,Group,Seats\nAda Obi,08031234567,Bride's family,2\n\nTobi\n");
    expect(r.problems).toEqual([]);
    expect(r.guests).toEqual([
      { name: "Ada Obi", phone: "08031234567", group: "Bride's family", seats: 2 },
      { name: "Tobi", phone: null, group: null, seats: 1 },
    ]);
  });

  it("handles tabs and quoted commas", () => {
    const r = parseGuests('"Obi, Ada"\t0803\tFriends\t3\n"Mr ""Big"" Ade",,,');
    expect(r.guests[0]).toEqual({ name: "Obi, Ada", phone: "0803", group: "Friends", seats: 3 });
    expect(r.guests[1]?.name).toBe('Mr "Big" Ade');
  });

  it("reports bad lines and keeps the good ones", () => {
    const r = parseGuests(",080\nAda,,,0\nTobi,,,30\nKemi");
    expect(r.guests.map((g) => g.name)).toEqual(["Kemi"]);
    expect(r.problems).toHaveLength(3);
  });

  it("defuses spreadsheet formulas in exports", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell('Ada "A", Obi')).toBe('"Ada ""A"", Obi"');
    expect(csvCell(3)).toBe("3");
    expect(csvCell(null)).toBe("");
  });
});

describe("reply totals", () => {
  const reply = (choice: Reply["choice"], n: number, id: string): Reply => ({
    id,
    name: "x",
    phone: null,
    choice,
    attendingCount: n,
    note: null,
    source: "shared",
    guestId: null,
    updatedAt: "",
  });

  it("counts replies, yes, no and seats", () => {
    expect(
      replyTotals([reply("accepts", 2, "a"), reply("accepts", 1, "b"), reply("declines", 0, "c")]),
    ).toEqual({ replies: 3, accepted: 2, declined: 1, seats: 3 });
  });
});
