export interface IntegrationFieldDef {
  key:
    | "RESEND_API_KEY"
    | "EMAIL_FROM"
    | "WHATSAPP_ACCESS_TOKEN"
    | "WHATSAPP_PHONE_NUMBER_ID"
    | "WHATSAPP_BUSINESS_ACCOUNT_ID"
    | "WHATSAPP_ADMIN_NOTIFY_NUMBER"
    | "WHATSAPP_DEFAULT_COUNTRY_CODE"
    | "AUTO_NOTIFY_ENABLED";
  category: "email" | "whatsapp" | "automation";
  label: string;
  placeholder: string;
  isSecret: boolean;
  description: string;
  guideUrl?: string;
  guideSteps: string[];
}

export const INTEGRATION_FIELD_CATALOG: IntegrationFieldDef[] = [
  {
    key: "RESEND_API_KEY",
    category: "email",
    label: "Resend API Key",
    placeholder: "re_xxxxxxxxxxxxxxxxxxxxxxxxxx",
    isSecret: true,
    description:
      "Powers Admin Dual-2FA Email OTPs, backup failure alerts, new client welcome emails, project kickoff notifications, and invoice alerts.",
    guideUrl: "https://resend.com/api-keys",
    guideSteps: [
      "Open resend.com and sign in (free plan gives 3,000 emails/month).",
      "First verify your domain aymo.digital under Domains (add the DNS TXT/MX records shown).",
      "Go to API Keys → click Create API Key → permission: Sending access.",
      "Copy the key starting with re_ and paste it here, then click Save Securely.",
    ],
  },
  {
    key: "EMAIL_FROM",
    category: "email",
    label: "Verified Sender Email (From)",
    placeholder: "AYMO DIGITAL <no-reply@aymo.digital>",
    isSecret: false,
    description: "The sender name and verified domain email shown to clients.",
    guideUrl: "https://resend.com/domains",
    guideSteps: [
      "Use an email matching your verified domain in Resend (for example no-reply@aymo.digital).",
      "Format: AYMO DIGITAL <no-reply@aymo.digital>.",
      "While testing before domain verification, Resend only allows onboarding@resend.dev to your own email.",
    ],
  },
  {
    key: "WHATSAPP_ACCESS_TOKEN",
    category: "whatsapp",
    label: "Meta WhatsApp Permanent Access Token",
    placeholder: "EAAGm0PX4ZCpsBA...",
    isSecret: true,
    description:
      "Server-side Cloud API token used to automatically send WhatsApp updates when a new client joins, a project starts, or a contract is signed.",
    guideUrl: "https://developers.facebook.com/apps/",
    guideSteps: [
      "Go to developers.facebook.com → Create App → select Business → add the WhatsApp product.",
      "Inside WhatsApp → API Setup, copy the temporary token to test — then create a Permanent Token via Meta Business Settings → Users → System Users → Generate New Token.",
      "Grant permissions: whatsapp_business_messaging and whatsapp_business_management.",
      "Paste the permanent EAAG... token here (it is AES-256-GCM encrypted before saving).",
    ],
  },
  {
    key: "WHATSAPP_PHONE_NUMBER_ID",
    category: "whatsapp",
    label: "WhatsApp Phone Number ID",
    placeholder: "109876543210987",
    isSecret: false,
    description: "Numeric ID of the business phone number sending automated WhatsApp messages.",
    guideUrl: "https://developers.facebook.com/apps/",
    guideSteps: [
      "In Meta Developer Dashboard → your App → WhatsApp → API Setup.",
      "Under 'From', select your WhatsApp Business number.",
      "Copy the exact 'Phone number ID' (15-digit numeric ID, NOT your phone number).",
    ],
  },
  {
    key: "WHATSAPP_BUSINESS_ACCOUNT_ID",
    category: "whatsapp",
    label: "WhatsApp Business Account ID (WABA)",
    placeholder: "102938475610293",
    isSecret: false,
    description: "Optional reference ID for managing approved WhatsApp message templates.",
    guideUrl: "https://business.facebook.com/settings/whatsapp-business-accounts",
    guideSteps: [
      "Open Meta Business Settings → Accounts → WhatsApp Accounts.",
      "Copy the WABA ID listed under your business name.",
    ],
  },
  {
    key: "WHATSAPP_ADMIN_NOTIFY_NUMBER",
    category: "whatsapp",
    label: "Your Admin WhatsApp Number (Alerts)",
    placeholder: "923001234567",
    isSecret: false,
    description: "Receives instant WhatsApp test messages and internal client-start alerts.",
    guideSteps: [
      "Include country code without + or spaces (for Pakistan: 923001234567).",
    ],
  },
  {
    key: "WHATSAPP_DEFAULT_COUNTRY_CODE",
    category: "automation",
    label: "Default Country Code",
    placeholder: "92",
    isSecret: false,
    description: "Automatically prepended if a client phone starts with 03xx (e.g. 92 for Pakistan).",
    guideSteps: [
      "Use digits only without '+' (default 92 for Pakistan).",
    ],
  },
];

export type PixelProviderKey =
  | "google_analytics"
  | "google_tag_manager"
  | "google_ads"
  | "google_site_verification"
  | "bing_site_verification"
  | "bing_uet"
  | "meta_pixel"
  | "facebook_domain_verification"
  | "tiktok_pixel"
  | "linkedin_insight"
  | "pinterest_tag"
  | "pinterest_site_verification"
  | "snapchat_pixel"
  | "x_pixel"
  | "hotjar"
  | "microsoft_clarity"
  | "yandex_verification";

export interface PlatformPixelDef {
  provider: PixelProviderKey;
  label: string;
  group: "Google" | "Social Ads" | "Search Verification" | "Analytics & Heatmaps";
  mode: "pixel_id" | "verification_code";
  placeholder: string;
  help: string;
  docsUrl: string;
}

export const PLATFORM_PIXEL_CATALOG: PlatformPixelDef[] = [
  {
    provider: "google_analytics",
    label: "Google Analytics 4 (GA4)",
    group: "Google",
    mode: "pixel_id",
    placeholder: "G-XXXXXXXXXX",
    help: "Analytics → Admin → Data Streams → Web → Measurement ID.",
    docsUrl: "https://analytics.google.com/",
  },
  {
    provider: "google_tag_manager",
    label: "Google Tag Manager (GTM)",
    group: "Google",
    mode: "pixel_id",
    placeholder: "GTM-XXXXXXX",
    help: "Tag Manager → Workspace top bar → Container ID.",
    docsUrl: "https://tagmanager.google.com/",
  },
  {
    provider: "google_ads",
    label: "Google Ads Tag",
    group: "Google",
    mode: "pixel_id",
    placeholder: "AW-XXXXXXXXX",
    help: "Google Ads → Tools → Google Tag → Tag ID.",
    docsUrl: "https://ads.google.com/",
  },
  {
    provider: "meta_pixel",
    label: "Meta / Facebook Pixel",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "123456789012345",
    help: "Meta Events Manager → Data Sources → Dataset / Pixel ID.",
    docsUrl: "https://business.facebook.com/events_manager2",
  },
  {
    provider: "tiktok_pixel",
    label: "TikTok Pixel",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "CXXXXXXXXXXXXXXX",
    help: "TikTok Ads Manager → Assets → Events → Web Events → Pixel ID.",
    docsUrl: "https://ads.tiktok.com/",
  },
  {
    provider: "linkedin_insight",
    label: "LinkedIn Insight Tag",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "1234567",
    help: "LinkedIn Campaign Manager → Analyze → Insight Tag → Partner ID.",
    docsUrl: "https://www.linkedin.com/campaignmanager",
  },
  {
    provider: "pinterest_tag",
    label: "Pinterest Tag",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "2612345678901",
    help: "Pinterest Ads → Conversions → Tag Manager → Tag ID.",
    docsUrl: "https://ads.pinterest.com/",
  },
  {
    provider: "snapchat_pixel",
    label: "Snapchat Pixel",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
    help: "Snapchat Ads Manager → Events Manager → Pixel ID.",
    docsUrl: "https://ads.snapchat.com/",
  },
  {
    provider: "x_pixel",
    label: "X (Twitter) Pixel",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "o1abc",
    help: "X Ads → Tools → Events Manager → Pixel ID.",
    docsUrl: "https://ads.twitter.com/",
  },
  {
    provider: "bing_uet",
    label: "Microsoft / Bing Ads UET",
    group: "Social Ads",
    mode: "pixel_id",
    placeholder: "12345678",
    help: "Microsoft Advertising → Tools → UET Tags → Tag ID.",
    docsUrl: "https://ads.microsoft.com/",
  },
  {
    provider: "google_site_verification",
    label: "Google Search Console",
    group: "Search Verification",
    mode: "verification_code",
    placeholder: "paste content= value only",
    help: "Search Console → Add Property → HTML tag → copy only the content string.",
    docsUrl: "https://search.google.com/search-console",
  },
  {
    provider: "bing_site_verification",
    label: "Bing Webmaster Tools",
    group: "Search Verification",
    mode: "verification_code",
    placeholder: "paste msvalidate.01 content",
    help: "Bing Webmaster → Add Site → HTML Meta Tag → copy only the content value.",
    docsUrl: "https://www.bing.com/webmasters/",
  },
  {
    provider: "facebook_domain_verification",
    label: "Facebook Domain Verification",
    group: "Search Verification",
    mode: "verification_code",
    placeholder: "paste facebook-domain-verification content",
    help: "Meta Business Settings → Brand Safety → Domains → Meta-tag Verification.",
    docsUrl: "https://business.facebook.com/settings/owned-domains",
  },
  {
    provider: "pinterest_site_verification",
    label: "Pinterest Domain Verify",
    group: "Search Verification",
    mode: "verification_code",
    placeholder: "paste p:domain_verify content",
    help: "Pinterest Settings → Claimed accounts → HTML tag.",
    docsUrl: "https://www.pinterest.com/settings/claim",
  },
  {
    provider: "yandex_verification",
    label: "Yandex Webmaster",
    group: "Search Verification",
    mode: "verification_code",
    placeholder: "paste yandex-verification content",
    help: "Yandex Webmaster → Site rights → Meta tag → copy content value.",
    docsUrl: "https://webmaster.yandex.com/",
  },
  {
    provider: "microsoft_clarity",
    label: "Microsoft Clarity (Heatmaps)",
    group: "Analytics & Heatmaps",
    mode: "pixel_id",
    placeholder: "abc123defg",
    help: "Clarity → Settings → Overview → Project ID (free session replays & heatmaps).",
    docsUrl: "https://clarity.microsoft.com/",
  },
  {
    provider: "hotjar",
    label: "Hotjar Site ID",
    group: "Analytics & Heatmaps",
    mode: "pixel_id",
    placeholder: "1234567",
    help: "Hotjar → Sites & Organizations → copy your numeric Site ID.",
    docsUrl: "https://www.hotjar.com/",
  },
];
