// Separate manifest for the admin: installed to the Home Screen it opens
// straight into /intern (the public manifest opens the website).
// Own id and a scope limited to /intern, so phones treat it as a separate app
// from the public website (whose scope is the whole site) and never mix the
// two up when adding to the Home Screen.
export function GET() {
  return Response.json(
    {
      id: "/intern",
      name: "Paradiso Admin",
      short_name: "Paradiso",
      start_url: "/intern",
      scope: "/intern",
      display: "standalone",
      background_color: "#fafafa",
      theme_color: "#0a0a0a",
      icons: [
        { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
        { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-cache" } },
  );
}
