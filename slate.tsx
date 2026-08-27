import { createFileRoute, redirect } from "@tanstack/react-router";

// The Picks page moved to `/` — keep the old published URL working.
export const Route = createFileRoute("/slate")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
