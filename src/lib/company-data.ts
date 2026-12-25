export type Director = {
  slug: string;
  name: string;
  initials: string;
  role: string;
  image: string;
  location: string;
  experience: string;
  shortBio: string;
  overview: string;
  responsibilities: string[];
  achievements: string[];
  personalMessage: string;
  whatsapp: string;
  email?: string;
  linkedin?: string;
  twitter?: string;
};

export type TeamMember = {
  slug?: string;
  name: string;
  initials: string;
  role: string;
  department: "Engineering" | "Growth" | "Design" | "Creative";
  image: string;
  experience: string;
  expertise: string[];
  bio: string;
};

export function slugifyName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const directors: Director[] = [
  {
    slug: "moez-rehman",
    name: "Moez Rehman",
    initials: "MR",
    role: "Founder & Managing Director",
    image: "/moez-rehman.jpg",
    location: "Islamabad (PKT) · GMT Overlap",
    experience: "8+ Years Growth & Systems Architecture",
    shortBio:
      "Leads growth strategy, full-stack systems architecture, and revenue-focused campaigns across the UK, Pakistan, and Gulf markets.",
    overview:
      "Moez architects high-converting revenue systems for ambitious businesses — from commercial acquisition funnel design to technical cloud infrastructure. Having engineered digital revenue for property developers, high-volume e-commerce brands, and B2B enterprises across the UK, Pakistan, and the Gulf, he brings rigorous strategic clarity that turns ad spend into verified, paying customers.",
    responsibilities: [
      "Growth Architecture & Funnel Strategy",
      "Technical Product Direction & Architecture",
      "Commercial Client Revenue Systems",
      "Paid Media Strategy & ROAS Accountability",
      "UK, Pakistan & International Market Expansion",
    ],
    achievements: [
      "Scaled multi-market acquisition funnels across UK, UAE, and Pakistan",
      "Led end-to-end delivery of custom CRM, ERP, and client portal systems",
      "Advised founders on turning ad spend into verified pipeline growth",
    ],
    personalMessage:
      "I started AYMO DIGITAL because I was tired of watching smart business owners burn substantial budgets on conventional agencies who optimize for billable hours, not client revenue. Every system we build, every campaign we deploy has one primary mission: delivering qualified buyers and real operational leverage into your business.",
    whatsapp: "",
    email: "",
  },
  {
    slug: "malaika-jahangir",
    name: "Malaika Jahangir",
    initials: "MJ",
    role: "Partner & Creative Director",
    image: "/malaika-jahangir.jpg",
    location: "Islamabad (PKT) · GMT Overlap",
    experience: "7+ Years Brand & Conversion UI/UX",
    shortBio:
      "Directs brand identity, visual production, and conversion-focused UI/UX so every digital experience turns attention into action.",
    overview:
      "Malaika leads brand identity, creative direction, and high-conversion UI/UX at AYMO DIGITAL. She combines cinema-grade visual aesthetics with deep consumer psychology — crafting digital interfaces and brand experiences that don't just look world-class, but are engineered to guide visitors smoothly from initial attention to confirmed commercial action.",
    responsibilities: [
      "Brand Identity & Creative Direction",
      "UI/UX Design & Conversion Architecture",
      "Visual Production, Motion & Video Standards",
      "Client Presentation & Pitch Design Systems",
      "Design Operations & Component Libraries",
    ],
    achievements: [
      "Built cohesive brand systems and design libraries for global clients",
      "Spearheaded conversion-first web and mobile interface redesigns",
      "Directed high-performing ad creative and visual storytelling standards",
    ],
    personalMessage:
      "Great design isn't surface decoration — it is the fastest, clearest path between a customer's problem and your commercial solution. We obsess over every typography choice, every micro-interaction, and every call-to-action placement because that is what turns an ordinary website into a predictable revenue engine.",
    whatsapp: "",
    email: "",
  },
];

export function directorBySlug(slug: string): Director | undefined {
  return directors.find((d) => d.slug === slug);
}

export const team: TeamMember[] = [
  {
    slug: "anas-satti",
    name: "Anas Satti",
    initials: "AS",
    role: "Lead Full-Stack Software Engineer",
    department: "Engineering",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80",
    experience: "6+ Years Full-Stack Engineering",
    expertise: ["Next.js", "React 19", "Node.js", "PostgreSQL", "TypeScript", "AWS"],
    bio: "Architects fast web platforms, custom CRMs, and scalable internal portals with clean TypeScript systems.",
  },
  {
    slug: "shafeeq-ahmad",
    name: "Shafeeq Ahmad",
    initials: "SA",
    role: "Performance Marketing Lead",
    department: "Growth",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&q=80",
    experience: "7+ Years Paid Media & Media Buying",
    expertise: ["Meta Ads", "Google Ads", "TikTok Ads", "ROAS Optimization"],
    bio: "Builds paid acquisition funnels across Meta and Google focused on qualified pipeline and real ROI.",
  },
  {
    slug: "adeela-rashid",
    name: "Adeela Rashid",
    initials: "AR",
    role: "Senior UI/UX & Product Designer",
    department: "Design",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=800&q=80",
    experience: "5+ Years Product & UI/UX Design",
    expertise: ["Figma", "Design Systems", "Conversion UX", "Mobile UX"],
    bio: "Designs clear, accessible interfaces and scalable component systems that guide users smoothly to action.",
  },
  {
    slug: "farhat-jabeen",
    name: "Farhat Jabeen",
    initials: "FJ",
    role: "Data Analytics & CRO Specialist",
    department: "Growth",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80",
    experience: "5+ Years Analytics & Conversion Optimization",
    expertise: ["GA4", "Server-Side CAPI", "A/B Testing", "Looker Studio"],
    bio: "Turns behavioral analytics and structured A/B tests into compounding conversion gains every month.",
  },
  {
    slug: "malik-hamza",
    name: "Malik Hamza",
    initials: "MH",
    role: "Senior Mobile App Architect",
    department: "Engineering",
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&q=80",
    experience: "6+ Years Mobile App Engineering",
    expertise: ["Flutter", "React Native", "iOS", "Android"],
    bio: "Builds smooth iOS and Android apps with reliable offline sync, crisp checkout flows, and fast releases.",
  },
  {
    slug: "sikandar-ali",
    name: "Sikandar Ali",
    initials: "SK",
    role: "Technical SEO & Programmatic Architect",
    department: "Growth",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&q=80",
    experience: "6+ Years Technical SEO & Web Vitals",
    expertise: ["Technical SEO", "Core Web Vitals", "Programmatic SEO", "Local Search"],
    bio: "Fixes technical crawl barriers and builds fast landing page architectures that compound organic traffic.",
  },
  {
    slug: "bilal-ahmad",
    name: "Bilal Ahmad",
    initials: "BA",
    role: "Creative Production & Motion Lead",
    department: "Creative",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=800&q=80",
    experience: "5+ Years Video Direction & Motion Graphics",
    expertise: ["Video Production", "Motion Graphics", "After Effects", "Short-Form Hooks"],
    bio: "Directs short-form video campaigns and motion graphics crafted to capture attention and build trust.",
  },
];
