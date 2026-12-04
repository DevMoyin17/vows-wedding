import { describe, expect, it } from "vitest";
import { buildSections } from "@/features/guest/lib/sections";
import { visibleFeatures } from "@/lib/invitation/packages";
import {
  contrast,
  dressPalette,
  readableAccent,
  readableMetal,
  themeFromColourCode,
} from "@/lib/invitation/theme";

describe("colour codes", () => {
  it("keeps readable colours exactly and shades unreadable ones", () => {
    expect(readableAccent("#7a5f1e")).toBe("#7a5f1e");
    const pale = readableAccent("#f4c2c2");
    expect(contrast(pale, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    const darkMetal = readableMetal("#202020");
    expect(contrast(darkMetal, "#1d160c")).toBeGreaterThanOrEqual(4.5);
  });

  it("sets the invitation's colours from the colour code", () => {
    expect(themeFromColourCode(["#AA0000", "#00aa00", "#0000aa"], undefined)).toEqual({
      accent: "#aa0000",
      metal: "#00aa00",
    });
    expect(themeFromColourCode(["#aa0000"], { metal: "#b8933a" })).toEqual({
      accent: "#aa0000",
      metal: "#b8933a",
    });
  });

  it("shows the couple's colour code in the dress code while it leads the invitation", () => {
    const picked = [{ color: "#aa0000" }, { color: "#00aa00" }, { color: "#0000aa" }];
    expect(dressPalette("royalty", { accent: "#aa0000", metal: "#00aa00" }, picked)).toHaveLength(
      3,
    );
    // colours changed under Design since: the palette follows the invitation instead
    const derived = dressPalette("royalty", { accent: "#123456", metal: "#b8933a" }, picked);
    expect(derived[0]?.color).toBe("#123456");
  });
});

describe("sections a couple switches off", () => {
  it("drops hidden sections from the page", () => {
    const ids = (hidden: Parameters<typeof visibleFeatures>[1]) =>
      buildSections(visibleFeatures("luxe", hidden), "").map((s) => s.n);
    expect(ids([])).toEqual([1, 2, 3, 4, 6, 7, 8, 9]);
    expect(ids(["saveTheDate", "gallery", "rsvp"])).toEqual([1, 2, 4, 6, 9]);
    expect(visibleFeatures("luxe", ["music"]).music).toBe(false);
  });
});

describe("song links", async () => {
  const { songEmbed } = await import("@/lib/invitation/song");
  it("turns share links into the service's player", () => {
    expect(songEmbed("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc")?.src).toBe(
      "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC",
    );
    expect(
      songEmbed("https://open.spotify.com/intl-fr/track/4uLU6hMCjMI75M1A2tKUQC")?.provider,
    ).toBe("spotify");
    expect(
      songEmbed("https://music.apple.com/ng/album/love-nwantiti/1590151405?i=1590151406")?.src,
    ).toBe("https://embed.music.apple.com/ng/album/love-nwantiti/1590151405?i=1590151406");
    expect(songEmbed("https://youtu.be/dQw4w9WgXcQ")?.src).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    );
    expect(songEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")?.provider).toBe("youtube");
  });

  it("refuses anything else", () => {
    expect(songEmbed("https://example.com/song.mp3")).toBeNull();
    expect(songEmbed("javascript:alert(1)")).toBeNull();
    expect(songEmbed("https://open.spotify.com/user/someone")).toBeNull();
    expect(songEmbed("not a link")).toBeNull();
  });
});

describe("song library", async () => {
  const { audiusStreamUrl, audiusTrackId } = await import("@/lib/music/audius");
  it("stores a stream address it can read back", () => {
    const src = audiusStreamUrl("Bapjx");
    expect(src).toBe("https://api.audius.co/v1/tracks/Bapjx/stream?app_name=VOWS");
    expect(audiusTrackId(src)).toBe("Bapjx");
    expect(audiusTrackId("https://example.com/song.mp3")).toBeNull();
  });
});

describe("colourFromText", () => {
  it("reads codes, with or without #, short or long", async () => {
    const { colourFromText } = await import("@/lib/invitation/theme");
    expect(colourFromText("#1F6B4A")).toBe("#1f6b4a");
    expect(colourFromText("1f6b4a")).toBe("#1f6b4a");
    expect(colourFromText("#abc")).toBe("#aabbcc");
  });
  it("reads colour names, however they are typed", async () => {
    const { colourFromText } = await import("@/lib/invitation/theme");
    expect(colourFromText("Emerald")).toBe("#1f6b4a");
    expect(colourFromText("  dusty ROSE ")).toBe("#c99aa4");
    expect(colourFromText("royal blue")).toBe("#2a4b9b");
    expect(colourFromText("Lilac colour")).toBe("#c8a2c8");
    expect(colourFromText("gray")).toBe("#8a8f94");
    expect(colourFromText("not a colour")).toBeNull();
    expect(colourFromText("")).toBeNull();
  });
});
