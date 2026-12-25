import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/humans.txt")({
  server: {
    handlers: {
      GET: async () => {
        const text = [
          "/* TEAM */",
          "Brand: AYMO",
          "Founder & Managing Director: Moez Rehman",
          "Partner & Creative Director: Malaika Jahangir",
          "Site: https://aymo.digital",
          "Focus: Digital Engineering, Marketing, SEO & Business Automation",
          "",
          "/* SITE */",
          "Standards: HTML5, CSS3, TypeScript, Schema.org JSON-LD",
          "Updated: 2026-12-20",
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
