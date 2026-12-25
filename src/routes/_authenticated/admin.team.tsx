import { createFileRoute } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";

export const Route = createFileRoute("/_authenticated/admin/team")({
  component: () => (
    <CrudTable
      table="team_members"
      title="Team & Directors"
      orderBy={{ column: "sort_order", ascending: true }}
      fields={[
        { section: "Card Details (Shown on /team & /directors)", name: "name", label: "Name", type: "text", required: true },
        {
          name: "slug",
          label: "Profile URL slug",
          type: "text",
          placeholder: "moez-rehman",
          help: "Used for dedicated director pages: /directors/your-slug",
        },
        { name: "role_title", label: "Speciality / Role", type: "text", required: true },
        {
          name: "department",
          label: "Department",
          type: "select",
          options: ["Engineering", "Growth", "Design", "Creative", "Leadership"],
        },
        {
          name: "bio",
          label: "Short description (2–3 lines)",
          type: "textarea",
          help: "Keep concise — only 2–3 lines appear on /team and /directors cards.",
        },
        { name: "photo_url", label: "Picture", type: "image" },
        { name: "is_director", label: "Director (opens dedicated /directors/[slug] profile page)", type: "boolean" },
        { name: "sort_order", label: "Sort order", type: "number" },
        { name: "published", label: "Published", type: "boolean" },

        { section: "Dedicated Director Profile Page (/directors/[slug])", name: "long_bio", label: "Full profile overview", type: "textarea" },
        { name: "location", label: "Location", type: "text", placeholder: "London (GMT) / Islamabad (PKT)" },
        { name: "experience", label: "Experience", type: "text", placeholder: "8+ Years Growth & Systems" },
        { name: "expertise", label: "Core focus / Responsibilities", type: "tags", help: "Comma separated items shown on dedicated director profile." },
        { name: "achievements", label: "Selected highlights / Achievements", type: "tags", help: "Comma separated highlights shown on dedicated director profile." },
        { name: "personal_message", label: "Personal note / Quote", type: "textarea" },

        { section: "Contact & Social", name: "email", label: "Email", type: "text" },
        { name: "phone", label: "WhatsApp / Phone", type: "text", placeholder: "+92 3XX XXXXXXX" },
        { name: "linkedin_url", label: "LinkedIn URL", type: "text" },
        { name: "twitter_url", label: "X / Twitter URL", type: "text" },
      ]}
      listColumns={[
        { key: "name", label: "Name" },
        { key: "role_title", label: "Speciality" },
        { key: "department", label: "Dept" },
        {
          key: "is_director",
          label: "Type",
          render: (r) => (r["is_director"] ? "Director" : "Team"),
        },
        { key: "sort_order", label: "Order" },
        { key: "published", label: "Live", render: (r) => (r["published"] ? "✓" : "—") },
      ]}
    />
  ),
});
