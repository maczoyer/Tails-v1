import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

// Autonomous pick-engine trigger. Called by pg_cron 3x daily (9 AM / 3 PM / 6 PM
// ET) and by the one-time post-deploy test run. Authenticated via the project
// publishable key in the `apikey` header (same key the data API already uses).
const Body = z.object({
  wave: z.enum(["morning", "afternoon", "primetime"]),
  force: z.boolean().optional(),
});

export const Route = createFileRoute("/api/public/pick-engine")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apikey = request.headers.get("apikey");
        if (!apikey || apikey !== process.env["SUPABASE_PUBLISHABLE_KEY"]) {
          return new Response("Invalid apikey", { status: 401 });
        }
        let body: z.infer<typeof Body>;
        try {
          body = Body.parse(await request.json());
        } catch {
          return Response.json({ error: "Invalid body" }, { status: 400 });
        }
        try {
          const { runPickWave } = await import("@/lib/pick-engine.server");
          const result = await runPickWave(body.wave, { force: body.force ?? false });
          return Response.json({ wave: body.wave, ...result });
        } catch (err) {
          console.error("[pick-engine] wave failed", err);
          return Response.json({ wave: body.wave, status: "error" }, { status: 500 });
        }
      },
    },
  },
});
