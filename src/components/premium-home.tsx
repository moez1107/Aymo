import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Gauge,
  Heart,
  Lightbulb,
  Mail,
  MessageCircle,
  MousePointerClick,
  PenTool,
  Rocket,
  Search,
  Send,
  Share2,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
  Zap,
  Cpu,
  Loader2,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";
import heroImage from "@/assets/agency-hero.jpg";
import { serviceBySlug, services as staticServices, type Service } from "@/lib/services-data";
import { mapCmsServices, setClientServicesCache, type CmsServiceRow } from "@/lib/services-cms";
import { useCmsList } from "@/lib/use-cms";
import { dbSelect } from "@/lib/rest";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";
import { Button } from "@/components/ui/button";
import { HeroAudit } from "@/components/hero-audit";
import { Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { supabase } from "@/integrations/supabase/legacy-client";
import { isExternalUrl, useSiteSettings } from "@/lib/site-settings";
import { toast } from "sonner";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

function ServicePost({ image, imageAlt, title, text, to, slug, index, active, onActivate }: { image: string; imageAlt: string; title: string; text: string; to?: "/services"; slug?: string; index: number; active: boolean; onActivate: () => void }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<string[]>([]);
  return (
    <article onMouseEnter={onActivate} onFocus={onActivate} className={`service-post ${active ? "active" : ""}`}>
      <header className="service-post-header"><span className="service-post-avatar">AD</span><span><strong>Aymo Digital</strong><small>Service 0{index + 1}</small></span><span className="service-post-index">0{index + 1}</span></header>
      {slug ? (
        <Link to="/services/$service" params={{ service: slug }} className="service-image-link"><img src={image} alt={imageAlt} loading="lazy" width={1200} height={800} /><span>{title}</span></Link>
      ) : (
        <Link to={to ?? "/services"} className="service-image-link"><img src={image} alt={imageAlt} loading="lazy" width={1200} height={800} /><span>{title}</span></Link>
      )}
      <div className="service-post-actions">
        <Button type="button" variant="ghost" size="icon" aria-label={liked ? `Unlike ${title}` : `Like ${title}`} aria-pressed={liked} onClick={() => setLiked((value) => !value)}><Heart className={liked ? "fill-current text-primary" : ""} /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label={`Comment on ${title}`} aria-expanded={commenting} onClick={() => setCommenting((value) => !value)}><MessageCircle /></Button>
        <Button type="button" variant="ghost" size="icon" className="ml-auto" aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`} aria-pressed={saved} onClick={() => setSaved((value) => !value)}><Bookmark className={saved ? "fill-current text-primary" : ""} /></Button>
      </div>
      <div className="service-post-caption"><strong>{liked ? "1 like" : "Show some love"}</strong><p><b>Aymo Digital</b> {text}</p>{comments.map((item, itemIndex) => <p key={`${item}-${itemIndex}`}><b>You</b> {item}</p>)}{slug ? (
        <Link className="arrow-link mt-3" to="/services/$service" params={{ service: slug }}>View full details <ArrowRight className="size-3" /></Link>
      ) : (
        <Link className="arrow-link mt-3" to={to ?? "/services"}>Explore all services <ArrowRight className="size-3" /></Link>
      )}</div>
      {commenting && <form className="service-post-comment" onSubmit={(event) => { event.preventDefault(); const value = comment.trim(); if (!value) return; setComments((items) => [...items, value]); setComment(""); }}><label className="sr-only" htmlFor={`service-comment-${index}`}>Add a comment</label><input id={`service-comment-${index}`} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Add a comment…" /><Button type="submit" variant="ghost" size="sm" disabled={!comment.trim()}>Post</Button></form>}
    </article>
  );
}

const services = [
  { icon: Target, short: "Strategy", title: "Web Development & Custom Panels", slug: "web-development", text: "Fast websites, dashboards, and custom panels built to convert.", detail: "Full-stack web systems, booking flows, and admin panels built for speed." },
  { icon: Search, short: "SEO", title: "SEO & Speed Optimization", slug: "seo", text: "Be discovered by people already searching.", detail: "Technical foundations and useful content designed to compound visibility." },
  { icon: Share2, short: "Social", title: "Social Media Marketing", slug: "social-media-marketing", text: "Build attention and a loyal community.", detail: "Platform-native ideas, creative systems and thoughtful community management." },
  { icon: PenTool, short: "Content", title: "Content Marketing", slug: "content-marketing", text: "Useful stories that attract and convert.", detail: "Messaging, editorial content and sales assets built around real intent." },
  { icon: MousePointerClick, short: "Paid Ads", title: "Performance Marketing & Paid Ads", slug: "paid-advertising", text: "Focused campaigns for stronger returns.", detail: "Google and Meta campaigns paired with landing-page experimentation." },
  { icon: Mail, short: "Email", title: "Email Marketing", slug: "email-marketing", text: "Turn subscribers into loyal customers.", detail: "Lifecycle journeys and campaigns designed to improve retention." },
];

const goals = [
  { icon: Users, title: "Get more leads", text: "Build a predictable pipeline of qualified enquiries.", services: ["SEO", "Paid Ads", "Landing Pages", "Conversion Optimization"], cta: "Build my lead plan" },
  { icon: CircleDollarSign, title: "Increase sales", text: "Turn more attention into customers and repeat revenue.", services: ["Paid Ads", "Email Marketing", "CRO", "Analytics"], cta: "Find my sales opportunities" },
  { icon: TrendingUp, title: "Grow traffic", text: "Earn consistent, relevant visibility across search and social.", services: ["SEO", "Content", "Social Media", "Campaign Strategy"], cta: "Plan my traffic growth" },
  { icon: Sparkles, title: "Build my brand", text: "Create a distinctive presence people understand and remember.", services: ["Positioning", "Brand Messaging", "Content", "Creative Direction"], cta: "Strengthen my brand" },
];

const processSteps = [
  { icon: Search, number: "01", title: "Discover", text: "We learn your market, audience and ambition before recommending a move." },
  { icon: Lightbulb, number: "02", title: "Build", text: "Strategy, message and creative come together in one focused plan." },
  { icon: Rocket, number: "03", title: "Launch", text: "Campaigns go live with careful tracking across the right channels." },
  { icon: TrendingUp, number: "04", title: "Improve", text: "We study what works, sharpen the details and keep momentum growing." },
];

const whyItems = [
  { number: "01", label: "Clarity", title: "Clarity before activity", text: "Every channel and campaign begins with a clear commercial reason to exist.", icon: Lightbulb },
  { number: "02", label: "Speed", title: "Built to move quickly", text: "Focused decisions and direct feedback keep strong ideas moving forward.", icon: Zap },
  { number: "03", label: "Creative", title: "Creative that converts", text: "Memorable visuals are always paired with a practical path to action.", icon: PenTool },
  { number: "04", label: "Accountability", title: "Reporting without fog", text: "You see what changed, why it matters and what we recommend next.", icon: Gauge },
];

type LiveTestimonial = {
  id?: string;
  quote: string;
  name: string;
  role: string;
  initials: string;
};

function useTypewriter(words: string[]) {
  const safeWords = words.length > 0 ? words : ["advanced marketing"];
  const key = safeWords.join("|");
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState(safeWords[0] ?? "");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setWordIndex(0);
    setText(safeWords[0] ?? "");
    setDeleting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const word = safeWords[wordIndex % safeWords.length] ?? "";
    const complete = text === word;
    const empty = text.length === 0;
    const delay = complete && !deleting ? 1450 : deleting ? 55 : 90;
    const timer = window.setTimeout(() => {
      if (complete && !deleting) setDeleting(true);
      else if (empty && deleting) {
        setDeleting(false);
        setWordIndex((current) => (current + 1) % safeWords.length);
      } else setText(word.slice(0, text.length + (deleting ? -1 : 1)));
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleting, text, wordIndex, key]);
  return text;
}

function MagneticLink({ to, children, variant = "hero" }: { to: string; children: React.ReactNode; variant?: "hero" | "glass" | "onDark" }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const move = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const element = ref.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    element.style.transform = `translate(${(event.clientX - rect.left - rect.width / 2) * 0.08}px, ${(event.clientY - rect.top - rect.height / 2) * 0.08}px)`;
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "translate(0, 0)";
  };
  if (isExternalUrl(to)) {
    return (
      <Button asChild size="xl" variant={variant} className="group magnetic-control">
        <a ref={ref} href={to} target="_blank" rel="noopener noreferrer" onMouseMove={move} onMouseLeave={leave}>
          {children}<ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
        </a>
      </Button>
    );
  }
  return (
    <Button asChild size="xl" variant={variant} className="group magnetic-control">
      <Link ref={ref} to={to} onMouseMove={move} onMouseLeave={leave}>
        {children}<ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
      </Link>
    </Button>
  );
}

function HeroDashboard() {
  const frame = useRef<HTMLDivElement>(null);
  const move = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    frame.current?.style.setProperty("--parallax-x", `${x * 8}px`);
    frame.current?.style.setProperty("--parallax-y", `${y * 8}px`);
  };
  return (
    <div className="hero-dashboard" onMouseMove={move} onMouseLeave={() => { frame.current?.style.setProperty("--parallax-x", "0px"); frame.current?.style.setProperty("--parallax-y", "0px"); }}>
      <div ref={frame} className="hero-dashboard-frame">
        <div className="hero-portrait">
          <img src={heroImage} alt="Digital strategist reviewing a marketing campaign" width={1280} height={1024} />
          <div className="hero-portrait-shade" />
          <div className="hero-core-copy"><span>Live growth view</span><strong>Campaign command centre</strong></div>
        </div>
        <div className="dashboard-card dashboard-card-meta">
          <div className="dashboard-card-top"><span className="platform-dot platform-dot-meta" />META ADS <span className="trend-positive">+127%</span></div>
          <span className="metric-label-dark">Campaign performance</span><strong>5.8x <small>ROAS</small></strong>
        </div>
        <div className="dashboard-card dashboard-card-google">
          <div className="dashboard-card-top"><span className="platform-dot platform-dot-google" />GOOGLE ADS</div>
          <div className="metric-pair"><span><small>Conversions</small><strong>+84%</strong></span><span><small>Cost / lead</small><strong className="trend-positive">-32%</strong></span></div>
        </div>
        <div className="dashboard-card dashboard-card-revenue">
          <div className="dashboard-card-top"><CircleDollarSign className="size-4 text-success" /> REVENUE</div>
          <strong>$48,920</strong><span className="trend-positive">↑ 120%</span>
        </div>
        <div className="dashboard-card dashboard-card-leads">
          <div className="dashboard-card-top"><Users className="size-4 text-electric" /> LEADS</div>
          <strong>2,840</strong><span className="trend-positive">↑ 94%</span>
        </div>
      </div>
    </div>
  );
}

function GoalSelector() {
  const [active, setActive] = useState(0);
  const goal = goals[active] ?? goals[0];
  if (!goal) return null;
  return (
    <section className="section-band section-band-soft">
      <div className="page-shell py-24">
        <Reveal className="section-heading"><p className="eyebrow">Start with your goal</p><h2 className="section-title">What are you trying to <span>achieve?</span></h2><p>Choose your priority and see the right mix of expertise.</p></Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
          <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Marketing goals">
            {goals.map(({ icon: Icon, title, text }, index) => (
              <button key={title} type="button" role="tab" aria-selected={active === index} onMouseEnter={() => setActive(index)} onClick={() => setActive(index)} className={`goal-card ${active === index ? "active" : ""}`}>
                <span className="goal-icon"><Icon className="size-5" /></span><span><strong>{title}</strong><small>{text}</small></span><ArrowRight className="goal-arrow size-4" />
              </button>
            ))}
          </div>
          <div className="goal-detail" role="tabpanel" key={goal.title}>
            <span className="text-xs font-bold uppercase text-electric">Recommended growth mix</span>
            <h3>{goal.title}</h3><p>{goal.text}</p>
            <div className="mt-7 flex flex-wrap gap-2">{goal.services.map((service) => <span key={service} className="service-pill"><Check className="size-3" />{service}</span>)}</div>
            <Button asChild variant="hero" size="lg" className="group mt-8"><Link to="/contact">{goal.cta}<ArrowRight className="transition-transform group-hover:translate-x-1" /></Link></Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ServiceEcosystem({ active, onChange }: { active: number; onChange: (index: number) => void }) {
  const selected = services[active] ?? services[0];
  if (!selected) return null;
  return (
    <div className="ecosystem" aria-label="Connected marketing services">
      <div className="ecosystem-stage">
      <div className="ecosystem-lines" aria-hidden="true" />
      <div className="ecosystem-core"><span>Connected</span><strong>GROWTH</strong><small>{selected.short} activated</small></div>
      {services.map(({ short, icon: Icon }, index) => (
        <button key={short} type="button" aria-pressed={active === index} onClick={() => onChange(index)} onMouseEnter={() => onChange(index)} className={`ecosystem-node ecosystem-node-${index + 1} ${active === index ? "active" : ""}`}><Icon className="size-4" /><span>{short}</span></button>
      ))}
      </div>
      <p className="ecosystem-note"><strong>{selected.title}</strong>{selected.detail}</p>
    </div>
  );
}

function ServicesSection({
  initialServices,
  initialServicesLive,
}: {
  initialServices?: Service[];
  initialServicesLive?: boolean;
}) {
  const [active, setActive] = useState(0);
  const { items: liveServices } = useCmsList<CmsServiceRow, Service>(
    "services",
    initialServices ?? staticServices,
    (rows) => {
      const mapped = mapCmsServices(rows);
      setClientServicesCache(mapped, true);
      return mapped;
    },
    undefined,
    Boolean(initialServicesLive),
  );
  const liveBySlug = new Map(liveServices.map((s) => [s.slug, s]));
  return (
    <section id="services" className="section-band">
      <div className="page-shell py-24">
        <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div className="section-heading text-left"><p className="eyebrow">What we do</p><h2 className="section-title">A connected system for <span>sustainable growth.</span></h2></div><Link to="/services" className="arrow-link">Explore all services <ArrowRight /></Link></Reveal>
        <div className="mt-12 grid gap-7 xl:grid-cols-[1.25fr_.75fr]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map(({ title, text, slug }, index) => {
              const page = liveBySlug.get(slug) ?? serviceBySlug(slug);
              return (
                <Reveal key={slug} delay={(index % 3) * 80}>
                  <ServicePost
                    image={page?.image ?? "/portfolio/web/1.webp"}
                    imageAlt={page?.imageAlt ?? title}
                    title={title}
                    text={text}
                    slug={slug}
                    index={index}
                    active={active === index}
                    onActivate={() => setActive(index)}
                  />
                </Reveal>
              );
            })}
          </div>
          <Reveal delay={160}><ServiceEcosystem active={active} onChange={setActive} /></Reveal>
        </div>
      </div>
    </section>
  );
}

function ProcessStory() {
  const [active, setActive] = useState(0);
  return (
    <section className="section-band section-band-deep">
      <div className="page-shell grid gap-14 py-24 lg:grid-cols-[.78fr_1.22fr]">
        <Reveal className="lg:sticky lg:top-32 lg:self-start"><p className="eyebrow">How we work</p><h2 className="section-title section-title-light">A clear path to <span>measurable progress.</span></h2><p className="mt-5 max-w-md text-sm leading-7 text-deep-muted">No mystery and no disconnected activity. One practical process keeps every decision aligned.</p><div className="process-progress mt-10"><span style={{ transform: `scaleX(${(active + 1) / processSteps.length})` }} /></div></Reveal>
        <div className="process-stack">
          {processSteps.map(({ icon: Icon, number, title, text }, index) => (
            <Reveal key={title} delay={index * 60}><article tabIndex={0} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={() => setActive(index)} className={`process-story-card ${active === index ? "active" : ""}`}>
              <span className="process-story-icon"><Icon className="size-5" /></span><div><span className="process-story-number">{number}</span><h3>{title}</h3><p>{text}</p></div><ChevronDown className="ml-auto size-5" />
            </article></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function AnalyticsSection() {
  const metrics = [{ label: "Traffic", value: "+72%", width: "72%" }, { label: "Leads", value: "+91%", width: "91%" }, { label: "Conversions", value: "+58%", width: "58%" }, { label: "Revenue", value: "+120%", width: "96%" }];
  return (
    <section className="section-band section-band-soft">
      <div className="page-shell grid items-center gap-12 py-24 lg:grid-cols-[.82fr_1.18fr]">
        <Reveal><p className="eyebrow">Decisions, not dashboards</p><h2 className="section-title">Marketing should be <span>measurable.</span></h2><p className="mt-5 max-w-lg text-sm leading-7 text-muted-foreground">A clear view of the whole journey helps us invest with confidence, learn faster and improve the work that matters.</p><Button asChild variant="outline" size="lg" className="group mt-7"><Link to="/work">See our approach<ArrowRight className="transition-transform group-hover:translate-x-1" /></Link></Button></Reveal>
        <Reveal delay={120} className="analytics-board">
          <div className="analytics-toolbar"><div><span className="status-dot" />Growth overview</div><span>Illustrative preview · 90-day layout</span></div>
          <div className="analytics-summary"><div><small>Sample metric layout</small><strong>5.8x</strong></div><div className="analytics-chart"><svg viewBox="0 0 440 130" role="img" aria-label="Illustrative upward growth trend"><defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-primary)" stopOpacity=".35"/><stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0"/></linearGradient></defs><path className="chart-area" d="M0 112 C40 104 62 112 92 92 S145 96 174 70 S230 80 258 55 S312 64 340 34 S398 41 440 8 L440 130 L0 130 Z"/><path className="chart-line" d="M0 112 C40 104 62 112 92 92 S145 96 174 70 S230 80 258 55 S312 64 340 34 S398 41 440 8"/></svg></div></div>
          <div className="analytics-bars">{metrics.map((metric) => <div key={metric.label} className="analytics-row"><span>{metric.label}</span><div><i style={{ transform: `scaleX(${Number.parseInt(metric.width) / 100})` }} /></div><strong>{metric.value}</strong></div>)}</div>
                  </Reveal>
      </div>
    </section>
  );
}

function WhySection() {
  const [active, setActive] = useState(0);
  const current = whyItems[active] ?? whyItems[0];
  if (!current) return null;
  const CurrentIcon = current.icon;
  return (
    <section className="section-band"><div className="page-shell grid gap-10 py-24 lg:grid-cols-[.72fr_1.28fr]"><Reveal><p className="eyebrow">Why Aymo Digital</p><h2 className="section-title">Senior thinking, without the <span>agency runaround.</span></h2><div className="why-tabs mt-10" role="tablist" aria-label="Why work with us">{whyItems.map((item, index) => <button key={item.label} type="button" role="tab" aria-selected={active === index} onMouseEnter={() => setActive(index)} onClick={() => setActive(index)}><span>{item.number}</span>{item.label}</button>)}</div></Reveal><Reveal delay={120} className="why-panel" key={current.label}><span className="why-panel-icon"><CurrentIcon className="size-8" /></span><span className="text-xs font-bold uppercase text-electric">{current.number} — {current.label}</span><h3>{current.title}</h3><p>{current.text}</p><Button asChild variant="glass" className="group mt-8"><Link to="/about">Meet the agency<ArrowRight className="transition-transform group-hover:translate-x-1" /></Link></Button></Reveal></div></section>
  );
}

function TestimonialSection() {
  const [reviews, setReviews] = useState<LiveTestimonial[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let mounted = true;
    dbSelect<{ id?: string; name?: string; role_title?: string; quote?: string }>("testimonials", {
      eq: { published: true },
      order: { column: "sort_order", ascending: true },
    }).then((rows) => {
      if (!mounted || !Array.isArray(rows)) return;
      const mapped = rows
        .filter((r) => Boolean(r.name?.trim() && r.quote?.trim()))
        .map((r) => {
          const name = String(r.name).trim();
          const initials = name
            .split(/\s+/)
            .map((p) => p[0] ?? "")
            .join("")
            .slice(0, 2)
            .toUpperCase();
          return {
            ...(r.id ? { id: String(r.id) } : {}),
            name,
            role: String(r.role_title || "Verified Client"),
            quote: String(r.quote).trim(),
            initials: initials || "CL",
          };
        });
      setReviews(mapped);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (reviews.length === 0) {
    return (
      <section className="section-band section-band-soft">
        <div className="page-shell py-20">
          <Reveal className="testimonial-shell flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="eyebrow">Verified Client Feedback</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                No fabricated reviews. Ever.
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                We only display testimonials after a real client approves publication in our Admin Panel. Explore our delivered platforms and technical standards while verified reviews are published.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="hero" size="lg">
                <Link to="/work">View Our Work <ArrowRight className="size-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/reviews">Reviews Page</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  const item = reviews[active % reviews.length] ?? reviews[0]!;
  const change = (direction: number) => setActive((active + direction + reviews.length) % reviews.length);
  return (
    <section className="section-band section-band-soft"><div className="page-shell py-24"><Reveal className="testimonial-shell"><span className="quote-mark">“</span><div key={item.id ?? item.name} className="testimonial-copy"><blockquote>{item.quote}</blockquote><div className="testimonial-person"><span>{item.initials}</span><div><strong>{item.name}</strong><small>{item.role}</small></div></div></div><div className="testimonial-controls"><Button type="button" variant="outline" size="icon" aria-label="Previous testimonial" onClick={() => change(-1)}><ChevronLeft /></Button><span>{String((active % reviews.length) + 1).padStart(2, "0")} / {String(reviews.length).padStart(2, "0")}</span><Button type="button" variant="outline" size="icon" aria-label="Next testimonial" onClick={() => change(1)}><ChevronRight /></Button></div></Reveal></div></section>
  );
}

function ConsultationWidget() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");

  const handleConsultSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      // 1. Inbound message
      const { error: msgErr } = await supabase.from("contact_messages").insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        subject: `Consultation: ${goal || "General Growth"}`,
        message: `Primary Goal: ${goal || "Not specified"}\nSubmitted via quick consultation widget.`,
      });

      // 2. Leads CRM
      const { error: leadErr } = await supabase.from("leads").insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        service: goal || "Consultation",
        source: "consultation_widget",
        stage: "new",
        priority: "high",
        notes: `Primary Goal: ${goal || "General Growth"}`,
      });

      if (msgErr && leadErr) {
        throw new Error(msgErr.message || leadErr.message);
      }
      track(
        ANALYTICS_EVENTS.CONSULTATION_SUBMIT,
        { placement: "consultation_widget", service: goal || "General Growth" },
        { beacon: true },
      );
      setSent(true);
      toast.success("Consultation request saved!");
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes("not configured")
          ? "Database is not connected yet. Please try again shortly."
          : "Could not save your request. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  return <><button type="button" className="consult-trigger" onClick={() => setOpen(true)}><span><MessageCircle className="size-5" /></span><span><strong>Need help growing?</strong><small>Get a free consultation <ArrowRight className="size-3" /></small></span></button>{open && <div className="consult-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><div className="consult-modal" role="dialog" aria-modal="true" aria-labelledby="consult-title"><Button type="button" variant="ghost" size="icon" className="consult-close" aria-label="Close consultation form" onClick={() => setOpen(false)}><X /></Button>{sent ? <div className="audit-success"><span><Check /></span><h3 id="consult-title">Request submitted.</h3><p>Thank you! Our directors will contact you shortly.</p><Button type="button" variant="glass" onClick={() => { setOpen(false); setSent(false); setName(""); setEmail(""); setGoal(""); }}>Close</Button></div> : <form onSubmit={handleConsultSubmit}><p className="eyebrow">Free consultation</p><h2 id="consult-title">Let&apos;s find your next growth move.</h2><p>Share a few details and we&apos;ll start with a focused conversation.</p><label><span>Name</span><input required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label><label><span>Email</span><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></label><label><span>Primary goal</span><select required value={goal} onChange={(e) => setGoal(e.target.value)}><option value="" disabled>Select a goal</option>{goals.map((g) => <option key={g.title} value={g.title}>{g.title}</option>)}</select></label><Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>{submitting ? <><Loader2 className="size-4 animate-spin" /> Submitting...</> : <>Request consultation <Send /></>}</Button><small>We usually reply within one working day.</small></form>}</div></div>}</>;
}

function FinalCta() {
  return <section className="page-shell pb-16"><Reveal className="final-cta final-cta-compact"><p className="eyebrow">Your next move</p><div className="final-cta-row"><h2>Ready to move your business forward?</h2><div><MagneticLink to="/contact">Start a project</MagneticLink><MagneticLink to="/contact" variant="onDark">Get a free audit</MagneticLink></div></div></Reveal></section>;
}


const marqueeItemsTech = [
  "Meta Ads", "Google Ads", "Next.js", "React", "Flutter", "Node.js",
  "Shopify Plus", "PostgreSQL", "Python", "AWS Cloud", "Klaviyo", "HubSpot",
];
const marqueeItemsRights = [
  "100% Account Ownership", "Zero Lock-in Contracts", "Zero Markups on Ad Spend",
  "Weekly Transparent Sprints", "Direct Access to Founders & Lead Engineers", "Live Analytics Dashboard",
];

function Marquee({ items, id }: { items: string[]; id: string }) {
  const list = [...items, ...items];
  return (
    <section className="marquee-container" aria-label={id}>
      <div className="marquee-inner">
        {list.map((item, index) => (
          <span
            key={`${item}-${index}`}
            aria-hidden={index >= items.length}
            style={{ display: "inline-flex", alignItems: "center", padding: "0.85rem 1.25rem", whiteSpace: "nowrap", fontFamily: "var(--font-display)", fontSize: ".72rem", fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--color-primary-foreground)" }}
          >
            {item}
            {index < list.length - 1 && (
              <span style={{ width: ".35rem", height: ".35rem", borderRadius: "999px", background: "var(--color-electric)", boxShadow: "0 0 12px var(--color-electric)", marginLeft: "1.25rem" }} aria-hidden="true" />
            )}
          </span>
        ))}
      </div>
    </section>
  );
}

const timelineSteps = [
  {
    icon: Search as Icon,
    week: "Week 1",
    title: "Audit & Infrastructure",
    bullets: [
      "Deep code & ad account audit",
      "Tracking pixel installation",
      "Competitor breakdown",
      "Performance baseline report",
    ],
  },
  {
    icon: Cpu as Icon,
    week: "Week 2",
    title: "Creative & Funnel Architecture",
    bullets: [
      "Landing pages built",
      "Video hooks scripted and shot",
      "Lead qualifying filter installed",
      "CRM routing configured",
    ],
  },
  {
    icon: Rocket as Icon,
    week: "Week 3",
    title: "Live Launch",
    bullets: [
      "Campaigns deployed to production",
      "Code pushed live",
      "Live analytics dashboard shared with client",
    ],
  },
  {
    icon: TrendingUp as Icon,
    week: "Week 4",
    title: "Data Sprint & Scale",
    bullets: [
      "First sprint retrospective",
      "Kill losing ad sets, double-down on winners",
      "Present Month 2 growth roadmap",
    ],
  },
];

function BlueprintTimeline() {
  return (
    <section className="section-band section-band-soft">
      <div className="page-shell py-24">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <p className="eyebrow">Transparent Process</p>
          <h2 className="section-title">
            Your First 30 Days <span>With Aymo Digital</span>
          </h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            A transparent blueprint of exactly what we do in your first month.
          </p>
        </Reveal>
        <div className="timeline-grid">
          {timelineSteps.map(({ icon: Icon, week, title, bullets }, index) => (
            <Reveal key={title} delay={index * 80}>
              <div className="timeline-step">
                <div className="timeline-dot">
                  <Icon style={{ width: "1.1rem", height: "1.1rem" }} />
                </div>
                <p style={{ fontSize: ".65rem", fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--color-electric)", marginBottom: ".3rem" }}>
                  {week}
                </p>
                <h3 className="font-display text-lg font-extrabold">{title}</h3>
                <ul className="mt-3 grid gap-2">
                  {bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm leading-snug text-muted-foreground">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Closing CTA ─────────────────────────────────────────────────────────────

function GlobalStrip() {
  const items = [
    { title: "GMT / PKT Overlap", text: "Serving UK, UAE & Pakistan" },
    { title: "Islamabad · PKT", text: "Engineering & growth team" },
    { title: "WhatsApp · Custom Quotes", text: "Direct tailored proposals" },
    { title: "100% IP transfer", text: "Code, ad accounts & data are yours" },
  ];
  return (
    <section className="global-strip"><div className="page-shell global-strip-grid">
      {[...items, ...items].map((i, idx) => <div key={`${i.title}-${idx}`} aria-hidden={idx >= items.length} className={`global-strip-item ${idx >= items.length ? "strip-dup" : ""}`}><Check className="size-4" /><div><strong>{i.title}</strong><small>{i.text}</small></div></div>)}
    </div></section>
  );
}

function EngineeringSection() {
  const pillars = [
    { title: "Web Development", text: "Fast, conversion-ready websites and landing pages built for 95+ PageSpeed.", slug: "web-development" },
    { title: "Mobile Apps", text: "iOS & Android apps your customers actually keep on their phone.", slug: "app-development" },
    { title: "Custom Software & SaaS", text: "CRMs, portals and dashboards that automate how your business runs.", slug: "software-development" },
  ];
  return (
    <section className="section-band"><div className="page-shell py-20">
      <Reveal className="section-heading text-left"><p className="eyebrow">We build, not just advertise</p><h2 className="section-title">Engineering + growth <span>under one roof.</span></h2></Reveal>
      <div className="eng-grid">
        {pillars.map((p, i) => (
          <Reveal key={p.title} delay={i * 100} className="eng-card">
            <span className="eng-num">0{i + 1}</span>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            <Link to="/services/$service" params={{ service: p.slug }} className="arrow-link">Explore service <ArrowRight /></Link>
          </Reveal>
        ))}
      </div>
    </div></section>
  );
}

// ─── NEW SECTION: FEATURED WORK / CASE STUDIES PREVIEW ───────────────────────
function FeaturedWorkSection() {
  const projects = [
    {
      title: "Timera Luxury Horology",
      industry: "Luxury E-Commerce",
      desc: "Bespoke high-speed horology flagship store with macro product zoom and automated VIP retention flows.",
      result: "Active Global Storefront",
      to: "/work",
    },
    {
      title: "WhatsApp Enterprise Sales CRM",
      industry: "B2B Sales & Real Estate",
      desc: "Centralized lead routing CRM connecting Meta WhatsApp Cloud API with automatic agent assignment under 60 seconds.",
      result: "Production Software",
      to: "/work",
    },
    {
      title: "Lumière Beauty & Lashes",
      industry: "Cosmetics Retail",
      desc: "Mobile-first conversion storefront with dynamic bundle discounts and automated checkout recovery.",
      result: "Active Storefront",
      to: "/work",
    },
  ];

  return (
    <section className="section-band section-band-soft" id="work">
      <div className="page-shell py-24">
        <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="section-heading text-left">
            <p className="eyebrow">Our Work</p>
            <h2 className="section-title">
              Real Work. <span>Real Deliverables.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              A look at actual digital platforms, custom software, and acquisition funnels delivered by AYMO DIGITAL.
            </p>
          </div>
          <Link to="/work" className="arrow-link">
            Explore All Case Studies <ArrowRight />
          </Link>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {projects.map((proj, idx) => (
            <Reveal key={proj.title} delay={idx * 100}>
              <article className="flex h-full flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-soft transition-all hover:-translate-y-1 hover:border-primary/40">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{proj.industry}</span>
                  <h3 className="mt-2 font-display text-lg font-extrabold text-foreground">{proj.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{proj.desc}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4">
                  <span className="text-xs font-bold text-emerald-600">✓ {proj.result}</span>
                  <Link to={proj.to} className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                    View Case Study <ArrowRight className="size-3" />
                  </Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── NEW SECTION: INDUSTRIES WE SCALE ────────────────────────────────────────
function IndustriesSection() {
  const industries = [
    { name: "E-Commerce & Retail", challenge: "Cart abandonment, rising ad costs, and low repeat order volume.", to: "/industries" },
    { name: "Real Estate & Property", challenge: "Wasting hours on unqualified leads with zero intent verification.", to: "/industries" },
    { name: "Healthcare & Clinics", challenge: "Overwhelmed front desk, appointment no-shows, and weak Google visibility.", to: "/industries" },
    { name: "Professional Services", challenge: "Unpredictable word of mouth and outdated corporate websites.", to: "/industries" },
    { name: "Manufacturing & Distribution", challenge: "Messy PDF catalogs, phone orders, and lack of wholesale client portals.", to: "/industries" },
    { name: "Logistics & Supply Chain", challenge: "Support staff answering repetitive shipment tracking calls all day.", to: "/industries" },
    { name: "Education & Academies", challenge: "High drop-off rates between initial course inquiries and enrollment.", to: "/industries" },
    { name: "Technology & SaaS", challenge: "Confusing value propositions, low onboarding completion, and high churn.", to: "/industries" },
  ];

  return (
    <section className="section-band" id="industries">
      <div className="page-shell py-24">
        <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="section-heading text-left">
            <p className="eyebrow">Industry Experience</p>
            <h2 className="section-title">
              Industries <span>We Scale.</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Every sector faces distinct operational and acquisition bottlenecks. Here is how we engineer solutions tailored to your market.
            </p>
          </div>
          <Link to="/industries" className="arrow-link">
            Explore All 8 Industries <ArrowRight />
          </Link>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {industries.map((ind, idx) => (
            <Reveal key={ind.name} delay={idx * 60}>
              <Link
                to={ind.to}
                className="group flex h-full flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-soft transition-all hover:-translate-y-1 hover:border-primary/40"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Sector 0{idx + 1}</span>
                  <h3 className="mt-2 font-display text-base font-extrabold text-foreground group-hover:text-primary transition-colors">
                    {ind.name}
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {ind.challenge}
                  </p>
                </div>
                <span className="mt-4 flex items-center gap-1 text-xs font-bold text-primary">
                  View industry breakdown <ArrowRight className="size-3" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PremiumHome({
  initialServices,
  initialServicesLive,
}: {
  initialServices?: Service[];
  initialServicesLive?: boolean;
} = {}) {
  const { settings } = useSiteSettings();
  const typeword = useTypewriter(settings.hero_typewriter_words);
  return (
    <main id="top" className="overflow-x-clip bg-transparent text-foreground">
      <SiteHeader />
      <section className="premium-hero">
        <div className="hero-mobile-bg" aria-hidden="true" style={{ backgroundImage: `url(${heroImage})` }} />
        <div className="hero-grid-texture" aria-hidden="true" /><div className="hero-glow hero-glow-one" aria-hidden="true" /><div className="hero-glow hero-glow-two" aria-hidden="true" />
        <div className="page-shell premium-hero-grid">
          <div className="hero-copy">
            <p className="hero-stagger hero-stagger-1 eyebrow eyebrow-on-dark"><span className="status-dot" /> {settings.hero_eyebrow}</p>
            <h1 className="hero-stagger hero-stagger-2">{settings.hero_headline} <span className="hero-brand-name">{settings.hero_brand_highlight}</span><span className="typewriter-line">{typeword}<i aria-hidden="true" /></span><span className="sr-only">{settings.hero_typewriter_words.join(", ")}</span></h1>
            <p className="hero-stagger hero-stagger-3 hero-description">{settings.hero_description}</p>
            <div id="audit" className="hero-stagger hero-stagger-4"><HeroAudit /></div>
            <div className="hero-stagger hero-stagger-4 mt-6 flex flex-col gap-3 sm:flex-row">
              <MagneticLink to={settings.hero_primary_cta_url || "/services"}>{settings.hero_primary_cta_label || "Explore services"}</MagneticLink>
              <MagneticLink to={settings.hero_secondary_cta_url || "/work"} variant="glass">{settings.hero_secondary_cta_label || "View our work"}</MagneticLink>
            </div>
            <div className="hero-stagger hero-stagger-5 hero-principles">{["ROI focused", "Data driven", "Creative first", "Clear reporting"].map((item) => <span key={item}><Check className="size-3" />{item}</span>)}</div>
          </div>
          <div className="hero-stagger hero-stagger-visual"><HeroDashboard /></div>
        </div>
      </section>

      <section className="growth-marquee" aria-label="Aymo Digital capabilities"><div className="marquee-track">{[0, 1].map((copy) => <div key={copy} aria-hidden={copy === 1}>{["ADVANCED MARKETING", "SEO", "PAID MEDIA", "SOCIAL GROWTH", "CONTENT", "ANALYTICS", "AYMO DIGITAL"].map((item) => <span key={`${copy}-${item}`}>{item}<i /></span>)}</div>)}</div></section>
      <section className="logo-wall"><div className="page-shell"><span>Platforms we build &amp; scale on</span><div>{[0, 1].flatMap((c) => ["META", "GOOGLE ADS", "SHOPIFY", "AWS", "STRIPE", "VERCEL"].map((brand) => <strong key={`${c}-${brand}`} aria-hidden={c === 1} className={c === 1 ? "strip-dup" : ""}>{brand}</strong>))}</div></div></section>
      <GlobalStrip />
      <EngineeringSection />
      <Marquee items={marqueeItemsTech} id="Tech stack and marketing channels" />
      <GoalSelector />
      <ServicesSection
        {...(initialServices ? { initialServices } : {})}
        {...(initialServicesLive !== undefined ? { initialServicesLive } : {})}
      />
      <Marquee items={marqueeItemsRights} id="Client bill of rights" />
      <FeaturedWorkSection />
      <BlueprintTimeline />
      <ProcessStory />
      <IndustriesSection />
      <AnalyticsSection />
      <WhySection />
      <TestimonialSection />
      <FinalCta />
      <SiteFooter />
      <ConsultationWidget />
    </main>
  );
}