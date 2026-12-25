import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown, Loader2, Menu, Phone, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { supabase } from "@/integrations/supabase/legacy-client";
import { buildDynamicWhatsAppUrl, buildMailHref, buildTelHref, useBrandSettings } from "@/lib/seo-store";
import { isExternalUrl, useSiteSettings } from "@/lib/site-settings";
import { toast } from "sonner";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";

export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        element.classList.add("is-visible");
        observer.unobserve(element);
      }
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`scroll-reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

export function Brand() {
  const { settings } = useSiteSettings();
  const logoSrc = settings.logo_url?.trim() || "/aymo-logo.png";
  const brandName = settings.brand_name?.trim() || "AYMO";
  const brandHighlight = settings.brand_highlight?.trim() || "DIGITAL";

  return (
    <Link
      to="/"
      className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5 group"
      aria-label={`${brandName} ${brandHighlight} home`}
    >
      <img
        src={logoSrc}
        alt={`${brandName} ${brandHighlight}`}
        width={140}
        height={140}
        className="h-9 w-auto shrink-0 bg-transparent object-contain sm:h-10 transition-transform duration-300 group-hover:scale-105"
      />
      <span className="font-display font-extrabold text-[15px] sm:text-[17px] tracking-tight text-espresso whitespace-nowrap">
        {brandName}{" "}
        {brandHighlight && <span className="text-primary">{brandHighlight}</span>}
      </span>
    </Link>
  );
}

const customerPillars = [
  {
    category: "Get More Customers",
    description: "Attract, engage & retain buyers through search, ads, content & email.",
    items: [
      { label: "Search Engine Optimization (SEO)", slug: "seo" },
      { label: "Performance Paid Advertising", slug: "paid-advertising" },
      { label: "Social Media & Creative Direction", slug: "social-media-marketing" },
      { label: "Content Marketing & Authority", slug: "content-marketing" },
      { label: "Email Marketing & Retention", slug: "email-marketing" },
      { label: "Branding & Graphic Design", slug: "branding-design" },
    ],
  },
  {
    category: "Increase Your Sales",
    description: "High-converting websites, stores & product UX that turn traffic into orders.",
    items: [
      { label: "Web Development & Custom Panels", slug: "web-development" },
      { label: "E-Commerce Development", slug: "ecommerce-development" },
      { label: "Shopify Development", slug: "shopify-development" },
      { label: "WordPress Development", slug: "wordpress-development" },
      { label: "UI/UX & Product Design", slug: "ui-ux-design" },
    ],
  },
  {
    category: "Run Your Business Better",
    description: "Custom software, CRM/ERP, mobile apps & AI automation for operations.",
    items: [
      { label: "Mobile App Development", slug: "app-development" },
      { label: "Custom Software & Portals", slug: "software-development" },
      { label: "CRM & ERP Systems", slug: "crm-erp" },
      { label: "AI & Business Automation", slug: "ai-automation" },
    ],
  },
] as const;

const workCategoryLinks = [
  {
    label: "All Case Studies",
    desc: "Explore every delivered system & growth project.",
    category: "all" as const,
  },
  {
    label: "E-Commerce Platforms",
    desc: "High-converting online stores & storefronts.",
    category: "ecommerce" as const,
  },
  {
    label: "Business Software & CRM",
    desc: "Custom dashboards, portals & internal systems.",
    category: "software" as const,
  },
  {
    label: "Real Estate & Funnels",
    desc: "Lead generation portals & booking funnels.",
    category: "realestate" as const,
  },
] as const;

const industryLinks = [
  { label: "E-Commerce & Retail", id: "ecommerce" },
  { label: "Real Estate & Property", id: "realestate" },
  { label: "Healthcare & Medical Clinics", id: "healthcare" },
  { label: "Professional Services & Legal", id: "professional-services" },
  { label: "Manufacturing & Distribution", id: "manufacturing" },
  { label: "Logistics & Supply Chain", id: "logistics" },
  { label: "Education & Academies", id: "education" },
  { label: "Technology, Startups & SaaS", id: "saas" },
] as const;

export function SiteHeader() {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const phonePrimary = brand.business_phone?.trim() || settings.phone_primary?.trim() || "";
  const phoneHref = buildTelHref(phonePrimary);
  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const waMsg =
    String(brand.organization_schema?.["whatsapp_message"] ?? "").trim() ||
    settings.whatsapp_message?.trim() ||
    "Hi AYMO Digital, I'd like to discuss my business growth.";
  const whatsappUrl = buildDynamicWhatsAppUrl(waNumber, waMsg);
  const ctaLabel = settings.nav_cta_label?.trim() || "Let's Talk";
  const ctaUrl = settings.nav_cta_url?.trim() || "/contact";
  const customNavLinks = settings.custom_links.filter(
    (l) => l.label.trim() && l.url.trim() && (l.placement === "navbar" || l.placement === "both"),
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const renderCtaLink = (className: string, onClick?: () => void) =>
    isExternalUrl(ctaUrl) ? (
      <a
        href={ctaUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={onClick}
      >
        <span>{ctaLabel}</span>
        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
      </a>
    ) : (
      <Link to={ctaUrl} className={className} onClick={onClick}>
        <span>{ctaLabel}</span>
        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
      </Link>
    );

  return (
    <header className={`site-header ${scrolled ? "is-scrolled" : ""} ${open ? "menu-open" : ""}`}>
      <div className="nav-capsule">
        <div className="header-row flex items-center justify-between gap-3">
          <Brand />

          {/* Desktop navigation — logical order */}
          <nav
            className="hidden lg:flex items-center gap-0.5 xl:gap-1"
            aria-label="Primary navigation"
          >
            {/* 1. Home */}
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className="nav-link"
              activeProps={{ className: "nav-link active" }}
            >
              Home
            </Link>

            {/* 2. Services dropdown */}
            <div className="service-nav-group">
              <Link
                to="/services"
                className="nav-link"
                activeProps={{ className: "nav-link active" }}
              >
                <span>Services</span>
                <ChevronDown className="size-3.5 opacity-70 transition-transform duration-200 group-hover:rotate-180" />
              </Link>
              <div className="service-nav-menu service-nav-menu-services">
                <div className="grid grid-cols-3 gap-5 p-1">
                  {customerPillars.map((pillar) => (
                    <div key={pillar.category} className="space-y-2">
                      <div className="border-b border-espresso/10 pb-2">
                        <span className="service-nav-group-label">{pillar.category}</span>
                        <p className="text-[11px] leading-tight text-muted-foreground mt-0.5">{pillar.description}</p>
                      </div>
                      <div className="space-y-0.5 pt-0.5">
                        {pillar.items.map((s) => (
                          <Link
                            key={s.slug}
                            to="/services/$service"
                            params={{ service: s.slug }}
                            className="block rounded-lg px-2.5 py-1.5 text-xs font-semibold text-espresso/85 hover:bg-primary/10 hover:text-primary transition-all"
                          >
                            {s.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-espresso/10 bg-white/55 px-3 py-2.5 rounded-xl">
                  <span className="text-xs text-muted-foreground font-normal">
                    All systems engineered for measurable commercial revenue.
                  </span>
                  <Link to="/services" className="text-xs font-bold text-primary hover:underline flex items-center gap-1 whitespace-nowrap">
                    All 15 solutions <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>

            {/* 3. Work dropdown */}
            <div className="service-nav-group">
              <Link to="/work" className="nav-link" activeProps={{ className: "nav-link active" }}>
                <span>Work</span>
                <ChevronDown className="size-3.5 opacity-70 transition-transform duration-200" />
              </Link>
              <div className="service-nav-menu" style={{ width: "330px" }}>
                <div className="p-1 space-y-1">
                  <span className="service-nav-group-label">Portfolio &amp; Case Studies</span>
                  {workCategoryLinks.map((item) => (
                    <Link
                      key={item.category}
                      to="/work"
                      search={item.category === "all" ? {} : { category: item.category }}
                      className="block rounded-xl p-2.5 hover:bg-primary/10 transition-colors"
                    >
                      <div className="text-xs font-bold text-espresso">{item.label}</div>
                      <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                        {item.desc}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* 5. Industries dropdown */}
            <div className="service-nav-group">
              <Link
                to="/industries"
                className="nav-link"
                activeProps={{ className: "nav-link active" }}
              >
                <span>Industries</span>
                <ChevronDown className="size-3.5 opacity-70 transition-transform duration-200" />
              </Link>
              <div className="service-nav-menu" style={{ width: "470px" }}>
                <div className="p-1">
                  <span className="service-nav-group-label">Industries We Scale</span>
                  <div className="mt-2 grid grid-cols-2 gap-1">
                    {industryLinks.map((ind) => (
                      <Link
                        key={ind.id}
                        to="/industries"
                        hash={ind.id}
                        className="block rounded-lg px-2.5 py-1.5 text-xs font-semibold text-espresso/85 hover:bg-primary/10 hover:text-primary transition-all"
                      >
                        {ind.label}
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="mt-2 border-t border-espresso/10 bg-white/55 px-3 py-2 rounded-xl flex justify-between items-center">
                  <span className="text-xs text-muted-foreground font-normal">Tailored growth blueprints</span>
                  <Link to="/industries" className="text-xs font-bold text-primary hover:underline flex items-center gap-1 whitespace-nowrap">
                    View all <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>

            {/* 5. About dropdown */}
            <div className="service-nav-group">
              <Link
                to="/about"
                className="nav-link"
                activeProps={{ className: "nav-link active" }}
              >
                <span>About</span>
                <ChevronDown className="size-3.5 opacity-70 transition-transform duration-200" />
              </Link>
              <div className="service-nav-menu" style={{ width: "330px" }}>
                <div className="p-1 space-y-1">
                  <span className="service-nav-group-label">About AYMO DIGITAL</span>
                  <Link
                    to="/about"
                    className="block rounded-xl p-2.5 hover:bg-primary/10 transition-colors"
                  >
                    <div className="text-xs font-bold text-espresso">About Us &amp; Standards</div>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                      Our mission, operating principles, and global presence.
                    </p>
                  </Link>
                  <Link
                    to="/directors"
                    className="block rounded-xl p-2.5 hover:bg-primary/10 transition-colors"
                  >
                    <div className="text-xs font-bold text-espresso">Leadership &amp; Directors</div>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                      Meet Founder Moez Rehman &amp; Partner Malaika Jahangir.
                    </p>
                  </Link>
                  <Link
                    to="/team"
                    className="block rounded-xl p-2.5 hover:bg-primary/10 transition-colors"
                  >
                    <div className="text-xs font-bold text-espresso">Specialist Team</div>
                    <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                      Our engineers, media buyers, and product designers.
                    </p>
                  </Link>
                </div>
              </div>
            </div>

            {/* 6. Blog */}
            <Link to="/blog" className="nav-link" activeProps={{ className: "nav-link active" }}>
              Blog
            </Link>

            {/* 7. Contact */}
            <Link to="/contact" className="nav-link" activeProps={{ className: "nav-link active" }}>
              Contact
            </Link>

            {/* 8. Dynamic custom links from Admin Settings */}
            {customNavLinks.map((item) =>
              isExternalUrl(item.url) ? (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-link"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={item.url}
                  className="nav-link"
                  activeProps={{ className: "nav-link active" }}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          {/* Right action controls: dynamic phone (desktop), WhatsApp icon (mobile + desktop), CTA, hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {phonePrimary && phoneHref && (
              <>
                <a
                  href={phoneHref}
                  aria-label={`Call ${phonePrimary}`}
                  title={`Call ${phonePrimary}`}
                  className="hidden xl:inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-espresso/12 bg-white/70 text-[12px] font-bold text-espresso whitespace-nowrap hover:border-primary/40 hover:text-primary transition-colors"
                >
                  <Phone className="size-3.5 text-primary shrink-0" />
                  <span>{phonePrimary}</span>
                </a>
                <a
                  href={phoneHref}
                  aria-label={`Call ${phonePrimary}`}
                  title={`Call ${phonePrimary}`}
                  className="hidden lg:grid xl:hidden size-9 shrink-0 place-items-center rounded-full border border-espresso/12 bg-white/70 text-espresso hover:border-primary/40 hover:text-primary transition-colors"
                >
                  <Phone className="size-[16px]" />
                </a>
              </>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                title="Chat on WhatsApp"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_6px_16px_-6px_rgba(37,211,102,0.85)] hover:bg-[#1fb858] hover:scale-105 transition-all duration-200"
              >
                <WhatsAppIcon className="size-[18px]" />
              </a>
            )}

            {renderCtaLink(
              "group/cta header-cta hidden sm:inline-flex items-center gap-1.5 h-9 px-4 xl:px-5 rounded-full bg-espresso text-white text-[13px] font-bold whitespace-nowrap shrink-0 shadow-[0_8px_22px_-10px_rgba(30,27,75,0.65)] hover:bg-cocoa transition-all duration-200",
            )}

            <button
              type="button"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-espresso/12 bg-white/60 text-espresso hover:bg-white transition-colors lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-[18px]" /> : <Menu className="size-[18px]" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & tablet navigation drawer */}
      {open && (
        <nav
          className="mobile-nav lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col p-4 max-h-[76dvh] overflow-y-auto space-y-0.5">
            {/* 1. Home */}
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="border-b border-espresso/10 py-3 text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
            >
              <span>Home</span>
              <ArrowRight className="size-4 opacity-50" />
            </Link>

            {/* 2. Services */}
            <div className="border-b border-espresso/10 py-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-primary mb-1">
                Services
              </div>
              <div className="grid grid-cols-1 gap-0.5 pl-2">
                <Link
                  to="/services"
                  onClick={() => setOpen(false)}
                  className="py-1.5 text-sm font-bold text-espresso hover:text-primary flex items-center justify-between"
                >
                  <span>All 15 Services Overview</span>
                  <ArrowRight className="size-3.5 text-primary" />
                </Link>
                {customerPillars.map((pillar) => (
                  <div key={pillar.category} className="mt-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {pillar.category}
                    </div>
                    <div className="grid grid-cols-1 gap-0.5 pl-2 mt-0.5">
                      {pillar.items.map((s) => (
                        <Link
                          key={s.slug}
                          to="/services/$service"
                          params={{ service: s.slug }}
                          onClick={() => setOpen(false)}
                          className="py-1 text-xs font-medium text-muted-foreground hover:text-primary"
                        >
                          • {s.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Work */}
            <div className="border-b border-espresso/10 py-2.5">
              <Link
                to="/work"
                onClick={() => setOpen(false)}
                className="text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
              >
                <span>Work &amp; Case Studies</span>
                <ArrowRight className="size-4 opacity-50" />
              </Link>
              <div className="mt-1 grid grid-cols-1 gap-0.5 pl-2">
                {workCategoryLinks.slice(1).map((item) => (
                  <Link
                    key={item.category}
                    to="/work"
                    search={{ category: item.category }}
                    onClick={() => setOpen(false)}
                    className="py-1 text-xs font-medium text-muted-foreground hover:text-primary"
                  >
                    • {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* 5. Industries */}
            <div className="border-b border-espresso/10 py-2.5">
              <Link
                to="/industries"
                onClick={() => setOpen(false)}
                className="text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
              >
                <span>Industries</span>
                <ArrowRight className="size-4 opacity-50" />
              </Link>
              <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 pl-2">
                {industryLinks.map((ind) => (
                  <Link
                    key={ind.id}
                    to="/industries"
                    hash={ind.id}
                    onClick={() => setOpen(false)}
                    className="py-1 text-xs font-medium text-muted-foreground hover:text-primary"
                  >
                    • {ind.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* 5. About */}
            <div className="border-b border-espresso/10 py-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-primary mb-1">
                About
              </div>
              <div className="grid grid-cols-1 gap-0.5 pl-2">
                <Link to="/about" onClick={() => setOpen(false)} className="py-1.5 text-sm font-bold text-espresso hover:text-primary">
                  About Us &amp; Standards
                </Link>
                <Link to="/directors" onClick={() => setOpen(false)} className="py-1.5 text-sm font-bold text-espresso hover:text-primary flex items-center justify-between">
                  <span>Leadership &amp; Directors</span>
                  <span className="text-xs font-medium text-muted-foreground">Moez &amp; Malaika</span>
                </Link>
                <Link to="/team" onClick={() => setOpen(false)} className="py-1.5 text-sm font-bold text-espresso hover:text-primary flex items-center justify-between">
                  <span>Specialist Team</span>
                  <span className="text-xs font-medium text-muted-foreground">7 Specialists</span>
                </Link>
              </div>
            </div>

            {/* 6. Blog */}
            <Link
              to="/blog"
              onClick={() => setOpen(false)}
              className="border-b border-espresso/10 py-3 text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
            >
              <span>Blog &amp; Insights</span>
              <ArrowRight className="size-4 opacity-50" />
            </Link>

            {/* 7. Contact */}
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="border-b border-espresso/10 py-3 text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
            >
              <span>Contact</span>
              <ArrowRight className="size-4 opacity-50" />
            </Link>

            {/* 8. Dynamic custom links */}
            {customNavLinks.map((item) =>
              isExternalUrl(item.url) ? (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="border-b border-espresso/10 py-3 text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="size-4 opacity-50" />
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={item.url}
                  onClick={() => setOpen(false)}
                  className="border-b border-espresso/10 py-3 text-[15px] font-bold text-espresso hover:text-primary flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="size-4 opacity-50" />
                </Link>
              ),
            )}

            <div className="pt-4 flex flex-col gap-2.5">
              {renderCtaLink(
                "group/cta w-full inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-espresso text-white text-sm font-bold shadow-md hover:bg-cocoa transition-colors",
                () => setOpen(false),
              )}
              {phonePrimary && phoneHref && (
                <a
                  href={phoneHref}
                  aria-label={`Call ${phonePrimary}`}
                  className="flex items-center justify-center gap-2 rounded-full border border-espresso/15 bg-white/80 h-11 text-sm font-bold text-espresso hover:border-primary/40 hover:text-primary transition-colors"
                  onClick={() => setOpen(false)}
                >
                  <Phone className="size-4 text-primary" /> Call {phonePrimary}
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] h-11 text-sm font-bold text-white shadow-sm hover:bg-[#1fb858] transition-colors"
                  onClick={() => setOpen(false)}
                >
                  <WhatsAppIcon className="size-4" /> WhatsApp{phonePrimary ? ` (${phonePrimary})` : ""}
                </a>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function NewsletterCta() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    setStatus("loading");
    try {
      const { error } = await supabase.from("newsletter_subscribers").insert({
        email: cleanEmail,
      });
      if (error && !error.message.toLowerCase().includes("unique") && !error.message.includes("duplicate")) {
        setStatus("error");
        toast.error(
          error.message.includes("not configured")
            ? "Newsletter signup requires database connection."
            : error.message || "Could not subscribe right now.",
        );
        return;
      }
      track(ANALYTICS_EVENTS.NEWSLETTER_SIGNUP, { placement: "newsletter_cta" }, { beacon: true });
      setStatus("success");
      setEmail("");
      toast.success("You're subscribed to growth insights!");
    } catch (err) {
      setStatus("error");
      toast.error(err instanceof Error ? err.message : "Could not subscribe right now.");
    }
  };

  return (
    <section className="page-shell pb-20">
      <Reveal className="newsletter flex flex-col items-center gap-6 p-7 md:flex-row">
        <Send className="size-10 shrink-0 text-primary" />
        <div className="md:flex-1">
          <h2 className="font-display text-xl font-extrabold">Receive Practical Business Growth Insights.</h2>
          <p className="mt-1 text-xs text-muted-foreground">Practical advice on customer acquisition, conversion, and operational automation. No inbox spam.</p>
        </div>
        {status === "success" ? (
          <div className="flex items-center gap-2 rounded-md bg-primary/10 px-4 py-2.5 text-xs font-bold text-primary">
            <Check className="size-4" /> You&apos;re subscribed to growth insights!
          </div>
        ) : (
          <form className="flex w-full gap-2 md:max-w-md" onSubmit={handleSubscribe}>
            <input
              aria-label="Business email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your business email"
              className="min-w-0 flex-1 rounded-md border border-input bg-background px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-ring"
            />
            <Button type="submit" variant="hero" disabled={status === "loading"}>
              {status === "loading" ? <><Loader2 className="size-3.5 animate-spin" /> Subscribing...</> : "Subscribe"}
            </Button>
          </form>
        )}
      </Reveal>
    </section>
  );
}

function useLocalTime(timezone: string, updateIntervalMs = 30000) {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, updateIntervalMs);
    return () => clearInterval(id);
  }, [timezone, updateIntervalMs]);
  return time;
}

export function SiteFooter() {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const karachiTime = useLocalTime("Asia/Karachi");
  const londonTime = useLocalTime("Europe/London");

  const phonePrimary = brand.business_phone?.trim() || settings.phone_primary?.trim() || "";
  const phoneSecondary =
    String(brand.organization_schema?.["secondary_phone"] ?? "").trim() ||
    settings.phone_secondary?.trim() ||
    "";
  const email = brand.business_email?.trim() || settings.email?.trim() || "";
  const phonePrimaryHref = buildTelHref(phonePrimary);
  const phoneSecondaryHref = buildTelHref(phoneSecondary);
  const mailHref = buildMailHref(email);
  const filledSocials = Object.entries(settings.social_links).filter(([, url]) => Boolean(url?.trim()));

  return (
    <footer className="bg-footer text-footer-foreground border-t border-border">
      <div className="page-shell grid grid-cols-2 gap-x-8 gap-y-8 py-10 md:grid-cols-[1.65fr_1fr_1fr_1fr_.85fr]">
        {/* Brand column */}
        <div className="col-span-2 md:col-span-1 md:pr-6">
          <Brand />
          <p className="mt-4 max-w-xs text-xs leading-6 text-footer-muted">
            {settings.footer_tagline}
          </p>

          {(phonePrimary || phoneSecondary || email) && (
            <div className="mt-4 flex flex-col gap-1.5 text-xs text-footer-muted">
              {phonePrimary && phonePrimaryHref && (
                <a href={phonePrimaryHref} className="w-fit hover:text-footer-foreground transition-colors">
                  {phonePrimary}
                </a>
              )}
              {phoneSecondary && phoneSecondaryHref && (
                <a href={phoneSecondaryHref} className="w-fit hover:text-footer-foreground transition-colors">
                  {phoneSecondary}
                </a>
              )}
              {email && mailHref && (
                <a href={mailHref} className="w-fit hover:text-footer-foreground transition-colors">
                  {email}
                </a>
              )}
            </div>
          )}

          {filledSocials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {filledSocials.map(([platform, url]) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-espresso/15 bg-white/60 px-2.5 py-1 text-[11px] font-semibold capitalize text-espresso hover:bg-primary hover:text-white hover:border-primary transition-colors"
                >
                  {platform}
                </a>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-footer-muted">
            <span className="inline-flex items-center gap-1">London: <strong className="text-foreground">{londonTime}</strong></span>
            <span className="inline-flex items-center gap-1">Islamabad: <strong className="text-foreground">{karachiTime}</strong></span>
          </div>
        </div>

        {/* Services */}
        <div>
          <h3 className="footer-heading">Growth</h3>
          <div className="footer-links flex flex-col gap-2">
            <Link to="/services/$service" params={{ service: "seo" }} className="hover:text-footer-foreground transition-colors">SEO &amp; AI Search</Link>
            <Link to="/services/$service" params={{ service: "paid-advertising" }} className="hover:text-footer-foreground transition-colors">Paid Advertising</Link>
            <Link to="/services/$service" params={{ service: "social-media-marketing" }} className="hover:text-footer-foreground transition-colors">Social Media</Link>
            <Link to="/services/$service" params={{ service: "content-marketing" }} className="hover:text-footer-foreground transition-colors">Content Marketing</Link>
            <Link to="/services/$service" params={{ service: "email-marketing" }} className="hover:text-footer-foreground transition-colors">Email &amp; Retention</Link>
          </div>
        </div>

        {/* Systems & Storefronts */}
        <div>
          <h3 className="footer-heading">Systems &amp; Stores</h3>
          <div className="footer-links flex flex-col gap-2">
            <Link to="/services/$service" params={{ service: "web-development" }} className="hover:text-footer-foreground transition-colors">Web Platforms</Link>
            <Link to="/services/$service" params={{ service: "ecommerce-development" }} className="hover:text-footer-foreground transition-colors">E-Commerce Stores</Link>
            <Link to="/services/$service" params={{ service: "shopify-development" }} className="hover:text-footer-foreground transition-colors">Shopify Development</Link>
            <Link to="/services/$service" params={{ service: "wordpress-development" }} className="hover:text-footer-foreground transition-colors">WordPress Development</Link>
            <Link to="/services/$service" params={{ service: "crm-erp" }} className="hover:text-footer-foreground transition-colors">CRM &amp; ERP Systems</Link>
            <Link to="/services/$service" params={{ service: "ai-automation" }} className="hover:text-footer-foreground transition-colors">AI Automation</Link>
            <Link to="/services" className="font-semibold text-primary hover:underline">All 15 Services</Link>
          </div>
        </div>

        {/* Industries */}
        <div>
          <h3 className="footer-heading">Industries</h3>
          <div className="footer-links flex flex-col gap-2">
            <Link to="/industries" hash="ecommerce" className="hover:text-footer-foreground transition-colors">E-Commerce</Link>
            <Link to="/industries" hash="realestate" className="hover:text-footer-foreground transition-colors">Real Estate</Link>
            <Link to="/industries" hash="healthcare" className="hover:text-footer-foreground transition-colors">Healthcare</Link>
            <Link to="/industries" hash="manufacturing" className="hover:text-footer-foreground transition-colors">Manufacturing</Link>
            <Link to="/industries" hash="logistics" className="hover:text-footer-foreground transition-colors">Logistics</Link>
          </div>
        </div>

        {/* Company */}
        <div>
          <h3 className="footer-heading">Company</h3>
          <div className="footer-links flex flex-col gap-1.5">
            <Link className="hover:text-footer-foreground transition-colors" to="/about">About Us</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/work">Our Work</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/contact">{settings.nav_cta_label || "Contact"}</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-footer-line">
        <div className="page-shell flex flex-col items-center justify-between gap-3 py-4 text-xs text-footer-muted sm:flex-row">
          <p>
            &copy; 2026 <strong className="font-bold text-footer-foreground/85">{settings.brand_name} {settings.brand_highlight}</strong>. All rights reserved.
            {settings.locations?.trim() ? ` ${settings.locations.trim()}.` : ""}
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5" aria-label="Legal and site links">
            <Link className="hover:text-footer-foreground transition-colors" to="/faq">FAQs</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/privacy">Privacy</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/terms">Terms</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/cookie-policy">Cookies</Link>
            <Link className="hover:text-footer-foreground transition-colors" to="/sitemap">Sitemap</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function PageHero({ eyebrow, title, highlight, text }: { eyebrow: string; title: string; highlight: string; text: string }) {
  return (
    <section className="page-hero">
      <div className="hero-grid-texture" aria-hidden="true" />
      <div className="hero-glow hero-glow-one" aria-hidden="true" />
      <div className="hero-glow hero-glow-two" aria-hidden="true" />
      <div className="page-shell relative max-w-3xl py-20 text-center">
        <p className="hero-stagger hero-stagger-1 eyebrow">{eyebrow}</p>
        <h1 className="hero-stagger hero-stagger-2 mt-4 font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-extrabold leading-[1.08]">
          {title} <span className="text-primary">{highlight}</span>
        </h1>
        <p className="hero-stagger hero-stagger-3 mx-auto mt-5 max-w-xl text-sm leading-7 text-muted-foreground">{text}</p>
      </div>
    </section>
  );
}
