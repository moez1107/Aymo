-- =============================================================================
-- AYMO DIGITAL — NEW STANDALONE SERVICES (A TO Z)
-- File: supabase/services-shopify-wordpress-ecommerce-crm.sql
-- =============================================================================
-- Adds / updates 4 completely separate, full A-to-Z services in public.services:
--   1. shopify-development    (Shopify Development)
--   2. wordpress-development  (WordPress Development)
--   3. ecommerce-development  (E-Commerce Development — custom stores)
--   4. crm-erp                (CRM & ERP Systems — custom business software)
--
-- Safe & idempotent: uses ON CONFLICT (slug) DO UPDATE so you can re-run any time.
-- PG15 / PG16 compatible. Run inside Supabase Dashboard -> SQL Editor -> New query.
-- =============================================================================

INSERT INTO public.services (
  id,
  title,
  slug,
  description,
  long_description,
  icon,
  tags,
  gradient,
  featured,
  published,
  sort_order,
  hero_image,
  banner_image,
  features,
  process,
  pricing_tiers,
  faq,
  meta_title,
  meta_description,
  meta_keywords,
  og_title,
  og_description,
  og_image
) VALUES
  -- 1. SHOPIFY DEVELOPMENT (standalone A to Z)
  (
    '50000000-0000-4000-8000-000000000014',
    'Shopify Development',
    'shopify-development',
    'End-to-end Shopify & Shopify Plus store setup, custom Liquid theme engineering, payment & COD checkout setup, app integrations, speed optimization, and ad tracking designed to maximize sales.',
    E'Launch a High-Converting Shopify Store Built to Scale Orders.\n\nEnd-to-end Shopify & Shopify Plus store setup, custom Liquid theme engineering, payment & COD checkout setup, app integrations, speed optimization, and ad tracking designed to maximize sales.\n\nIdeal for: D2C fashion, beauty, skincare, electronics, and retail brands launching or upgrading a Shopify store for fast mobile sales locally or internationally.\n\nTypical delivery: 2–4 weeks depending on catalog size. Includes custom Shopify 2.0 theme setup, Liquid section customization, slide-out cart drawer & upsells, payment gateways & Cash on Delivery (COD), courier integration, Meta Pixel/CAPI + GA4 + TikTok tracking, speed optimization, staff training videos, and 30-day post-launch support.',
    'ShoppingBag',
    ARRAY[
      'Custom Shopify 2.0 theme setup & Liquid section customization',
      'Mobile-first product, collection, cart drawer & checkout design',
      'Payment gateway, Cash on Delivery (COD), shipping & tax configuration',
      'App integrations (reviews, WhatsApp, email, courier, upsells) & speed tuning',
      'Product catalog import, variants, sizing charts & SEO metadata',
      'GA4, Meta Pixel/CAPI & TikTok Pixel conversion tracking setup',
      'QA testing across mobile/desktop plus 30-day post-launch support'
    ],
    'light',
    true,
    true,
    14,
    '/portfolio/web/8.webp',
    '/portfolio/web/8.webp',
    ARRAY[
      'Custom-branded Shopify storefront engineered for fast mobile conversion',
      'Clean product pages with swatches, size guides, bundles, and trust badges',
      'Seamless payment gateways (Stripe, PayPal, local cards) plus Cash on Delivery (COD)',
      'Meta Pixel, Conversions API (CAPI), TikTok Pixel, and GA4 ready from day one',
      'Zero bloated apps slowing down checkout or eroding your profit margins',
      'Full store ownership with recorded video training for easy daily management'
    ],
    '[
      {"step":"01","title":"Store Strategy & Brand Mapping","description":"We audit your catalog, target market, payment/COD requirements, and brand identity to plan collections, upsells, and page structure."},
      {"step":"02","title":"Theme & Conversion UX Build","description":"We design and customize Shopify Online Store 2.0 sections with clean typography, swatches, sticky add-to-cart, and slide-out cart upsells."},
      {"step":"03","title":"Payments, Apps & Tracking","description":"We configure payment gateways, courier workflows, automated email/WhatsApp hooks, and verified Meta/GA4/TikTok conversion tracking."},
      {"step":"04","title":"QA, Launch & Handover","description":"End-to-end test orders, mobile Core Web Vitals checks, DNS cutover, staff training videos, and 30 days of launch support."}
    ]'::jsonb,
    '[
      {"name":"Shopify Store Launch","price":"Custom Quote","description":"Clean, branded Shopify store with essential pages, checkout, and up to 50 products.","features":["Online Store 2.0 theme setup & branding","Up to 50 products & collections uploaded","Payment gateway & COD shipping setup","Mobile responsive QA & basic SEO","Meta Pixel & GA4 integration"]},
      {"name":"Growth Shopify Store","price":"Custom Quote","description":"Custom Liquid sections, cart upsells, email/WhatsApp hooks, and speed optimization.","features":["Everything in Shopify Store Launch","Custom Liquid sections & mega-menu","Slide-out cart drawer & bundle upsells","Klaviyo / WhatsApp abandoned cart hooks","Speed optimization & full tracking setup"]},
      {"name":"Shopify Migration & Scale","price":"Custom Quote","description":"Full migration from WooCommerce/custom stores with multi-currency and custom apps.","features":["Zero-data-loss product & order migration","301 SEO redirects to protect rankings","Multi-currency / Shopify Markets setup","Custom ERP/courier/warehouse integrations","Priority post-launch optimization SLA"]}
    ]'::jsonb,
    '[
      {"question":"Can you migrate my existing WooCommerce or custom store to Shopify?","answer":"Yes. We migrate products, variants, customers, and historical orders cleanly while setting up 301 redirects so your Google search rankings stay protected."},
      {"question":"Do you configure Cash on Delivery (COD) and international payments?","answer":"Yes. We configure local COD confirmation flows, courier integrations, and online card gateways such as Stripe, PayPal, and regional processors depending on your country."},
      {"question":"Will I be able to edit products, banners, and prices myself?","answer":"Yes. Using Shopify Online Store 2.0 flexible sections, you can update banners, products, collections, and promotions easily without touching code. We also provide walkthrough training."},
      {"question":"Do you also set up Meta Pixel, CAPI, and speed optimization?","answer":"Yes. Every store includes clean pixel/event tracking (ViewContent, AddToCart, InitiateCheckout, Purchase) and image/app speed optimization for fast mobile ad landing pages."}
    ]'::jsonb,
    'Shopify Development Services | Custom Stores & Migrations | AYMO DIGITAL',
    'Complete Shopify & Shopify Plus development: custom Liquid themes, COD & card checkout, speed optimization, Meta CAPI/GA4 tracking, and seamless store migrations.',
    'shopify development, shopify store setup, custom shopify theme, liquid developer, shopify migration, shopify pakistan, shopify uk, shopify plus',
    'Shopify Development — High-Converting Custom Stores | AYMO DIGITAL',
    'Launch or scale a fast, conversion-focused Shopify store with custom Liquid design, COD/payment setup, tracking, and courier integrations.',
    '/portfolio/web/8.webp'
  ),

  -- 2. WORDPRESS DEVELOPMENT (standalone A to Z)
  (
    '50000000-0000-4000-8000-000000000015',
    'WordPress Development',
    'wordpress-development',
    'Complete WordPress & WooCommerce development — custom themes, Elementor/Gutenberg architecture, speed optimization, security hardening, technical SEO, and easy editing without agency lock-in.',
    E'Build a Fast, Secure WordPress Website You Can Manage Effortlessly.\n\nComplete WordPress & WooCommerce development — custom themes, Elementor/Gutenberg architecture, speed optimization, security hardening, technical SEO, and easy editing without agency lock-in.\n\nIdeal for: Service businesses, corporate firms, clinics, agencies, content publishers, and WooCommerce sellers wanting full ownership and simple content editing on WordPress.\n\nTypical delivery: 2–5 weeks depending on page count. Includes lightweight Gutenberg or Elementor Pro templates, mobile-first pages, lead forms & WhatsApp chat, Rank Math / Yoast SEO & schema, Core Web Vitals caching & WebP tuning, SSL/firewall security hardening, automated backups, optional WooCommerce checkout, and video handover training.',
    'Globe',
    ARRAY[
      'Custom WordPress design using lightweight Gutenberg or Elementor Pro',
      'Mobile-first responsive pages (Home, About, Services, Work, Blog, Contact)',
      'Lead capture forms, WhatsApp click-to-chat & CRM/email notifications',
      'Technical SEO setup (Rank Math / Yoast, sitemap, schema, OpenGraph)',
      'Core Web Vitals speed tuning, caching, WebP images & CDN readiness',
      'Security hardening, spam protection & automated scheduled backups',
      'Optional WooCommerce store setup, payment gateways & staff video training'
    ],
    'light',
    true,
    true,
    15,
    '/portfolio/web/9.webp',
    '/portfolio/web/9.webp',
    ARRAY[
      'Clean, lightweight WordPress build that loads fast on both mobile and desktop',
      'Easy drag-and-drop editing so your team can update pages, blogs, and images anytime',
      'Built-in technical SEO structure using Rank Math / Yoast and schema markup',
      'Security hardening, SSL, firewall rules, and automated backup setup',
      'WooCommerce support for online bookings, digital products, and physical stores',
      'Zero bloated plugins — maintainable codebase with full admin ownership'
    ],
    '[
      {"step":"01","title":"Sitemap & Content Structure","description":"We define your key pages, conversion goals, blog categories, and user journey so every page guides visitors toward an inquiry or purchase."},
      {"step":"02","title":"Design & Clean WordPress Build","description":"We build reusable, lightweight templates with clean styling and zero unnecessary plugin bloat so your site stays fast and easy to manage."},
      {"step":"03","title":"SEO, Speed & Security Hardening","description":"We configure caching, WebP compression, technical SEO schema, SSL, firewall protection, and automated backups before go-live."},
      {"step":"04","title":"Launch, Training & Care","description":"Live cross-device testing, smooth domain migration, recorded admin walkthroughs, and 30-day post-launch support."}
    ]'::jsonb,
    '[
      {"name":"Business WordPress Site","price":"Custom Quote","description":"Fast 5–7 page corporate or service website with lead forms, SEO basics, and WhatsApp chat.","features":["5–7 custom responsive pages","Lead forms & WhatsApp integration","Basic SEO, sitemap & analytics setup","Speed optimization & security hardening","Easy visual editing & training"]},
      {"name":"WordPress + Blog & CMS","price":"Custom Quote","description":"Full marketing website with custom post types, ACF fields, landing pages, and conversion tracking.","features":["Everything in Business WordPress Site","Custom blog & case study templates","ACF structured editable sections","Schema markup & Core Web Vitals tuning","Automated cloud backup schedule"]},
      {"name":"WooCommerce / Custom Theme","price":"Custom Quote","description":"Complete WordPress e-commerce or custom PHP theme engineered for high traffic and scale.","features":["Full WooCommerce storefront & checkout","Payment gateways, COD & shipping rules","Custom theme/plugin engineering","Staging environment & security firewall","30-day priority support & maintenance"]}
    ]'::jsonb,
    '[
      {"question":"Will my WordPress site be fast and not break after updates?","answer":"Yes. We avoid bloated nulled themes and excessive plugins. We use clean, reputable components, caching, WebP media, and proper staging/backup workflows so updates stay safe."},
      {"question":"Can you redesign or speed up my existing WordPress site?","answer":"Yes. We audit slow plugins, database bloat, malware risks, and mobile layouts — then either optimize your current build or rebuild it cleanly with zero SEO loss."},
      {"question":"Is WooCommerce included under WordPress development?","answer":"Yes. We build complete WooCommerce stores with product variations, coupons, COD/online payments, invoice PDFs, and courier integrations."},
      {"question":"Do I get full admin and hosting ownership?","answer":"100%. All domains, hosting, licenses, and WordPress administrator credentials stay strictly under your ownership from launch."}
    ]'::jsonb,
    'WordPress Development Services | Custom Themes & WooCommerce | AYMO DIGITAL',
    'Fast, secure WordPress & WooCommerce development with clean Elementor/Gutenberg architecture, technical SEO, Core Web Vitals optimization, and automated backups.',
    'wordpress development, woocommerce developer, custom wordpress theme, elementor pro, wordpress speed optimization, wordpress security, wordpress pakistan',
    'WordPress Development — Fast, Secure & Easy to Manage | AYMO DIGITAL',
    'Custom WordPress websites and WooCommerce stores built for speed, security, SEO, and effortless content management.',
    '/portfolio/web/9.webp'
  ),

  -- 3. E-COMMERCE DEVELOPMENT (standalone custom storefronts)
  (
    '50000000-0000-4000-8000-000000000011',
    'E-Commerce Development',
    'ecommerce-development',
    'High-converting custom retail, fashion, skincare, and B2B online stores with variant management, Cash on Delivery (COD) and online payments, courier sync, inventory tracking, and clean admin control.',
    E'Build an Online Store Engineered for Fast Mobile Checkout & Repeat Orders.\n\nHigh-converting custom retail, fashion, skincare, and B2B online stores with variant management, Cash on Delivery (COD) and online payments, courier sync, inventory tracking, and clean admin control.\n\nIdeal for: Retail brands, D2C clothing and skincare labels, wholesalers, and growing stores wanting a bespoke React/Next.js or headless e-commerce platform beyond template limits.\n\nTypical delivery: 4–8 weeks depending on catalog and integrations. Includes custom storefront UI, variants & inventory tracking, COD & online payment gateways, order management admin panel, Meta Pixel/CAPI + GA4 tracking, WhatsApp/email order alerts, SEO redirects, and 30-day launch support.',
    'Store',
    ARRAY[
      'Custom storefront UI designed around your brand and product photography',
      'Catalog architecture with variants, stock sync, coupons & collections',
      'Cash on Delivery (COD) and online payment gateway integration',
      'Dedicated admin panel for orders, customers, inventory & shipping',
      'Meta Pixel, Conversions API (CAPI) & GA4 purchase event tracking',
      'Automated WhatsApp & email order confirmations and recovery flows',
      'Mobile speed optimization, SEO schema & 30-day post-launch support'
    ],
    'light',
    true,
    true,
    11,
    '/portfolio/web/2.webp',
    '/portfolio/web/2.webp',
    ARRAY[
      'Fast mobile-first storefronts built for shoppers arriving from ads and search',
      'Dynamic product variants, size guides, collections, and stock availability',
      'Frictionless Cash on Delivery (COD) and online payment gateway checkouts',
      'Order management admin panel with status tracking and courier integration',
      'Meta Pixel, Conversions API (CAPI), and Google Analytics 4 ready from launch',
      'Automated WhatsApp and email order confirmation & recovery flows'
    ],
    '[
      {"step":"01","title":"Store Architecture & Catalog Plan","description":"We map your product categories, variant options, pricing rules, checkout steps, and shipping/COD workflows."},
      {"step":"02","title":"UI/UX & Conversion Design","description":"We craft clean mobile-first product pages, quick cart drawers, trust cues, and frictionless checkout flows."},
      {"step":"03","title":"Full Store Build & Integrations","description":"We engineer your storefront, admin order panel, payment gateways, courier APIs, and verified ad tracking pixels."},
      {"step":"04","title":"Testing, Launch & Growth Handover","description":"Complete test checkout QA across devices, DNS launch, staff training, and post-launch optimization support."}
    ]'::jsonb,
    '[
      {"name":"Custom Store Launch","price":"Custom Quote","description":"Dedicated custom online store with product catalog, COD/card checkout, and order admin panel.","features":["Custom mobile-first storefront UI","Product variants, categories & coupons","COD & online payment gateway setup","Order & inventory admin dashboard","GA4 & Meta Pixel tracking setup"]},
      {"name":"Growth Commerce Platform","price":"Custom Quote","description":"High-speed store with courier APIs, abandoned cart recovery, upsells, and CAPI tracking.","features":["Everything in Custom Store Launch","Courier booking & tracking integration","Bundle upsells & promo engine","WhatsApp / email recovery automations","Meta CAPI server-side conversion tracking"]},
      {"name":"Enterprise / Multi-Vendor","price":"Custom Quote","description":"Multi-currency, wholesale B2B pricing, ERP inventory sync, or multi-vendor marketplace build.","features":["Multi-currency & regional tax rules","B2B / wholesale tiered pricing portals","Real-time ERP & warehouse stock sync","Role-based staff & vendor dashboards","Dedicated engineering support SLA"]}
    ]'::jsonb,
    '[
      {"question":"How is custom E-Commerce Development different from Shopify?","answer":"Shopify is a hosted subscription platform ideal for fast D2C launches. Custom E-Commerce Development gives you complete code ownership, zero monthly platform commission fees, custom checkout logic, and bespoke admin/ERP integrations."},
      {"question":"Do you support both Cash on Delivery (COD) and online cards?","answer":"Yes. We configure COD order verification, courier dispatch status sync, and secure card gateways including Stripe, PayPal, and regional payment processors."},
      {"question":"Can I manage stock, prices, orders, and banners myself?","answer":"Yes. Every custom store includes a clean admin dashboard where your team controls products, variants, coupons, order fulfillment, and customer records."},
      {"question":"Will my store be ready for Meta and Google Ads?","answer":"Yes. We wire ViewContent, AddToCart, InitiateCheckout, and Purchase events cleanly with GA4, Meta Pixel/CAPI, and fast mobile page speeds."}
    ]'::jsonb,
    'Custom E-Commerce Development Services | Fast Online Stores | AYMO DIGITAL',
    'Bespoke high-converting e-commerce platforms with custom admin panels, COD & card checkouts, courier sync, inventory tracking, and Meta CAPI/GA4 tracking.',
    'ecommerce development, custom online store, headless ecommerce, cod checkout, react ecommerce, b2b ecommerce, ecommerce development pakistan',
    'E-Commerce Development — Built for Fast Mobile Checkout | AYMO DIGITAL',
    'Launch a custom online store engineered for mobile speed, smooth COD/card checkout, inventory control, and repeatable sales.',
    '/portfolio/web/2.webp'
  ),

  -- 4. CRM & ERP SYSTEMS (standalone custom business software)
  (
    '50000000-0000-4000-8000-000000000010',
    'CRM & ERP Systems',
    'crm-erp',
    'Bespoke CRM pipelines and ERP modules built around your real business workflows — replacing scattered spreadsheets and costly per-seat SaaS subscriptions with a single source of truth.',
    E'Unify Sales, Inventory, HR, and Operations in One Custom System.\n\nBespoke CRM pipelines and ERP modules built around your real business workflows — replacing scattered spreadsheets and costly per-seat SaaS subscriptions with a single source of truth.\n\nIdeal for: Growing companies, distributors, clinics, agencies, and multi-branch businesses outgrowing spreadsheets or paying too much for rigid off-the-shelf software.\n\nTypical delivery: 6–12 weeks depending on module scope. Includes workflow discovery, database & RBAC permission modeling, lead/deal CRM pipelines, modular ERP (inventory, orders, invoicing, HR, branch control), automated WhatsApp/email alerts, legacy Excel data migration, automated backups, and staff onboarding.',
    'Database',
    ARRAY[
      'Workflow discovery, entity modeling, and role-permission architecture',
      'Custom lead/sales CRM with pipeline stages, reminders, and activity logs',
      'Modular ERP workflows (inventory, orders, invoicing, HR, or branch control)',
      'Multi-role admin dashboards with audit trails and exportable reports',
      'Automated WhatsApp, email, and webhook notifications',
      'Secure database migration from legacy spreadsheets or existing tools',
      'Team onboarding walkthroughs, documentation, and post-launch support'
    ],
    'light',
    true,
    true,
    10,
    '/portfolio/web/3.webp',
    '/portfolio/web/3.webp',
    ARRAY[
      'Track every lead, follow-up, quotation, and deal stage from one dashboard',
      'Connect inventory, billing, procurement, and staff workflows automatically',
      'Eliminate per-user monthly license bloat as your team grows',
      'Enforce role-based permissions so each department sees only what it needs',
      'Generate live profit, receivable, and operational reports on demand',
      'Integrate directly with WhatsApp, email, websites, and payment gateways'
    ],
    '[
      {"step":"01","title":"Operations & Workflow Audit","description":"We map how leads, orders, approvals, stock, and cash actually move through your business today to eliminate bottlenecks."},
      {"step":"02","title":"Data Model & Module Blueprint","description":"We design database tables, user roles, dashboards, and approval rules before development begins so every screen fits your team."},
      {"step":"03","title":"Phased Build & Migration","description":"We ship core CRM or ERP modules in testable milestones and cleanly import your existing contacts, stock, and historical records."},
      {"step":"04","title":"Rollout, Training & Support","description":"Live staff training, permission hardening, automated backups, and hands-on support through your first operational cycle."}
    ]'::jsonb,
    '[
      {"name":"Custom Sales CRM","price":"Custom Quote","description":"Lead capture, follow-up pipelines, quotations, WhatsApp hooks, and sales reporting.","features":["Lead & deal pipeline management","Role-based sales rep & manager views","Automated follow-up reminders & activity history","Website form & WhatsApp lead routing","CSV import/export & reporting dashboard"]},
      {"name":"Multi-Module Business ERP","price":"Custom Quote","description":"Connected inventory, purchasing, invoicing, order tracking, and branch permissions.","features":["Everything in Custom Sales CRM","Inventory, SKU & warehouse tracking","Invoicing, payments & receivable ledger","Department approvals & audit logging","Automated scheduled backups & training"]},
      {"name":"Enterprise Operations Suite","price":"Custom Quote","description":"Full multi-branch ERP with custom integrations, HR/payroll workflows, and SLA support.","features":["Multi-branch / multi-company architecture","Third-party accounting, courier & API sync","Custom executive BI dashboards","Strict RBAC & compliance audit trails","Dedicated engineering support SLA"]}
    ]'::jsonb,
    '[
      {"question":"Should we build a custom CRM/ERP or pay for off-the-shelf SaaS?","answer":"Off-the-shelf tools work well for very simple workflows, but per-user fees add up quickly and rigid templates force your staff to work around the software. A custom CRM/ERP fits your exact process, integrates cleanly with local tools like WhatsApp, and gives you full data ownership."},
      {"question":"Can you migrate our existing Excel or Google Sheets data?","answer":"Yes. We clean, deduplicate, and import your existing customer lists, product catalogs, stock balances, and historical orders so your team starts with live accurate data."},
      {"question":"Can different staff roles have restricted permissions?","answer":"Yes. We implement database-level Role-Based Access Control (RBAC) so sales reps, managers, accountants, and branch staff only access the modules and records assigned to them."},
      {"question":"Can we start with just a CRM and add ERP modules later?","answer":"Absolutely. We architect systems modularly so you can launch lead management first and add inventory, invoicing, HR, or multi-branch reporting as your operations expand."}
    ]'::jsonb,
    'Custom CRM & ERP Development Services | Business Software | AYMO DIGITAL',
    'Bespoke CRM pipelines and modular ERP software for sales, inventory, invoicing, HR, and multi-branch operations with full data ownership and RBAC security.',
    'crm development, erp development, custom crm, custom erp software, inventory management system, business automation software, crm erp pakistan',
    'CRM & ERP Systems — Custom Business Operations Software | AYMO DIGITAL',
    'Replace messy spreadsheets and per-seat SaaS fees with a custom CRM & ERP built around your exact sales, inventory, invoicing, and team workflows.',
    '/portfolio/web/3.webp'
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  long_description = EXCLUDED.long_description,
  icon = EXCLUDED.icon,
  tags = EXCLUDED.tags,
  gradient = EXCLUDED.gradient,
  featured = EXCLUDED.featured,
  published = EXCLUDED.published,
  sort_order = EXCLUDED.sort_order,
  hero_image = EXCLUDED.hero_image,
  banner_image = EXCLUDED.banner_image,
  features = EXCLUDED.features,
  process = EXCLUDED.process,
  pricing_tiers = EXCLUDED.pricing_tiers,
  faq = EXCLUDED.faq,
  meta_title = EXCLUDED.meta_title,
  meta_description = EXCLUDED.meta_description,
  meta_keywords = EXCLUDED.meta_keywords,
  og_title = EXCLUDED.og_title,
  og_description = EXCLUDED.og_description,
  og_image = EXCLUDED.og_image,
  updated_at = now();

-- Ensure PostgREST reloads schema cache immediately
NOTIFY pgrst, 'reload schema';

-- Verification summary (should return 4 rows with all counts populated)
SELECT
  slug,
  title,
  published,
  sort_order,
  array_length(tags, 1) AS deliverable_count,
  array_length(features, 1) AS feature_count,
  jsonb_array_length(process) AS process_steps,
  jsonb_array_length(pricing_tiers) AS pricing_tier_count,
  jsonb_array_length(faq) AS faq_count
FROM public.services
WHERE slug IN ('shopify-development', 'wordpress-development', 'ecommerce-development', 'crm-erp')
ORDER BY sort_order;
