import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  useLoaderData,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { MobileActionBar } from "@/components/mobile-action-bar";
import { FloatingWhatsApp } from "@/components/site/FloatingWhatsApp";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { TrackingPixels } from "@/components/site/TrackingPixels";
import { VisitorTracker } from "@/components/site/VisitorTracker";
import { Toaster } from "@/components/ui/sonner";
import { AppDialogHost } from "@/components/ui/confirm-dialog";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { useSiteSettings } from "@/lib/site-settings";
import { PricingProvider } from "@/lib/use-pricing";
import {
  getActiveMetaPixelId,
  isInternalTrackingPath,
} from "@/lib/meta-pixel/config";
import {
  buildSsrPixelArtifacts,
  fetchEnabledTrackingPixels,
  type TrackingPixelRecord,
} from "@/lib/pixels-engine";

const FALLBACK_META_PIXEL_ID = getActiveMetaPixelId();

function NotFoundComponent() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Page Not Found (404) | AYMO";
    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const created = !robotsMeta;
    const prevContent = robotsMeta?.content ?? "";
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.name = "robots";
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = "noindex, follow";
    return () => {
      document.title = prevTitle;
      if (created && robotsMeta) robotsMeta.remove();
      else if (robotsMeta) robotsMeta.content = prevContent;
    };
  }, []);

  const quickLinks = [
    { label: "Services", to: "/services" as const },
    { label: "Our Work", to: "/work" as const },
    { label: "Blog & Insights", to: "/blog" as const },
    { label: "Growth Guides", to: "/guides" as const },
    { label: "Resources Hub", to: "/resources" as const },
    { label: "Client Reviews", to: "/reviews" as const },
    { label: "FAQs", to: "/faq" as const },
    { label: "HTML Sitemap", to: "/sitemap" as const },
  ];

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-background px-5 py-20 text-foreground">
      <div className="hero-grid-texture" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-4 font-display text-5xl font-extrabold tracking-tight text-espresso sm:text-6xl">
          This page could not <span className="text-primary">be found.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-muted-foreground">
          The link you followed may be outdated, moved, or mistyped. Use the links below to continue exploring AYMO&apos;s public pages.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center rounded-full bg-espresso px-6 text-sm font-bold text-white shadow-sm transition hover:bg-cocoa"
          >
            Back to Home
          </Link>
          <Link
            to="/contact"
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-sm font-bold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            Contact Our Team
          </Link>
        </div>

        <div className="ios-glass-card mt-12 rounded-2xl p-6 text-left">
          <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
            Helpful Destinations
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {quickLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-lg border border-border/80 bg-background/70 px-3 py-2 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error("[RootErrorComponent]", error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async () => {
    const pixels = await fetchEnabledTrackingPixels();
    return { pixels };
  },
  staleTime: 0,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AYMO DIGITAL — Digital Engineering & Business Growth Company" },
      { name: "description", content: "Attract more customers, generate more enquiries, increase sales and improve business operations with practical digital solutions." },
      { name: "author", content: "AYMO DIGITAL" },
      { property: "og:title", content: "AYMO DIGITAL — Digital Engineering & Business Growth Company" },
      { property: "og:description", content: "Attract more customers, generate more enquiries, increase sales and improve business operations with practical digital solutions." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "AYMO" },
      { property: "og:locale", content: "en_GB" },
      { property: "og:image", content: "https://aymo.digital/aymo-logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#6366f1" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isInternal = isInternalTrackingPath(pathname);
  const loaderData = useLoaderData({ strict: false }) as
    | { pixels?: TrackingPixelRecord[] }
    | undefined;
  const artifacts = isInternal
    ? null
    : buildSsrPixelArtifacts(loaderData?.pixels ?? [], FALLBACK_META_PIXEL_ID);

  return (
    <html lang="en">
      <head>
        <HeadContent />
        {artifacts?.metaTags.map((tag) => (
          <meta
            key={`${tag.name}:${tag.content}`}
            name={tag.name}
            content={tag.content}
            data-aymo-pixel={tag.provider}
          />
        ))}
        {artifacts?.externalScripts.map((src) => (
          <script key={src} async src={src} data-aymo-pixel-src="true" />
        ))}
        {artifacts?.inlineScripts.map((code, idx) => (
          <script
            key={`aymo-px-${idx}`}
            data-aymo-pixel-inline={String(idx)}
            dangerouslySetInnerHTML={{ __html: code }}
          />
        ))}
      </head>
      <body>
        {artifacts?.gtmNoscriptIds.map((gtmId) => (
          <noscript key={`gtm-${gtmId}`}>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title={`GTM ${gtmId}`}
            />
          </noscript>
        ))}
        {artifacts?.metaNoscriptIds.map((pid) => (
          <noscript key={`meta-${pid}`}>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(pid)}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        ))}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { settings } = useSiteSettings();

  return (
    <QueryClientProvider client={queryClient}>
      <PricingProvider>
        {/* Announcement banner — controllable from Admin > Home & Site Settings */}
        {settings.announcement_enabled && settings.announcement_text.trim() && (
          <div
            className="urgency-banner"
            role="banner"
            onClick={() => document.getElementById("problems")?.scrollIntoView({ behavior: "smooth" })}
          >
            {settings.announcement_text}
          </div>
        )}

        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />

        <MobileActionBar />
        <FloatingWhatsApp />
        <MetaPixel />
        <TrackingPixels />
        <VisitorTracker />
        <Toaster richColors position="top-right" />
        <AppDialogHost />
      </PricingProvider>
    </QueryClientProvider>
  );
}
