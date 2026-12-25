import { useRouterState } from "@tanstack/react-router";
import { CalendarDays, FileText, Phone } from "lucide-react";
import { WhatsAppIcon, isInternalPortalPath } from "@/components/site/FloatingWhatsApp";
import { buildDynamicWhatsAppUrl, buildTelHref, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

export function MobileActionBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();

  if (isInternalPortalPath(pathname)) return null;

  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const phone = brand.business_phone?.trim() || settings.phone_primary?.trim() || "";
  const waMsg =
    String(brand.organization_schema?.["whatsapp_message"] ?? "").trim() ||
    settings.whatsapp_message?.trim() ||
    "Hi AYMO Digital, I'd like to discuss my business growth.";

  const waUrl = buildDynamicWhatsAppUrl(waNumber, waMsg);
  const telHref = buildTelHref(phone);

  return (
    <nav className="mobile-action-bar md:hidden" aria-label="Quick contact">
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="!text-[#16a34a]"
        >
          <WhatsAppIcon className="size-[1.15rem]" />
          <span>WhatsApp</span>
        </a>
      )}
      {telHref && (
        <a href={telHref} aria-label="Call AYMO">
          <Phone />
          <span>Call</span>
        </a>
      )}
      <a href="/contact?mode=quote" aria-label="Request a quotation">
        <FileText />
        <span>Quote</span>
      </a>
      <a href="/contact?mode=booking" aria-label="Book a call">
        <CalendarDays />
        <span>Booking</span>
      </a>
    </nav>
  );
}
