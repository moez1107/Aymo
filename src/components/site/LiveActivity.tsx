import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ShieldCheck, Layers, Clock3 } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";

const DELIVERY_STANDARDS = [
  "Written scope, milestones, and deliverables agreed before kick-off",
  "Direct founder & senior engineer access throughout the build",
  "100% ownership of source code, design assets, and ad accounts",
  "Weekly progress demos with honest analytics and next steps",
];

/* ─── Delivery Commitments (no fabricated telemetry) ─────────────────────── */
export function LiveActivity() {
  return (
    <section className="relative overflow-hidden bg-[#0B1726] py-20 sm:py-24">
      <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#2F8FFF]/12 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-48 w-48 rounded-full bg-[#1769C2]/10 blur-2xl" />

      <div className="relative mx-auto max-w-[1280px] px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2F8FFF]/35 bg-[#2F8FFF]/15 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#8DD3FF]">
              How we deliver
            </span>

            <h2 className="mt-5 font-display text-3xl font-black leading-tight text-white sm:text-4xl">
              Clear commitments. Zero guesswork.
            </h2>

            <p className="mt-3 max-w-lg text-base leading-relaxed text-white/70">
              Engineering and performance marketing under one roof — built for accountability and long-term ownership.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { Icon: ShieldCheck, label: "Ownership", val: "100%" },
                { Icon: Layers, label: "Core services", val: "13" },
                { Icon: Clock3, label: "Post-launch care", val: "30 days" },
              ].map(({ Icon, label, val }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/12 bg-white/8 p-4"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[#8DD3FF]" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/55">{label}</span>
                  </div>
                  <p className="mt-2 font-display text-3xl font-black text-white tabular-nums">{val}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2F8FFF] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1769C2]"
              >
                Start a project <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact" search={{ mode: "booking" }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/6 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
              >
                Book a discovery call
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-white/6 p-5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#8DD3FF]">
              <CheckCircle2 className="h-4 w-4" /> Included with every project
            </div>
            <ul className="mt-4 space-y-2.5">
              {DELIVERY_STANDARDS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2F8FFF]" />
                  <span className="min-w-0 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Trust Grabber ──────────────────────────────────────────────────────── */
const TRUST_POINTS = [
  {
    title: "Fixed scope, no surprises",
    desc:  "We write a detailed scope before any work begins. You know exactly what you're getting and what it costs.",
  },
  {
    title: "You own everything",
    desc:  "Full code, design files and accounts — handed over at completion. No lock-in, ever.",
  },
  {
    title: "Weekly builds and check-ins",
    desc:  "You see real progress every week, not just at the end. Your feedback shapes the product throughout.",
  },
  {
    title: "30 days post-launch support",
    desc:  "Every project includes a full month of support after launch, then optional ongoing retainers.",
  },
];

export function TrustGrabber() {
  return (
    <section className="bg-[#F5FAFF] py-20 sm:py-24">
      <div className="mx-auto max-w-[1280px] px-8">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <div className="flex items-center gap-3 mb-4">
              <span className="h-px w-10 bg-[#2F8FFF]" />
              <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#2F8FFF]">Why clients trust us</p>
            </div>
            <h2 className="font-display text-3xl font-black leading-tight tracking-tight text-[#0B1726] sm:text-4xl">
              We remove every reason to hesitate.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#526273]">
              Hiring a technology partner is a real commitment. We make it a safe one — clear scope, guaranteed timelines, and full ownership of everything we build.
            </p>
            <Link
              to="/contact"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#2F8FFF] px-6 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#1769C2]"
            >
              Talk to us today <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {TRUST_POINTS.map((p, i) => (
              <Reveal key={p.title} delay={i * 70}>
                <div className="h-full rounded-2xl border border-[#DCEAF5] bg-white p-6 shadow-soft transition hover:border-[#2F8FFF]/25 hover:-translate-y-1 hover:shadow-luxury">
                  <CheckCircle2 className="h-5 w-5 text-[#2F8FFF]" />
                  <h3 className="mt-3 font-display text-base font-black text-[#0B1726]">{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#526273]">{p.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
