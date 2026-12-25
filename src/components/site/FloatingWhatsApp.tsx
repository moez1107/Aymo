import { useRouterState } from "@tanstack/react-router";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

const HIDDEN_PATH_PREFIXES = [
  "/admin",
  "/clients",
  "/staff",
  "/manager",
  "/departments",
  "/portal",
  "/auth",
  "/dev-auth",
  "/gd-auth",
  "/pm-auth",
  "/seo-auth",
  "/smm-auth",
];

export function isInternalPortalPath(pathname: string): boolean {
  return HIDDEN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.72 1.46h.01c6.55 0 11.89-5.34 11.9-11.9 0-3.18-1.24-6.17-3.44-8.42ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.89-9.88 9.89Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function FloatingWhatsApp() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();

  if (isInternalPortalPath(pathname)) return null;

  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const waMsg =
    String(brand.organization_schema?.["whatsapp_message"] ?? "").trim() ||
    settings.whatsapp_message?.trim() ||
    "Hi AYMO Digital, I'd like to discuss my business growth.";

  const waUrl = buildDynamicWhatsAppUrl(waNumber, waMsg);
  if (!waUrl) return null;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="Chat on WhatsApp"
      className="floating-whatsapp group fixed bottom-[4.5rem] right-4 z-[60] inline-flex items-center gap-2.5 rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_14px_34px_-10px_rgba(37,211,102,0.75)] transition-all duration-200 hover:scale-105 hover:bg-[#1fb858] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 md:bottom-6 md:right-6 md:py-3 md:pl-3.5 md:pr-4"
    >
      <span
        className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/40 motion-safe:animate-ping"
        style={{ animationDuration: "2.6s" }}
        aria-hidden="true"
      />
      <WhatsAppIcon className="relative z-10 size-6 shrink-0" />
      <span className="relative z-10 hidden text-sm font-extrabold tracking-tight md:inline">
        WhatsApp
      </span>
    </a>
  );
}
