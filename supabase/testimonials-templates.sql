-- AYMO DIGITAL — Draft Review Templates (Pakistani English, International English & Roman Urdu)
-- Note: Inserted with published = false so you can replace [Client Name] / [Company]
-- with real, verified client details inside /admin/testimonials before publishing live.
-- Completely idempotent (safe to run multiple times).

INSERT INTO public.testimonials (
  id,
  name,
  role_title,
  quote,
  stars,
  avatar_url,
  published,
  sort_order
)
VALUES
  -- ── Pakistani English (4 Drafts) ───────────────────────────────────────────
  (
    '11111111-1111-4111-8111-000000000001',
    '[Client Name — Lahore]',
    'Founder, [Company Name] · Lahore, Pakistan',
    'AYMO DIGITAL rebuilt our business website and connected every inquiry directly to WhatsApp and our sales sheet. Response time dropped dramatically and the site feels genuinely fast on mobile.',
    5,
    NULL,
    false,
    1
  ),
  (
    '11111111-1111-4111-8111-000000000002',
    '[Client Name — Karachi]',
    'Operations Director, [Company Name] · Karachi, Pakistan',
    'Our sales and inventory teams were stuck juggling spreadsheets before AYMO delivered our custom CRM & ERP portal. Everything runs in one clean dashboard now with proper staff permissions.',
    5,
    NULL,
    false,
    2
  ),
  (
    '11111111-1111-4111-8111-000000000003',
    '[Client Name — Islamabad]',
    'E-Commerce Manager, [Brand Name] · Islamabad, Pakistan',
    'They redesigned our online store with a much cleaner checkout flow and handled our paid ad campaigns alongside it. Weekly reporting was honest and easy for management to review.',
    5,
    NULL,
    false,
    3
  ),
  (
    '11111111-1111-4111-8111-000000000004',
    '[Client Name — Faisalabad]',
    'Managing Partner, [Company Name] · Faisalabad, Pakistan',
    'From branding and UI/UX prototypes to full web development, the AYMO team communicated clearly at every milestone and handed over full ownership of our accounts and source code.',
    5,
    NULL,
    false,
    4
  ),

  -- ── International English (4 Drafts) ───────────────────────────────────────
  (
    '11111111-1111-4111-8111-000000000005',
    '[Client Name — UK]',
    'Director, [Company Name] · United Kingdom',
    'Working across UK and PKT overlap hours was seamless. AYMO DIGITAL delivered a crisp, high-speed web application on schedule, with transparent sprint updates and clean documentation.',
    5,
    NULL,
    false,
    5
  ),
  (
    '11111111-1111-4111-8111-000000000006',
    '[Client Name — Dubai]',
    'Co-Founder, [Company Name] · Dubai, UAE',
    'We hired AYMO for a cross-platform mobile app and backend API. They kept the user experience minimal, handled App Store and Play Store readiness carefully, and stayed responsive after launch.',
    5,
    NULL,
    false,
    6
  ),
  (
    '11111111-1111-4111-8111-000000000007',
    '[Client Name — USA]',
    'Head of Growth, [Company Name] · United States',
    'Instead of vanity metrics, AYMO focused on technical SEO, conversion tracking, and landing page clarity. Our team finally knows which campaigns bring qualified inquiries.',
    5,
    NULL,
    false,
    7
  ),
  (
    '11111111-1111-4111-8111-000000000008',
    '[Client Name — Europe]',
    'Product Lead, [Company Name] · Europe',
    'Their UI/UX process saved us weeks of rework. Every flow was prototyped clearly before development started, and the custom admin panel made daily operations effortless for our staff.',
    5,
    NULL,
    false,
    8
  ),

  -- ── Roman Urdu (4 Drafts) ──────────────────────────────────────────────────
  (
    '11111111-1111-4111-8111-000000000009',
    '[Client Name — Lahore]',
    'Owner, [Brand Name] · Lahore',
    'AYMO DIGITAL ne hamari website aur online store bilkul fast aur clean banaya. Mobile par checkout bohat smooth ho gaya hai aur WhatsApp integration ki wajah se koi lead miss nahi hoti.',
    5,
    NULL,
    false,
    9
  ),
  (
    '11111111-1111-4111-8111-000000000010',
    '[Client Name — Karachi]',
    'Founder, [Company Name] · Karachi',
    'Pehle hamara sara record WhatsApp aur Excel mein bikhra rehta tha. Inhon ne hamara custom CRM aur admin dashboard bana diya, ab staff ki performance aur orders sab ek jagah clear nazar aate hain.',
    5,
    NULL,
    false,
    10
  ),
  (
    '11111111-1111-4111-8111-000000000011',
    '[Client Name — Islamabad]',
    'Marketing Lead, [Company Name] · Islamabad',
    'In ki paid ads aur SEO strategy mein sab se achi baat honesty aur clear reporting hai. Har hafte asli numbers milte hain aur saare ad accounts ka control 100% hamare paas hi rehta hai.',
    5,
    NULL,
    false,
    11
  ),
  (
    '11111111-1111-4111-8111-000000000012',
    '[Client Name — Dubai / PK]',
    'Director, [Company Name] · Dubai / Pakistan',
    'Time par delivery aur proper communication! Branding se lekar mobile app aur AI automation tak team ne har cheez professional tareeqe se handle ki aur launch ke baad bhi full support diya.',
    5,
    NULL,
    false,
    12
  )
ON CONFLICT (id) DO NOTHING;

-- Verify inserted rows:
SELECT sort_order, name, role_title, stars, published
FROM public.testimonials
ORDER BY sort_order ASC;

-- Optional: AFTER replacing [Client Name] / [Company Name] with real verified clients,
-- you can publish specific verified rows from /admin/testimonials or via:
-- UPDATE public.testimonials SET published = true WHERE id = '11111111-1111-4111-8111-000000000001';
