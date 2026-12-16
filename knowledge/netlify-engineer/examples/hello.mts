// Minimal modern Netlify function. Functions set their own headers: netlify.toml headers don't apply here.
export default async (req: Request): Promise<Response> => {
  const name = new URL(req.url).searchParams.get("name")?.slice(0, 40) ?? "songwriter";
  if (!/^[\p{L} '-]+$/u.test(name)) {
    return Response.json({ error: { code: "bad_request", message: "Invalid name" } }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ hello: name }, {
    headers: { "Cache-Control": "public, max-age=60", "Netlify-CDN-Cache-Control": "public, s-maxage=3600" },
  });
};

export const config = {
  path: "/api/hello",
  method: ["GET"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
