-- =============================================================================
-- AYMO DIGITAL — Full Services Sync (ALL 13 Services, ALL 23 Fields Filled)
-- Safe to run multiple times in Supabase SQL Editor.
-- Clears old public.services rows and inserts all 13 services with complete:
--   Basic info, Hero & Banner images, Long description, Features,
--   Process steps, Pricing tiers, FAQs, and SEO/OpenGraph metadata.
-- No other tables reference public.services.
-- =============================================================================

BEGIN;

DELETE FROM public.services;

INSERT INTO public.services (
  id, title, slug, description, long_description, icon, tags, gradient,
  featured, published, sort_order, hero_image, banner_image, features,
  process, pricing_tiers, faq,
  meta_title, meta_description, meta_keywords, og_title, og_description, og_image
) VALUES
  (
    '50000000-0000-4000-8000-000000000001',
    'Web Development & Custom Panels',
    'web-development',
    'A fast, modern website engineered to build trust, showcase your products and services, generate qualified enquiries, and turn casual visitors into paying customers.',
    'Get a Website That Turns Visitors Into Customers.

A fast, modern website engineered to build trust, showcase your products and services, generate qualified enquiries, and turn casual visitors into paying customers.

Ideal for: Established businesses, professional service firms, e-commerce brands, and growing enterprises wanting an online presence that actively wins contracts and sales.

Typical delivery: 4–8 weeks depending on scope. Key deliverables include: Custom Next.js & React architecture built for sub-1.5 second loading speed; Clean visual design system matched to your brand identity; Multi-step lead qualification and inquiry capture flows; Intuitive headless CMS (Sanity / Contentful) for effortless content updates; Mobile-first responsive layout tested across 360px to 4K displays; Built-in technical SEO, OpenGraph metadata, and schema markup; Google Analytics 4, Meta Pixel, and conversion tracking configured; Full source code ownership, documentation, and 30-day post-launch support.

Core technologies & tools: Next.js, React 19, TypeScript, Tailwind CSS, Sanity CMS, Vercel, PostgreSQL, Stripe.',
    'Code2',
    ARRAY['React', 'Next.js', 'TypeScript', 'Admin Panels', 'PostgreSQL'],
    'dark',
    true,
    true,
    1,
    '/portfolio/web/1.webp',
    '/portfolio/web/8.webp',
    ARRAY['Build immediate trust and credibility with international and local buyers', 'Showcase your services, products, and case studies with clarity', 'Capture high-intent business enquiries through smart qualifying forms', 'Sell products and accept payments online with frictionless checkout', 'Easily update copy, images, and content without touching code', 'Track every customer action so you know exactly which channels drive revenue'],
    $j1p$[{"step":"01","title":"Understand Your Business","description":"We examine your target buyers, your commercial offer, and your sales journey before writing any code or designing screens."},{"step":"02","title":"Customer Journey & Wireframing","description":"We map the path a visitor takes from first landing to becoming an enquiry, validating layout, mobile view, and conversion touchpoints."},{"step":"03","title":"Design & Development","description":"Pixel-perfect build with high-speed performance, clean typography, secure integrations, and real-time CMS sync."},{"step":"04","title":"Launch & Team Training","description":"Staged deployment, DNS cutover, cross-device testing, and a live training walkthrough so your team can easily update content."}]$j1p$::jsonb,
    $j1t$[{"name":"Starter Business Platform","price":"£2,500","period":"one-time","description":"Ideal for established service businesses requiring an authoritative, high-conversion web presence.","features":["5 bespoke core pages built for conversion","Headless CMS integration for effortless edits","Multi-step lead qualification form","Sub-2-second Core Web Vitals guarantee","Google Analytics 4 & conversion setup","Full mobile & desktop responsive testing","30 days post-launch warranty & support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Growth Commercial System","price":"£6,500","period":"one-time","description":"For expanding brands needing custom product showcases, booking engines, or e-commerce workflows.","features":["Complete design system & component library","E-commerce or booking flow integration","Advanced multi-step lead filtering with CRM sync","Payment gateway setup (Stripe / Local gateways)","Interactive product / service configurators","Performance SLA (sub-1.5s LCP)","90 days post-launch optimization & support"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Custom Platform","price":"£15,000+","period":"one-time","description":"High-traffic portals, multi-region operations, and bespoke customer web platforms.","features":["Everything in Growth tier","Custom API architectures & database integration","Role-based access & client portal capabilities","Multi-region localization & currency support","Dedicated technical lead & account manager","Strict uptime & performance SLA","6 months dedicated SLA support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j1t$::jsonb,
    $j1f$[{"question":"Why do you build custom websites instead of using WordPress templates?","answer":"WordPress templates come bloated with unnecessary plugins, slow loading speeds, and frequent security vulnerabilities that turn high-paying customers away. Custom Next.js architectures load in under 1.5 seconds, rank higher on Google, and provide a secure, tailored experience built specifically to win business."},{"question":"Can our team update images and text without writing code?","answer":"Yes. Every platform we build includes an intuitive headless content management system. Your team can publish blog posts, add team members, update pricing, or edit testimonials with ease, without touching any code."},{"question":"Who owns the website and source code when completed?","answer":"You own 100% of the intellectual property, design assets, and source code. There are no ongoing proprietary licensing fees or vendor lock-in."},{"question":"Do you integrate with our existing CRM and marketing tools?","answer":"Yes. We connect your contact and booking forms directly to HubSpot, Salesforce, Zoho, WhatsApp, or your internal database so incoming leads are never lost."}]$j1f$::jsonb,
    'Web Development & Custom Panels | AYMO',
    'A fast, modern website engineered to build trust, showcase your products and services, generate qualified enquiries, and turn casual visitors into paying.',
    'web development, custom admin panels, next.js, react, business portals, web app development',
    'Web Development & Custom Panels — AYMO DIGITAL',
    'Get a Website That Turns Visitors Into Customers. A fast, modern website engineered to build trust, showcase your products and services, generate qualified.',
    '/portfolio/web/1.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    'Mobile App Development',
    'app-development',
    'Native-feel iOS and Android applications built to improve customer loyalty, streamline repeat ordering and booking, and give your business a permanent place on your customer''s phone.',
    'Give Your Customers a Better Way to Connect With Your Business.

Native-feel iOS and Android applications built to improve customer loyalty, streamline repeat ordering and booking, and give your business a permanent place on your customer''s phone.

Ideal for: E-commerce brands, real estate companies, healthcare clinics, logistics providers, and on-demand service businesses looking to increase customer retention and lifetime value.

Typical delivery: 8–16 weeks depending on complexity. Key deliverables include: High-performance cross-platform app for iOS and Android; Native gesture control, smooth animations, and ergonomic UI; Push notification architecture with automated customer triggers; Offline-first local caching and automatic data synchronization; Apple Pay, Google Pay, and Stripe payment integration; Web-based admin portal to manage users, orders, and content; Full App Store and Google Play compliance review and submission; Documented source code and 90-day post-launch support.

Core technologies & tools: Flutter, React Native, Dart, TypeScript, Firebase, Supabase, Stripe, FCM.',
    'Smartphone',
    ARRAY['iOS & Android', 'React Native', 'Push Alerts', 'API Backends'],
    'light',
    true,
    true,
    2,
    '/portfolio/web/5.webp',
    '/portfolio/web/9.webp',
    ARRAY['Keep your business one tap away on your customer''s home screen', 'Send targeted push notifications that drive repeat purchases and engagement', 'Enable instant mobile booking, order tracking, and account management', 'Work seamlessly offline with automatic background synchronization', 'Process payments securely via Apple Pay, Google Pay, and credit cards', 'Reduce customer support load with in-app self-service tools'],
    $j2p$[{"step":"01","title":"User Journey & Architecture","description":"We define the key mobile user journeys, screen flows, and offline sync requirements before touching the visual design."},{"step":"02","title":"Interactive Prototype","description":"Figma prototypes with platform-native gestures for iOS and Android, allowing you to test the complete user experience on a physical phone."},{"step":"03","title":"Agile Development","description":"Two-week sprint delivery with testable builds on TestFlight and Google Play Internal testing at every milestone."},{"step":"04","title":"Store Submission & Launch","description":"Full submission handling, privacy compliance approval, live store rollout, and operational monitoring."}]$j2p$::jsonb,
    $j2t$[{"name":"MVP Mobile Application","price":"£8,000","period":"one-time","description":"Fast-to-market single platform or streamlined cross-platform MVP for validating your business concept.","features":["Core user flow (up to 8 tailored screens)","User authentication & profile management","Push notification setup","Cloud database integration (Supabase/Firebase)","App Store or Google Play Store submission","30 days post-launch support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Growth Commercial App","price":"£18,000","period":"one-time","description":"Full dual-platform iOS & Android app with payment processing, admin dashboard, and offline support.","features":["Full iOS & Android native builds","In-app payments & subscriptions (Apple Pay / Google Pay / Stripe)","Offline-first data sync architecture","Web admin portal for content & order management","Advanced segment-based push notification sequences","Both Apple App Store and Google Play submissions handled","90 days post-launch support & performance monitoring"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Ecosystem","price":"£35,000+","period":"one-time","description":"High-concurrency mobile platforms with custom backend, real-time sync, and enterprise integrations.","features":["Everything in Growth tier","Custom Node.js / PostgreSQL backend architecture","Real-time bidirectional data synchronization","Role-based access control & multi-tenant security","Custom CRM, ERP, and inventory API synchronization","Dedicated mobile architect & automated test suite","6 months dedicated SLA support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j2t$::jsonb,
    $j2f$[{"question":"Should we build with Flutter or React Native?","answer":"Flutter provides near-native performance, pixel-perfect rendering across both iOS and Android, and faster compilation. We recommend Flutter for most new consumer and business apps. If your existing team already works with React and TypeScript, React Native is also an excellent option."},{"question":"How do you guarantee our app won't be rejected by Apple or Google?","answer":"We follow Apple's Human Interface Guidelines and Google's Material Design strictly. Our launch checklist covers all privacy nutrition labels, data collection disclaimers, account deletion requirements, and payment compliance, ensuring smooth store approval."},{"question":"Can users use the app without an active internet connection?","answer":"Yes. Our Growth and Enterprise applications include offline-first local storage. Users can browse content, draft forms, and view orders offline; all actions automatically sync when connection is restored."},{"question":"Do you also provide the backend server and database?","answer":"Yes. We design and deploy the secure cloud backend, authentication system, database, and admin management console so your entire mobile system functions seamlessly."}]$j2f$::jsonb,
    'Mobile App Development (iOS & Android) | AYMO',
    'Native-feel iOS and Android applications built to improve customer loyalty, streamline repeat ordering and booking, and give your business a permanent place.',
    'mobile app development, ios app, android app, react native, flutter, cross-platform apps',
    'Mobile App Development — AYMO DIGITAL',
    'Give Your Customers a Better Way to Connect With Your Business. Native-feel iOS and Android applications built to improve customer loyalty, streamline.',
    '/portfolio/web/5.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    'Custom Software & Internal Portals',
    'software-development',
    'Bespoke CRMs, ERP modules, client portals, and inventory systems that eliminate repetitive manual spreadsheets, connect your tools, and give your leadership total operational clarity.',
    'Make Your Business Easier to Manage.

Bespoke CRMs, ERP modules, client portals, and inventory systems that eliminate repetitive manual spreadsheets, connect your tools, and give your leadership total operational clarity.

Ideal for: Growing companies, property developers, distribution businesses, professional service providers, and multi-location operations experiencing friction from manual data entry.

Typical delivery: 6–12 weeks depending on scope. Key deliverables include: Custom web-based CRM, ERP, or client onboarding portal; Automated WhatsApp, SMS, and email notification workflows; Role-based access control with granular permissions and activity audit logs; Real-time operational dashboard with exportable reports; Integrations with QuickBooks, Xero, Stripe, WhatsApp Business API, and Google Workspace; Encrypted cloud database architecture with automated daily backups; Staff onboarding training sessions and video documentation; Full source code ownership with zero recurring vendor licenses.

Core technologies & tools: Node.js, PostgreSQL, React, TypeScript, Drizzle ORM, Redis, AWS, Docker.',
    'Layers',
    ARRAY['Custom Software', 'Client Portals', 'Workflow Tools', 'API Integrations'],
    'dark',
    true,
    true,
    3,
    '/portfolio/web/6.webp',
    '/portfolio/web/3.webp',
    ARRAY['Manage leads, customers, sales, and operations in one unified screen', 'Cut hours of manual data entry and spreadsheet reconciliation every week', 'Automate lead assignment so enquiries reach the right sales rep in seconds', 'Give clients a secure portal to sign contracts, view project status, and pay invoices', 'Gain real-time visibility into inventory, operational bottlenecks, and cash flow', 'Eliminate expensive per-user monthly SaaS subscription fees as your team expands'],
    $j3p$[{"step":"01","title":"Workflow Mapping","description":"We sit down with your operations team to map every step of your current manual workflow, identifying time drains and data bottlenecks."},{"step":"02","title":"Architecture & Data Modeling","description":"We design the database schemas, access roles, and user interface prototypes, ensuring the system reflects your exact operational reality."},{"step":"03","title":"Phased Sprint Delivery","description":"We build in 2-week agile sprints. You and your team test functional modules in a private staging environment every two weeks."},{"step":"04","title":"Migration, Training & Cutover","description":"We migrate your existing spreadsheet data, train your team, conduct parallel run testing, and support smooth operational cutover."}]$j3p$::jsonb,
    $j3t$[{"name":"Workflow Automation Module","price":"£5,000","period":"one-time","description":"Automate a single high-friction manual process (e.g. client onboarding, lead intake, or quote generation).","features":["Targeted workflow automation interface","Role-based data entry with validation","Automated email and webhook notifications","PostgreSQL database setup and data import","Full source code handover","30 days post-launch support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Full Business CRM / Portal","price":"£12,000","period":"one-time","description":"Complete custom CRM or internal operations portal tailored to your company's exact sales and operational workflows.","features":["Comprehensive CRM / ERP interface","Automated WhatsApp Business & email lead routing","Secure client document upload & approval workflows","Executive analytics dashboard with CSV / PDF export","Integrations with your accounting and communication tools","Role-based access with detailed audit logging","90 days post-launch support & team training"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Operations Suite","price":"£25,000+","period":"one-time","description":"Multi-department operational software replacing multiple legacy subscriptions across sales, inventory, and finance.","features":["Everything in Growth tier","Multi-location inventory and order tracking","Custom API connectors for legacy enterprise databases","Complex compliance reporting & automated audit trails","Dedicated backend engineer during rollout","Comprehensive staff training curriculum","6 months dedicated SLA support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j3t$::jsonb,
    $j3f$[{"question":"Can you build on top of our existing CRM like HubSpot or Salesforce?","answer":"Yes. We frequently build custom front-end portals, specialized quotation calculators, or client onboarding interfaces that connect seamlessly with your existing CRM via API. You keep your historical data while gaining custom capabilities."},{"question":"Are there any recurring user seat fees with custom software?","answer":"No. You own the code outright. Whether you have 5 employees or 500, you never pay per-seat licensing fees to us. You only pay for your own cloud hosting (typically £30–£150/month on AWS or DigitalOcean)."},{"question":"How do you protect sensitive company and customer data?","answer":"Security is engineered into every layer: encrypted connections (TLS/HTTPS), role-based permissions preventing unauthorized access, database field encryption for sensitive records, and daily automated encrypted off-site backups."},{"question":"Can it integrate directly with WhatsApp for lead alerts?","answer":"Yes. We connect the official WhatsApp Business Cloud API directly into your custom software. When a new prospect submits an inquiry, your sales manager receives an instant notification with one-tap reply links."}]$j3f$::jsonb,
    'Custom Software & Internal Portals | AYMO',
    'Bespoke CRMs, ERP modules, client portals, and inventory systems that eliminate repetitive manual spreadsheets, connect your tools, and give your leadership.',
    'custom software development, internal portals, business software, saas development, automation tools',
    'Custom Software & Internal Portals — AYMO DIGITAL',
    'Make Your Business Easier to Manage. Bespoke CRMs, ERP modules, client portals, and inventory systems that eliminate repetitive manual spreadsheets, connect.',
    '/portfolio/web/6.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    'CRM & ERP Systems',
    'crm-erp',
    'Bespoke CRM pipelines and ERP modules built around your real business workflows — replacing scattered spreadsheets and costly per-seat SaaS subscriptions with a single source of truth.',
    'Unify Sales, Inventory, HR, and Operations in One Custom System.

Bespoke CRM pipelines and ERP modules built around your real business workflows — replacing scattered spreadsheets and costly per-seat SaaS subscriptions with a single source of truth.

Ideal for: Growing companies, distributors, clinics, agencies, and multi-branch businesses outgrowing spreadsheets or paying too much for rigid off-the-shelf software.

Typical delivery: 6–12 weeks depending on module scope. Key deliverables include: Workflow discovery, entity modeling, and role-permission architecture; Custom lead/sales CRM with pipeline stages, reminders, and activity logs; Modular ERP workflows (inventory, orders, invoicing, HR, or branch control); Multi-role admin dashboards with audit trails and exportable reports; Automated WhatsApp, email, and webhook notifications; Secure database migration from legacy spreadsheets or existing tools; Team onboarding walkthroughs, documentation, and post-launch support.

Core technologies & tools: React, TypeScript, PostgreSQL, Supabase, Node.js, REST / GraphQL APIs, WhatsApp Cloud API, Row-Level Security.',
    'Database',
    ARRAY['Sales CRM', 'Inventory ERP', 'Invoicing', 'Multi-Branch'],
    'teal',
    true,
    true,
    4,
    '/portfolio/web/3.webp',
    '/portfolio/web/6.webp',
    ARRAY['Track every lead, follow-up, quotation, and deal stage from one dashboard', 'Connect inventory, billing, procurement, and staff workflows automatically', 'Eliminate per-user monthly license bloat as your team grows', 'Enforce role-based permissions so each department sees only what it needs', 'Generate live profit, receivable, and operational reports on demand', 'Integrate directly with WhatsApp, email, websites, and payment gateways'],
    $j4p$[{"step":"01","title":"Operations & Workflow Audit","description":"We map how leads, orders, approvals, stock, and cash actually move through your business today to eliminate bottlenecks."},{"step":"02","title":"Data Model & Module Blueprint","description":"We design database tables, user roles, dashboards, and approval rules before development begins so every screen fits your team."},{"step":"03","title":"Phased Build & Migration","description":"We ship core CRM or ERP modules in testable milestones and cleanly import your existing contacts, stock, and historical records."},{"step":"04","title":"Rollout, Training & Support","description":"Live staff training, permission hardening, automated backups, and hands-on support through your first operational cycle."}]$j4p$::jsonb,
    $j4t$[{"name":"Custom Sales CRM","price":"Custom Quote","period":"project scope","description":"Lead capture, follow-up pipelines, quotations, WhatsApp hooks, and sales reporting.","features":["Lead & deal pipeline management","Role-based sales rep & manager views","Automated follow-up reminders & activity history","Website form & WhatsApp lead routing","CSV import/export & reporting dashboard"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Multi-Module Business ERP","price":"Custom Quote","period":"project scope","description":"Connected inventory, purchasing, invoicing, order tracking, and branch permissions.","features":["Everything in Custom Sales CRM","Inventory, SKU & warehouse tracking","Invoicing, payments & receivable ledger","Department approvals & audit logging","Automated scheduled backups & training"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Operations Suite","price":"Custom Quote","period":"project scope","description":"Full multi-branch ERP with custom integrations, HR/payroll workflows, and SLA support.","features":["Multi-branch / multi-company architecture","Third-party accounting, courier & API sync","Custom executive BI dashboards","Strict RBAC & compliance audit trails","Dedicated engineering support SLA"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j4t$::jsonb,
    $j4f$[{"question":"Should we build a custom CRM/ERP or pay for off-the-shelf SaaS?","answer":"Off-the-shelf tools work well for very simple workflows, but per-user fees add up quickly and rigid templates force your staff to work around the software. A custom CRM/ERP fits your exact process, integrates cleanly with local tools like WhatsApp, and gives you full data ownership."},{"question":"Can you migrate our existing Excel or Google Sheets data?","answer":"Yes. We clean, deduplicate, and import your existing customer lists, product catalogs, stock balances, and historical orders so your team starts with live accurate data."},{"question":"Can different staff roles have restricted permissions?","answer":"Yes. We implement database-level Role-Based Access Control (RBAC) so sales reps, managers, accountants, and branch staff only access the modules and records assigned to them."},{"question":"Can we start with just a CRM and add ERP modules later?","answer":"Absolutely. We architect systems modularly so you can launch lead management first and add inventory, invoicing, HR, or multi-branch reporting as your operations expand."}]$j4f$::jsonb,
    'Custom CRM & ERP Systems | AYMO',
    'Bespoke CRM pipelines and ERP modules built around your real business workflows — replacing scattered spreadsheets and costly per-seat SaaS subscriptions.',
    'custom crm, erp system, sales pipeline software, inventory management, invoicing erp, whatsapp crm',
    'CRM & ERP Systems — AYMO DIGITAL',
    'Unify Sales, Inventory, HR, and Operations in One Custom System. Bespoke CRM pipelines and ERP modules built around your real business workflows — replacing.',
    '/portfolio/web/3.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000005',
    'E-Commerce Development',
    'ecommerce-development',
    'High-converting retail, fashion, skincare, and B2B online stores with variant management, Cash on Delivery (COD) and online payments, courier sync, inventory tracking, and clean admin control.',
    'Build an Online Store Engineered for Fast Mobile Checkout & Repeat Orders.

High-converting retail, fashion, skincare, and B2B online stores with variant management, Cash on Delivery (COD) and online payments, courier sync, inventory tracking, and clean admin control.

Ideal for: Retail brands, D2C clothing and skincare labels, wholesalers, and growing stores looking to turn social and search traffic into profitable online orders.

Typical delivery: 3–6 weeks depending on catalog size and integrations. Key deliverables include: Custom storefront UI designed around your brand and product photography; Product catalog with variants, size charts, bundles, and smart filtering; COD & online gateway checkout (Stripe / local payment integrations); Order, inventory, and customer management admin panel; Courier / shipping tracking hookups and dispatch workflows; Technical SEO, Product schema markup, and fast WebP media pipeline; Pixel, CAPI, and GA4 e-commerce funnel event tracking; Store training, handover documentation, and post-launch support.

Core technologies & tools: React / Next.js, Shopify, WooCommerce, Supabase / PostgreSQL, Stripe, Meta Pixel & CAPI, GA4, Tailwind CSS.',
    'ShoppingBag',
    ARRAY['Online Stores', 'COD Ready', 'Inventory Sync', 'Checkout CRO'],
    'light',
    true,
    true,
    5,
    '/portfolio/web/2.webp',
    '/portfolio/web/4.webp',
    ARRAY['Fast mobile-first storefronts built for shoppers arriving from ads and search', 'Dynamic product variants, size guides, collections, and stock availability', 'Frictionless Cash on Delivery (COD) and online payment gateway checkouts', 'Order management admin panel with status tracking and courier integration', 'Meta Pixel, Conversions API (CAPI), and Google Analytics 4 ready from launch', 'Automated WhatsApp and email order confirmation & recovery flows'],
    $j5p$[{"step":"01","title":"Store Architecture & Catalog Mapping","description":"We structure categories, product variants, shipping rules, COD checks, and payment flows around how your customers actually buy."},{"step":"02","title":"High-Converting UX & Store Design","description":"We design crisp mobile-first product pages, collection grids, and a streamlined checkout focused on maximizing conversion rate."},{"step":"03","title":"Development & Integrations","description":"We build the storefront, admin panel, inventory sync, payment/courier integrations, and full server-side ad tracking."},{"step":"04","title":"QA Testing & Launch","description":"End-to-end checkout testing across mobile devices, speed audits, staff training, and live order monitoring at launch."}]$j5p$::jsonb,
    $j5t$[{"name":"Launch Storefront","price":"Custom Quote","period":"project scope","description":"Fast, mobile-first online store with collections, COD/payment checkout, and core analytics.","features":["Responsive brand-matched storefront","Product variants, search & filters","COD & online payment setup","Meta Pixel & GA4 tracking","Admin order management training"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Growth E-Commerce System","price":"Custom Quote","period":"project scope","description":"Custom conversion architecture with inventory sync, courier integration, and abandoned-cart automation.","features":["Everything in Launch Storefront","Dynamic size guides, bundles & upsells","Courier booking & tracking integration","WhatsApp / email recovery automations","Core Web Vitals speed optimization"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Custom Headless / Multi-Vendor","price":"Custom Quote","period":"project scope","description":"Bespoke React/Next.js commerce platforms, B2B wholesale portals, or multi-vendor marketplaces.","features":["Custom API-backed storefront & admin","Multi-currency & regional pricing","ERP / POS inventory synchronization","Role-based vendor or staff dashboards","Ongoing CRO & engineering support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j5t$::jsonb,
    $j5f$[{"question":"Do you build custom e-commerce stores or Shopify / WooCommerce?","answer":"We support all three. We recommend Shopify or WooCommerce when you want rapid standard store operations, and a custom React/Next.js platform when you need bespoke checkout flows, ERP/POS sync, or maximum speed and ownership."},{"question":"Can the store support Cash on Delivery (COD) and online cards?","answer":"Yes. We configure both Cash on Delivery with order verification workflows and secure online card/wallet gateways depending on your target markets."},{"question":"Will our Meta Ads and Google Analytics tracking work accurately?","answer":"Yes. We configure ViewContent, AddToCart, InitiateCheckout, and Purchase events with Pixel, Conversions API (CAPI), and GA4 enhanced e-commerce tracking."},{"question":"Can we manage products, stock, and orders ourselves?","answer":"Yes. Every store includes an easy admin panel and a live handover walkthrough so your team can add products, update prices, manage discounts, and fulfill orders independently."}]$j5f$::jsonb,
    'E-Commerce Development Services | AYMO',
    'High-converting retail, fashion, skincare, and B2B online stores with variant management, Cash on Delivery (COD) and online payments, courier sync.',
    'ecommerce development, online store, shopify, woocommerce, cod checkout, custom ecommerce',
    'E-Commerce Development — AYMO DIGITAL',
    'Build an Online Store Engineered for Fast Mobile Checkout & Repeat Orders. High-converting retail, fashion, skincare, and B2B online stores with variant.',
    '/portfolio/web/2.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000006',
    'Performance Marketing & Paid Ads',
    'paid-advertising',
    'Targeted Google Search, Meta (Facebook & Instagram), and TikTok advertising campaigns engineered with strict lead qualification to deliver real buyers, not wasted clicks.',
    'Reach More Potential Customers and Generate Better Enquiries.

Targeted Google Search, Meta (Facebook & Instagram), and TikTok advertising campaigns engineered with strict lead qualification to deliver real buyers, not wasted clicks.

Ideal for: B2B service providers, high-ticket real estate firms, e-commerce retailers, healthcare practices, and businesses needing a predictable, scalable stream of paying customers.

Typical delivery: Live within 7 business days of onboarding. Key deliverables include: Complete Google Ads (Search, Performance Max, Remarketing) campaign build; Meta Ads (Facebook & Instagram) campaign setup with custom audience segmentation; Dedicated high-speed conversion landing page with qualification questions; Server-side Conversions API (CAPI) and Google Tag Manager tracking configuration; Continuous creative refresh (hooks, copy, video concepts, motion ads); Instant lead delivery to your phone and CRM via WhatsApp & email; Weekly transparent sprint reports with raw platform data access; Zero markup on advertising spend.

Core technologies & tools: Meta Ads Manager, Google Ads, TikTok Ads, Google Tag Manager, GA4, Meta CAPI, HubSpot, Klaviyo.',
    'TrendingUp',
    ARRAY['Meta Ads', 'Google Ads', 'Lead Gen', 'ROAS Tracking'],
    'dark',
    false,
    true,
    6,
    '/portfolio/marketing/1.webp',
    '/portfolio/marketing/5.webp',
    ARRAY['Get in front of motivated buyers actively searching for your service on Google', 'Target high-intent demographics, job titles, and locations on Meta and Instagram', 'Filter out casual tire-kickers with multi-step qualification before leads reach your team', 'Maintain 100% ownership and transparency of your ad accounts — zero agency lock-in', 'Know your exact cost per qualified lead and return on advertising spend (ROAS)', 'Zero hidden markups on ad spend — every pound goes straight to platform growth'],
    $j6p$[{"step":"01","title":"Account & Funnel Audit","description":"We audit historical campaign data, tracking pixels, and landing pages to identify where your budget is leaking."},{"step":"02","title":"Creative & Qualification Architecture","description":"We produce platform-native ad creatives, persuasive copy, and a multi-step landing page that filters out low-intent prospects."},{"step":"03","title":"Controlled Launch & Data Gathering","description":"We launch campaigns under strict daily monitoring, validating lead quality with your sales team before increasing budget."},{"step":"04","title":"Optimization & Scaling","description":"We eliminate losing keywords and ad sets, scale winning audiences, and continuously test fresh creatives to prevent fatigue."}]$j6p$::jsonb,
    $j6t$[{"name":"Focused Channel Growth","price":"£1,500","period":"month","description":"Targeted single-platform campaign for businesses seeking a steady pipeline of qualified leads.","features":["1 primary platform (Meta Ads or Google Search)","Up to £5,000 monthly ad spend managed","Conversion-focused landing page with qualification filter","Full conversion tracking and server-side pixel setup","Monthly ad creative refresh (static & copy)","Weekly performance summary report","Zero markup on platform ad spend"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Dual-Channel Scale","price":"£3,000","period":"month","description":"Multi-channel customer acquisition combining search intent (Google) with proactive targeting (Meta/TikTok).","features":["2 platforms (Meta + Google or TikTok)","Up to £15,000 monthly ad spend managed","Multi-step lead qualification funnel with spam filtering","Instant CRM & WhatsApp lead routing","Continuous A/B creative testing (video hooks, angles)","Bi-weekly strategic growth review call","Direct access to performance lead"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Growth Engine","price":"£5,500","period":"month","description":"Omnichannel customer acquisition with aggressive scaling and dedicated growth strategist.","features":["All major platforms (Google, Meta, TikTok, LinkedIn)","Unlimited ad spend managed","Full multi-touch attribution modeling","Dedicated senior growth strategist and creative director","High-volume creative production cycle","Dedicated Slack channel for real-time collaboration","Comprehensive monthly executive revenue reporting"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j6t$::jsonb,
    $j6f$[{"question":"Do you take a percentage markup on our advertising spend?","answer":"No, never. We operate on a flat management fee. You pay the ad platforms directly with your own card. This eliminates the conflict of interest where an agency tells you to spend more just so they earn more."},{"question":"How do you filter out fake or accidental leads?","answer":"We never rely on generic one-click Facebook forms that auto-fill old phone numbers. We send traffic to custom high-speed landing pages with multi-step intent questions (e.g. asking for project timeline, budget range, and specific requirements). This naturally eliminates accidental clicks."},{"question":"How quickly can we expect to see qualified enquiries?","answer":"Google Search campaigns capture existing intent and often produce qualified enquiries within the first 48 to 72 hours of going live. Meta campaigns typically stabilize and optimize within 7 to 14 days as algorithm machine learning collects conversion signals."},{"question":"Do we retain access to our ad accounts?","answer":"Yes, 100%. All campaigns are built inside your own business accounts. You maintain complete administrative ownership, full data access, and billing control at all times."}]$j6f$::jsonb,
    'Performance Marketing & Paid Ads | AYMO',
    'Targeted Google Search, Meta (Facebook & Instagram), and TikTok advertising campaigns engineered with strict lead qualification to deliver real buyers, not.',
    'performance marketing, meta ads, google ads, paid advertising, lead generation, conversions api',
    'Performance Marketing & Paid Ads — AYMO DIGITAL',
    'Reach More Potential Customers and Generate Better Enquiries. Targeted Google Search, Meta (Facebook & Instagram), and TikTok advertising campaigns.',
    '/portfolio/marketing/1.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000007',
    'SEO & Speed Optimization',
    'seo',
    'Durable, long-term organic search rankings built on technical health, Core Web Vitals, authoritative content, and genuine digital authority that compound month over month.',
    'Help More Customers Discover Your Business on Google.

Durable, long-term organic search rankings built on technical health, Core Web Vitals, authoritative content, and genuine digital authority that compound month over month.

Ideal for: Local service businesses, e-commerce stores, national brands, and SaaS providers wanting reliable organic customer inquiries without ongoing ad spend costs.

Typical delivery: Initial technical improvements in 30 days; compounding traffic in 60–90 days. Key deliverables include: Comprehensive technical SEO audit and direct code remediation; Core Web Vitals speed optimization (LCP, INP, CLS benchmarks); High-intent commercial keyword mapping across services and locations; Programmatic or structured landing page architecture for high-volume searches; Google Business Profile optimization and local citation building; Quality authority outreach and link acquisition from verified real-traffic sites; Structured data schema markup (Organization, Service, FAQ, LocalBusiness); Monthly transparent rank tracking and organic enquiry attribution reports.

Core technologies & tools: Google Search Console, Ahrefs, Screaming Frog, Google PageSpeed Insights, GA4, Next.js SEO, Schema.org.',
    'Search',
    ARRAY['Technical SEO', 'Core Web Vitals', 'Schema Markup', 'Local & GEO SEO'],
    'light',
    false,
    true,
    7,
    '/portfolio/marketing/3.webp',
    '/portfolio/marketing/6.webp',
    ARRAY['Appear prominently when potential clients search for what you sell on Google', 'Generate high-intent organic enquiries month after month without paying for every click', 'Dominate local Google Maps search results in your commercial territories', 'Ensure fast page loading and compliance with Google''s Core Web Vitals algorithms', 'Build long-term brand authority that competitors cannot easily displace', 'Receive transparent keyword ranking reports based on actual business enquiries'],
    $j7p$[{"step":"01","title":"Technical Health & Baseline Crawl","description":"We run deep crawls to identify broken links, crawl errors, indexation issues, and Core Web Vitals bottlenecks."},{"step":"02","title":"Commercial Intent Keyword Mapping","description":"We analyze what high-paying customers actually search when ready to buy, mapping every keyword to a dedicated, high-conversion page."},{"step":"03","title":"Technical Fixes & On-Page Optimization","description":"We implement technical repairs, rewrite metadata, optimize page speed, add structured schema, and publish authoritative content."},{"step":"04","title":"Authority Building & Compound Growth","description":"We execute genuine outreach to secure relevant editorial placements and monitor ranking progress as organic enquiries multiply."}]$j7p$::jsonb,
    $j7t$[{"name":"Foundational Organic Growth","price":"£1,200","period":"month","description":"Technical health remediation, local search domination, and consistent high-intent content.","features":["Complete technical audit and code remediation","Core Web Vitals speed optimization","Google Business Profile & local maps domination","2 authoritative commercial content pieces / month","Monthly rank tracking & Google Search Console review","Dedicated technical SEO specialist"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Authority & Ranking Acceleration","price":"£2,500","period":"month","description":"Full-scale technical, content, and high-authority link acquisition for competitive industries.","features":["Everything in Foundational tier","Programmatic landing page architecture","High-authority editorial backlink acquisition (4–6 placements/mo)","Competitor keyword gap analysis and counter-strategy","Complete schema markup implementation across all pages","Monthly strategy and enquiry review session"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Market Leader Dominance","price":"£5,000","period":"month","description":"Aggressive organic expansion for national or global brands targeting high-volume competitive search markets.","features":["Everything in Authority tier","Enterprise programmatic SEO architecture (hundreds of indexed pages)","Tier-1 digital PR & high-DR link acquisition campaign","Full editorial content production team","Multi-location local search dominance campaign","Dedicated SEO Director and priority technical sprints"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j7t$::jsonb,
    $j7f$[{"question":"Can any agency guarantee the #1 spot on Google?","answer":"No ethical agency can guarantee the #1 ranking because Google's algorithm updates continuously and remains proprietary. What we guarantee is rigorous, proven execution: fixing every technical flaw, achieving 90+ Core Web Vitals, producing superior commercial content, and acquiring genuine editorial links that systematically move your rankings forward."},{"question":"How long does SEO take to start generating real business?","answer":"Technical fixes and speed improvements often lead to indexation improvements within 30 days. Meaningful commercial traffic and inbound enquiries typically gain strong momentum between months 2 and 4. Unlike ads, which stop the moment you stop paying, SEO assets compound and deliver returns for years."},{"question":"What is programmatic SEO?","answer":"Programmatic SEO is the practice of dynamically generating hundreds of targeted, high-quality landing pages for specific keyword variations (e.g. '[Service] in [City]' or '[Product Category] for [Industry]'). It allows you to capture large volumes of low-competition, high-intent searches efficiently."},{"question":"How do you avoid Google penalties?","answer":"We use only white-hat, Google-compliant methodologies. We never buy cheap private blog network (PBN) links or scrape low-quality AI content. We build real authority through speed, exceptional usability, and genuine editorial relationships."}]$j7f$::jsonb,
    'SEO & Speed Optimization Services | AYMO',
    'Durable, long-term organic search rankings built on technical health, Core Web Vitals, authoritative content, and genuine digital authority that compound.',
    'seo services, technical seo, speed optimization, core web vitals, schema markup, local seo, geo seo',
    'SEO & Speed Optimization — AYMO DIGITAL',
    'Help More Customers Discover Your Business on Google. Durable, long-term organic search rankings built on technical health, Core Web Vitals, authoritative.',
    '/portfolio/marketing/3.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000008',
    'Social Media & Creative Direction',
    'social-media-marketing',
    'Strategic content creation, short-form video production, and social brand positioning designed to capture attention, build trust, and drive direct customer inquiries.',
    'Build a Stronger Brand and Stay Connected With Your Customers.

Strategic content creation, short-form video production, and social brand positioning designed to capture attention, build trust, and drive direct customer inquiries.

Ideal for: Consumer brands, real estate developers, luxury retailers, medical clinics, and founders who want an unmistakable, premium presence across Instagram, LinkedIn, and TikTok.

Typical delivery: Full calendar and first assets ready within 10 days of onboarding. Key deliverables include: Monthly strategic content calendar aligned with commercial goals; High-production short-form video reels scripted, edited, and captioned; Platform-native visual assets and carousels for Instagram, LinkedIn, and TikTok; High-converting direct message scripts and bio optimization; Customer review and case-study highlight systems; Community management and rapid inquiry engagement; Monthly analytics report measuring reach, engagement, and direct enquiries.

Core technologies & tools: Adobe Premiere Pro, After Effects, CapCut Pro, Figma, Meta Business Suite, LinkedIn Campaign Manager.',
    'Share2',
    ARRAY['Content Calendars', 'Short-Form Video', 'Creative Design', 'Community Growth'],
    'light',
    false,
    true,
    8,
    '/portfolio/graphics/creatives-1.webp',
    '/portfolio/graphics/creatives-2.webp',
    ARRAY['Transform your social profiles into an impressive digital showroom', 'Capture scroll-stopping attention with professional short-form video reels', 'Turn passive followers into active direct-message enquiries and booked appointments', 'Establish your leadership and company as authoritative voices in your space', 'Maintain a consistent, professional posting calendar without consuming your time', 'Build social proof with customer reviews, project highlights, and behind-the-scenes stories'],
    $j8p$[{"step":"01","title":"Brand Voice & Visual Identity Brief","description":"We analyze your brand guidelines, customer psychology, and key commercial offers to create your unique content pillars."},{"step":"02","title":"Content Calendar & Scripting","description":"We plan monthly topics, write compelling video hooks, and prepare graphic concepts for your review and approval."},{"step":"03","title":"Production & Post-Production","description":"Professional editing, motion graphics, audio mastering, dynamic subtitles, and platform-optimized formatting."},{"step":"04","title":"Publishing & Community Engagement","description":"Scheduled publishing at peak audience hours, active conversation monitoring, and monthly performance reviews."}]$j8p$::jsonb,
    $j8t$[{"name":"Brand Presence","price":"£1,000","period":"month","description":"Maintain a polished, consistent presence with professional visuals and engaging captions.","features":["12 tailored brand posts per month","Custom visual templates & graphics","1 platform (Instagram or LinkedIn)","Monthly editorial calendar","Bio optimization & link-in-bio setup","Monthly reach and engagement report"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Growth & Video Engagement","price":"£2,200","period":"month","description":"High-impact short-form video reels, active story sequences, and inquiry-focused social management.","features":["20 curated posts per month","6 cinema-grade short-form video reels (scripted & edited)","2 platforms (e.g. Instagram + LinkedIn or TikTok)","Active story sequences with interactive polls & lead magnets","Direct message engagement and inquiry escalation","Monthly creative strategy review session"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Full Studio Creative Direction","price":"£4,500","period":"month","description":"Complete creative production, founder branding, and multi-channel domination for ambitious brands.","features":["30+ multi-format posts per month","12 premium short-form reels / TikToks with custom motion","All major channels (Instagram, LinkedIn, TikTok, YouTube Shorts)","Executive founder personal branding content","Influencer & collaborative partnership management","Dedicated creative director and motion designer"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j8t$::jsonb,
    $j8f$[{"question":"Do we have to be on camera ourselves?","answer":"Not necessarily. While founder-led and team video performs exceptionally well, we can produce high-converting motion graphics, client case-study walkthroughs, product demonstrations, and voiceover-driven reels that do not require you to sit in front of a camera."},{"question":"Do you handle answering comments and direct messages?","answer":"Yes. On our Growth and Full Studio tiers, we monitor comments and direct messages daily. We answer common queries using approved FAQs and immediately route qualified business opportunities directly to your sales team."},{"question":"Can we review and approve all content before it goes live?","answer":"Always. We deliver your monthly content calendar two weeks in advance. Nothing is published without your team's explicit review and sign-off."},{"question":"How do you measure if social media is generating real business?","answer":"We track direct enquiries, link clicks, profile visits, and DM conversations rather than just vanity likes. Every piece of content is designed with a clear call-to-action that encourages interested buyers to take the next step."}]$j8f$::jsonb,
    'Social Media & Creative Direction | AYMO',
    'Strategic content creation, short-form video production, and social brand positioning designed to capture attention, build trust, and drive direct customer.',
    'social media marketing, creative direction, reels production, content calendar, instagram marketing',
    'Social Media & Creative Direction — AYMO DIGITAL',
    'Build a Stronger Brand and Stay Connected With Your Customers. Strategic content creation, short-form video production, and social brand positioning.',
    '/portfolio/graphics/creatives-1.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000009',
    'Content Marketing & Brand Authority',
    'content-marketing',
    'Authoritative articles, founder thought leadership, case study narratives, and commercial sales enablement assets that answer customer objections and position your business as the obvious choice.',
    'Build a Brand That Customers Recognize and Trust.

Authoritative articles, founder thought leadership, case study narratives, and commercial sales enablement assets that answer customer objections and position your business as the obvious choice.

Ideal for: B2B enterprises, technology providers, consultancies, high-ticket agencies, and founders seeking to establish definitive market authority and accelerate deal closing.

Typical delivery: First strategic editorial batch delivered within 10 business days. Key deliverables include: Quarterly content strategy aligned with your sales objections and revenue priorities; In-depth authoritative commercial articles (1,500–2,500 words each); Executive LinkedIn thought leadership posts for company founders; In-depth customer success case studies with verifiable problem-solution narratives; Sales enablement decks, comparison sheets, and objection-handling guides; Multi-channel repurposing (converting 1 pillar piece into 5 social posts and 1 newsletter); Monthly content performance and lead-assist tracking.

Core technologies & tools: Notion, Ahrefs, Figma, Google Docs, LinkedIn Publishing, Ghost / Sanity.',
    'FileText',
    ARRAY['SEO Blogs', 'Topic Clusters', 'Copywriting', 'Lead Magnets'],
    'light',
    false,
    true,
    9,
    '/portfolio/marketing/2.webp',
    '/portfolio/marketing/7.webp',
    ARRAY['Equip your sales team with persuasive case studies and comparison guides that close deals faster', 'Position your founder and executive team as respected voices on LinkedIn and industry media', 'Answer your buyers'' difficult commercial objections before they even get on a sales call', 'Rank on search engines for high-value research queries that decision-makers search', 'Repurpose every core idea into newsletters, social snippets, and sales PDFs', 'Differentiate your company so you never have to compete purely on low price'],
    $j9p$[{"step":"01","title":"Commercial Positioning & Audience Research","description":"We interview your leadership and sales team to discover what questions, fears, and objections your buyers raise before signing."},{"step":"02","title":"Topic Architecture & Keyword Intent","description":"We map high-intent topics that target buyers during their decision-making phase, avoiding generic fluff."},{"step":"03","title":"Writing & Expert Review","description":"Deeply researched, articulate drafts written in your brand voice, incorporating real industry insights and technical accuracy."},{"step":"04","title":"Distribution & Repurposing","description":"We syndicate content across your website, executive LinkedIn profiles, client email sequences, and sales collateral."}]$j9p$::jsonb,
    $j9t$[{"name":"Authority Starter","price":"£800","period":"month","description":"Consistent high-value articles and founder LinkedIn positioning to build credible online presence.","features":["2 in-depth commercial SEO articles per month","4 founder LinkedIn thought leadership posts","Keyword and topic intent research","Article graphics and formatted publishing","Monthly content performance summary"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Market Authority System","price":"£1,800","period":"month","description":"Full content engine with articles, founder branding, case studies, and email distribution.","features":["4 in-depth authoritative articles per month","8 founder LinkedIn authority posts","1 detailed customer case study per month","Multi-channel repurposing into email and social formats","Sales enablement PDF downloads","Monthly content strategy and pipeline review"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Industry Leadership","price":"£3,500","period":"month","description":"Complete thought-leadership practice with whitepapers, PR placement, and sales enablement assets.","features":["Everything in Market Authority tier","Comprehensive industry whitepapers and research reports","Full sales enablement suite (pitch decks, comparison guides)","Editorial PR outreach and guest publication pitching","Dedicated senior content strategist and editor","Quarterly content audit and competitive gap refresh"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j9t$::jsonb,
    $j9f$[{"question":"How do you ensure the content sounds authentic to our industry?","answer":"We begin with a structured briefing session with your founders or technical leaders. We record and transcribe your real perspectives, terminology, and client stories so the writing mirrors your actual voice and expertise, never sounding like generic AI copy."},{"question":"How does content marketing directly assist our sales team?","answer":"When prospects ask common questions about pricing, implementation timelines, or competitor comparisons, your sales team can send authoritative, branded articles that answer those questions thoroughly, shortening sales cycles by up to 50%."},{"question":"What is founder-led content?","answer":"Founder-led content shares the personal perspectives, lessons, and strategic viewpoints of your company leadership on platforms like LinkedIn. Decision-makers trust people before companies, making founder content one of the highest-converting B2B channels available."},{"question":"Do you also handle publishing the content to our CMS?","answer":"Yes. We format, upload, optimize meta tags, add internal links, and publish directly to your CMS so you don't have to spend time on formatting."}]$j9f$::jsonb,
    'Content Marketing & Brand Authority | AYMO',
    'Authoritative articles, founder thought leadership, case study narratives, and commercial sales enablement assets that answer customer objections and.',
    'content marketing, seo blogs, roman urdu seo, copywriting, topic clusters, brand authority',
    'Content Marketing & Brand Authority — AYMO DIGITAL',
    'Build a Brand That Customers Recognize and Trust. Authoritative articles, founder thought leadership, case study narratives, and commercial sales enablement.',
    '/portfolio/marketing/2.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000010',
    'Email Marketing & Retention Systems',
    'email-marketing',
    'Automated lifecycle email flows, customer segmentation, and strategic broadcast campaigns that recover abandoned carts, increase repeat orders, and maximize customer lifetime value.',
    'Turn Existing Customers Into Repeat Buyers.

Automated lifecycle email flows, customer segmentation, and strategic broadcast campaigns that recover abandoned carts, increase repeat orders, and maximize customer lifetime value.

Ideal for: E-commerce stores, subscription businesses, SaaS companies, and service providers with an existing list of past leads or buyers waiting to be monetized.

Typical delivery: Core automated flows live within 14 business days. Key deliverables include: Complete Klaviyo, HubSpot, or ActiveCampaign account audit & setup; High-converting abandoned checkout & browse recovery automation (3-part flow); Brand welcome & indoctrination sequence (4-part flow); Post-purchase cross-sell, review gathering, and loyalty sequence; Customer win-back & sunset re-engagement flows; Advanced customer segmentation based on purchase frequency and lifetime value; Deliverability, SPF, DKIM, and DMARC verification; Monthly campaign broadcasts and revenue attribution reporting.

Core technologies & tools: Klaviyo, HubSpot, Mailchimp, Postmark, Shopify Plus, WooCommerce, Zapier.',
    'Mail',
    ARRAY['Lifecycle Flows', 'Klaviyo & Email', 'Abandoned Cart', 'Deliverability'],
    'light',
    false,
    true,
    10,
    '/portfolio/marketing/4.webp',
    '/portfolio/marketing/8.webp',
    ARRAY['Automatically recover lost sales from customers who abandon their cart or enquiry', 'Generate predictable, recurring revenue from your existing customer database', 'Welcome new subscribers with an engaging onboarding sequence that builds trust', 'Re-engage inactive contacts with targeted, personalized incentives', 'Protect your email sender reputation so your emails land in the primary inbox', 'Understand exact revenue attributed directly to every email sent'],
    $j10p$[{"step":"01","title":"List Health & Deliverability Audit","description":"We inspect your current email platform, verify domain authentication records (DMARC, SPF, DKIM), and clean dormant subscribers to protect inbox placement."},{"step":"02","title":"Lifecycle Flow Architecture","description":"We map every customer transition: welcome, abandon, first purchase, cross-sell, VIP reward, and re-engagement."},{"step":"03","title":"Copywriting & Responsive Design","description":"We write persuasive copy, design responsive branded email templates, and configure behavioral triggers inside your platform."},{"step":"04","title":"Testing, Launch & Continuous Optimization","description":"We test across desktop, mobile, and dark mode clients, launch flows, and continuously run A/B tests on subject lines and send times."}]$j10p$::jsonb,
    $j10t$[{"name":"Essential Flow Setup","price":"£900","period":"month","description":"Core revenue recovery flows and 2 monthly campaign broadcasts for growing online brands.","features":["3 high-impact core automations (Abandoned Cart, Welcome, Post-Purchase)","2 targeted monthly broadcast campaigns","Basic list segmentation & deliverability setup","Mobile-responsive branded email templates","Monthly revenue attribution report"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Full Retention Suite","price":"£1,800","period":"month","description":"Comprehensive lifecycle marketing, continuous A/B testing, and weekly campaign execution.","features":["8 comprehensive automated flows (Browse abandon, VIP, Win-back, etc.)","4 targeted monthly broadcast campaigns","A/B testing on subject lines, visual designs, and send timing","Advanced behavioral segmentation (RFM modeling)","SMS marketing integration where applicable","Bi-weekly strategy and revenue review call"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Enterprise Lifecycle Management","price":"£3,200","period":"month","description":"Complete email & SMS retention engine with predictive analytics and dedicated email strategist.","features":["Everything in Full Retention tier","Full Klaviyo or HubSpot account management","Omnichannel sync (Email, SMS, WhatsApp, and CRM)","Predictive send-time optimization and personalized dynamic blocks","Dedicated email copywriter and designer","Executive monthly revenue attribution report"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j10t$::jsonb,
    $j10f$[{"question":"How much revenue can email marketing realistically generate?","answer":"For established e-commerce brands, a properly configured retention system typically generates 20% to 35% of total company revenue. Automated flows like abandoned checkout alone recover 10% to 18% of lost orders automatically without ongoing ad spend."},{"question":"Which platform do you recommend: Klaviyo or HubSpot?","answer":"For e-commerce brands on Shopify or WooCommerce, Klaviyo is the industry gold standard due to its deep catalog integration and revenue tracking. For B2B companies, healthcare clinics, or professional services, HubSpot is our top recommendation for its unified CRM and pipeline alignment."},{"question":"Will your emails land in the primary inbox or the spam folder?","answer":"We set up proper technical domain authentication (SPF, DKIM, DMARC), implement Google and Yahoo bulk-sender compliance rules, and prune inactive contacts so your sender reputation remains stellar and emails land where buyers see them."},{"question":"Do you write all the copy and design the graphics?","answer":"Yes. Our team handles the entire process: copywriting, subject lines, design, platform configuration, and testing. You only need to review and approve."}]$j10f$::jsonb,
    'Email Marketing & Retention Systems | AYMO',
    'Automated lifecycle email flows, customer segmentation, and strategic broadcast campaigns that recover abandoned carts, increase repeat orders, and maximize.',
    'email marketing, klaviyo flows, abandoned cart recovery, retention marketing, lifecycle emails',
    'Email Marketing & Retention Systems — AYMO DIGITAL',
    'Turn Existing Customers Into Repeat Buyers. Automated lifecycle email flows, customer segmentation, and strategic broadcast campaigns that recover abandoned.',
    '/portfolio/marketing/4.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000011',
    'AI & Business Automation',
    'ai-automation',
    'Practical AI workflows, automated lead response systems, intelligent document processing, and customer support bots that save your team dozens of hours each week while speeding up customer service.',
    'Spend Less Time on Repetitive Work. Focus More on Growing Your Business.

Practical AI workflows, automated lead response systems, intelligent document processing, and customer support bots that save your team dozens of hours each week while speeding up customer service.

Ideal for: Businesses spending excessive hours on repetitive manual work, data entry, lead routing, customer inquiries, invoice processing, or quote generation.

Typical delivery: 3–6 weeks depending on workflow complexity. Key deliverables include: Custom AI chatbot or WhatsApp assistant trained on your knowledge base; End-to-end webhook and automation workflows (Make.com, n8n, Zapier, Python); Automated lead qualification and CRM enrichment pipeline; Automated invoice and document parsing directly into your accounting software; Automated follow-up reminders and appointment booking triggers; Internal team documentation, testing protocols, and fallback escalation rules; 60-day warranty and performance monitoring.

Core technologies & tools: Python, OpenAI API, Make.com, n8n, PostgreSQL, WhatsApp Cloud API, Supabase, Docker.',
    'Bot',
    ARRAY['AI Assistants', 'WhatsApp API', 'n8n Workflows', 'Process Automation'],
    'dark',
    false,
    true,
    11,
    '/portfolio/web/7.webp',
    '/portfolio/web/1.webp',
    ARRAY['Respond to hot customer inquiries in under 60 seconds, 24/7', 'Automate repetitive data transfers between your website, CRM, and accounting software', 'Deploy intelligent AI customer support assistants trained specifically on your business docs', 'Extract data automatically from incoming invoices, PDFs, and contracts without manual typing', 'Free up your team to focus on high-value client relationships and sales closing', 'Eliminate human entry errors and communication delays across your company'],
    $j11p$[{"step":"01","title":"Bottleneck Identification","description":"We analyze your operations to find the repetitive tasks consuming the most employee hours with the highest potential return on automation."},{"step":"02","title":"Workflow Design & Prompt Engineering","description":"We map the automated data paths, create custom AI prompt guardrails, and design fallback procedures for human intervention."},{"step":"03","title":"Build & Private Sandbox Testing","description":"We construct the automation logic, connect your APIs, and thoroughly test edge cases with synthetic data before live deployment."},{"step":"04","title":"Deployment & Staff Enablement","description":"We launch the workflows, monitor error logs in real time, and train your staff on how to manage and supervise the automated systems."}]$j11p$::jsonb,
    $j11t$[{"name":"Single Workflow Automation","price":"£2,000","period":"one-time","description":"Automate a single critical bottleneck (e.g. instant WhatsApp lead responder or invoice parser).","features":["1 complete end-to-end automation workflow","Connecting up to 3 business tools (e.g. Website → CRM → WhatsApp)","Error handling and notification fallback","Testing and live deployment","Staff training walkthrough","30 days post-launch support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Intelligent Business Assistant","price":"£5,500","period":"one-time","description":"Custom AI assistant trained on your company data to answer customer inquiries and qualify leads 24/7.","features":["Custom AI assistant trained on your company documents and FAQs","Integration with WhatsApp, website chat, or internal Slack","Automated lead qualification and booking scheduling","Human escalation triggers when complex questions arise","Multi-tool data sync (CRM, calendar, email)","60 days post-launch optimization & support"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Full Operations Automation","price":"£12,000+","period":"one-time","description":"Complete operational overhaul replacing manual data entry across marketing, sales, support, and finance.","features":["Multi-department automation architecture (n8n / custom Python microservices)","Intelligent document parsing (invoices, receipts, legal docs)","Custom bidirectional API connectors between legacy systems","Centralized operations error monitoring dashboard","Strict privacy and data isolation compliance","Dedicated automation engineer and 6 months SLA support"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j11t$::jsonb,
    $j11f$[{"question":"Can the AI hallucinate or make up false promises to our customers?","answer":"No. We implement strict guardrails and Retrieval-Augmented Generation (RAG). The AI is explicitly instructed to answer only from your approved knowledge base documents. If a question falls outside its scope, it gracefully escalates the conversation to your human team."},{"question":"Do we have to pay expensive ongoing software fees for the automations?","answer":"We design cost-efficient solutions. Whenever possible, we build on self-hosted tools like n8n or Python microservices where you only pay standard cloud server costs (£15–£40/month), avoiding steep enterprise monthly automation platform fees."},{"question":"Can it integrate with WhatsApp?","answer":"Yes. We use the official Meta WhatsApp Business Cloud API. Your business can send automated notifications, qualify prospects via interactive buttons, and let customers check order status directly inside WhatsApp."},{"question":"How do we know the automations won't break when tools update?","answer":"Every automation we deploy includes built-in error handling, alert webhooks, and retry logic. If any third-party service experiences downtime, the system notifies your team immediately and queues the data so nothing is ever lost."}]$j11f$::jsonb,
    'AI & Business Automation Services | AYMO',
    'Practical AI workflows, automated lead response systems, intelligent document processing, and customer support bots that save your team dozens of hours each.',
    'ai automation, business automation, whatsapp ai bot, n8n workflows, rag assistant, workflow automation',
    'AI & Business Automation — AYMO DIGITAL',
    'Spend Less Time on Repetitive Work. Focus More on Growing Your Business. Practical AI workflows, automated lead response systems, intelligent document.',
    '/portfolio/web/7.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000012',
    'Branding & Graphic Design',
    'branding-design',
    'Distinctive logo suites, packaging systems, brand guidelines, pitch decks, and social creative kits that make your business immediately recognizable across web, print, and social platforms.',
    'Build a Visual Identity That Looks Credible Before You Say a Word.

Distinctive logo suites, packaging systems, brand guidelines, pitch decks, and social creative kits that make your business immediately recognizable across web, print, and social platforms.

Ideal for: New ventures, rebranding companies, D2C retail brands, restaurants, and B2B firms wanting a sharp, consistent identity across every customer touchpoint.

Typical delivery: 2–4 weeks depending on deliverable kit. Key deliverables include: Primary, secondary, and icon logo marks in vector formats (SVG, PDF, PNG); Curated color palette (HEX, RGB, CMYK) and typography pairing system; Comprehensive Brand Guidelines PDF; Print-ready packaging dielines, stationery, or brand collateral; Pitch decks, company profiles, and sales presentation templates; Reusable social media and ad creative templates.

Core technologies & tools: Adobe Illustrator, Adobe Photoshop, Figma, Adobe InDesign, SVG / Print CMYK Systems.',
    'Palette',
    ARRAY['Logo Suites', 'Packaging', 'Brand Guidelines', 'Pitch Decks'],
    'light',
    false,
    true,
    12,
    '/portfolio/graphics/branding-1.webp',
    '/portfolio/graphics/branding-2.webp',
    ARRAY['Stand out clearly from generic competitors using template logos', 'Win higher buyer trust with cohesive packaging, proposals, and social visuals', 'Keep every designer, marketer, and vendor aligned with clear brand guidelines', 'Speed up campaigns using ready-to-edit social and ad creative templates', 'Receive print-ready and digital vector source files you fully own'],
    $j12p$[{"step":"01","title":"Brand Discovery & Positioning","description":"We study your audience, market positioning, and visual competitors so your identity feels unmistakable and relevant."},{"step":"02","title":"Concept Exploration","description":"We present focused creative directions showing how your logo, color palette, and typography work in real-world mockups."},{"step":"03","title":"Refinement & System Build","description":"We polish your chosen direction and expand it into templates, packaging, stationery, and digital usage rules."},{"step":"04","title":"Final Kit Handover","description":"Cleanly organized digital and print source files plus a practical brand book so your team can deploy immediately."}]$j12p$::jsonb,
    $j12t$[{"name":"Brand Identity Essentials","price":"Custom Quote","period":"project scope","description":"Core logo suite, color palette, typography pairing, and mini usage guide.","features":["Primary, secondary & icon logo marks","Color & typography specification","Social profile avatars & headers","Full vector & PNG source files"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Complete Brand Book & Social Kit","price":"Custom Quote","period":"project scope","description":"Full brand guidelines, stationery, and reusable social media creative templates.","features":["Everything in Identity Essentials","Full Brand Guidelines PDF","Business card, letterhead & email signature","Editable social & ad template pack"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Packaging & Pitch Deck Suite","price":"Custom Quote","period":"project scope","description":"Full identity rollout with print-ready packaging dielines, company profile, and pitch deck.","features":["Everything in Complete Brand Book","Product packaging & label artwork","Investor / sales pitch deck design","Print-ready CMYK vendor files"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j12t$::jsonb,
    $j12f$[{"question":"Do we get the editable source files and full copyright ownership?","answer":"Yes. Upon completion you receive organized vector and editable source files (SVG, PDF, PNG, and design sources) with full usage rights for your brand."},{"question":"Can you refresh an existing logo instead of starting completely over?","answer":"Yes. We regularly modernize existing brand marks while keeping recognition intact, then build a cleaner digital and print system around them."},{"question":"Do you handle packaging and pitch decks alongside logos?","answer":"Yes. We design print-ready packaging labels, boxes, menus, company profiles, and investor pitch decks matched cleanly to your brand identity."}]$j12f$::jsonb,
    'Branding & Graphic Design Services | AYMO',
    'Distinctive logo suites, packaging systems, brand guidelines, pitch decks, and social creative kits that make your business immediately recognizable across.',
    'branding design, graphic design, logo suite, packaging design, brand guidelines, pitch deck design',
    'Branding & Graphic Design — AYMO DIGITAL',
    'Build a Visual Identity That Looks Credible Before You Say a Word. Distinctive logo suites, packaging systems, brand guidelines, pitch decks, and social.',
    '/portfolio/graphics/branding-1.webp'
  ),
  (
    '50000000-0000-4000-8000-000000000013',
    'UI/UX & Product Design',
    'ui-ux-design',
    'Research-backed wireframes, scalable Figma design systems, interactive prototypes, and developer-ready handoffs for SaaS dashboards, mobile apps, and high-converting landing pages.',
    'Turn Complex Products Into Clean Interfaces Users Actually Enjoy.

Research-backed wireframes, scalable Figma design systems, interactive prototypes, and developer-ready handoffs for SaaS dashboards, mobile apps, and high-converting landing pages.

Ideal for: Founders, SaaS teams, product managers, and businesses redesigning clunky web apps, mobile apps, or landing pages to improve activation and conversion.

Typical delivery: 2–5 weeks depending on screen count and complexity. Key deliverables include: User flow diagrams, sitemap, and information architecture; Low-fidelity wireframes for rapid flow validation; High-fidelity responsive UI screens in Figma (desktop & mobile); Clickable interactive prototype for stakeholder or investor review; Scalable design system (tokens, typography, states, and reusable components); Developer-ready specs, asset exports, and handoff walkthrough.

Core technologies & tools: Figma, Design Tokens, Interactive Prototyping, WCAG Accessibility Checks, Responsive Auto-Layout.',
    'Sparkles',
    ARRAY['Figma Systems', 'SaaS Dashboards', 'Landing Pages', 'Prototyping'],
    'light',
    false,
    true,
    13,
    '/portfolio/web/4.webp',
    '/portfolio/graphics/presentation-1.webp',
    ARRAY['Validate product flows with interactive prototypes before investing in full code', 'Reduce user drop-offs and support tickets through clearer navigation and forms', 'Accelerate engineering speed with tokenized, reusable Figma component libraries', 'Create consistent desktop, tablet, and mobile experiences from day one', 'Align product aesthetics with your brand credibility and commercial goals'],
    $j13p$[{"step":"01","title":"UX Audit & User Flows","description":"We define core user goals, simplify friction points, and map the cleanest path through every critical screen."},{"step":"02","title":"Wireframing & Structure","description":"We test layout hierarchy, navigation, and form structure early so changes are fast and inexpensive."},{"step":"03","title":"Visual UI & Design System","description":"We craft polished high-fidelity interfaces backed by reusable components, color tokens, and responsive rules."},{"step":"04","title":"Prototype & Dev Handoff","description":"We deliver clickable prototypes, interaction states, and organized Figma documentation ready for engineering."}]$j13p$::jsonb,
    $j13t$[{"name":"Landing Page & Conversion UX","price":"Custom Quote","period":"project scope","description":"High-converting desktop & mobile Figma layout designed for paid ads or product launches.","features":["Conversion wireframe & copy hierarchy","Responsive desktop & mobile UI screens","Interactive CTA & form states","Developer-ready Figma handoff"],"featured":false,"cta_label":"Get started","cta_url":"/contact"},{"name":"Web / Mobile App UI System","price":"Custom Quote","period":"project scope","description":"Multi-screen SaaS, dashboard, or mobile app design with clickable prototype.","features":["Core user flows & wireframes","High-fidelity UI for primary screens","Clickable stakeholder prototype","Component & style library in Figma"],"featured":true,"cta_label":"Get started","cta_url":"/contact"},{"name":"Full Product Design System","price":"Custom Quote","period":"project scope","description":"Comprehensive tokenized design system covering all app states, edge cases, and handoff.","features":["End-to-end UX audit & architecture","Tokenized multi-theme component library","Empty, loading & error state coverage","Direct engineering QA walkthroughs"],"featured":false,"cta_label":"Get started","cta_url":"/contact"}]$j13t$::jsonb,
    $j13f$[{"question":"Can we test the design before building the software?","answer":"Yes. Every UI/UX project includes an interactive clickable Figma prototype so your team can experience key user journeys before engineering begins."},{"question":"Can your team also build the Figma designs into production code?","answer":"Yes. Our web, mobile, and software engineers work directly with our designers so the shipped product matches the approved Figma system cleanly."},{"question":"Will the designs cover mobile and tablet views too?","answer":"Yes. We design responsive layouts across desktop, tablet, and mobile breakpoints so nothing breaks or feels cramped on smaller screens."}]$j13f$::jsonb,
    'UI/UX & Product Design Services | AYMO',
    'Research-backed wireframes, scalable Figma design systems, interactive prototypes, and developer-ready handoffs for SaaS dashboards, mobile apps, and.',
    'ui ux design, product design, figma design system, saas dashboard ui, prototyping, landing page design',
    'UI/UX & Product Design — AYMO DIGITAL',
    'Turn Complex Products Into Clean Interfaces Users Actually Enjoy. Research-backed wireframes, scalable Figma design systems, interactive prototypes, and.',
    '/portfolio/web/4.webp'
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

COMMIT;

-- Verify every field is populated on all 13 services:
SELECT
  sort_order,
  slug,
  title,
  (banner_image IS NOT NULL AND banner_image <> '') AS has_banner,
  array_length(features, 1) AS features_count,
  jsonb_array_length(process) AS process_count,
  jsonb_array_length(pricing_tiers) AS tiers_count,
  jsonb_array_length(faq) AS faq_count,
  (meta_title IS NOT NULL AND meta_title <> '') AS has_meta_title,
  (meta_description IS NOT NULL AND meta_description <> '') AS has_meta_desc,
  (meta_keywords IS NOT NULL AND meta_keywords <> '') AS has_meta_kw,
  (og_title IS NOT NULL AND og_title <> '') AS has_og_title,
  (og_description IS NOT NULL AND og_description <> '') AS has_og_desc,
  (og_image IS NOT NULL AND og_image <> '') AS has_og_img
FROM public.services
ORDER BY sort_order ASC;
