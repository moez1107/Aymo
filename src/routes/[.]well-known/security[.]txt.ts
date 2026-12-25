import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/.well-known/security.txt")({
  server: {
    handlers: {
      GET: async () => {
        const text = [
          "Contact: https://aymo.digital/contact",
          "Canonical: https://aymo.digital/.well-known/security.txt",
          "Preferred-Languages: en",
          "Expires: 2027-12-20T00:00:00.000Z",
          "",
        ].join("\n");

        return new Response(text, {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      },
    },
  },
});
