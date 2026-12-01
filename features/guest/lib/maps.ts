/** Google Maps turn-by-turn directions to a venue. No API key required. */
export function directionsUrl(venue: { fullAddress: string }): string {
  const params = new URLSearchParams({
    api: "1",
    destination: venue.fullAddress,
    travelmode: "driving",
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
