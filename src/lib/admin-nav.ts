import {
  LayoutDashboard,
  Radar,
  CalendarCheck,
  FileSignature,
  MessageSquare,
  MessageCircle,
  Mail,
  GitBranch,
  FileText,
  Users,
  Building2,
  Wrench,
  Briefcase,
  BookOpen,
  Tag,
  Star,
  BarChart3,
  ShieldCheck,
  HelpCircle,
  Search,
  UserCog,
  Activity,
  SlidersHorizontal,
  MapPin,
  FileSearch,
  TrendingUp,
  Code2,
  Map,
  CornerUpRight,
  Plug,
  Sparkles,
  Lightbulb,
  Image as ImageIcon,
  Link2,
  History,
  HardDrive,
  KeyRound,
  Webhook,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavItem {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
  exact?: boolean;
  /** Optional DB table name used to fetch live row counts on the Dashboard. */
  table?: string;
  /** Optional quiet inline indicator text (never a pill badge). */
  meta?: string;
}

export interface AdminNavSection {
  id: string;
  title: string;
  description: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    id: "overview",
    title: "Overview",
    description: "Performance summary and live visitor insights.",
    items: [
      {
        to: "/admin",
        label: "Dashboard",
        description: "Key metrics, charts, and module directory",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        to: "/admin/analytics",
        label: "Live Analytics",
        description: "Active visitors, traffic sources, and leads",
        icon: Activity,
        meta: "Live",
      },
    ],
  },
  {
    id: "inbox",
    title: "Leads & Inbox",
    description: "Incoming bookings, quotes, messages, and subscribers.",
    items: [
      {
        to: "/admin/bookings",
        label: "Bookings",
        description: "Discovery calls and consultation schedule",
        icon: CalendarCheck,
        table: "bookings",
      },
      {
        to: "/admin/quotes",
        label: "Quote Requests",
        description: "Incoming project budget & scope requests",
        icon: FileSignature,
        table: "quote_requests",
      },
      {
        to: "/admin/messages",
        label: "Messages",
        description: "Contact form inquiries from visitors",
        icon: MessageSquare,
        table: "contact_messages",
      },
      {
        to: "/admin/chat",
        label: "Live Chat",
        description: "Direct client and team conversations",
        icon: MessageCircle,
        meta: "Live",
      },
      {
        to: "/admin/newsletter",
        label: "Newsletter",
        description: "Email subscribers and sign-up sources",
        icon: Mail,
        table: "newsletter_subscribers",
      },
    ],
  },
  {
    id: "sales-portals",
    title: "Sales & Portals",
    description: "Pipeline tracking, billing, client accounts, and staff portals.",
    items: [
      {
        to: "/admin/crm",
        label: "CRM Pipeline",
        description: "Sales stages, follow-ups, and lead notes",
        icon: GitBranch,
        table: "leads",
      },
      {
        to: "/admin/proposals",
        label: "Proposals",
        description: "Client quotations and shareable scopes",
        icon: FileSignature,
        table: "proposals",
      },
      {
        to: "/admin/invoices",
        label: "Invoices",
        description: "Billing ledger, tax, and payment status",
        icon: FileText,
        table: "invoices",
      },
      {
        to: "/admin/portal",
        label: "Client Portal",
        description: "Client accounts, projects, and deliverables",
        icon: Users,
        table: "portal_clients",
      },
      {
        to: "/admin/staff",
        label: "Team Portal",
        description: "Staff roster, departments, and assignments",
        icon: UserCog,
        table: "staff_members",
      },
      {
        to: "/portal",
        label: "Department Portals",
        description: "Role-based department workspace views",
        icon: Building2,
      },
    ],
  },
  {
    id: "services-work",
    title: "Services & Work",
    description: "Core agency offerings, delivered projects, and pricing tiers.",
    items: [
      {
        to: "/admin/services",
        label: "Services",
        description: "Service pages, features, and pricing tiers",
        icon: Wrench,
        table: "services",
      },
      {
        to: "/admin/portfolio",
        label: "Portfolio",
        description: "Published showcase projects and categories",
        icon: Briefcase,
        table: "portfolio",
      },
      {
        to: "/admin/cases",
        label: "Case Studies",
        description: "Detailed client outcomes and metrics",
        icon: BookOpen,
        table: "case_studies",
      },
      {
        to: "/admin/pricing",
        label: "Pricing Plans",
        description: "Packages and call-to-action tiers",
        icon: Tag,
        table: "pricing_plans",
      },
    ],
  },
  {
    id: "website-content",
    title: "Website Content",
    description: "Brand story, team profiles, client logos, and social proof.",
    items: [
      {
        to: "/admin/settings",
        label: "Home & Site Settings",
        description: "Logo, hero copy, WhatsApp, navbar CTA & links",
        icon: SlidersHorizontal,
      },
      {
        to: "/admin/about",
        label: "About Page",
        description: "Story blocks, vision, and company intro",
        icon: BookOpen,
      },
      {
        to: "/admin/team",
        label: "Team Members",
        description: "Leadership and specialist profile cards",
        icon: Users,
        table: "team_members",
      },
      {
        to: "/admin/clients",
        label: "Clients & Logos",
        description: "Partner brands and logo strip items",
        icon: Building2,
        table: "clients",
      },
      {
        to: "/admin/testimonials",
        label: "Testimonials",
        description: "Verified client reviews and star ratings",
        icon: Star,
        table: "testimonials",
      },
      {
        to: "/admin/process",
        label: "Process Steps",
        description: "Numbered workflow steps shown on site",
        icon: GitBranch,
        table: "process_steps",
      },
      {
        to: "/admin/stats",
        label: "Stats Counters",
        description: "Headline revenue, project, and SLA numbers",
        icon: BarChart3,
        table: "stats",
      },
      {
        to: "/admin/badges",
        label: "Trust Badges",
        description: "Credibility highlights and certifications",
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: "seo-intelligence",
    title: "SEO & AI Search",
    description: "Command center, local SEO, schema, audits, sitemaps, and AI visibility.",
    items: [
      {
        to: "/admin/seo",
        label: "SEO Command Center",
        description: "Health score, discovery status, and index coverage",
        icon: Search,
        exact: true,
      },
      {
        to: "/admin/seo/brand",
        label: "Brand Settings",
        description: "Canonical identity, contacts, and social profiles",
        icon: Building2,
      },
      {
        to: "/admin/seo/locations",
        label: "Locations",
        description: "Verified branches and pending local listings",
        icon: MapPin,
      },
      {
        to: "/admin/seo/pages",
        label: "Page SEO",
        description: "Meta titles, descriptions, and OG images",
        icon: FileText,
        table: "page_seo",
      },
      {
        to: "/admin/seo/audit",
        label: "Technical Audit",
        description: "Live deterministic SEO & hygiene checks",
        icon: FileSearch,
      },
      {
        to: "/admin/seo/keywords",
        label: "Keywords & Ranks",
        description: "Target keywords and live rank tracking",
        icon: TrendingUp,
        table: "seo_keywords",
      },
      {
        to: "/admin/seo/schema",
        label: "Schema Studio",
        description: "JSON-LD graph preview and @id validator",
        icon: Code2,
      },
      {
        to: "/admin/seo/sitemaps",
        label: "Sitemaps & URLs",
        description: "XML sitemaps, llms.txt, and URL inventory",
        icon: Map,
      },
      {
        to: "/admin/seo/redirects",
        label: "Redirects",
        description: "301/302/410 rules with loop detection",
        icon: CornerUpRight,
      },
      {
        to: "/admin/seo/integrations",
        label: "SEO Integrations",
        description: "GSC, Bing, IndexNow, and SERP connections",
        icon: Plug,
      },
      {
        to: "/admin/seo/ai-visibility",
        label: "AI Visibility (GEO)",
        description: "AEO/GEO readiness checks and llms.txt",
        icon: Sparkles,
      },
      {
        to: "/admin/seo/content",
        label: "Content Intelligence",
        description: "Topic clusters, readability, links & gaps",
        icon: BookOpen,
      },
      {
        to: "/admin/seo/recommendations",
        label: "Recommendations",
        description: "Prioritized SEO actions and completion tracker",
        icon: Lightbulb,
      },
      {
        to: "/admin/seo/competitors",
        label: "Competitors",
        description: "Verified competitor domains and research notes",
        icon: Users,
      },
      {
        to: "/admin/seo/backlinks",
        label: "Backlinks & Citations",
        description: "Verified referring domains and citation tracking",
        icon: Link2,
      },
      {
        to: "/admin/seo/media",
        label: "Media Alt-Text Audit",
        description: "Image HTTPS, title, and alt-text inspection",
        icon: ImageIcon,
      },
      {
        to: "/admin/seo/logs",
        label: "Audit Logs",
        description: "Read-only history of SEO & brand changes",
        icon: History,
      },
    ],
  },
  {
    id: "publishing-access",
    title: "Blog, Tracking & Access",
    description: "Articles, FAQs, pixels, and admin roles.",
    items: [
      {
        to: "/admin/blog",
        label: "Blog Posts",
        description: "Published articles, tags, and cover images",
        icon: FileText,
        table: "blog_posts",
      },
      {
        to: "/admin/faqs",
        label: "FAQs",
        description: "Categorized answers for public pages",
        icon: HelpCircle,
        table: "faqs",
      },
      {
        to: "/admin/pixels",
        label: "Tracking Pixels",
        description: "Meta, Google, and analytics snippet IDs",
        icon: Radar,
        table: "tracking_pixels",
      },
      {
        to: "/admin/roles",
        label: "Roles & Access",
        description: "Permissions and active staff accounts",
        icon: ShieldCheck,
        table: "staff_members",
      },
      {
        to: "/admin/integrations",
        label: "API Keys & Automations",
        description: "Resend email, Meta WhatsApp Cloud API & auto-messages",
        icon: Webhook,
      },
      {
        to: "/admin/security",
        label: "Security & 2FA",
        description: "Google Authenticator, Email OTP, devices & 3-day policy",
        icon: KeyRound,
      },
      {
        to: "/admin/backups",
        label: "Backups & Safety",
        description: "Nightly 12:00 AM Google Drive backups & instant exports",
        icon: HardDrive,
      },
    ],
  },
];

export const ADMIN_DASHBOARD_SECTIONS = ADMIN_NAV_SECTIONS.filter((s) => s.id !== "overview");

export function isAdminNavItemActive(item: AdminNavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

export function findAdminNavMatch(pathname: string): { section: AdminNavSection; item: AdminNavItem } | null {
  for (const section of ADMIN_NAV_SECTIONS) {
    for (const item of section.items) {
      if (isAdminNavItemActive(item, pathname)) {
        return { section, item };
      }
    }
  }
  return null;
}
