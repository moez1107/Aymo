export type BackupTableGroup =
  | "Clients & Billing"
  | "Leads & Inbox"
  | "Portal & Staff"
  | "Website Content & Services"
  | "SEO & Intelligence"
  | "Pricing System";

export interface BackupTableDef {
  table: string;
  label: string;
  group: BackupTableGroup;
  description: string;
  defaultSelected: boolean;
}

export const BACKUP_TABLE_CATALOG: BackupTableDef[] = [
  // Clients & Billing
  { table: "clients", label: "Clients & Logos", group: "Clients & Billing", description: "Client directory and partner logos", defaultSelected: true },
  { table: "invoices", label: "Invoices", group: "Clients & Billing", description: "Billing ledger, totals, and payment status", defaultSelected: true },
  { table: "payments", label: "Payments", group: "Clients & Billing", description: "Recorded transactions and receipts", defaultSelected: true },
  { table: "proposals", label: "Proposals", group: "Clients & Billing", description: "Client quotations and scope documents", defaultSelected: true },

  // Leads & Inbox
  { table: "leads", label: "CRM Leads", group: "Leads & Inbox", description: "Sales pipeline stages and lead notes", defaultSelected: true },
  { table: "bookings", label: "Bookings", group: "Leads & Inbox", description: "Discovery call and consultation bookings", defaultSelected: true },
  { table: "quote_requests", label: "Quote Requests", group: "Leads & Inbox", description: "Inbound project quote inquiries", defaultSelected: true },
  { table: "contact_messages", label: "Contact Messages", group: "Leads & Inbox", description: "Website contact form submissions", defaultSelected: true },
  { table: "newsletter_subscribers", label: "Newsletter Subscribers", group: "Leads & Inbox", description: "Subscriber emails and sources", defaultSelected: true },

  // Portal & Staff
  { table: "portal_clients", label: "Portal Clients", group: "Portal & Staff", description: "Client portal accounts and metadata", defaultSelected: true },
  { table: "projects", label: "Projects", group: "Portal & Staff", description: "Active and delivered client projects", defaultSelected: true },
  { table: "client_tasks", label: "Client Tasks", group: "Portal & Staff", description: "Project tasks and deliverable status", defaultSelected: true },
  { table: "client_messages", label: "Client Messages", group: "Portal & Staff", description: "Dedicated client-team chat history", defaultSelected: true },
  { table: "client_documents", label: "Client Documents", group: "Portal & Staff", description: "Document metadata and storage paths", defaultSelected: true },
  { table: "staff_members", label: "Staff Members", group: "Portal & Staff", description: "Team roster, departments, and roles", defaultSelected: true },
  { table: "change_requests", label: "Change Requests", group: "Portal & Staff", description: "Client scope change requests", defaultSelected: false },
  { table: "client_approvals", label: "Client Approvals", group: "Portal & Staff", description: "Signed approval checkpoints", defaultSelected: false },

  // Website Content & Services
  { table: "services", label: "Services", group: "Website Content & Services", description: "All service pages, process, pricing & SEO", defaultSelected: true },
  { table: "portfolio", label: "Portfolio", group: "Website Content & Services", description: "Showcase projects and gallery metadata", defaultSelected: true },
  { table: "case_studies", label: "Case Studies", group: "Website Content & Services", description: "Detailed client case studies", defaultSelected: true },
  { table: "blog_posts", label: "Blog Posts", group: "Website Content & Services", description: "Published and draft articles", defaultSelected: true },
  { table: "faqs", label: "FAQs", group: "Website Content & Services", description: "Categorized FAQ entries", defaultSelected: true },
  { table: "testimonials", label: "Testimonials", group: "Website Content & Services", description: "Verified client reviews", defaultSelected: true },
  { table: "team_members", label: "Team Profiles", group: "Website Content & Services", description: "Public director and team profiles", defaultSelected: true },
  { table: "site_settings", label: "Site Settings", group: "Website Content & Services", description: "Hero, brand, and global site settings", defaultSelected: true },
  { table: "tracking_pixels", label: "Tracking Pixels", group: "Website Content & Services", description: "Configured pixel IDs and snippets", defaultSelected: false },

  // SEO & Intelligence
  { table: "brand_settings", label: "Brand Settings", group: "SEO & Intelligence", description: "Canonical brand & organization schema", defaultSelected: true },
  { table: "page_seo", label: "Page SEO", group: "SEO & Intelligence", description: "Custom meta titles, descriptions & OG", defaultSelected: true },
  { table: "seo_redirects", label: "SEO Redirects", group: "SEO & Intelligence", description: "301/302/410 redirect rules", defaultSelected: true },
  { table: "seo_keywords", label: "SEO Keywords", group: "SEO & Intelligence", description: "Tracked target keywords", defaultSelected: false },
  { table: "business_locations", label: "Business Locations", group: "SEO & Intelligence", description: "Verified office/location entries", defaultSelected: false },
  { table: "seo_audit_logs", label: "SEO Audit Logs", group: "SEO & Intelligence", description: "Admin SEO change history", defaultSelected: false },

  // Pricing System
  { table: "pricing_categories", label: "Pricing Categories", group: "Pricing System", description: "Service pricing groups", defaultSelected: false },
  { table: "pricing_services", label: "Pricing Services", group: "Pricing System", description: "Pricing engine service catalog", defaultSelected: false },
  { table: "pricing_service_tiers", label: "Pricing Tiers", group: "Pricing System", description: "PKR and USDT service tiers", defaultSelected: false },
  { table: "pricing_packages", label: "Pricing Packages", group: "Pricing System", description: "Bundled packages and savings", defaultSelected: false },
  { table: "pricing_custom_quotes", label: "Custom Quotes", group: "Pricing System", description: "Saved custom pricing quote requests", defaultSelected: true },
];

export const ALLOWED_BACKUP_TABLES = new Set<string>(
  BACKUP_TABLE_CATALOG.map((item) => item.table),
);

export const DEFAULT_BACKUP_TABLES: string[] = BACKUP_TABLE_CATALOG
  .filter((item) => item.defaultSelected)
  .map((item) => item.table);

export const BACKUP_TABLE_GROUPS: BackupTableGroup[] = [
  "Clients & Billing",
  "Leads & Inbox",
  "Portal & Staff",
  "Website Content & Services",
  "SEO & Intelligence",
  "Pricing System",
];

/** Rejects any unknown table identifier (strict whitelist guard). */
export function sanitizeSelectedTables(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const clean = raw.trim();
    if (ALLOWED_BACKUP_TABLES.has(clean) && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}
