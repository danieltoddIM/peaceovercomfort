// The website now calls Klaviyo's public Client Subscriptions API directly
// from the browser. Do not restore the old placeholder's false success response
// or proxy a client-only Klaviyo endpoint through this server route.
export async function POST() {
  return Response.json(
    {
      ok: false,
      code: "endpoint_retired",
      error: "This signup endpoint is no longer used. Please reload the website and use its updated signup form.",
    },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
