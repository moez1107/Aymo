-- =============================================================================
-- AYMO DIGITAL — COMPLETE A-TO-Z MIGRATION (/supabase/aymo-migration.sql)
-- =============================================================================
-- MERGED FROM EVERY SQL FILE IN /supabase/:
--   1. full-setup.sql                  (66 base tables, functions, triggers, RLS, storage buckets, realtime, email templates)
--   2. migrations/20260823163052_*.sql (Security hardening: private media, page_sections, team_members column grant)
--   3. seo-enterprise-setup.sql        (All 16 SEO, AEO, GEO & analytics tables + initial records)
--   4. aymo.sql                        (site_settings, Dual-2FA 4 tables, Backups 2 tables, API Vault + Automations + Contracts + Change Requests 4 tables, Tracking Pixels RLS, Staff Projects/Clients RLS + my_assigned_projects() RPC)
--   5. data.sql                        (Complete seed data across 21 tables: portfolio, case studies, blog, pricing, FAQs, stats, leads, bookings, quotes, clients, projects, milestones, invoices, payments, etc.)
--   6. sync-services.sql               (All 13 services with ALL 23 fields filled: features, process, pricing tiers, FAQs, SEO & OG metadata)
--   7. testimonials-templates.sql      (12 draft review templates: Pakistani English, International English & Roman Urdu — published=false)
--   8. PostgREST schema reload         (NOTIFY pgrst, 'reload schema') + full verification summary
--
-- HOW TO RUN ON A BRAND-NEW SUPABASE PROJECT:
--   1. Supabase Dashboard -> SQL Editor -> New query
--   2. Paste this entire file -> Click Run
--   3. Check the single verification row returned at the bottom
--   4. Make your own login user an admin by running (replace email):
--      INSERT INTO public.user_roles (user_id, role)
--      SELECT id, 'admin'::public.app_role FROM auth.users
--      WHERE email = 'aymo.digital2801@gmail.com'
--      ON CONFLICT (user_id, role) DO NOTHING;
--   5. Set your NEW project keys in hosting env (Vercel / server):
--      - VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY (browser)
--      - SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY (server)
--
-- NOTE: Live runtime records created ONLY inside the old Lovable DB (e.g.
--   auth.users logins, live client chats, uploaded Storage files) are NOT in
--   Git and must be exported separately if you want to copy them over.
-- =============================================================================


-- #############################################################################
-- PART 1: FULL BASE SCHEMA (supabase/full-setup.sql)
-- #############################################################################
-- =============================================================================
-- AM Enterprise LLC — COMPLETE DATABASE SETUP (A to Z)
-- Run this ONE file on a fresh Supabase project (SQL Editor) and everything
-- (public website, admin panel, client portal) will work.
--
-- HOW TO RUN
--   1. Supabase Dashboard -> SQL Editor -> New query
--   2. Paste this whole file -> Run
--   3. Go to the bottom section "STEP 2 / STEP 3" and run those two small
--      snippets to create your admin user and link a client portal account.
--
-- -----------------------------------------------------------------------------
-- ROLES / ACCESS MODEL (yeh sab se important hissa hai)
-- -----------------------------------------------------------------------------
--   anon          = logged-out website visitor.  Sirf published content parh
--                   sakta hai + forms submit kar sakta hai.
--   authenticated = logged-in user (client ya admin).
--   admin         = row in public.user_roles with role = 'admin'.
--                   Poore admin panel ka access, har table par full CRUD.
--   client        = row in public.portal_clients whose user_id = auth.uid().
--                   Sirf apna hi data dekh sakta hai (projects, tasks,
--                   invoices, messages, documents, notifications, support).
--
--   Helper functions:
--     public.has_role(uid, 'admin')  -> admin check (used by every admin policy)
--     public.is_my_client(client_id) -> "kya yeh row mere client account ki hai"
--
--   IMPORTANT: agar client login to ho jaye lekin data na dikhe, to 99% wajah
--   yeh hoti hai ke portal_clients.user_id NULL hai (auth user se link nahi).
--   Neeche STEP 3 wali query us ko fix kar deti hai.
--
-- -----------------------------------------------------------------------------
-- TABLES — kis table ka kya kaam hai
-- -----------------------------------------------------------------------------
--  PUBLIC WEBSITE CONTENT (anon read where published = true, admin full CRUD)
--   services            – service cards + dedicated service page ka poora data
--                         (features, process, faq, pricing_tiers, SEO fields)
--   portfolio           – portfolio / work items
--   case_studies        – detailed case studies
--   blog_posts          – blog articles (slug, content, SEO fields)
--   testimonials        – client reviews (stars, quote, avatar)
--   team_members        – team profiles (email column public par hide hota hai)
--   clients             – client logos strip
--   faqs                – FAQ accordion items
--   pricing_plans       – pricing table plans
--   process_steps       – "how we work" steps
--   stats               – counter numbers (projects, clients, etc.)
--   page_sections       – page builder: kaunsa section on/off + settings
--   page_seo            – per-page SEO (title, description, keywords, OG, canonical)
--   tracking_pixels     – Google / Meta / TikTok / LinkedIn etc. pixel codes
--   calculator_options  – price calculator ke options (USD + PKR)
--
--  LEADS & FORMS (anon INSERT with validation, admin read/manage)
--   contact_messages    – contact form
--   quote_requests      – quote form
--   bookings            – meeting bookings
--   newsletter_subscribers – newsletter emails
--   site_audits         – free website audit requests + scores/findings
--   leads / lead_notes  – CRM pipeline (stage, value, follow-up)
--   analytics_events    – lightweight pageview / event tracking
--   email_templates / email_log – transactional email templates & send log
--
--  CLIENT PORTAL (client apna data, admin sab kuch)
--   portal_clients      – portal account  (user_id -> auth.users.id)  << KEY
--   projects            – client ke projects (status, progress, budget)
--   project_milestones  – project ke milestones
--   project_files       – project files
--   client_tasks        – tasks board (status, priority, progress)
--   client_messages     – admin -> client messages (client mark-as-read kar sakta hai)
--   client_notifications– portal notifications (client mark-as-read kar sakta hai)
--   client_documents    – shared documents (storage URLs)
--   client_activities   – activity feed (read-only for client)
--   support_requests    – support tickets (client create kare, admin reply kare)
--   proposals / invoices– quotes & billing (share_token se public share link)
--
--  ACCESS CONTROL
--   user_roles          – (user_id, role) — roles kabhi bhi profile table me
--                         store nahi karne chahiye, isi liye alag table hai.
--
-- =============================================================================
-- STEP 1 — SCHEMA, GRANTS, RLS POLICIES, TRIGGERS  (sab kuch neeche hai)
-- =============================================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.9

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
-- [PG15/16 compat] SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET escape_string_warning = off;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA IF NOT EXISTS public;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--



--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

DO $$
BEGIN
  CREATE TYPE public.app_role AS ENUM (
      'admin',
      'user'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;


--
-- Name: handle_new_user_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION public.handle_new_user_role() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;


--
-- Name: is_my_client(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION public.is_my_client(_client_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.portal_clients c
    WHERE c.id = _client_id AND c.user_id = auth.uid() AND c.active = true
  )
$$;
REVOKE ALL ON FUNCTION public.is_my_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_client(uuid) TO authenticated, service_role;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: analytics_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.analytics_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    path text NOT NULL,
    event text DEFAULT 'pageview'::text NOT NULL,
    session_id text,
    referrer text,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: blog_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.blog_posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    excerpt text DEFAULT ''::text,
    content text DEFAULT ''::text,
    cover_url text,
    author text DEFAULT 'Adphira Team'::text,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    published_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    meta_title text,
    meta_description text,
    meta_keywords text,
    og_title text,
    og_description text,
    og_image text
);

ALTER TABLE ONLY public.blog_posts REPLICA IDENTITY FULL;


--
-- Name: bookings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.bookings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    company text,
    service text,
    preferred_date date,
    preferred_time text,
    meeting_type text,
    notes text,
    is_read boolean DEFAULT false NOT NULL,
    status text DEFAULT 'new'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: calculator_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.calculator_options (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    service text NOT NULL,
    label text NOT NULL,
    description text,
    price_usd numeric DEFAULT 0 NOT NULL,
    price_pkr numeric DEFAULT 0 NOT NULL,
    is_base boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: case_studies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.case_studies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    client text DEFAULT ''::text,
    category text DEFAULT 'Case Study'::text,
    cover_url text,
    summary text DEFAULT ''::text,
    results text DEFAULT ''::text,
    link_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.case_studies REPLICA IDENTITY FULL;


--
-- Name: client_activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.client_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    action text NOT NULL,
    description text,
    actor text DEFAULT 'system'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: client_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.client_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    project_id uuid,
    name text NOT NULL,
    description text,
    file_type text,
    file_size integer,
    url text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: client_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.client_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    subject text NOT NULL,
    body text NOT NULL,
    sender text DEFAULT 'AM Enterprise Team'::text NOT NULL,
    important boolean DEFAULT false NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: client_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.client_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    title text NOT NULL,
    body text,
    kind text DEFAULT 'info'::text NOT NULL,
    link text,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: client_tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.client_tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    project_id uuid,
    title text NOT NULL,
    description text,
    status text DEFAULT 'todo'::text NOT NULL,
    priority text DEFAULT 'medium'::text NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    assignee text,
    due_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    logo_url text,
    website_url text,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.clients REPLICA IDENTITY FULL;


--
-- Name: contact_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.contact_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    subject text DEFAULT ''::text NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.email_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    to_email text NOT NULL,
    subject text NOT NULL,
    template_key text,
    status text DEFAULT 'sent'::text NOT NULL,
    error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: email_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.email_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key text NOT NULL,
    label text NOT NULL,
    subject text NOT NULL,
    body_html text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: faqs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.faqs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    category text DEFAULT 'General'::text,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.faqs REPLICA IDENTITY FULL;


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    proposal_id uuid,
    client_id uuid,
    number text NOT NULL,
    client_name text NOT NULL,
    client_email text,
    currency text DEFAULT 'USD'::text NOT NULL,
    items jsonb DEFAULT '[]'::jsonb NOT NULL,
    subtotal numeric DEFAULT 0 NOT NULL,
    tax numeric DEFAULT 0 NOT NULL,
    total numeric DEFAULT 0 NOT NULL,
    amount_paid numeric DEFAULT 0 NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    payment_method text DEFAULT 'card'::text NOT NULL,
    due_date date,
    paid_at timestamp with time zone,
    notes text,
    share_token text DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lead_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.lead_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lead_id uuid NOT NULL,
    body text NOT NULL,
    kind text DEFAULT 'note'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    company text,
    service text,
    source text DEFAULT 'website'::text NOT NULL,
    value_usd numeric DEFAULT 0 NOT NULL,
    stage text DEFAULT 'new'::text NOT NULL,
    priority text DEFAULT 'medium'::text NOT NULL,
    notes text,
    next_follow_up date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: newsletter_subscribers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    source text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: page_sections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.page_sections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    page text DEFAULT '/'::text NOT NULL,
    section_key text NOT NULL,
    label text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: page_seo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.page_seo (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    path text NOT NULL,
    label text NOT NULL,
    meta_title text,
    meta_description text,
    meta_keywords text,
    og_title text,
    og_description text,
    og_image text,
    canonical_url text,
    noindex boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: portal_clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.portal_clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    name text NOT NULL,
    email text NOT NULL,
    company text,
    phone text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: portfolio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.portfolio (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    image_url text,
    link_url text,
    featured boolean DEFAULT false NOT NULL,
    published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.portfolio REPLICA IDENTITY FULL;


--
-- Name: pricing_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.pricing_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    price text DEFAULT '$0'::text NOT NULL,
    price_period text DEFAULT '/mo'::text,
    description text DEFAULT ''::text,
    features text[] DEFAULT '{}'::text[] NOT NULL,
    cta_label text DEFAULT 'Get Started'::text,
    cta_url text DEFAULT '/contact'::text,
    featured boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.pricing_plans REPLICA IDENTITY FULL;


--
-- Name: process_steps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.process_steps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    step_number text DEFAULT '01'::text NOT NULL,
    title text NOT NULL,
    description text DEFAULT ''::text,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.process_steps REPLICA IDENTITY FULL;


--
-- Name: project_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.project_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    name text NOT NULL,
    url text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: project_milestones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.project_milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    status text DEFAULT 'pending'::text NOT NULL,
    due_date date,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid,
    title text NOT NULL,
    service text,
    status text DEFAULT 'planning'::text NOT NULL,
    progress integer DEFAULT 0 NOT NULL,
    start_date date,
    due_date date,
    budget_usd numeric DEFAULT 0 NOT NULL,
    summary text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: proposals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.proposals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lead_id uuid,
    client_id uuid,
    title text NOT NULL,
    client_name text NOT NULL,
    client_email text,
    currency text DEFAULT 'USD'::text NOT NULL,
    items jsonb DEFAULT '[]'::jsonb NOT NULL,
    subtotal numeric DEFAULT 0 NOT NULL,
    discount numeric DEFAULT 0 NOT NULL,
    total numeric DEFAULT 0 NOT NULL,
    notes text,
    status text DEFAULT 'draft'::text NOT NULL,
    valid_until date,
    share_token text DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) NOT NULL,
    viewed_at timestamp with time zone,
    accepted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: quote_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.quote_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    phone text,
    company text,
    service text,
    budget text,
    timeline text,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    status text DEFAULT 'new'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: services; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.services (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    icon text DEFAULT 'Sparkles'::text NOT NULL,
    tags text[] DEFAULT '{}'::text[] NOT NULL,
    gradient text DEFAULT 'light'::text NOT NULL,
    featured boolean DEFAULT false NOT NULL,
    published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    slug text,
    long_description text,
    hero_image text,
    banner_image text,
    features text[] DEFAULT '{}'::text[] NOT NULL,
    faq jsonb DEFAULT '[]'::jsonb NOT NULL,
    process jsonb DEFAULT '[]'::jsonb NOT NULL,
    pricing_tiers jsonb DEFAULT '[]'::jsonb NOT NULL,
    meta_title text,
    meta_description text,
    meta_keywords text,
    og_title text,
    og_description text,
    og_image text
);

ALTER TABLE ONLY public.services REPLICA IDENTITY FULL;


--
-- Name: site_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.site_audits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    url text NOT NULL,
    name text,
    email text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    score_overall integer,
    scores jsonb DEFAULT '{}'::jsonb NOT NULL,
    findings jsonb DEFAULT '[]'::jsonb NOT NULL,
    summary text,
    sent_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.stats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    label text NOT NULL,
    value text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.stats REPLICA IDENTITY FULL;


--
-- Name: support_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.support_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    subject text NOT NULL,
    message text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    priority text DEFAULT 'normal'::text NOT NULL,
    reply text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: team_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.team_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text,
    role_title text DEFAULT ''::text NOT NULL,
    department text DEFAULT 'Engineering'::text,
    bio text DEFAULT ''::text NOT NULL,
    long_bio text DEFAULT ''::text,
    photo_url text,
    location text DEFAULT ''::text,
    experience text DEFAULT ''::text,
    expertise text[] DEFAULT '{}'::text[] NOT NULL,
    achievements text[] DEFAULT '{}'::text[] NOT NULL,
    personal_message text DEFAULT ''::text,
    email text,
    phone text,
    linkedin_url text,
    twitter_url text,
    is_director boolean DEFAULT false NOT NULL,
    published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.team_members REPLICA IDENTITY FULL;


--
-- Name: testimonials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.testimonials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    role_title text DEFAULT ''::text NOT NULL,
    quote text NOT NULL,
    stars integer DEFAULT 5 NOT NULL,
    avatar_url text,
    published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.testimonials REPLICA IDENTITY FULL;


--
-- Name: tracking_pixels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.tracking_pixels (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider text NOT NULL,
    label text,
    pixel_id text,
    verification_code text,
    head_code text,
    body_code text,
    enabled boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE IF NOT EXISTS public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


-- =============================================================================
-- Schema sync: ensure all base columns exist on legacy databases
-- (Safe when re-running on an existing Supabase project where older table
-- versions exist without newer columns like newsletter_subscribers.source.)
-- =============================================================================

ALTER TABLE public.analytics_events
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS path text,
  ADD COLUMN IF NOT EXISTS event text DEFAULT 'pageview'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS referrer text,
  ADD COLUMN IF NOT EXISTS meta jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS excerpt text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS content text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS author text DEFAULT 'Adphira Team'::text,
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS published_at timestamp with time zone DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS meta_description text,
  ADD COLUMN IF NOT EXISTS meta_keywords text,
  ADD COLUMN IF NOT EXISTS og_title text,
  ADD COLUMN IF NOT EXISTS og_description text,
  ADD COLUMN IF NOT EXISTS og_image text;

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS preferred_date date,
  ADD COLUMN IF NOT EXISTS preferred_time text,
  ADD COLUMN IF NOT EXISTS meeting_type text,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'new'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.calculator_options
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS price_usd numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS price_pkr numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS is_base boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.case_studies
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS client text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'Case Study'::text,
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS summary text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS results text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS link_url text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.client_activities
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS action text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS actor text DEFAULT 'system'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.client_documents
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS project_id uuid,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS file_type text,
  ADD COLUMN IF NOT EXISTS file_size integer,
  ADD COLUMN IF NOT EXISTS url text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.client_messages
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS sender text DEFAULT 'AM Enterprise Team'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS important boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.client_notifications
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS kind text DEFAULT 'info'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS link text,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.client_tasks
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS project_id uuid,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'todo'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS assignee text,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS website_url text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS subject text DEFAULT ''::text NOT NULL,
  ADD COLUMN IF NOT EXISTS message text,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.email_log
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS to_email text,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS template_key text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'sent'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS error text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.email_templates
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS key text,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS body_html text,
  ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.faqs
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS question text,
  ADD COLUMN IF NOT EXISTS answer text,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'General'::text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS proposal_id uuid,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS number text,
  ADD COLUMN IF NOT EXISTS client_name text,
  ADD COLUMN IF NOT EXISTS client_email text,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS items jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS subtotal numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS tax numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS total numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS amount_paid numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'card'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS paid_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS share_token text DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.lead_notes
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS lead_id uuid,
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS kind text DEFAULT 'note'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS source text DEFAULT 'website'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS value_usd numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS stage text DEFAULT 'new'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'medium'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS next_follow_up date,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.newsletter_subscribers
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.page_sections
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS page text DEFAULT '/'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS section_key text,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS settings jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.page_seo
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS path text,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS meta_description text,
  ADD COLUMN IF NOT EXISTS meta_keywords text,
  ADD COLUMN IF NOT EXISTS og_title text,
  ADD COLUMN IF NOT EXISTS og_description text,
  ADD COLUMN IF NOT EXISTS og_image text,
  ADD COLUMN IF NOT EXISTS canonical_url text,
  ADD COLUMN IF NOT EXISTS noindex boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.portal_clients
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS user_id uuid,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.portfolio
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS description text DEFAULT ''::text NOT NULL,
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS link_url text,
  ADD COLUMN IF NOT EXISTS featured boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.pricing_plans
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS price text DEFAULT '$0'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS price_period text DEFAULT '/mo'::text,
  ADD COLUMN IF NOT EXISTS description text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS features text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS cta_label text DEFAULT 'Get Started'::text,
  ADD COLUMN IF NOT EXISTS cta_url text DEFAULT '/contact'::text,
  ADD COLUMN IF NOT EXISTS featured boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.process_steps
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS step_number text DEFAULT '01'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS description text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.project_files
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS project_id uuid,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS url text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.project_milestones
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS project_id uuid,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'planning'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS progress integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS budget_usd numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.proposals
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS lead_id uuid,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS client_name text,
  ADD COLUMN IF NOT EXISTS client_email text,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS items jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS subtotal numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS discount numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS total numeric DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'draft'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS valid_until date,
  ADD COLUMN IF NOT EXISTS share_token text DEFAULT encode(extensions.gen_random_bytes(16), 'hex'::text) NOT NULL,
  ADD COLUMN IF NOT EXISTS viewed_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS accepted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.quote_requests
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS service text,
  ADD COLUMN IF NOT EXISTS budget text,
  ADD COLUMN IF NOT EXISTS timeline text,
  ADD COLUMN IF NOT EXISTS message text,
  ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'new'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS icon text DEFAULT 'Sparkles'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS gradient text DEFAULT 'light'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS featured boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS long_description text,
  ADD COLUMN IF NOT EXISTS hero_image text,
  ADD COLUMN IF NOT EXISTS banner_image text,
  ADD COLUMN IF NOT EXISTS features text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS faq jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS process jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS pricing_tiers jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS meta_description text,
  ADD COLUMN IF NOT EXISTS meta_keywords text,
  ADD COLUMN IF NOT EXISTS og_title text,
  ADD COLUMN IF NOT EXISTS og_description text,
  ADD COLUMN IF NOT EXISTS og_image text;

ALTER TABLE public.site_audits
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS url text,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS score_overall integer,
  ADD COLUMN IF NOT EXISTS scores jsonb DEFAULT '{}'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS findings jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS summary text,
  ADD COLUMN IF NOT EXISTS sent_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.stats
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS value text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.support_requests
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS client_id uuid,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS message text,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'open'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal'::text NOT NULL,
  ADD COLUMN IF NOT EXISTS reply text,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS role_title text DEFAULT ''::text NOT NULL,
  ADD COLUMN IF NOT EXISTS department text DEFAULT 'Engineering'::text,
  ADD COLUMN IF NOT EXISTS bio text DEFAULT ''::text NOT NULL,
  ADD COLUMN IF NOT EXISTS long_bio text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS location text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS experience text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS expertise text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS achievements text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS personal_message text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS linkedin_url text,
  ADD COLUMN IF NOT EXISTS twitter_url text,
  ADD COLUMN IF NOT EXISTS is_director boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.testimonials
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS role_title text DEFAULT ''::text NOT NULL,
  ADD COLUMN IF NOT EXISTS quote text,
  ADD COLUMN IF NOT EXISTS stars integer DEFAULT 5 NOT NULL,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS published boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.tracking_pixels
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS pixel_id text,
  ADD COLUMN IF NOT EXISTS verification_code text,
  ADD COLUMN IF NOT EXISTS head_code text,
  ADD COLUMN IF NOT EXISTS body_code text,
  ADD COLUMN IF NOT EXISTS enabled boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now() NOT NULL;

ALTER TABLE public.user_roles
  ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid() NOT NULL,
  ADD COLUMN IF NOT EXISTS user_id uuid,
  ADD COLUMN IF NOT EXISTS role public.app_role,
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT now() NOT NULL;


--
-- Name: analytics_events analytics_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.analytics_events
    ADD CONSTRAINT analytics_events_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: blog_posts blog_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.blog_posts
    ADD CONSTRAINT blog_posts_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: blog_posts blog_posts_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.blog_posts
    ADD CONSTRAINT blog_posts_slug_key UNIQUE (slug);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: bookings bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: calculator_options calculator_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.calculator_options
    ADD CONSTRAINT calculator_options_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: case_studies case_studies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.case_studies
    ADD CONSTRAINT case_studies_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_activities client_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_activities
    ADD CONSTRAINT client_activities_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_documents client_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_messages client_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_messages
    ADD CONSTRAINT client_messages_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_notifications client_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_notifications
    ADD CONSTRAINT client_notifications_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_tasks client_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_tasks
    ADD CONSTRAINT client_tasks_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: contact_messages contact_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.contact_messages
    ADD CONSTRAINT contact_messages_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: email_log email_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.email_log
    ADD CONSTRAINT email_log_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: email_templates email_templates_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT email_templates_key_key UNIQUE (key);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: email_templates email_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.email_templates
    ADD CONSTRAINT email_templates_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: faqs faqs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.faqs
    ADD CONSTRAINT faqs_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: lead_notes lead_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: leads leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: newsletter_subscribers newsletter_subscribers_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_email_key UNIQUE (email);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: newsletter_subscribers newsletter_subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: page_sections page_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.page_sections
    ADD CONSTRAINT page_sections_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: page_seo page_seo_path_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.page_seo
    ADD CONSTRAINT page_seo_path_key UNIQUE (path);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: page_seo page_seo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.page_seo
    ADD CONSTRAINT page_seo_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: portal_clients portal_clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.portal_clients
    ADD CONSTRAINT portal_clients_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: portfolio portfolio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.portfolio
    ADD CONSTRAINT portfolio_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: pricing_plans pricing_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.pricing_plans
    ADD CONSTRAINT pricing_plans_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: process_steps process_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.process_steps
    ADD CONSTRAINT process_steps_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: project_files project_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: project_milestones project_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: proposals proposals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: quote_requests quote_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.quote_requests
    ADD CONSTRAINT quote_requests_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: site_audits site_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.site_audits
    ADD CONSTRAINT site_audits_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: stats stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.stats
    ADD CONSTRAINT stats_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: support_requests support_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.support_requests
    ADD CONSTRAINT support_requests_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: team_members team_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: testimonials testimonials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.testimonials
    ADD CONSTRAINT testimonials_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: tracking_pixels tracking_pixels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.tracking_pixels
    ADD CONSTRAINT tracking_pixels_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: analytics_events_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON public.analytics_events USING btree (created_at DESC);


--
-- Name: services_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX IF NOT EXISTS services_slug_key ON public.services USING btree (slug);


--
-- Name: bookings bookings_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS bookings_updated_at ON public.bookings;
CREATE TRIGGER bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: calculator_options calc_options_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS calc_options_updated ON public.calculator_options;
CREATE TRIGGER calc_options_updated BEFORE UPDATE ON public.calculator_options FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: client_documents client_documents_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS client_documents_updated ON public.client_documents;
CREATE TRIGGER client_documents_updated BEFORE UPDATE ON public.client_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: client_messages client_messages_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS client_messages_updated ON public.client_messages;
CREATE TRIGGER client_messages_updated BEFORE UPDATE ON public.client_messages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: client_notifications client_notifications_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS client_notifications_updated ON public.client_notifications;
CREATE TRIGGER client_notifications_updated BEFORE UPDATE ON public.client_notifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: client_tasks client_tasks_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS client_tasks_updated ON public.client_tasks;
CREATE TRIGGER client_tasks_updated BEFORE UPDATE ON public.client_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: email_templates email_templates_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS email_templates_updated ON public.email_templates;
CREATE TRIGGER email_templates_updated BEFORE UPDATE ON public.email_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: invoices invoices_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS invoices_updated ON public.invoices;
CREATE TRIGGER invoices_updated BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: leads leads_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS leads_updated ON public.leads;
CREATE TRIGGER leads_updated BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: project_milestones milestones_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS milestones_updated ON public.project_milestones;
CREATE TRIGGER milestones_updated BEFORE UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: page_sections page_sections_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS page_sections_updated ON public.page_sections;
CREATE TRIGGER page_sections_updated BEFORE UPDATE ON public.page_sections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: portal_clients portal_clients_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS portal_clients_updated ON public.portal_clients;
CREATE TRIGGER portal_clients_updated BEFORE UPDATE ON public.portal_clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: portfolio portfolio_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS portfolio_updated ON public.portfolio;
CREATE TRIGGER portfolio_updated BEFORE UPDATE ON public.portfolio FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: projects projects_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS projects_updated ON public.projects;
CREATE TRIGGER projects_updated BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: proposals proposals_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS proposals_updated ON public.proposals;
CREATE TRIGGER proposals_updated BEFORE UPDATE ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: quote_requests quote_requests_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS quote_requests_updated_at ON public.quote_requests;
CREATE TRIGGER quote_requests_updated_at BEFORE UPDATE ON public.quote_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: services services_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS services_updated ON public.services;
CREATE TRIGGER services_updated BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: site_audits site_audits_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS site_audits_updated ON public.site_audits;
CREATE TRIGGER site_audits_updated BEFORE UPDATE ON public.site_audits FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: support_requests support_requests_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS support_requests_updated ON public.support_requests;
CREATE TRIGGER support_requests_updated BEFORE UPDATE ON public.support_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: team_members team_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS team_updated ON public.team_members;
CREATE TRIGGER team_updated BEFORE UPDATE ON public.team_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: testimonials testimonials_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS testimonials_updated ON public.testimonials;
CREATE TRIGGER testimonials_updated BEFORE UPDATE ON public.testimonials FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: tracking_pixels tracking_pixels_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS tracking_pixels_updated_at ON public.tracking_pixels;
CREATE TRIGGER tracking_pixels_updated_at BEFORE UPDATE ON public.tracking_pixels FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: blog_posts trg_blog_posts_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_blog_posts_updated ON public.blog_posts;
CREATE TRIGGER trg_blog_posts_updated BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: case_studies trg_cases_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_cases_updated ON public.case_studies;
CREATE TRIGGER trg_cases_updated BEFORE UPDATE ON public.case_studies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: clients trg_clients_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_clients_updated ON public.clients;
CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: faqs trg_faqs_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_faqs_updated ON public.faqs;
CREATE TRIGGER trg_faqs_updated BEFORE UPDATE ON public.faqs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: page_seo trg_page_seo_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_page_seo_updated ON public.page_seo;
CREATE TRIGGER trg_page_seo_updated BEFORE UPDATE ON public.page_seo FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: pricing_plans trg_pricing_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_pricing_updated ON public.pricing_plans;
CREATE TRIGGER trg_pricing_updated BEFORE UPDATE ON public.pricing_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: process_steps trg_process_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_process_updated ON public.process_steps;
CREATE TRIGGER trg_process_updated BEFORE UPDATE ON public.process_steps FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: stats trg_stats_updated; Type: TRIGGER; Schema: public; Owner: -
--

DROP TRIGGER IF EXISTS trg_stats_updated ON public.stats;
CREATE TRIGGER trg_stats_updated BEFORE UPDATE ON public.stats FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: client_activities client_activities_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_activities
    ADD CONSTRAINT client_activities_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_documents client_documents_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_documents client_documents_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_messages client_messages_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_messages
    ADD CONSTRAINT client_messages_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_notifications client_notifications_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_notifications
    ADD CONSTRAINT client_notifications_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_tasks client_tasks_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_tasks
    ADD CONSTRAINT client_tasks_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: client_tasks client_tasks_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.client_tasks
    ADD CONSTRAINT client_tasks_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: invoices invoices_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: invoices invoices_proposal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_proposal_id_fkey FOREIGN KEY (proposal_id) REFERENCES public.proposals(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: lead_notes lead_notes_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: project_files project_files_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.project_files
    ADD CONSTRAINT project_files_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: project_milestones project_milestones_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: projects projects_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: proposals proposals_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: proposals proposals_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.proposals
    ADD CONSTRAINT proposals_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: support_requests support_requests_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.support_requests
    ADD CONSTRAINT support_requests_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.portal_clients(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

DO $$
BEGIN
  ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object OR duplicate_table OR invalid_table_definition THEN NULL;
END $$;


--
-- Name: bookings Admins delete bookings; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins delete bookings" ON public.bookings;
CREATE POLICY "Admins delete bookings" ON public.bookings FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: contact_messages Admins delete messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins delete messages" ON public.contact_messages;
CREATE POLICY "Admins delete messages" ON public.contact_messages FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: quote_requests Admins delete quotes; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins delete quotes" ON public.quote_requests;
CREATE POLICY "Admins delete quotes" ON public.quote_requests FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: newsletter_subscribers Admins delete subs; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins delete subs" ON public.newsletter_subscribers;
CREATE POLICY "Admins delete subs" ON public.newsletter_subscribers FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins manage all roles; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage all roles" ON public.user_roles;
CREATE POLICY "Admins manage all roles" ON public.user_roles TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: site_audits Admins manage audits; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage audits" ON public.site_audits;
CREATE POLICY "Admins manage audits" ON public.site_audits TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: client_activities Admins manage client activities; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage client activities" ON public.client_activities;
CREATE POLICY "Admins manage client activities" ON public.client_activities TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: client_documents Admins manage client documents; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage client documents" ON public.client_documents;
CREATE POLICY "Admins manage client documents" ON public.client_documents TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: client_messages Admins manage client messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage client messages" ON public.client_messages;
CREATE POLICY "Admins manage client messages" ON public.client_messages TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: client_notifications Admins manage client notifications; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage client notifications" ON public.client_notifications;
CREATE POLICY "Admins manage client notifications" ON public.client_notifications TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: client_tasks Admins manage client tasks; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage client tasks" ON public.client_tasks;
CREATE POLICY "Admins manage client tasks" ON public.client_tasks TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: email_templates Admins manage email templates; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage email templates" ON public.email_templates;
CREATE POLICY "Admins manage email templates" ON public.email_templates TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: invoices Admins manage invoices; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage invoices" ON public.invoices;
CREATE POLICY "Admins manage invoices" ON public.invoices TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: lead_notes Admins manage lead notes; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage lead notes" ON public.lead_notes;
CREATE POLICY "Admins manage lead notes" ON public.lead_notes TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: leads Admins manage leads; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage leads" ON public.leads;
CREATE POLICY "Admins manage leads" ON public.leads TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: project_milestones Admins manage milestones; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage milestones" ON public.project_milestones;
CREATE POLICY "Admins manage milestones" ON public.project_milestones TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: calculator_options Admins manage options; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage options" ON public.calculator_options;
CREATE POLICY "Admins manage options" ON public.calculator_options TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: tracking_pixels Admins manage pixels; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage pixels" ON public.tracking_pixels;
CREATE POLICY "Admins manage pixels" ON public.tracking_pixels TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: portal_clients Admins manage portal clients; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage portal clients" ON public.portal_clients;
CREATE POLICY "Admins manage portal clients" ON public.portal_clients TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: project_files Admins manage project files; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage project files" ON public.project_files;
CREATE POLICY "Admins manage project files" ON public.project_files TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: projects Admins manage projects; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage projects" ON public.projects;
CREATE POLICY "Admins manage projects" ON public.projects TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: proposals Admins manage proposals; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage proposals" ON public.proposals;
CREATE POLICY "Admins manage proposals" ON public.proposals TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: page_sections Admins manage sections; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage sections" ON public.page_sections;
CREATE POLICY "Admins manage sections" ON public.page_sections TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: support_requests Admins manage support requests; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins manage support requests" ON public.support_requests;
CREATE POLICY "Admins manage support requests" ON public.support_requests TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: portfolio Admins read all portfolio; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read all portfolio" ON public.portfolio;
CREATE POLICY "Admins read all portfolio" ON public.portfolio FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: services Admins read all services; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read all services" ON public.services;
CREATE POLICY "Admins read all services" ON public.services FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: team_members Admins read all team; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read all team" ON public.team_members;
CREATE POLICY "Admins read all team" ON public.team_members FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: testimonials Admins read all testimonials; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read all testimonials" ON public.testimonials;
CREATE POLICY "Admins read all testimonials" ON public.testimonials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: bookings Admins read bookings; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read bookings" ON public.bookings;
CREATE POLICY "Admins read bookings" ON public.bookings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: email_log Admins read email log; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read email log" ON public.email_log;
CREATE POLICY "Admins read email log" ON public.email_log TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: analytics_events Admins read events; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read events" ON public.analytics_events;
CREATE POLICY "Admins read events" ON public.analytics_events TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: contact_messages Admins read messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read messages" ON public.contact_messages;
CREATE POLICY "Admins read messages" ON public.contact_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: quote_requests Admins read quotes; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read quotes" ON public.quote_requests;
CREATE POLICY "Admins read quotes" ON public.quote_requests FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: newsletter_subscribers Admins read subs; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins read subs" ON public.newsletter_subscribers;
CREATE POLICY "Admins read subs" ON public.newsletter_subscribers FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: bookings Admins update bookings; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins update bookings" ON public.bookings;
CREATE POLICY "Admins update bookings" ON public.bookings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: contact_messages Admins update messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins update messages" ON public.contact_messages;
CREATE POLICY "Admins update messages" ON public.contact_messages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: quote_requests Admins update quotes; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins update quotes" ON public.quote_requests;
CREATE POLICY "Admins update quotes" ON public.quote_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: page_seo Admins write page seo; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins write page seo" ON public.page_seo;
CREATE POLICY "Admins write page seo" ON public.page_seo TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: portfolio Admins write portfolio; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins write portfolio" ON public.portfolio;
CREATE POLICY "Admins write portfolio" ON public.portfolio TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: services Admins write services; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins write services" ON public.services;
CREATE POLICY "Admins write services" ON public.services TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: team_members Admins write team; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins write team" ON public.team_members;
CREATE POLICY "Admins write team" ON public.team_members TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: testimonials Admins write testimonials; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Admins write testimonials" ON public.testimonials;
CREATE POLICY "Admins write testimonials" ON public.testimonials TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: analytics_events Anyone can record an event; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can record an event" ON public.analytics_events;
CREATE POLICY "Anyone can record an event" ON public.analytics_events FOR INSERT TO authenticated, anon WITH CHECK (((length(path) <= 300) AND (length(event) <= 60) AND (COALESCE(length(session_id), 0) <= 64) AND (COALESCE(length(referrer), 0) <= 400)));


--
-- Name: site_audits Anyone can request an audit; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can request an audit" ON public.site_audits;
CREATE POLICY "Anyone can request an audit" ON public.site_audits FOR INSERT TO authenticated, anon WITH CHECK ((((length(url) >= 4) AND (length(url) <= 400)) AND ((length(email) >= 3) AND (length(email) <= 160)) AND (email ~~ '%@%'::text) AND (status = 'pending'::text)));


--
-- Name: leads Anyone can submit a lead; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can submit a lead" ON public.leads;
CREATE POLICY "Anyone can submit a lead" ON public.leads FOR INSERT TO authenticated, anon WITH CHECK ((((length(name) >= 1) AND (length(name) <= 120)) AND ((length(email) >= 3) AND (length(email) <= 160)) AND (email ~~ '%@%'::text) AND (stage = 'new'::text) AND (COALESCE(length(notes), 0) <= 4000)));


--
-- Name: bookings Anyone can submit a valid booking; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can submit a valid booking" ON public.bookings;
CREATE POLICY "Anyone can submit a valid booking" ON public.bookings FOR INSERT TO authenticated, anon WITH CHECK ((((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 200)) AND ((length(btrim(email)) >= 3) AND (length(btrim(email)) <= 320)) AND (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND (length(COALESCE(phone, ''::text)) <= 50) AND (length(COALESCE(company, ''::text)) <= 200) AND (length(COALESCE(service, ''::text)) <= 200) AND (length(COALESCE(preferred_time, ''::text)) <= 50) AND (length(COALESCE(meeting_type, ''::text)) <= 100) AND (length(COALESCE(notes, ''::text)) <= 5000) AND ((preferred_date IS NULL) OR (preferred_date >= (CURRENT_DATE - 1))) AND (is_read = false) AND (status = 'new'::text)));


--
-- Name: contact_messages Anyone can submit a valid message; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can submit a valid message" ON public.contact_messages;
CREATE POLICY "Anyone can submit a valid message" ON public.contact_messages FOR INSERT TO authenticated, anon WITH CHECK (((length(TRIM(BOTH FROM name)) >= 1) AND (length(TRIM(BOTH FROM name)) <= 200) AND ((length(TRIM(BOTH FROM email)) >= 3) AND (length(TRIM(BOTH FROM email)) <= 320)) AND (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND ((length(TRIM(BOTH FROM message)) >= 1) AND (length(TRIM(BOTH FROM message)) <= 5000)) AND (length(COALESCE(subject, ''::text)) <= 300)));


--
-- Name: quote_requests Anyone can submit a valid quote; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can submit a valid quote" ON public.quote_requests;
CREATE POLICY "Anyone can submit a valid quote" ON public.quote_requests FOR INSERT TO authenticated, anon WITH CHECK ((((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 200)) AND ((length(btrim(email)) >= 3) AND (length(btrim(email)) <= 320)) AND (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND ((length(btrim(message)) >= 1) AND (length(btrim(message)) <= 5000)) AND (length(COALESCE(phone, ''::text)) <= 50) AND (length(COALESCE(company, ''::text)) <= 200) AND (length(COALESCE(service, ''::text)) <= 200) AND (length(COALESCE(budget, ''::text)) <= 100) AND (length(COALESCE(timeline, ''::text)) <= 100) AND (is_read = false) AND (status = 'new'::text)));


--
-- Name: newsletter_subscribers Anyone can subscribe with a valid email; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Anyone can subscribe with a valid email" ON public.newsletter_subscribers;
CREATE POLICY "Anyone can subscribe with a valid email" ON public.newsletter_subscribers FOR INSERT TO authenticated, anon WITH CHECK ((((length(btrim(email)) >= 3) AND (length(btrim(email)) <= 320)) AND (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'::text) AND (length(COALESCE(source, ''::text)) <= 100)));


--
-- Name: support_requests Clients create own support requests; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients create own support requests" ON public.support_requests;
CREATE POLICY "Clients create own support requests" ON public.support_requests FOR INSERT TO authenticated WITH CHECK (public.is_my_client(client_id));


--
-- Name: client_activities Clients read own activities; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own activities" ON public.client_activities;
CREATE POLICY "Clients read own activities" ON public.client_activities FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: client_documents Clients read own documents; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own documents" ON public.client_documents;
CREATE POLICY "Clients read own documents" ON public.client_documents FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: invoices Clients read own invoices; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own invoices" ON public.invoices;
CREATE POLICY "Clients read own invoices" ON public.invoices FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: client_messages Clients read own messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own messages" ON public.client_messages;
CREATE POLICY "Clients read own messages" ON public.client_messages FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: project_milestones Clients read own milestones; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own milestones" ON public.project_milestones;
CREATE POLICY "Clients read own milestones" ON public.project_milestones FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.projects p
  WHERE ((p.id = project_milestones.project_id) AND public.is_my_client(p.client_id)))));


--
-- Name: client_notifications Clients read own notifications; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own notifications" ON public.client_notifications;
CREATE POLICY "Clients read own notifications" ON public.client_notifications FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: project_files Clients read own project files; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own project files" ON public.project_files;
CREATE POLICY "Clients read own project files" ON public.project_files FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.projects p
  WHERE ((p.id = project_files.project_id) AND public.is_my_client(p.client_id)))));


--
-- Name: projects Clients read own projects; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own projects" ON public.projects;
CREATE POLICY "Clients read own projects" ON public.projects FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: proposals Clients read own proposals; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own proposals" ON public.proposals;
CREATE POLICY "Clients read own proposals" ON public.proposals FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: portal_clients Clients read own record; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own record" ON public.portal_clients;
CREATE POLICY "Clients read own record" ON public.portal_clients FOR SELECT TO authenticated USING ((user_id = auth.uid()) AND active = true);


--
-- Name: support_requests Clients read own support requests; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own support requests" ON public.support_requests;
CREATE POLICY "Clients read own support requests" ON public.support_requests FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: client_tasks Clients read own tasks; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients read own tasks" ON public.client_tasks;
CREATE POLICY "Clients read own tasks" ON public.client_tasks FOR SELECT TO authenticated USING (public.is_my_client(client_id));


--
-- Name: client_messages Clients update own messages; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients update own messages" ON public.client_messages;
CREATE POLICY "Clients update own messages" ON public.client_messages FOR UPDATE TO authenticated USING (public.is_my_client(client_id)) WITH CHECK (public.is_my_client(client_id));


--
-- Name: client_notifications Clients update own notifications; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients update own notifications" ON public.client_notifications;
CREATE POLICY "Clients update own notifications" ON public.client_notifications FOR UPDATE TO authenticated USING (public.is_my_client(client_id)) WITH CHECK (public.is_my_client(client_id));


--
-- Name: portal_clients Clients update own record; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Clients update own record" ON public.portal_clients;
CREATE POLICY "Clients update own record" ON public.portal_clients FOR UPDATE TO authenticated USING ((user_id = auth.uid()) AND active = true) WITH CHECK ((user_id = auth.uid()) AND active = true);


--
-- Name: tracking_pixels Public can read enabled pixels; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public can read enabled pixels" ON public.tracking_pixels;
CREATE POLICY "Public can read enabled pixels" ON public.tracking_pixels FOR SELECT TO authenticated, anon USING ((enabled = true));


--
-- Name: page_seo Public reads page seo; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads page seo" ON public.page_seo;
CREATE POLICY "Public reads page seo" ON public.page_seo FOR SELECT USING (true);


--
-- Name: calculator_options Public reads published options; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads published options" ON public.calculator_options;
CREATE POLICY "Public reads published options" ON public.calculator_options FOR SELECT TO authenticated, anon USING ((published = true));


--
-- Name: portfolio Public reads published portfolio; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads published portfolio" ON public.portfolio;
CREATE POLICY "Public reads published portfolio" ON public.portfolio FOR SELECT USING ((published = true));


--
-- Name: services Public reads published services; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads published services" ON public.services;
CREATE POLICY "Public reads published services" ON public.services FOR SELECT USING ((published = true));


--
-- Name: team_members Public reads published team; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads published team" ON public.team_members;
CREATE POLICY "Public reads published team" ON public.team_members FOR SELECT USING ((published = true));


--
-- Name: testimonials Public reads published testimonials; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads published testimonials" ON public.testimonials;
CREATE POLICY "Public reads published testimonials" ON public.testimonials FOR SELECT USING ((published = true));


--
-- Name: page_sections Public reads sections; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Public reads sections" ON public.page_sections;
CREATE POLICY "Public reads sections" ON public.page_sections FOR SELECT TO authenticated, anon USING (true);


--
-- Name: user_roles Users can see own roles; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "Users can see own roles" ON public.user_roles;
CREATE POLICY "Users can see own roles" ON public.user_roles FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: blog_posts admin all blog; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all blog" ON public.blog_posts;
CREATE POLICY "admin all blog" ON public.blog_posts TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: case_studies admin all cases; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all cases" ON public.case_studies;
CREATE POLICY "admin all cases" ON public.case_studies TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: clients admin all clients; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all clients" ON public.clients;
CREATE POLICY "admin all clients" ON public.clients TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: faqs admin all faqs; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all faqs" ON public.faqs;
CREATE POLICY "admin all faqs" ON public.faqs TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: pricing_plans admin all pricing; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all pricing" ON public.pricing_plans;
CREATE POLICY "admin all pricing" ON public.pricing_plans TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: process_steps admin all process; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all process" ON public.process_steps;
CREATE POLICY "admin all process" ON public.process_steps TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: stats admin all stats; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "admin all stats" ON public.stats;
CREATE POLICY "admin all stats" ON public.stats TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: analytics_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

--
-- Name: blog_posts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

--
-- Name: bookings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

--
-- Name: calculator_options; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.calculator_options ENABLE ROW LEVEL SECURITY;

--
-- Name: case_studies; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.case_studies ENABLE ROW LEVEL SECURITY;

--
-- Name: client_activities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_activities ENABLE ROW LEVEL SECURITY;

--
-- Name: client_documents; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_documents ENABLE ROW LEVEL SECURITY;

--
-- Name: client_messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_messages ENABLE ROW LEVEL SECURITY;

--
-- Name: client_notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: client_tasks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_tasks ENABLE ROW LEVEL SECURITY;

--
-- Name: clients; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

--
-- Name: contact_messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

--
-- Name: email_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.email_log ENABLE ROW LEVEL SECURITY;

--
-- Name: email_templates; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

--
-- Name: faqs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

--
-- Name: invoices; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

--
-- Name: lead_notes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;

--
-- Name: leads; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

--
-- Name: newsletter_subscribers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

--
-- Name: page_sections; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_sections ENABLE ROW LEVEL SECURITY;

--
-- Name: page_seo; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_seo ENABLE ROW LEVEL SECURITY;

--
-- Name: portal_clients; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.portal_clients ENABLE ROW LEVEL SECURITY;

--
-- Name: portfolio; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.portfolio ENABLE ROW LEVEL SECURITY;

--
-- Name: pricing_plans; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;

--
-- Name: process_steps; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.process_steps ENABLE ROW LEVEL SECURITY;

--
-- Name: project_files; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;

--
-- Name: project_milestones; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

--
-- Name: projects; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

--
-- Name: proposals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

--
-- Name: blog_posts public read published blog; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published blog" ON public.blog_posts;
CREATE POLICY "public read published blog" ON public.blog_posts FOR SELECT USING ((published = true));


--
-- Name: case_studies public read published cases; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published cases" ON public.case_studies;
CREATE POLICY "public read published cases" ON public.case_studies FOR SELECT USING ((published = true));


--
-- Name: clients public read published clients; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published clients" ON public.clients;
CREATE POLICY "public read published clients" ON public.clients FOR SELECT USING ((published = true));


--
-- Name: faqs public read published faqs; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published faqs" ON public.faqs;
CREATE POLICY "public read published faqs" ON public.faqs FOR SELECT USING ((published = true));


--
-- Name: pricing_plans public read published pricing; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published pricing" ON public.pricing_plans;
CREATE POLICY "public read published pricing" ON public.pricing_plans FOR SELECT USING ((published = true));


--
-- Name: process_steps public read published process; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published process" ON public.process_steps;
CREATE POLICY "public read published process" ON public.process_steps FOR SELECT USING ((published = true));


--
-- Name: stats public read published stats; Type: POLICY; Schema: public; Owner: -
--

DROP POLICY IF EXISTS "public read published stats" ON public.stats;
CREATE POLICY "public read published stats" ON public.stats FOR SELECT USING ((published = true));


--
-- Name: quote_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: services; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

--
-- Name: site_audits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_audits ENABLE ROW LEVEL SECURITY;

--
-- Name: stats; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.stats ENABLE ROW LEVEL SECURITY;

--
-- Name: support_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: team_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

--
-- Name: testimonials; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

--
-- Name: tracking_pixels; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.tracking_pixels ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION handle_new_user_role(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.handle_new_user_role() FROM PUBLIC;
GRANT ALL ON FUNCTION public.handle_new_user_role() TO service_role;


--
-- Name: FUNCTION has_role(_user_id uuid, _role public.app_role); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) FROM PUBLIC;
GRANT ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) TO authenticated;
GRANT ALL ON FUNCTION public.has_role(_user_id uuid, _role public.app_role) TO service_role;


--
-- Name: FUNCTION is_my_client(_client_id uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.is_my_client(_client_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.is_my_client(_client_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.is_my_client(_client_id uuid) TO service_role;


--
-- Name: FUNCTION set_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.set_updated_at() TO anon;
GRANT ALL ON FUNCTION public.set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.set_updated_at() TO service_role;


--
-- Name: TABLE analytics_events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.analytics_events TO anon;
GRANT ALL ON TABLE public.analytics_events TO authenticated;
GRANT ALL ON TABLE public.analytics_events TO service_role;


--
-- Name: TABLE blog_posts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.blog_posts TO anon;
GRANT ALL ON TABLE public.blog_posts TO authenticated;
GRANT ALL ON TABLE public.blog_posts TO service_role;


--
-- Name: TABLE bookings; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.bookings TO anon;
GRANT ALL ON TABLE public.bookings TO authenticated;
GRANT ALL ON TABLE public.bookings TO service_role;


--
-- Name: TABLE calculator_options; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.calculator_options TO anon;
GRANT ALL ON TABLE public.calculator_options TO authenticated;
GRANT ALL ON TABLE public.calculator_options TO service_role;


--
-- Name: TABLE case_studies; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.case_studies TO anon;
GRANT ALL ON TABLE public.case_studies TO authenticated;
GRANT ALL ON TABLE public.case_studies TO service_role;


--
-- Name: TABLE client_activities; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.client_activities TO anon;
GRANT ALL ON TABLE public.client_activities TO authenticated;
GRANT ALL ON TABLE public.client_activities TO service_role;


--
-- Name: TABLE client_documents; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.client_documents TO anon;
GRANT ALL ON TABLE public.client_documents TO authenticated;
GRANT ALL ON TABLE public.client_documents TO service_role;


--
-- Name: TABLE client_messages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.client_messages TO anon;
GRANT ALL ON TABLE public.client_messages TO authenticated;
GRANT ALL ON TABLE public.client_messages TO service_role;


--
-- Name: TABLE client_notifications; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.client_notifications TO anon;
GRANT ALL ON TABLE public.client_notifications TO authenticated;
GRANT ALL ON TABLE public.client_notifications TO service_role;


--
-- Name: TABLE client_tasks; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.client_tasks TO anon;
GRANT ALL ON TABLE public.client_tasks TO authenticated;
GRANT ALL ON TABLE public.client_tasks TO service_role;


--
-- Name: TABLE clients; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.clients TO anon;
GRANT ALL ON TABLE public.clients TO authenticated;
GRANT ALL ON TABLE public.clients TO service_role;


--
-- Name: TABLE contact_messages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.contact_messages TO anon;
GRANT ALL ON TABLE public.contact_messages TO authenticated;
GRANT ALL ON TABLE public.contact_messages TO service_role;


--
-- Name: TABLE email_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.email_log TO anon;
GRANT ALL ON TABLE public.email_log TO authenticated;
GRANT ALL ON TABLE public.email_log TO service_role;


--
-- Name: TABLE email_templates; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.email_templates TO anon;
GRANT ALL ON TABLE public.email_templates TO authenticated;
GRANT ALL ON TABLE public.email_templates TO service_role;


--
-- Name: TABLE faqs; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.faqs TO anon;
GRANT ALL ON TABLE public.faqs TO authenticated;
GRANT ALL ON TABLE public.faqs TO service_role;


--
-- Name: TABLE invoices; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.invoices TO anon;
GRANT ALL ON TABLE public.invoices TO authenticated;
GRANT ALL ON TABLE public.invoices TO service_role;


--
-- Name: TABLE lead_notes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.lead_notes TO anon;
GRANT ALL ON TABLE public.lead_notes TO authenticated;
GRANT ALL ON TABLE public.lead_notes TO service_role;


--
-- Name: TABLE leads; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.leads TO anon;
GRANT ALL ON TABLE public.leads TO authenticated;
GRANT ALL ON TABLE public.leads TO service_role;


--
-- Name: TABLE newsletter_subscribers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.newsletter_subscribers TO anon;
GRANT ALL ON TABLE public.newsletter_subscribers TO authenticated;
GRANT ALL ON TABLE public.newsletter_subscribers TO service_role;


--
-- Name: TABLE page_sections; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_sections TO anon;
GRANT ALL ON TABLE public.page_sections TO authenticated;
GRANT ALL ON TABLE public.page_sections TO service_role;


--
-- Name: TABLE page_seo; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_seo TO anon;
GRANT ALL ON TABLE public.page_seo TO authenticated;
GRANT ALL ON TABLE public.page_seo TO service_role;


--
-- Name: TABLE portal_clients; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.portal_clients TO anon;
GRANT ALL ON TABLE public.portal_clients TO authenticated;
GRANT ALL ON TABLE public.portal_clients TO service_role;


--
-- Name: TABLE portfolio; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.portfolio TO anon;
GRANT ALL ON TABLE public.portfolio TO authenticated;
GRANT ALL ON TABLE public.portfolio TO service_role;


--
-- Name: TABLE pricing_plans; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.pricing_plans TO anon;
GRANT ALL ON TABLE public.pricing_plans TO authenticated;
GRANT ALL ON TABLE public.pricing_plans TO service_role;


--
-- Name: TABLE process_steps; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.process_steps TO anon;
GRANT ALL ON TABLE public.process_steps TO authenticated;
GRANT ALL ON TABLE public.process_steps TO service_role;


--
-- Name: TABLE project_files; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.project_files TO anon;
GRANT ALL ON TABLE public.project_files TO authenticated;
GRANT ALL ON TABLE public.project_files TO service_role;


--
-- Name: TABLE project_milestones; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.project_milestones TO anon;
GRANT ALL ON TABLE public.project_milestones TO authenticated;
GRANT ALL ON TABLE public.project_milestones TO service_role;


--
-- Name: TABLE projects; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.projects TO anon;
GRANT ALL ON TABLE public.projects TO authenticated;
GRANT ALL ON TABLE public.projects TO service_role;


--
-- Name: TABLE proposals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.proposals TO anon;
GRANT ALL ON TABLE public.proposals TO authenticated;
GRANT ALL ON TABLE public.proposals TO service_role;


--
-- Name: TABLE quote_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.quote_requests TO anon;
GRANT ALL ON TABLE public.quote_requests TO authenticated;
GRANT ALL ON TABLE public.quote_requests TO service_role;


--
-- Name: TABLE services; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.services TO anon;
GRANT ALL ON TABLE public.services TO authenticated;
GRANT ALL ON TABLE public.services TO service_role;


--
-- Name: TABLE site_audits; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_audits TO anon;
GRANT ALL ON TABLE public.site_audits TO authenticated;
GRANT ALL ON TABLE public.site_audits TO service_role;


--
-- Name: TABLE stats; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.stats TO anon;
GRANT ALL ON TABLE public.stats TO authenticated;
GRANT ALL ON TABLE public.stats TO service_role;


--
-- Name: TABLE support_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.support_requests TO anon;
GRANT ALL ON TABLE public.support_requests TO authenticated;
GRANT ALL ON TABLE public.support_requests TO service_role;


--
-- Name: TABLE team_members; Type: ACL; Schema: public; Owner: -
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,UPDATE ON TABLE public.team_members TO anon;
GRANT ALL ON TABLE public.team_members TO authenticated;
GRANT ALL ON TABLE public.team_members TO service_role;


--
-- Name: COLUMN team_members.id; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(id) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.name; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(name) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.role_title; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(role_title) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.bio; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(bio) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.photo_url; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(photo_url) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.linkedin_url; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(linkedin_url) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.twitter_url; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(twitter_url) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.published; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(published) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.sort_order; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(sort_order) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.created_at; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(created_at) ON TABLE public.team_members TO anon;


--
-- Name: COLUMN team_members.updated_at; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT(updated_at) ON TABLE public.team_members TO anon;


--
-- Name: TABLE testimonials; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.testimonials TO anon;
GRANT ALL ON TABLE public.testimonials TO authenticated;
GRANT ALL ON TABLE public.testimonials TO service_role;


--
-- Name: TABLE tracking_pixels; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.tracking_pixels TO anon;
GRANT ALL ON TABLE public.tracking_pixels TO authenticated;
GRANT ALL ON TABLE public.tracking_pixels TO service_role;


--
-- Name: TABLE user_roles; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.user_roles TO anon;
GRANT ALL ON TABLE public.user_roles TO authenticated;
GRANT ALL ON TABLE public.user_roles TO service_role;


--
-- Name: DEFAULT PRIVILEGES (postgres); Type: DEFAULT ACL; Schema: public; Owner: -
-- (supabase_admin default privileges are managed internally by Supabase and
--  raise ERROR 42501 if executed from the SQL Editor, so they are skipped.)
--

DO $$
BEGIN
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
  ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;
EXCEPTION
  WHEN insufficient_privilege THEN NULL;
END $$;


--
-- PostgreSQL database dump complete
--



-- =============================================================================
-- STEP 2 — APNE AAP KO ADMIN BANAYEIN
-- Pehle app par /auth se sign up karein, phir apna email yahan daal kar chalayein.
-- =============================================================================
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin' FROM auth.users WHERE email = 'you@example.com'
-- ON CONFLICT (user_id, role) DO NOTHING;


-- =============================================================================
-- STEP 3 — CLIENT PORTAL LOGIN KE BAAD DATA NAZAR NA AAYE TO YEH CHALAYEIN
-- Client records ko email match se kabhi link na karein. Admin ko explicit
-- account linking / credential setup action se client account connect karna hoga.
-- =============================================================================

-- Check karne ke liye (user_id NULL nahi hona chahiye):
-- SELECT id, name, email, user_id, active FROM public.portal_clients;

-- Naya user 'user' role automatically pata chale is ke liye (optional, auth
-- schema par trigger — Supabase dashboard me hi chalta hai):
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();


-- =============================================================================
-- STEP 4 — STORAGE BUCKET (admin panel image/file uploads ke liye)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', false)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND policyname='Admins manage media') THEN
    CREATE POLICY "Admins manage media" ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'))
      WITH CHECK (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

-- =============================================================================
-- STEP 5 — COMPLETE ENTERPRISE SYNC (Merged migrations 0000 -> 0011)
-- Covers ALL 28 tables & columns missing from the base pg_dump above:
--   • Enum roles: staff, client, manager
--   • Staff Portal (6): staff_members, staff_tasks, staff_messages,
--     staff_notifications, staff_documents, staff_activities
--   • Departments & Assignments (6): project_assignments, dev_bugs,
--     seo_keywords, design_requests, smm_campaigns, smm_posts
--   • Live Chat (7): conversations, conversation_participants, chat_messages,
--     chat_read_receipts, chat_reactions, user_presence, chat_pinned_messages
--   • Billing / Support / Blog / Notifications (5): payment_transactions,
--     client_billing_requests, support_replies, blog_comments,
--     notification_preferences
--   • Premium Project Portal (4): project_updates, project_timeline_events,
--     change_requests, client_approvals
--   • Extra columns on: services, portal_clients, projects,
--     project_milestones, project_files, invoices, support_requests,
--     blog_posts, email_templates, email_log, team_members
--   • Fixed VOLATILE get_my_portal_client(), AM ID triggers, chat-uploads
--     storage bucket, realtime publication & AYMO DIGITAL seeds.
-- Safe to run multiple times (idempotent).
-- =============================================================================

-- 5.1 Expand app_role enum safely (matches src/integrations/supabase/types.ts)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'staff';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'client';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'manager';

-- 5.2 Extra columns on existing base tables
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS hero_media_url   text,
  ADD COLUMN IF NOT EXISTS hero_media_type  text NOT NULL DEFAULT 'auto',
  ADD COLUMN IF NOT EXISTS hero_eyebrow     text,
  ADD COLUMN IF NOT EXISTS hero_headline    text,
  ADD COLUMN IF NOT EXISTS hero_subheadline text,
  ADD COLUMN IF NOT EXISTS hero_stat_label  text,
  ADD COLUMN IF NOT EXISTS hero_status      text;

ALTER TABLE public.portal_clients
  ADD COLUMN IF NOT EXISTS am_id        text,
  ADD COLUMN IF NOT EXISTS avatar_url   text,
  ADD COLUMN IF NOT EXISTS website      text,
  ADD COLUMN IF NOT EXISTS address      text,
  ADD COLUMN IF NOT EXISTS admin_notes  text,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS repo_url      text,
  ADD COLUMN IF NOT EXISTS staging_url   text,
  ADD COLUMN IF NOT EXISTS live_url      text,
  ADD COLUMN IF NOT EXISTS tech_stack    text[],
  ADD COLUMN IF NOT EXISTS budget        numeric(12,2),
  ADD COLUMN IF NOT EXISTS description   text,
  ADD COLUMN IF NOT EXISTS current_phase text,
  ADD COLUMN IF NOT EXISTS health        text NOT NULL DEFAULT 'on_track',
  ADD COLUMN IF NOT EXISTS health_note   text;

ALTER TABLE public.project_milestones
  ADD COLUMN IF NOT EXISTS progress     integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS start_date   date;

ALTER TABLE public.project_files
  ADD COLUMN IF NOT EXISTS file_type       text,
  ADD COLUMN IF NOT EXISTS file_size       bigint,
  ADD COLUMN IF NOT EXISTS category        text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS uploaded_by     text,
  ADD COLUMN IF NOT EXISTS description     text,
  ADD COLUMN IF NOT EXISTS version         text,
  ADD COLUMN IF NOT EXISTS is_final        boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approval_status text,
  ADD COLUMN IF NOT EXISTS updated_at      timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS due_date   date,
  ADD COLUMN IF NOT EXISTS notes      text,
  ADD COLUMN IF NOT EXISTS stripe_url text;

ALTER TABLE public.support_requests
  ADD COLUMN IF NOT EXISTS resolved_at   timestamptz,
  ADD COLUMN IF NOT EXISTS client_rating integer;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS content_format    text NOT NULL DEFAULT 'markdown',
  ADD COLUMN IF NOT EXISTS reading_time_mins integer,
  ADD COLUMN IF NOT EXISTS view_count        integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS like_count        integer NOT NULL DEFAULT 0;

-- Reconcile email_templates & email_log with both legacy (key/body_html) and modern (slug/html_body) columns
ALTER TABLE public.email_templates
  ADD COLUMN IF NOT EXISTS slug      text,
  ADD COLUMN IF NOT EXISTS name      text,
  ADD COLUMN IF NOT EXISTS html_body text,
  ADD COLUMN IF NOT EXISTS text_body text,
  ADD COLUMN IF NOT EXISTS variables text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS active    boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS email_templates_slug_unique_idx
  ON public.email_templates (slug)
  WHERE slug IS NOT NULL AND slug <> '';

ALTER TABLE public.email_log
  ADD COLUMN IF NOT EXISTS template_slug text,
  ADD COLUMN IF NOT EXISTS to_name       text,
  ADD COLUMN IF NOT EXISTS provider_id   text,
  ADD COLUMN IF NOT EXISTS error_message text,
  ADD COLUMN IF NOT EXISTS metadata      jsonb,
  ADD COLUMN IF NOT EXISTS sent_at       timestamptz;

-- 5.3 Team / Directors schema indexes, grants & default seeds (0010 + 0011)
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS slug             text,
  ADD COLUMN IF NOT EXISTS department       text DEFAULT 'Engineering'::text,
  ADD COLUMN IF NOT EXISTS long_bio         text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS location         text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS experience       text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS expertise        text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS achievements     text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS personal_message text DEFAULT ''::text,
  ADD COLUMN IF NOT EXISTS phone            text,
  ADD COLUMN IF NOT EXISTS is_director      boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS team_members_slug_unique_idx
  ON public.team_members (slug)
  WHERE slug IS NOT NULL AND slug <> '';

WITH candidates AS (
  SELECT id,
         trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')) AS base_slug,
         row_number() OVER (
           PARTITION BY trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g'))
           ORDER BY sort_order, id
         ) AS rn
  FROM public.team_members
  WHERE (slug IS NULL OR slug = '') AND name IS NOT NULL AND name <> ''
)
UPDATE public.team_members t
SET slug = CASE
  WHEN c.rn = 1 AND NOT EXISTS (SELECT 1 FROM public.team_members x WHERE x.slug = c.base_slug AND x.id <> t.id)
    THEN c.base_slug
  ELSE c.base_slug || '-' || left(t.id::text, 6)
END
FROM candidates c
WHERE t.id = c.id;

UPDATE public.team_members
SET is_director = true, department = COALESCE(NULLIF(department, ''), 'Leadership')
WHERE role_title ILIKE '%director%'
   OR role_title ILIKE '%founder%'
   OR role_title ILIKE '%ceo%'
   OR role_title ILIKE '%cto%'
   OR role_title ILIKE '%coo%';

GRANT SELECT (
  id, name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, linkedin_url, twitter_url, is_director, published, sort_order
) ON public.team_members TO anon;

INSERT INTO public.team_members (
  name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, is_director, published, sort_order
)
SELECT
  'Moez Rehman', 'moez-rehman', 'Founder & Managing Director', 'Leadership',
  'Leads growth strategy, full-stack systems architecture, and revenue-focused campaigns across the UK, Pakistan, and Gulf markets.',
  'Moez architects high-converting revenue systems for ambitious businesses — from commercial acquisition funnel design to technical cloud infrastructure. Having engineered digital revenue for property developers, high-volume e-commerce brands, and B2B enterprises across the UK, Pakistan, and the Gulf, he brings rigorous strategic clarity that turns ad spend into verified, paying customers.',
  '/moez-rehman.jpg', 'London (GMT) / Islamabad (PKT)',
  '8+ Years Growth & Systems Architecture',
  ARRAY[
    'Growth Architecture & Funnel Strategy',
    'Technical Product Direction & Architecture',
    'Commercial Client Revenue Systems',
    'Paid Media Strategy & ROAS Accountability',
    'UK, Pakistan & International Market Expansion'
  ],
  ARRAY[
    'Scaled multi-market acquisition funnels across UK, UAE, and Pakistan',
    'Led end-to-end delivery of custom CRM, ERP, and client portal systems',
    'Advised founders on turning ad spend into verified pipeline growth'
  ],
  'I started AYMO DIGITAL because I was tired of watching smart business owners burn substantial budgets on conventional agencies who optimize for billable hours, not client revenue. Every system we build, every campaign we deploy has one primary mission: delivering qualified buyers and real operational leverage into your business.',
  'info@aymo.digital', '+923173712950', true, true, 1
WHERE NOT EXISTS (SELECT 1 FROM public.team_members WHERE slug = 'moez-rehman');

INSERT INTO public.team_members (
  name, slug, role_title, department, bio, long_bio, photo_url,
  location, experience, expertise, achievements, personal_message,
  email, phone, is_director, published, sort_order
)
SELECT
  'Malaika Jahangir', 'malaika-jahangir', 'Co-Founder & Creative Director', 'Leadership',
  'Directs brand identity, visual production, and conversion-focused UI/UX so every digital experience turns attention into action.',
  'Malaika leads brand identity, creative direction, and high-conversion UI/UX at AYMO DIGITAL. She combines cinema-grade visual aesthetics with deep consumer psychology — crafting digital interfaces and brand experiences that don''t just look world-class, but are engineered to guide visitors smoothly from initial attention to confirmed commercial action.',
  '/malaika-jahangir.jpg', 'Islamabad (PKT) / London (GMT)',
  '7+ Years Brand & Conversion UI/UX',
  ARRAY[
    'Brand Identity & Creative Direction',
    'UI/UX Design & Conversion Architecture',
    'Visual Production, Motion & Video Standards',
    'Client Presentation & Pitch Design Systems',
    'Design Operations & Component Libraries'
  ],
  ARRAY[
    'Built cohesive brand systems and design libraries for global clients',
    'Spearheaded conversion-first web and mobile interface redesigns',
    'Directed high-performing ad creative and visual storytelling standards'
  ],
  'Great design isn''t surface decoration — it is the fastest, clearest path between a customer''s problem and your commercial solution. We obsess over every typography choice, every micro-interaction, and every call-to-action placement because that is what turns an ordinary website into a predictable revenue engine.',
  'info@aymo.digital', '+923173712950', true, true, 2
WHERE NOT EXISTS (SELECT 1 FROM public.team_members WHERE slug = 'malaika-jahangir');

-- 5.4 Staff Portal tables (0001)
CREATE TABLE IF NOT EXISTS public.staff_members (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid,
  team_member_id  uuid REFERENCES public.team_members(id) ON DELETE SET NULL,
  am_id           text,
  name            text NOT NULL,
  email           text NOT NULL,
  job_title       text,
  role            text NOT NULL DEFAULT 'developer',
  department      text,
  department_slug text,
  phone           text,
  avatar_url      text,
  bio             text,
  linkedin_url    text,
  github_url      text,
  last_seen_at    timestamptz,
  modules         text[] NOT NULL DEFAULT ARRAY['dashboard','tasks','projects','messages','notifications','documents','profile'],
  active          boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.staff_members
  ADD COLUMN IF NOT EXISTS am_id           text,
  ADD COLUMN IF NOT EXISTS department_slug text,
  ADD COLUMN IF NOT EXISTS last_seen_at    timestamptz,
  ADD COLUMN IF NOT EXISTS bio             text,
  ADD COLUMN IF NOT EXISTS linkedin_url    text,
  ADD COLUMN IF NOT EXISTS github_url      text;

CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id    uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  project_id  uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  title       text NOT NULL,
  description text,
  status      text NOT NULL DEFAULT 'todo',
  priority    text NOT NULL DEFAULT 'medium',
  progress    integer NOT NULL DEFAULT 0,
  due_date    date,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_messages (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id   uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  subject    text NOT NULL,
  body       text NOT NULL,
  sender     text NOT NULL DEFAULT 'admin',
  important  boolean NOT NULL DEFAULT false,
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id   uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  title      text NOT NULL,
  body       text,
  kind       text NOT NULL DEFAULT 'info',
  link       text,
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_documents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id    uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  name        text NOT NULL,
  description text,
  file_type   text,
  url         text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_activities (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id    uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  action      text NOT NULL,
  description text,
  actor       text NOT NULL DEFAULT 'admin',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS staff_tasks_staff_idx         ON public.staff_tasks(staff_id);
CREATE INDEX IF NOT EXISTS staff_messages_staff_idx      ON public.staff_messages(staff_id);
CREATE INDEX IF NOT EXISTS staff_notifications_staff_idx ON public.staff_notifications(staff_id);
CREATE INDEX IF NOT EXISTS staff_documents_staff_idx     ON public.staff_documents(staff_id);
CREATE INDEX IF NOT EXISTS staff_members_user_idx        ON public.staff_members(user_id);

CREATE OR REPLACE FUNCTION public.is_my_staff(_staff_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.staff_members s
    WHERE s.id = _staff_id AND s.user_id = auth.uid() AND s.active = true
  )
$$;
REVOKE ALL ON FUNCTION public.is_my_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_staff(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.protect_staff_member_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.modules IS DISTINCT FROM OLD.modules
     OR NEW.department_slug IS DISTINCT FROM OLD.department_slug
     OR NEW.active IS DISTINCT FROM OLD.active
     OR NEW.am_id IS DISTINCT FROM OLD.am_id THEN
    RAISE EXCEPTION 'Only administrators may modify staff access settings.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_staff_member_fields ON public.staff_members;
CREATE TRIGGER trg_protect_staff_member_fields BEFORE UPDATE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.protect_staff_member_fields();

CREATE OR REPLACE FUNCTION public.my_staff_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.staff_members WHERE user_id = auth.uid() AND active LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.my_staff_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_staff_id() TO authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_members, public.staff_tasks, public.staff_messages, public.staff_notifications, public.staff_documents TO authenticated;
GRANT SELECT, INSERT ON public.staff_activities TO authenticated;
GRANT ALL ON public.staff_members, public.staff_tasks, public.staff_messages, public.staff_notifications, public.staff_documents, public.staff_activities TO service_role;

ALTER TABLE public.staff_members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_documents     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_activities    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff read own" ON public.staff_members;
CREATE POLICY "staff read own" ON public.staff_members FOR SELECT TO authenticated USING (user_id = auth.uid() AND active = true);
DROP POLICY IF EXISTS "staff update own contact" ON public.staff_members;
CREATE POLICY "staff update own contact" ON public.staff_members FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "admins manage staff" ON public.staff_members;
CREATE POLICY "admins manage staff" ON public.staff_members FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "staff read own tasks" ON public.staff_tasks;
CREATE POLICY "staff read own tasks" ON public.staff_tasks FOR SELECT TO authenticated USING (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "staff update own tasks" ON public.staff_tasks;
CREATE POLICY "staff update own tasks" ON public.staff_tasks FOR UPDATE TO authenticated USING (public.is_my_staff(staff_id)) WITH CHECK (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "admins manage staff tasks" ON public.staff_tasks;
CREATE POLICY "admins manage staff tasks" ON public.staff_tasks FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "staff read own messages" ON public.staff_messages;
CREATE POLICY "staff read own messages" ON public.staff_messages FOR SELECT TO authenticated USING (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "staff mark own messages" ON public.staff_messages;
CREATE POLICY "staff mark own messages" ON public.staff_messages FOR UPDATE TO authenticated USING (public.is_my_staff(staff_id)) WITH CHECK (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "staff reply own messages" ON public.staff_messages;
CREATE POLICY "staff reply own messages" ON public.staff_messages FOR INSERT TO authenticated WITH CHECK (public.is_my_staff(staff_id) AND sender = 'staff');
DROP POLICY IF EXISTS "admins manage staff messages" ON public.staff_messages;
CREATE POLICY "admins manage staff messages" ON public.staff_messages FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "staff read own notifications" ON public.staff_notifications;
CREATE POLICY "staff read own notifications" ON public.staff_notifications FOR SELECT TO authenticated USING (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "staff mark own notifications" ON public.staff_notifications;
CREATE POLICY "staff mark own notifications" ON public.staff_notifications FOR UPDATE TO authenticated USING (public.is_my_staff(staff_id)) WITH CHECK (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "admins manage staff notifications" ON public.staff_notifications;
CREATE POLICY "admins manage staff notifications" ON public.staff_notifications FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "staff read own documents" ON public.staff_documents;
CREATE POLICY "staff read own documents" ON public.staff_documents FOR SELECT TO authenticated USING (
  public.is_my_staff(staff_id)
  AND EXISTS (
    SELECT 1 FROM public.staff_members s
    WHERE s.id = staff_documents.staff_id AND s.user_id = auth.uid()
      AND s.active = true AND 'documents' = ANY(s.modules)
  )
);
DROP POLICY IF EXISTS "admins manage staff documents" ON public.staff_documents;
CREATE POLICY "admins manage staff documents" ON public.staff_documents FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "staff read own activity" ON public.staff_activities;
CREATE POLICY "staff read own activity" ON public.staff_activities FOR SELECT TO authenticated USING (public.is_my_staff(staff_id));
DROP POLICY IF EXISTS "admins manage staff activity" ON public.staff_activities;
CREATE POLICY "admins manage staff activity" ON public.staff_activities FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP TRIGGER IF EXISTS staff_members_updated ON public.staff_members;
CREATE TRIGGER staff_members_updated BEFORE UPDATE ON public.staff_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS staff_tasks_updated ON public.staff_tasks;
CREATE TRIGGER staff_tasks_updated BEFORE UPDATE ON public.staff_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS staff_messages_updated ON public.staff_messages;
CREATE TRIGGER staff_messages_updated BEFORE UPDATE ON public.staff_messages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS staff_notifications_updated ON public.staff_notifications;
CREATE TRIGGER staff_notifications_updated BEFORE UPDATE ON public.staff_notifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS staff_documents_updated ON public.staff_documents;
CREATE TRIGGER staff_documents_updated BEFORE UPDATE ON public.staff_documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5.5 AM ID sequences & triggers (0002)
CREATE SEQUENCE IF NOT EXISTS public.am_staff_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS public.am_client_seq START 1001;

CREATE OR REPLACE FUNCTION public.set_staff_am_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.am_id IS NULL OR NEW.am_id = '' THEN
    NEW.am_id := 'AM-STF-' || lpad(nextval('public.am_staff_seq')::text, 5, '0');
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.set_client_am_id()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.am_id IS NULL OR NEW.am_id = '' THEN
    NEW.am_id := 'AM-CLT-' || lpad(nextval('public.am_client_seq')::text, 5, '0');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_staff_am_id ON public.staff_members;
CREATE TRIGGER trg_staff_am_id BEFORE INSERT ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.set_staff_am_id();

DROP TRIGGER IF EXISTS trg_client_am_id ON public.portal_clients;
CREATE TRIGGER trg_client_am_id BEFORE INSERT ON public.portal_clients
  FOR EACH ROW EXECUTE FUNCTION public.set_client_am_id();

UPDATE public.staff_members SET am_id = 'AM-STF-' || lpad(nextval('public.am_staff_seq')::text, 5, '0') WHERE am_id IS NULL;
UPDATE public.portal_clients SET am_id = 'AM-CLT-' || lpad(nextval('public.am_client_seq')::text, 5, '0') WHERE am_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS staff_members_am_id_key  ON public.staff_members(am_id);
CREATE UNIQUE INDEX IF NOT EXISTS portal_clients_am_id_key ON public.portal_clients(am_id);

-- 5.6 Project assignments & Department desk tables (0002)
CREATE TABLE IF NOT EXISTS public.project_assignments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  staff_id        uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  department_slug text,
  role_on_project text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, staff_id)
);
CREATE INDEX IF NOT EXISTS project_assignments_project_idx ON public.project_assignments(project_id);
CREATE INDEX IF NOT EXISTS project_assignments_staff_idx   ON public.project_assignments(staff_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_assignments TO authenticated;
GRANT ALL ON public.project_assignments TO service_role;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pa_admin ON public.project_assignments;
CREATE POLICY pa_admin ON public.project_assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS pa_read ON public.project_assignments;
CREATE POLICY pa_read ON public.project_assignments FOR SELECT TO authenticated
  USING (
    public.my_staff_id() IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_assignments.project_id
        AND public.is_my_client(p.client_id)
    )
  );

CREATE OR REPLACE FUNCTION public.is_staff_on_project(_project uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.project_assignments pa
    JOIN public.staff_members s ON s.id = pa.staff_id
    WHERE pa.project_id = _project AND s.user_id = auth.uid() AND s.active
  );
$$;
REVOKE ALL ON FUNCTION public.is_staff_on_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff_on_project(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_client_of_project(_project uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.projects p
    JOIN public.portal_clients c ON c.id = p.client_id
    WHERE p.id = _project AND c.user_id = auth.uid() AND c.active = true
  );
$$;
REVOKE ALL ON FUNCTION public.is_client_of_project(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_client_of_project(uuid) TO authenticated, service_role;

-- Project directory helpers (0003 + 0004)
DROP FUNCTION IF EXISTS public.project_client(uuid);
CREATE FUNCTION public.project_client(_project uuid)
RETURNS TABLE(name text, company text, am_id text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.name, c.company, c.am_id, c.avatar_url
  FROM public.projects p JOIN public.portal_clients c ON c.id = p.client_id
  WHERE p.id = _project AND (public.is_staff_on_project(_project) OR public.has_role(auth.uid(), 'admin'::public.app_role));
$$;

DROP FUNCTION IF EXISTS public.project_team(uuid);
CREATE FUNCTION public.project_team(_project uuid)
RETURNS TABLE(name text, am_id text, department text, role_on_project text, job_title text, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.name, s.am_id, coalesce(pa.department_slug, s.department_slug, s.department), pa.role_on_project, s.job_title, s.avatar_url
  FROM public.project_assignments pa JOIN public.staff_members s ON s.id = pa.staff_id
  WHERE pa.project_id = _project AND s.active
    AND (public.is_client_of_project(_project) OR public.is_staff_on_project(_project) OR public.has_role(auth.uid(), 'admin'::public.app_role));
$$;
REVOKE EXECUTE ON FUNCTION public.project_team(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.project_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.project_team(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.project_client(uuid) TO authenticated;

-- Staff read policies for assigned projects & clients (after is_staff_on_project is defined)
DROP POLICY IF EXISTS "staff read assigned projects" ON public.projects;
CREATE POLICY "staff read assigned projects" ON public.projects FOR SELECT TO authenticated USING (
  public.is_staff_on_project(projects.id)
  OR EXISTS (
    SELECT 1 FROM public.staff_tasks t
    JOIN public.staff_members s ON s.id = t.staff_id
    WHERE t.project_id = projects.id AND s.user_id = auth.uid() AND s.active
  )
);

DROP POLICY IF EXISTS "staff read assigned clients" ON public.portal_clients;
CREATE POLICY "staff read assigned clients" ON public.portal_clients FOR SELECT TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.client_id = portal_clients.id
      AND (
        public.is_staff_on_project(p.id)
        OR EXISTS (
          SELECT 1 FROM public.staff_tasks t
          JOIN public.staff_members s ON s.id = t.staff_id
          WHERE t.project_id = p.id AND s.user_id = auth.uid() AND s.active
        )
      )
  )
);

DROP FUNCTION IF EXISTS public.my_assigned_projects();
CREATE FUNCTION public.my_assigned_projects()
RETURNS TABLE(
  assignment_id uuid,
  project_id uuid,
  title text,
  service text,
  status text,
  progress integer,
  start_date date,
  due_date date,
  summary text,
  role_on_project text,
  department_slug text,
  repo_url text,
  staging_url text,
  live_url text,
  client_id uuid,
  client_name text,
  client_company text,
  client_am_id text,
  client_avatar_url text,
  client_email text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH me AS (
    SELECT id FROM public.staff_members
    WHERE user_id = auth.uid() AND active
    LIMIT 1
  ),
  assigned AS (
    SELECT pa.id AS assignment_id, pa.project_id, pa.role_on_project, pa.department_slug
    FROM public.project_assignments pa
    JOIN me ON me.id = pa.staff_id
    UNION
    SELECT DISTINCT NULL::uuid AS assignment_id, t.project_id, NULL::text AS role_on_project, NULL::text AS department_slug
    FROM public.staff_tasks t
    JOIN me ON me.id = t.staff_id
    WHERE t.project_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.project_assignments pa2
        WHERE pa2.project_id = t.project_id AND pa2.staff_id = me.id
      )
  )
  SELECT
    a.assignment_id,
    p.id AS project_id,
    p.title,
    p.service,
    p.status,
    p.progress,
    p.start_date,
    p.due_date,
    p.summary,
    a.role_on_project,
    a.department_slug,
    p.repo_url,
    p.staging_url,
    p.live_url,
    c.id AS client_id,
    c.name AS client_name,
    c.company AS client_company,
    c.am_id AS client_am_id,
    c.avatar_url AS client_avatar_url,
    c.email AS client_email
  FROM assigned a
  JOIN public.projects p ON p.id = a.project_id
  LEFT JOIN public.portal_clients c ON c.id = p.client_id
  ORDER BY p.created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.my_assigned_projects() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_assigned_projects() TO authenticated;

-- Department tables
CREATE TABLE IF NOT EXISTS public.dev_bugs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  staff_id    uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  title       text NOT NULL,
  description text,
  severity    text NOT NULL DEFAULT 'medium',
  status      text NOT NULL DEFAULT 'open',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_keywords (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  staff_id      uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  keyword       text NOT NULL,
  target_url    text,
  current_rank  integer,
  previous_rank integer,
  search_volume integer,
  difficulty    integer,
  status        text NOT NULL DEFAULT 'tracking',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.design_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  staff_id        uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  title           text NOT NULL,
  brief           text,
  kind            text NOT NULL DEFAULT 'graphic',
  status          text NOT NULL DEFAULT 'requested',
  figma_url       text,
  preview_url     text,
  file_url        text,
  revision_notes  text,
  client_approved boolean NOT NULL DEFAULT false,
  due_date        date,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.smm_campaigns (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  staff_id   uuid REFERENCES public.staff_members(id) ON DELETE SET NULL,
  name       text NOT NULL,
  platform   text NOT NULL DEFAULT 'instagram',
  status     text NOT NULL DEFAULT 'planning',
  start_date date,
  end_date   date,
  budget_usd numeric NOT NULL DEFAULT 0,
  notes      text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.smm_posts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id     uuid REFERENCES public.smm_campaigns(id) ON DELETE CASCADE,
  project_id      uuid REFERENCES public.projects(id) ON DELETE CASCADE,
  caption         text,
  platform        text NOT NULL DEFAULT 'instagram',
  media_url       text,
  scheduled_at    timestamptz,
  status          text NOT NULL DEFAULT 'draft',
  approval_status text NOT NULL DEFAULT 'pending',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dev_bugs_project_idx        ON public.dev_bugs(project_id);
CREATE INDEX IF NOT EXISTS seo_keywords_project_idx    ON public.seo_keywords(project_id);
CREATE INDEX IF NOT EXISTS design_requests_project_idx ON public.design_requests(project_id);
CREATE INDEX IF NOT EXISTS smm_campaigns_project_idx   ON public.smm_campaigns(project_id);
CREATE INDEX IF NOT EXISTS smm_posts_campaign_idx      ON public.smm_posts(campaign_id);

DROP TRIGGER IF EXISTS trg_dev_bugs_updated ON public.dev_bugs;
CREATE TRIGGER trg_dev_bugs_updated BEFORE UPDATE ON public.dev_bugs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_seo_keywords_updated ON public.seo_keywords;
CREATE TRIGGER trg_seo_keywords_updated BEFORE UPDATE ON public.seo_keywords FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_design_requests_updated ON public.design_requests;
CREATE TRIGGER trg_design_requests_updated BEFORE UPDATE ON public.design_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_smm_campaigns_updated ON public.smm_campaigns;
CREATE TRIGGER trg_smm_campaigns_updated BEFORE UPDATE ON public.smm_campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_smm_posts_updated ON public.smm_posts;
CREATE TRIGGER trg_smm_posts_updated BEFORE UPDATE ON public.smm_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['dev_bugs','seo_keywords','design_requests','smm_campaigns','smm_posts'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))', t || '_admin', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS dev_bugs_staff ON public.dev_bugs;
CREATE POLICY dev_bugs_staff ON public.dev_bugs FOR ALL TO authenticated USING (public.is_staff_on_project(project_id)) WITH CHECK (public.is_staff_on_project(project_id));
DROP POLICY IF EXISTS dev_bugs_client ON public.dev_bugs;
CREATE POLICY dev_bugs_client ON public.dev_bugs FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

DROP POLICY IF EXISTS seo_keywords_staff ON public.seo_keywords;
CREATE POLICY seo_keywords_staff ON public.seo_keywords FOR ALL TO authenticated USING (public.is_staff_on_project(project_id)) WITH CHECK (public.is_staff_on_project(project_id));
DROP POLICY IF EXISTS seo_keywords_client ON public.seo_keywords;
CREATE POLICY seo_keywords_client ON public.seo_keywords FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

DROP POLICY IF EXISTS design_requests_staff ON public.design_requests;
CREATE POLICY design_requests_staff ON public.design_requests FOR ALL TO authenticated USING (public.is_staff_on_project(project_id)) WITH CHECK (public.is_staff_on_project(project_id));
DROP POLICY IF EXISTS design_requests_client ON public.design_requests;
CREATE POLICY design_requests_client ON public.design_requests FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

CREATE OR REPLACE FUNCTION public.protect_design_request_client_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'service_role'
     OR public.has_role(auth.uid(), 'admin'::public.app_role)
     OR public.is_staff_on_project(OLD.project_id) THEN
    RETURN NEW;
  END IF;
  IF NOT public.is_client_of_project(OLD.project_id)
     OR OLD.status <> 'delivered'
     OR NEW.id IS DISTINCT FROM OLD.id
     OR NEW.project_id IS DISTINCT FROM OLD.project_id
     OR NEW.staff_id IS DISTINCT FROM OLD.staff_id
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.brief IS DISTINCT FROM OLD.brief
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.figma_url IS DISTINCT FROM OLD.figma_url
     OR NEW.preview_url IS DISTINCT FROM OLD.preview_url
     OR NEW.file_url IS DISTINCT FROM OLD.file_url
     OR NEW.due_date IS DISTINCT FROM OLD.due_date
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Clients may only review delivered design work.';
  END IF;
  IF NEW.client_approved IS DISTINCT FROM OLD.client_approved AND NEW.client_approved IS NOT TRUE THEN
    RAISE EXCEPTION 'Client approval may only be set to approved.';
  END IF;
  IF OLD.client_approved IS TRUE AND NEW.revision_notes IS DISTINCT FROM OLD.revision_notes THEN
    RAISE EXCEPTION 'Approved design feedback cannot be changed.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_design_request_client_update ON public.design_requests;
CREATE TRIGGER trg_protect_design_request_client_update BEFORE UPDATE ON public.design_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_design_request_client_update();

DROP POLICY IF EXISTS design_requests_client_approve ON public.design_requests;
CREATE POLICY design_requests_client_approve ON public.design_requests FOR UPDATE TO authenticated
  USING (public.is_client_of_project(project_id) AND status = 'delivered')
  WITH CHECK (public.is_client_of_project(project_id) AND status = 'delivered');

DROP POLICY IF EXISTS smm_campaigns_staff ON public.smm_campaigns;
CREATE POLICY smm_campaigns_staff ON public.smm_campaigns FOR ALL TO authenticated
  USING (public.is_staff_on_project(project_id) AND EXISTS (
    SELECT 1 FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.active = true
      AND (lower(coalesce(s.department_slug,'')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
        OR lower(coalesce(s.role,'')) = ANY (ARRAY['smm','marketing','manager']::text[])
        OR 'smm' = ANY(s.modules) OR 'marketing' = ANY(s.modules))
  ))
  WITH CHECK (public.is_staff_on_project(project_id) AND EXISTS (
    SELECT 1 FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.active = true
      AND (lower(coalesce(s.department_slug,'')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
        OR lower(coalesce(s.role,'')) = ANY (ARRAY['smm','marketing','manager']::text[])
        OR 'smm' = ANY(s.modules) OR 'marketing' = ANY(s.modules))
  ));
DROP POLICY IF EXISTS smm_campaigns_client ON public.smm_campaigns;
CREATE POLICY smm_campaigns_client ON public.smm_campaigns FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

DROP POLICY IF EXISTS smm_posts_staff ON public.smm_posts;
CREATE POLICY smm_posts_staff ON public.smm_posts FOR ALL TO authenticated
  USING (public.is_staff_on_project(project_id) AND EXISTS (
    SELECT 1 FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.active = true
      AND (lower(coalesce(s.department_slug,'')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
        OR lower(coalesce(s.role,'')) = ANY (ARRAY['smm','marketing','manager']::text[])
        OR 'smm' = ANY(s.modules) OR 'marketing' = ANY(s.modules))
  ))
  WITH CHECK (public.is_staff_on_project(project_id) AND EXISTS (
    SELECT 1 FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.active = true
      AND (lower(coalesce(s.department_slug,'')) = ANY (ARRAY['smm','marketing','social-media','ads','manager']::text[])
        OR lower(coalesce(s.role,'')) = ANY (ARRAY['smm','marketing','manager']::text[])
        OR 'smm' = ANY(s.modules) OR 'marketing' = ANY(s.modules))
  ));
DROP POLICY IF EXISTS smm_posts_client ON public.smm_posts;
CREATE POLICY smm_posts_client ON public.smm_posts FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

-- 5.7 Enterprise Live Chat System (0002 + 0005)
CREATE TABLE IF NOT EXISTS public.conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind            text NOT NULL DEFAULT 'direct',
  title           text,
  project_id      uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  created_by      uuid,
  avatar_url      text,
  description     text,
  is_archived     boolean NOT NULL DEFAULT false,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL,
  display_name    text,
  kind            text NOT NULL DEFAULT 'staff',
  role            text NOT NULL DEFAULT 'member',
  is_muted        boolean NOT NULL DEFAULT false,
  joined_at       timestamptz NOT NULL DEFAULT now(),
  last_read_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id       uuid NOT NULL,
  sender_name     text,
  body            text NOT NULL,
  attachment_url  text,
  message_type    text NOT NULL DEFAULT 'text',
  file_url        text,
  file_name       text,
  file_size       bigint,
  file_mime       text,
  voice_duration  integer,
  reply_to_id     uuid REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  is_deleted      boolean NOT NULL DEFAULT false,
  edited_at       timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_read_receipts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id      uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL,
  read_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.chat_reactions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id      uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL,
  user_name       text,
  emoji           text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);

CREATE TABLE IF NOT EXISTS public.user_presence (
  user_id      uuid PRIMARY KEY,
  status       text NOT NULL DEFAULT 'offline',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_pinned_messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  message_id      uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  pinned_by       uuid NOT NULL,
  pinned_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, message_id)
);

-- Ensure all chat columns exist even if an earlier migration created the tables
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS kind            text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS title           text,
  ADD COLUMN IF NOT EXISTS project_id      uuid,
  ADD COLUMN IF NOT EXISTS created_by      uuid,
  ADD COLUMN IF NOT EXISTS avatar_url      text,
  ADD COLUMN IF NOT EXISTS description     text,
  ADD COLUMN IF NOT EXISTS is_archived     boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_message_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at      timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at      timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.conversation_participants
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS user_id         uuid,
  ADD COLUMN IF NOT EXISTS display_name    text,
  ADD COLUMN IF NOT EXISTS kind            text NOT NULL DEFAULT 'staff',
  ADD COLUMN IF NOT EXISTS role            text NOT NULL DEFAULT 'member',
  ADD COLUMN IF NOT EXISTS is_muted        boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS joined_at       timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS last_read_at    timestamptz,
  ADD COLUMN IF NOT EXISTS created_at      timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS sender_id       uuid,
  ADD COLUMN IF NOT EXISTS sender_name     text,
  ADD COLUMN IF NOT EXISTS body            text,
  ADD COLUMN IF NOT EXISTS attachment_url  text,
  ADD COLUMN IF NOT EXISTS message_type    text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS file_url        text,
  ADD COLUMN IF NOT EXISTS file_name       text,
  ADD COLUMN IF NOT EXISTS file_size       bigint,
  ADD COLUMN IF NOT EXISTS file_mime       text,
  ADD COLUMN IF NOT EXISTS voice_duration  integer,
  ADD COLUMN IF NOT EXISTS reply_to_id     uuid,
  ADD COLUMN IF NOT EXISTS is_deleted      boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS edited_at       timestamptz,
  ADD COLUMN IF NOT EXISTS created_at      timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.chat_read_receipts
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS message_id      uuid,
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS user_id         uuid,
  ADD COLUMN IF NOT EXISTS read_at         timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.chat_reactions
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS message_id      uuid,
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS user_id         uuid,
  ADD COLUMN IF NOT EXISTS user_name       text,
  ADD COLUMN IF NOT EXISTS emoji           text,
  ADD COLUMN IF NOT EXISTS created_at      timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.user_presence
  ADD COLUMN IF NOT EXISTS user_id      uuid,
  ADD COLUMN IF NOT EXISTS status       text NOT NULL DEFAULT 'offline',
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at   timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.chat_pinned_messages
  ADD COLUMN IF NOT EXISTS id              uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS message_id      uuid,
  ADD COLUMN IF NOT EXISTS pinned_by       uuid,
  ADD COLUMN IF NOT EXISTS pinned_at       timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS conv_participants_user_idx         ON public.conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS chat_messages_conv_idx             ON public.chat_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS chat_read_receipts_conv_user_idx   ON public.chat_read_receipts(conversation_id, user_id);
CREATE INDEX IF NOT EXISTS chat_read_receipts_msg_idx         ON public.chat_read_receipts(message_id);
CREATE INDEX IF NOT EXISTS chat_reactions_msg_idx             ON public.chat_reactions(message_id);
CREATE INDEX IF NOT EXISTS chat_reactions_conv_idx            ON public.chat_reactions(conversation_id);

CREATE OR REPLACE FUNCTION public.is_conversation_member(_conv uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = _conv AND user_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.is_conversation_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.bump_conversation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET last_message_at = NEW.created_at, updated_at = now() WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_bump_conversation ON public.chat_messages;
CREATE TRIGGER trg_bump_conversation AFTER INSERT ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.bump_conversation();

CREATE OR REPLACE FUNCTION public.unread_count(_conv uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*) FROM public.chat_messages m
  WHERE m.conversation_id = _conv
    AND m.sender_id <> auth.uid()
    AND m.is_deleted = false
    AND NOT EXISTS (
      SELECT 1 FROM public.chat_read_receipts r
      WHERE r.message_id = m.id AND r.user_id = auth.uid()
    );
$$;
REVOKE ALL ON FUNCTION public.unread_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unread_count(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.search_directory(_q text)
RETURNS TABLE (user_id uuid, name text, email text, am_id text, kind text, department text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.user_id, s.name, s.email, s.am_id, 'staff'::text, coalesce(s.department_slug, s.department)
    FROM public.staff_members s
   WHERE auth.uid() IS NOT NULL
     AND s.user_id IS NOT NULL
     AND s.active = true
     AND length(coalesce(trim(_q), '')) <= 100
     AND (
       public.has_role(auth.uid(), 'admin'::public.app_role)
       OR EXISTS (
         SELECT 1
           FROM public.project_assignments mine
           JOIN public.staff_members requester ON requester.id = mine.staff_id
           JOIN public.project_assignments peer ON peer.project_id = mine.project_id
          WHERE requester.user_id = auth.uid()
            AND requester.active = true
            AND peer.staff_id = s.id
       )
     )
     AND (
       coalesce(trim(_q), '') = ''
       OR s.name ILIKE '%' || trim(_q) || '%'
       OR s.email ILIKE '%' || trim(_q) || '%'
       OR coalesce(s.am_id, '') ILIKE '%' || trim(_q) || '%'
     )
  UNION ALL
  SELECT c.user_id, c.name, c.email, c.am_id, 'client'::text, NULL
    FROM public.portal_clients c
   WHERE auth.uid() IS NOT NULL
     AND c.user_id IS NOT NULL
     AND c.active = true
     AND length(coalesce(trim(_q), '')) <= 100
     AND (
       public.has_role(auth.uid(), 'admin'::public.app_role)
       OR EXISTS (
         SELECT 1
           FROM public.project_assignments pa
           JOIN public.staff_members requester ON requester.id = pa.staff_id
           JOIN public.projects p ON p.id = pa.project_id
          WHERE p.client_id = c.id
            AND requester.user_id = auth.uid()
            AND requester.active = true
       )
     )
     AND (
       coalesce(trim(_q), '') = ''
       OR c.name ILIKE '%' || trim(_q) || '%'
       OR c.email ILIKE '%' || trim(_q) || '%'
       OR coalesce(c.am_id, '') ILIKE '%' || trim(_q) || '%'
     )
   LIMIT 40;
$$;
REVOKE ALL ON FUNCTION public.search_directory(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_directory(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Active clients upload own media" ON storage.objects;
CREATE POLICY "Active clients upload own media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(objects.name))[1] = ANY (ARRAY['documents','billing-requests','clients','chat']::text[])
    AND EXISTS (
      SELECT 1 FROM public.portal_clients c
      WHERE c.user_id = auth.uid() AND c.active = true
        AND c.id::text = (storage.foldername(objects.name))[2]
    )
  );

DROP POLICY IF EXISTS "Authenticated read media" ON storage.objects;
CREATE POLICY "Authenticated read media" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR (
        (storage.foldername(objects.name))[1] = ANY (ARRAY['documents','client-docs','billing-requests','payment-proofs','clients','chat']::text[])
        AND EXISTS (
          SELECT 1 FROM public.portal_clients c
          WHERE c.user_id = auth.uid() AND c.active = true
            AND c.id::text = (storage.foldername(objects.name))[2]
        )
      )
      OR (
        (storage.foldername(objects.name))[1] = 'staff-docs'
        AND EXISTS (
          SELECT 1 FROM public.staff_members s
          WHERE s.user_id = auth.uid() AND s.active = true
            AND 'documents' = ANY(s.modules)
            AND s.id::text = (storage.foldername(objects.name))[2]
        )
      )
      OR (
        (storage.foldername(objects.name))[1] = 'chat'
        AND EXISTS (
          SELECT 1 FROM public.projects p
          WHERE p.client_id::text = (storage.foldername(objects.name))[2]
            AND public.is_staff_on_project(p.id)
        )
      )
      OR (
        owner_id = auth.uid()::text
        AND coalesce((storage.foldername(objects.name))[1], '') <> ALL
          (ARRAY['documents','client-docs','billing-requests','payment-proofs','staff-docs']::text[])
      )
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations, public.conversation_participants TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.chat_messages, public.chat_read_receipts, public.user_presence TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.chat_reactions, public.chat_pinned_messages TO authenticated;
GRANT ALL ON public.conversations, public.conversation_participants, public.chat_messages, public.chat_read_receipts, public.chat_reactions, public.user_presence, public.chat_pinned_messages TO service_role;

ALTER TABLE public.conversations             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_read_receipts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_reactions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_presence             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_pinned_messages      ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS conv_admin ON public.conversations;
CREATE POLICY conv_admin ON public.conversations FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS conv_member_read ON public.conversations;
CREATE POLICY conv_member_read ON public.conversations FOR SELECT TO authenticated USING (public.is_conversation_member(id));
DROP POLICY IF EXISTS conv_create ON public.conversations;
CREATE POLICY conv_create ON public.conversations FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
DROP POLICY IF EXISTS conv_member_update ON public.conversations;
CREATE POLICY conv_member_update ON public.conversations FOR UPDATE TO authenticated USING (public.is_conversation_member(id)) WITH CHECK (public.is_conversation_member(id));

DROP POLICY IF EXISTS cp_admin ON public.conversation_participants;
CREATE POLICY cp_admin ON public.conversation_participants FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS cp_read ON public.conversation_participants;
CREATE POLICY cp_read ON public.conversation_participants FOR SELECT TO authenticated USING (public.is_conversation_member(conversation_id) OR user_id = auth.uid());
DROP POLICY IF EXISTS cp_self_update ON public.conversation_participants;
CREATE POLICY cp_self_update ON public.conversation_participants FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS cp_add ON public.conversation_participants;
CREATE POLICY cp_add ON public.conversation_participants FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND c.created_by = auth.uid())
);

DROP POLICY IF EXISTS msg_read ON public.chat_messages;
CREATE POLICY msg_read ON public.chat_messages FOR SELECT TO authenticated USING (public.is_conversation_member(conversation_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS msg_send ON public.chat_messages;
CREATE POLICY msg_send ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (sender_id = auth.uid() AND public.is_conversation_member(conversation_id) AND length(body) BETWEEN 1 AND 8000);
DROP POLICY IF EXISTS msg_update_own ON public.chat_messages;
CREATE POLICY msg_update_own ON public.chat_messages FOR UPDATE TO authenticated USING (sender_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (sender_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS rr_own ON public.chat_read_receipts;
CREATE POLICY rr_own ON public.chat_read_receipts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS rr_conv_member ON public.chat_read_receipts;
CREATE POLICY rr_conv_member ON public.chat_read_receipts FOR SELECT TO authenticated USING (public.is_conversation_member(conversation_id));
DROP POLICY IF EXISTS rr_admin ON public.chat_read_receipts;
CREATE POLICY rr_admin ON public.chat_read_receipts FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS react_member ON public.chat_reactions;
CREATE POLICY react_member ON public.chat_reactions FOR ALL TO authenticated USING (public.is_conversation_member(conversation_id)) WITH CHECK (public.is_conversation_member(conversation_id) AND user_id = auth.uid());
DROP POLICY IF EXISTS react_admin ON public.chat_reactions;
CREATE POLICY react_admin ON public.chat_reactions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS presence_own ON public.user_presence;
CREATE POLICY presence_own ON public.user_presence FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS presence_read_auth ON public.user_presence;
CREATE POLICY presence_read_auth ON public.user_presence FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS pinned_member ON public.chat_pinned_messages;
CREATE POLICY pinned_member ON public.chat_pinned_messages FOR SELECT TO authenticated USING (public.is_conversation_member(conversation_id));
DROP POLICY IF EXISTS pinned_admin_or_owner ON public.chat_pinned_messages;
CREATE POLICY pinned_admin_or_owner ON public.chat_pinned_messages FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR pinned_by = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR pinned_by = auth.uid());

-- 5.8 Payments, Billing Requests, Support Replies, Blog Comments, Notification Preferences (0005 + 0008)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id     uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  client_id      uuid REFERENCES public.portal_clients(id) ON DELETE SET NULL,
  gateway        text NOT NULL DEFAULT 'manual',
  gateway_tx_id  text,
  amount         numeric(12,2) NOT NULL,
  currency       text NOT NULL DEFAULT 'USD',
  status         text NOT NULL DEFAULT 'pending',
  payment_method text,
  proof_url      text,
  notes          text,
  paid_at        timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payment_transactions ADD COLUMN IF NOT EXISTS proof_url text;
CREATE INDEX IF NOT EXISTS payment_tx_invoice_idx ON public.payment_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS payment_tx_client_idx  ON public.payment_transactions(client_id);

CREATE TABLE IF NOT EXISTS public.client_billing_requests (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id      uuid NOT NULL REFERENCES public.portal_clients(id) ON DELETE CASCADE,
  title          text NOT NULL,
  description    text,
  amount         numeric(12,2),
  currency       text NOT NULL DEFAULT 'USD',
  attachment_url text,
  status         text NOT NULL DEFAULT 'pending',
  admin_notes    text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_replies (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id      uuid NOT NULL REFERENCES public.support_requests(id) ON DELETE CASCADE,
  sender_kind    text NOT NULL DEFAULT 'admin',
  sender_id      uuid,
  sender_name    text NOT NULL,
  body           text NOT NULL,
  attachment_url text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_replies_ticket_idx ON public.support_replies(ticket_id);

CREATE TABLE IF NOT EXISTS public.blog_comments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id      uuid NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  user_id      uuid,
  author_name  text NOT NULL,
  author_email text,
  body         text NOT NULL,
  approved     boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS blog_comments_post_idx ON public.blog_comments(post_id);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id               uuid PRIMARY KEY,
  email_project_updates boolean NOT NULL DEFAULT true,
  email_invoice_sent    boolean NOT NULL DEFAULT true,
  email_support_replies boolean NOT NULL DEFAULT true,
  email_chat_mentions   boolean NOT NULL DEFAULT false,
  email_marketing       boolean NOT NULL DEFAULT false,
  push_chat_messages    boolean NOT NULL DEFAULT true,
  push_task_assignments boolean NOT NULL DEFAULT true,
  push_project_updates  boolean NOT NULL DEFAULT true,
  updated_at            timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_transactions, public.client_billing_requests TO authenticated;
GRANT SELECT, INSERT ON public.support_replies TO authenticated;
GRANT SELECT, INSERT ON public.blog_comments TO authenticated, anon;
GRANT SELECT, INSERT, UPDATE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.payment_transactions, public.client_billing_requests, public.support_replies, public.blog_comments, public.notification_preferences TO service_role;

ALTER TABLE public.payment_transactions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_billing_requests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_replies          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_comments            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pt_admin ON public.payment_transactions;
CREATE POLICY pt_admin ON public.payment_transactions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS pt_client_read ON public.payment_transactions;
CREATE POLICY pt_client_read ON public.payment_transactions FOR SELECT TO authenticated USING (public.is_my_client(client_id));
DROP TRIGGER IF EXISTS payment_tx_updated ON public.payment_transactions;
CREATE TRIGGER payment_tx_updated BEFORE UPDATE ON public.payment_transactions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS cbr_client ON public.client_billing_requests;
DROP POLICY IF EXISTS cbr_admin ON public.client_billing_requests;
CREATE POLICY cbr_admin ON public.client_billing_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS cbr_client_select ON public.client_billing_requests;
CREATE POLICY cbr_client_select ON public.client_billing_requests FOR SELECT TO authenticated USING (public.is_my_client(client_id));
DROP POLICY IF EXISTS cbr_client_insert ON public.client_billing_requests;
CREATE POLICY cbr_client_insert ON public.client_billing_requests FOR INSERT TO authenticated
  WITH CHECK (public.is_my_client(client_id) AND status = 'pending' AND admin_notes IS NULL);

DROP POLICY IF EXISTS sr_admin ON public.support_replies;
CREATE POLICY sr_admin ON public.support_replies FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS sr_client_read ON public.support_replies;
CREATE POLICY sr_client_read ON public.support_replies FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.support_requests r WHERE r.id = ticket_id AND public.is_my_client(r.client_id))
);
DROP POLICY IF EXISTS sr_client_insert ON public.support_replies;
CREATE POLICY sr_client_insert ON public.support_replies FOR INSERT TO authenticated WITH CHECK (
  sender_kind = 'client' AND sender_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.support_requests r WHERE r.id = ticket_id AND public.is_my_client(r.client_id))
);

DROP POLICY IF EXISTS bc_read_approved ON public.blog_comments;
CREATE POLICY bc_read_approved ON public.blog_comments FOR SELECT USING (approved = true);
DROP POLICY IF EXISTS bc_insert_any ON public.blog_comments;
CREATE POLICY bc_insert_any ON public.blog_comments FOR INSERT TO anon, authenticated
  WITH CHECK (length(body) BETWEEN 3 AND 2000 AND approved = false);
DROP POLICY IF EXISTS bc_admin ON public.blog_comments;
CREATE POLICY bc_admin ON public.blog_comments FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS np_own ON public.notification_preferences;
CREATE POLICY np_own ON public.notification_preferences FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.increment_post_views(_post_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.blog_posts SET view_count = view_count + 1 WHERE id = _post_id AND published = true;
$$;
REVOKE ALL ON FUNCTION public.increment_post_views(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_post_views(uuid) TO service_role;

-- 5.9 Premium Project Portal tables (0009)
CREATE TABLE IF NOT EXISTS public.project_updates (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title        text NOT NULL,
  body         text NOT NULL,
  kind         text NOT NULL DEFAULT 'general',
  progress_pct integer,
  published    boolean NOT NULL DEFAULT true,
  published_by text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_timeline_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  kind        text NOT NULL DEFAULT 'note',
  title       text NOT NULL,
  description text,
  actor_name  text,
  actor_kind  text NOT NULL DEFAULT 'system',
  meta        jsonb NOT NULL DEFAULT '{}',
  happened_at timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.change_requests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id       uuid NOT NULL REFERENCES public.portal_clients(id) ON DELETE CASCADE,
  title           text NOT NULL,
  description     text NOT NULL,
  priority        text NOT NULL DEFAULT 'medium',
  attachment_url  text,
  status          text NOT NULL DEFAULT 'pending',
  admin_notes     text,
  estimated_hours numeric,
  additional_cost numeric(12,2),
  currency        text NOT NULL DEFAULT 'USD',
  resolved_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.client_approvals (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id    uuid NOT NULL REFERENCES public.portal_clients(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text,
  kind         text NOT NULL DEFAULT 'milestone',
  preview_url  text,
  file_url     text,
  status       text NOT NULL DEFAULT 'pending',
  client_notes text,
  responded_at timestamptz,
  expires_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS project_updates_project_idx ON public.project_updates(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS pte_project_idx             ON public.project_timeline_events(project_id, happened_at DESC);
CREATE INDEX IF NOT EXISTS cr_project_idx              ON public.change_requests(project_id);
CREATE INDEX IF NOT EXISTS cr_client_idx               ON public.change_requests(client_id);
CREATE INDEX IF NOT EXISTS ca_project_idx              ON public.client_approvals(project_id);
CREATE INDEX IF NOT EXISTS ca_client_idx               ON public.client_approvals(client_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_updates, public.client_approvals TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.project_timeline_events TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.change_requests TO authenticated;
GRANT ALL ON public.project_updates, public.project_timeline_events, public.change_requests, public.client_approvals TO service_role;

ALTER TABLE public.project_updates         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_requests         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_approvals        ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pu_admin ON public.project_updates;
CREATE POLICY pu_admin ON public.project_updates FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS pu_client ON public.project_updates;
CREATE POLICY pu_client ON public.project_updates FOR SELECT TO authenticated USING (published = true AND public.is_client_of_project(project_id));

DROP POLICY IF EXISTS pte_admin ON public.project_timeline_events;
CREATE POLICY pte_admin ON public.project_timeline_events FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS pte_client ON public.project_timeline_events;
CREATE POLICY pte_client ON public.project_timeline_events FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));

DROP POLICY IF EXISTS cr_admin ON public.change_requests;
CREATE POLICY cr_admin ON public.change_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS cr_client ON public.change_requests;
CREATE POLICY cr_client_select ON public.change_requests FOR SELECT TO authenticated USING (public.is_my_client(client_id));
CREATE POLICY cr_client_insert ON public.change_requests FOR INSERT TO authenticated
  WITH CHECK (public.is_my_client(client_id) AND status = 'pending' AND admin_notes IS NULL
    AND additional_cost IS NULL AND estimated_hours IS NULL AND resolved_at IS NULL);

DROP POLICY IF EXISTS ca_admin ON public.client_approvals;
CREATE POLICY ca_admin ON public.client_approvals FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS ca_client_read ON public.client_approvals;
CREATE POLICY ca_client_read ON public.client_approvals FOR SELECT TO authenticated USING (public.is_my_client(client_id));
DROP POLICY IF EXISTS ca_client_write ON public.client_approvals;
CREATE POLICY ca_client_write ON public.client_approvals FOR UPDATE TO authenticated
  USING (public.is_my_client(client_id))
  WITH CHECK (public.is_my_client(client_id));

DROP POLICY IF EXISTS pf_admin ON public.project_files;
CREATE POLICY pf_admin ON public.project_files FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY IF EXISTS pf_client ON public.project_files;
CREATE POLICY pf_client ON public.project_files FOR SELECT TO authenticated USING (public.is_client_of_project(project_id));
DROP POLICY IF EXISTS pf_staff ON public.project_files;
CREATE POLICY pf_staff ON public.project_files FOR ALL TO authenticated USING (public.is_staff_on_project(project_id)) WITH CHECK (public.is_staff_on_project(project_id));

DROP TRIGGER IF EXISTS project_updates_updated_at ON public.project_updates;
CREATE TRIGGER project_updates_updated_at BEFORE UPDATE ON public.project_updates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS cr_updated_at ON public.change_requests;
CREATE TRIGGER cr_updated_at BEFORE UPDATE ON public.change_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS ca_updated_at ON public.client_approvals;
CREATE TRIGGER ca_updated_at BEFORE UPDATE ON public.client_approvals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5.10 Analytics indexes & fixed VOLATILE get_my_portal_client() (0005 + 0006 fix)
CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON public.analytics_events (created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_event_idx   ON public.analytics_events (event, created_at DESC);
CREATE INDEX IF NOT EXISTS portal_clients_email_idx     ON public.portal_clients (lower(email));
CREATE INDEX IF NOT EXISTS portal_clients_user_id_idx   ON public.portal_clients (user_id);

CREATE OR REPLACE FUNCTION public.get_my_portal_client()
RETURNS SETOF public.portal_clients
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pc.*
  FROM public.portal_clients pc
  WHERE auth.uid() IS NOT NULL
    AND pc.user_id = auth.uid()
    AND pc.active = true
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_my_portal_client() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_portal_client() TO authenticated, service_role;

-- 5.11 Chat storage bucket (voice notes & file attachments)
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-uploads', 'chat-uploads', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "chat_uploads_insert" ON storage.objects;
CREATE POLICY "chat_uploads_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'chat-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "chat_uploads_select" ON storage.objects;
CREATE POLICY "chat_uploads_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'chat-uploads');

DROP POLICY IF EXISTS "chat_uploads_delete" ON storage.objects;
CREATE POLICY "chat_uploads_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'chat-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 5.12 Realtime publication for chat, notifications, billing & project portal
ALTER TABLE public.chat_messages           REPLICA IDENTITY FULL;
ALTER TABLE public.conversations           REPLICA IDENTITY FULL;
ALTER TABLE public.chat_read_receipts      REPLICA IDENTITY FULL;
ALTER TABLE public.chat_reactions          REPLICA IDENTITY FULL;
ALTER TABLE public.user_presence           REPLICA IDENTITY FULL;
ALTER TABLE public.client_notifications    REPLICA IDENTITY FULL;
ALTER TABLE public.staff_notifications     REPLICA IDENTITY FULL;
ALTER TABLE public.client_billing_requests REPLICA IDENTITY FULL;
ALTER TABLE public.project_updates         REPLICA IDENTITY FULL;
ALTER TABLE public.project_timeline_events REPLICA IDENTITY FULL;
ALTER TABLE public.change_requests         REPLICA IDENTITY FULL;
ALTER TABLE public.client_approvals        REPLICA IDENTITY FULL;

DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'chat_messages', 'conversations', 'chat_read_receipts', 'chat_reactions',
    'user_presence', 'client_notifications', 'staff_notifications',
    'client_billing_requests', 'project_updates', 'project_timeline_events',
    'change_requests', 'client_approvals'
  ] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;

-- 5.13 Seed default AYMO DIGITAL email templates (populates both legacy key/body_html & modern slug/html_body)
INSERT INTO public.email_templates
  (key, label, slug, name, subject, body_html, html_body, text_body, variables, enabled, active)
VALUES
  ('welcome_client', 'Welcome — Client Portal', 'welcome_client', 'Welcome — Client Portal',
   'Welcome to AYMO DIGITAL, {{name}}!',
   '<h1>Welcome, {{name}}!</h1><p>Your portal: <a href="{{portal_url}}">Sign in</a></p><p>Client ID: <strong>{{am_id}}</strong></p>',
   '<h1>Welcome, {{name}}!</h1><p>Your portal: <a href="{{portal_url}}">Sign in</a></p><p>Client ID: <strong>{{am_id}}</strong></p>',
   'Welcome {{name}}! Portal: {{portal_url}} | Client ID: {{am_id}}',
   ARRAY['name','portal_url','am_id'], true, true),
  ('welcome_staff', 'Welcome — Team Portal', 'welcome_staff', 'Welcome — Team Portal',
   'Welcome to the AYMO DIGITAL Team, {{name}}!',
   '<h1>Welcome, {{name}}!</h1><p>Team portal: <a href="{{portal_url}}">Sign in</a></p><p>Staff ID: <strong>{{am_id}}</strong></p>',
   '<h1>Welcome, {{name}}!</h1><p>Team portal: <a href="{{portal_url}}">Sign in</a></p><p>Staff ID: <strong>{{am_id}}</strong></p>',
   'Welcome {{name}}! Portal: {{portal_url}} | Staff ID: {{am_id}}',
   ARRAY['name','portal_url','am_id'], true, true),
  ('support_reply', 'Support Ticket Reply', 'support_reply', 'Support Ticket Reply',
   'Re: {{ticket_subject}}',
   '<p>Hi {{name}},</p><p>{{reply_body}}</p><p>AYMO DIGITAL Support</p>',
   '<p>Hi {{name}},</p><p>{{reply_body}}</p><p>AYMO DIGITAL Support</p>',
   'Hi {{name}},\n\n{{reply_body}}\n\nAYMO DIGITAL Support',
   ARRAY['name','ticket_subject','reply_body'], true, true),
  ('invoice_sent', 'Invoice Ready', 'invoice_sent', 'Invoice Ready',
   'Invoice #{{invoice_number}} — AYMO DIGITAL',
   '<p>Hi {{name}},</p><p>Invoice <strong>#{{invoice_number}}</strong> for <strong>{{amount}}</strong> is ready.<br/><a href="{{invoice_url}}">View Invoice</a></p>',
   '<p>Hi {{name}},</p><p>Invoice <strong>#{{invoice_number}}</strong> for <strong>{{amount}}</strong> is ready.<br/><a href="{{invoice_url}}">View Invoice</a></p>',
   'Hi {{name}}, Invoice #{{invoice_number}} for {{amount}}: {{invoice_url}}',
   ARRAY['name','invoice_number','amount','invoice_url'], true, true),
  ('project_update', 'Project Update', 'project_update', 'Project Update',
   'Update on {{project_name}}',
   '<p>Hi {{name}},</p><p>Project <strong>{{project_name}}</strong>: {{update_message}}</p>',
   '<p>Hi {{name}},</p><p>Project <strong>{{project_name}}</strong>: {{update_message}}</p>',
   'Hi {{name}}, Project {{project_name}}: {{update_message}}',
   ARRAY['name','project_name','update_message'], true, true),
  ('quote_received', 'Quote Request Received', 'quote_received', 'Quote Request Received',
   'We received your quote request, {{name}}',
   '<p>Hi {{name}},</p><p>Thanks! We will respond within 24 hours.</p><p>Ref: <strong>{{reference}}</strong></p>',
   '<p>Hi {{name}},</p><p>Thanks! We will respond within 24 hours.</p><p>Ref: <strong>{{reference}}</strong></p>',
   'Hi {{name}}, Thanks! Ref: {{reference}}',
   ARRAY['name','reference'], true, true)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- DONE — 66 public tables + 2 storage buckets (media, chat-uploads) + realtime.
-- Ab .env.local / AI Studio Secrets me Supabase URL + keys daal kar app chalayein.
-- =============================================================================

-- =============================================================================
-- CONTEXT RESET AFTER pg_dump HEADER (CRITICAL for Postgres 15/16/17)
-- =============================================================================
SELECT pg_catalog.set_config('search_path', 'public, extensions', false);
SET row_security = on;
SET check_function_bodies = true;
SET client_min_messages = notice;


-- #############################################################################
-- PART 2: SECURITY HARDENING MIGRATION
-- #############################################################################
-- 1. Trigger-only function must not be callable through the API
REVOKE ALL ON FUNCTION public.handle_new_user_role() FROM PUBLIC, anon, authenticated;

-- 2. Media storage: no blanket public read; downloads use signed URLs, admins can list
DROP POLICY IF EXISTS "public read media" ON storage.objects;
DROP POLICY IF EXISTS "admins read media" ON storage.objects;
CREATE POLICY "admins read media" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'media' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- 3. page_sections: only enabled sections are publicly readable
DROP POLICY IF EXISTS "Public reads sections" ON public.page_sections;
DROP POLICY IF EXISTS "Public reads enabled sections" ON public.page_sections;
CREATE POLICY "Public reads enabled sections" ON public.page_sections
  FOR SELECT TO anon, authenticated
  USING (enabled = true);

-- 4. team_members: hide personal contact columns from anonymous visitors
REVOKE SELECT ON public.team_members FROM anon;
GRANT SELECT (
  id, name, slug, role_title, bio, long_bio, photo_url, location, experience,
  expertise, achievements, linkedin_url, twitter_url, sort_order, published,
  created_at, updated_at
) ON public.team_members TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;

-- #############################################################################
-- PART 3: ENTERPRISE SEO, AEO & GEO SCHEMA (supabase/seo-enterprise-setup.sql)
-- #############################################################################
-- =============================================================================
-- AYMO — ENTERPRISE SEO, AEO, GEO & AI SEARCH DOMINANCE SCHEMA
-- File: /supabase/seo-enterprise-setup.sql
-- Safe & idempotent: Run once in Supabase SQL Editor -> New query.
-- Adapts cleanly to existing AYMO tables (site_settings, page_seo, seo_keywords).
-- =============================================================================

-- 1. Brand Settings (extends centralized brand info with 3-year history & SEO defaults)
CREATE TABLE IF NOT EXISTS public.brand_settings (
  id text PRIMARY KEY DEFAULT 'default',
  brand_name text NOT NULL DEFAULT 'AYMO',
  brand_logo text DEFAULT '/aymo-logo.png',
  brand_description text DEFAULT 'Digital engineering, marketing, and business automation partner helping businesses grow with measurable systems.',
  brand_tagline text DEFAULT 'Digital Engineering & Business Growth Company',
  brand_history text DEFAULT '',
  business_experience text NOT NULL DEFAULT '3 years',
  business_email text DEFAULT '',
  business_phone text DEFAULT '',
  whatsapp_number text DEFAULT '',
  website_url text NOT NULL DEFAULT 'https://aymo.digital',
  primary_address text DEFAULT '',
  social_profiles jsonb NOT NULL DEFAULT '{"linkedin":"","instagram":"","facebook":"","twitter":"","youtube":"","tiktok":""}'::jsonb,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  company_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  brand_colors jsonb NOT NULL DEFAULT '{"primary":"#7c3aed","espresso":"#1e1b4b","cocoa":"#6b21a8","copper":"#9333ea"}'::jsonb,
  default_seo_title text NOT NULL DEFAULT 'AYMO — Digital Engineering & Business Growth Company',
  default_seo_description text NOT NULL DEFAULT 'Attract more customers, generate qualified enquiries, and automate operations with practical digital engineering and marketing.',
  default_og_image text DEFAULT '/aymo-logo.png',
  organization_schema jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Business Locations (verified gate prevents unverified branches from going live)
CREATE TABLE IF NOT EXISTS public.business_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  verified_address text DEFAULT '',
  city text NOT NULL,
  province text DEFAULT '',
  country text NOT NULL DEFAULT 'Pakistan',
  postal_code text DEFAULT '',
  latitude numeric(9,6),
  longitude numeric(9,6),
  phone text DEFAULT '',
  email text DEFAULT '',
  business_hours text DEFAULT '',
  google_maps_url text DEFAULT '',
  description text DEFAULT '',
  available_services text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  google_business_profile_url text DEFAULT '',
  verification_status text NOT NULL DEFAULT 'pending_verification'
    CHECK (verification_status IN ('pending_verification', 'verified', 'service_area_only', 'rejected')),
  is_active boolean NOT NULL DEFAULT false,
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  canonical_url text DEFAULT '',
  schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed the 4 requested Pakistan locations strictly as PENDING VERIFICATION (not active branches)
INSERT INTO public.business_locations (slug, name, city, province, country, verification_status, is_active, description)
VALUES
  ('blue-area-islamabad', 'Blue Area, Islamabad', 'Islamabad', 'Islamabad Capital Territory', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('moscow-plaza-sixth-road-rawalpindi', 'Moscow Plaza, Sixth Road, Rawalpindi', 'Rawalpindi', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('techno-city-2-rawat', 'Techno City 2, Rawat', 'Rawat', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.'),
  ('rawat-technology-hub', 'Rawat Technology Hub, Rawat', 'Rawat', 'Punjab', 'Pakistan', 'pending_verification', false, 'Location record pending address and operational verification before public branch listing.')
ON CONFLICT (slug) DO NOTHING;

-- 3. Enhanced SEO Metadata (extends page_seo without breaking existing CrudTable)
CREATE TABLE IF NOT EXISTS public.seo_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text UNIQUE NOT NULL,
  page_type text NOT NULL DEFAULT 'webpage',
  parent_path text DEFAULT '/',
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  meta_robots text NOT NULL DEFAULT 'index, follow',
  canonical_url text DEFAULT '',
  primary_keyword text DEFAULT '',
  secondary_keywords text[] NOT NULL DEFAULT '{}',
  semantic_keywords text[] NOT NULL DEFAULT '{}',
  search_intent text DEFAULT 'commercial',
  short_tail_keywords text[] NOT NULL DEFAULT '{}',
  long_tail_keywords text[] NOT NULL DEFAULT '{}',
  og_title text DEFAULT '',
  og_description text DEFAULT '',
  og_image text DEFAULT '',
  og_image_width integer,
  og_image_height integer,
  twitter_card text NOT NULL DEFAULT 'summary_large_image',
  custom_schema_json jsonb,
  breadcrumbs_json jsonb,
  noindex boolean NOT NULL DEFAULT false,
  nofollow boolean NOT NULL DEFAULT false,
  author_name text DEFAULT '',
  content_language text NOT NULL DEFAULT 'en',
  last_content_update timestamptz DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Rank History (only stores real provider measurements — never fabricated positions)
CREATE TABLE IF NOT EXISTS public.rank_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id uuid REFERENCES public.seo_keywords(id) ON DELETE CASCADE,
  keyword text NOT NULL,
  search_engine text NOT NULL DEFAULT 'google',
  country text NOT NULL DEFAULT 'PK',
  city text DEFAULT '',
  device text NOT NULL DEFAULT 'mobile' CHECK (device IN ('mobile', 'desktop')),
  position numeric(6,2),
  previous_position numeric(6,2),
  ranking_url text DEFAULT '',
  data_provider text NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Search Console & Bing Webmaster Data (populated solely by real API syncs)
CREATE TABLE IF NOT EXISTS public.search_console_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_url text NOT NULL,
  date_start date NOT NULL,
  date_end date NOT NULL,
  page_url text DEFAULT '',
  query text DEFAULT '',
  clicks integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  ctr numeric(7,4) NOT NULL DEFAULT 0,
  avg_position numeric(6,2),
  device text DEFAULT '',
  country text DEFAULT '',
  synced_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bing_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_url text NOT NULL,
  date_start date NOT NULL,
  date_end date NOT NULL,
  page_url text DEFAULT '',
  query text DEFAULT '',
  clicks integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  avg_position numeric(6,2),
  crawl_status text DEFAULT '',
  synced_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Automated SEO Audits, Issues & Recommendations
CREATE TABLE IF NOT EXISTS public.seo_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type text NOT NULL DEFAULT 'manual',
  health_score integer NOT NULL CHECK (health_score BETWEEN 0 AND 100),
  total_urls integer NOT NULL DEFAULT 0,
  critical_count integer NOT NULL DEFAULT 0,
  high_count integer NOT NULL DEFAULT 0,
  medium_count integer NOT NULL DEFAULT 0,
  low_count integer NOT NULL DEFAULT 0,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id uuid REFERENCES public.seo_audits(id) ON DELETE CASCADE,
  issue_code text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  affected_url text NOT NULL,
  title text NOT NULL,
  explanation text NOT NULL,
  recommended_fix text NOT NULL,
  suggested_implementation text DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'ignored')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.seo_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rec_key text UNIQUE NOT NULL,
  priority text NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  category text NOT NULL,
  affected_url text NOT NULL,
  what_is_wrong text NOT NULL,
  why_it_matters text NOT NULL,
  recommended_action text NOT NULL,
  suggested_implementation text DEFAULT '',
  expected_benefit text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'dismissed')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Competitors, Backlinks, Redirects, Sitemap Records
CREATE TABLE IF NOT EXISTS public.competitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text UNIQUE NOT NULL,
  name text NOT NULL,
  market text DEFAULT 'Pakistan',
  notes text DEFAULT '',
  data_provider text DEFAULT '',
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.backlinks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url text NOT NULL,
  target_url text NOT NULL,
  referring_domain text NOT NULL,
  anchor_text text DEFAULT '',
  rel_type text DEFAULT 'dofollow',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lost', 'pending')),
  data_provider text DEFAULT '',
  first_seen_at timestamptz DEFAULT now(),
  last_checked_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path text UNIQUE NOT NULL,
  destination_url text NOT NULL,
  status_code integer NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302, 410)),
  reason text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  hit_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sitemap_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  page_type text NOT NULL,
  changefreq text DEFAULT 'weekly',
  priority numeric(2,1) DEFAULT 0.7,
  include_in_sitemap boolean NOT NULL DEFAULT true,
  last_modified timestamptz DEFAULT now(),
  validation_status text NOT NULL DEFAULT 'valid'
);

-- 8. Integrations & Sync Logs (NEVER store secrets in public columns)
CREATE TABLE IF NOT EXISTS public.integrations (
  id text PRIMARY KEY,
  name text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'error', 'pending_setup')),
  property_url text DEFAULT '',
  last_synced_at timestamptz,
  last_error text DEFAULT '',
  config_public jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.integrations (id, name, provider, status, config_public)
VALUES
  ('google-search-console', 'Google Search Console', 'google', 'disconnected', '{"requiresEnv":["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET","GOOGLE_REDIRECT_URI"]}'),
  ('bing-webmaster', 'Bing Webmaster Tools & IndexNow', 'bing', 'disconnected', '{"requiresEnv":["BING_WEBMASTER_API_KEY","INDEXNOW_KEY"]}'),
  ('serp-rank-tracker', 'SERP Rank Tracking Provider', 'serp_provider', 'disconnected', '{"requiresEnv":["SERP_PROVIDER_API_KEY"]}'),
  ('backlink-provider', 'Backlink & Authority Provider', 'backlink_provider', 'disconnected', '{"requiresEnv":["BACKLINK_PROVIDER_API_KEY"]}'),
  ('ai-visibility-provider', 'AI Citation / GEO Monitor', 'ai_visibility', 'disconnected', '{"requiresEnv":["AI_VISIBILITY_API_KEY"]}')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id text REFERENCES public.integrations(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  records_synced integer NOT NULL DEFAULT 0,
  message text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Admin Audit Logs (track sensitive SEO/Brand/Location changes)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text DEFAULT '',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed default brand row (unprovided contact fields remain empty intentionally)
INSERT INTO public.brand_settings (id, brand_name, business_experience)
VALUES ('default', 'AYMO', '3 years')
ON CONFLICT (id) DO NOTHING;

-- Grants & Row Level Security (admin-only writes, safe public reads only for public entities)
GRANT SELECT ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rank_history, public.search_console_data, public.bing_data, public.seo_audits, public.seo_issues, public.seo_recommendations, public.competitors, public.backlinks, public.integrations, public.integration_sync_logs, public.audit_logs TO authenticated;
GRANT ALL ON public.brand_settings, public.business_locations, public.seo_metadata, public.rank_history, public.search_console_data, public.bing_data, public.seo_audits, public.seo_issues, public.seo_recommendations, public.competitors, public.backlinks, public.redirects, public.sitemap_records, public.integrations, public.integration_sync_logs, public.audit_logs TO service_role;

ALTER TABLE public.brand_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rank_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_console_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bing_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backlinks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sitemap_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read strictly for safe non-sensitive public records
DROP POLICY IF EXISTS "Public read brand_settings" ON public.brand_settings;
CREATE POLICY "Public read brand_settings" ON public.brand_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read verified locations" ON public.business_locations;
CREATE POLICY "Public read verified locations" ON public.business_locations FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND is_active = true);

DROP POLICY IF EXISTS "Public read seo_metadata" ON public.seo_metadata;
CREATE POLICY "Public read seo_metadata" ON public.seo_metadata FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read active redirects" ON public.redirects;
CREATE POLICY "Public read active redirects" ON public.redirects FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Public read sitemap_records" ON public.sitemap_records;
CREATE POLICY "Public read sitemap_records" ON public.sitemap_records FOR SELECT TO anon, authenticated USING (include_in_sitemap = true);

-- Admin full access on every SEO table
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brand_settings', 'business_locations', 'seo_metadata', 'rank_history',
    'search_console_data', 'bing_data', 'seo_audits', 'seo_issues',
    'seo_recommendations', 'competitors', 'backlinks', 'redirects',
    'sitemap_records', 'integrations', 'integration_sync_logs', 'audit_logs'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %I" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admins manage %I" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- #############################################################################
-- PART 4: AYMO MASTER MODULES (site_settings, 2FA, backups, API vault, pixels, staff RPC)
-- #############################################################################
-- =============================================================================
-- AYMO DIGITAL — MASTER ALL-IN-ONE SUPABASE SETUP (/supabase/aymo.sql)
-- =============================================================================
-- Run THIS ONE FILE in Supabase Dashboard -> SQL Editor -> New query.
-- 100% safe & idempotent (safe to re-run anytime, deletes ZERO data).
--
-- Includes EVERYTHING in one place:
--   1. Core helper safety check (app_role & has_role)
--   2. Live Site Settings (public.site_settings + realtime + grants)
--   3. Admin Dual-2FA, Trusted Devices & 3-Day Re-Auth (4 tables + strict RLS + grants)
--   4. Automated Nightly Google Drive Backup Module (2 tables + strict RLS + grants)
--   5. Encrypted API Vault, Auto Email/WhatsApp Logs, Client Contracts & Scope Requests
--   6. Tracking Pixels RLS & public-read fix (all 17 platforms + custom head/body)
--   7. Staff Assigned Projects & Clients RLS + my_assigned_projects() RPC fix
--   8. Enterprise SEO, AEO & GEO Tables (16 tables + RLS + grants)
--   9. Instant PostgREST schema cache reload (NOTIFY pgrst, 'reload schema')
--  10. Complete one-row diagnostic verification SELECT
-- =============================================================================

-- =============================================================================
-- 1. CORE ENUM / HELPER SAFETY (only creates if missing on a brand-new project)
-- =============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'app_role'
  ) THEN
    CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated, service_role;

-- =============================================================================
-- 2. LIVE SITE & HOME SETTINGS (public.site_settings)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id text PRIMARY KEY,
  brand_name text NOT NULL DEFAULT 'AYMO',
  brand_highlight text NOT NULL DEFAULT 'DIGITAL',
  logo_url text NOT NULL DEFAULT '/aymo-logo.png',
  announcement_enabled boolean NOT NULL DEFAULT true,
  announcement_text text NOT NULL DEFAULT 'WE HELP BUSINESSES GROW: Practical digital solutions to attract customers, increase sales & automate operations',
  nav_cta_label text NOT NULL DEFAULT 'Let''s Talk',
  nav_cta_url text NOT NULL DEFAULT '/contact',
  whatsapp_number text NOT NULL DEFAULT '923173712950',
  whatsapp_message text NOT NULL DEFAULT 'Hi Aymo Digital, I would like to discuss my business growth.',
  phone_primary text NOT NULL DEFAULT '+92 317 3712950',
  phone_secondary text NOT NULL DEFAULT '+44 7717 229638',
  email text NOT NULL DEFAULT 'info@aymo.digital',
  locations text NOT NULL DEFAULT 'London, UK • Islamabad / Karachi, Pakistan',
  hero_eyebrow text NOT NULL DEFAULT 'Growth, backed by insight',
  hero_headline text NOT NULL DEFAULT 'Grow your business with',
  hero_brand_highlight text NOT NULL DEFAULT 'Aymo Digital',
  hero_typewriter_words text[] NOT NULL DEFAULT ARRAY['advanced marketing', 'smarter strategy', 'creative growth'],
  hero_description text NOT NULL DEFAULT 'Clear strategy, memorable creative and advanced marketing that turns attention into sustainable growth.',
  hero_primary_cta_label text NOT NULL DEFAULT 'Explore services',
  hero_primary_cta_url text NOT NULL DEFAULT '/services',
  hero_secondary_cta_label text NOT NULL DEFAULT 'View our work',
  hero_secondary_cta_url text NOT NULL DEFAULT '/work',
  footer_tagline text NOT NULL DEFAULT 'AYMO DIGITAL is a digital engineering and business growth partner. We help businesses attract more customers, generate qualified enquiries, increase sales, and operate more efficiently with practical digital solutions.',
  social_links jsonb NOT NULL DEFAULT '{"instagram":"","linkedin":"","facebook":"","youtube":"","twitter":"","tiktok":""}'::jsonb,
  custom_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage site settings" ON public.site_settings;
CREATE POLICY "Admins manage site settings" ON public.site_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.site_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- =============================================================================
-- 3. ADMIN DUAL-2FA, TRUSTED DEVICES & 3-DAY RE-AUTH
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.admin_security_config (
  user_id uuid PRIMARY KEY,
  email text NOT NULL DEFAULT '',
  totp_secret_enc text,
  pending_totp_secret_enc text,
  totp_enabled boolean NOT NULL DEFAULT false,
  last_totp_step bigint,
  enrolled_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_trusted_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  device_hash text NOT NULL,
  ip_hash text NOT NULL,
  ip_preview text NOT NULL DEFAULT '',
  device_label text NOT NULL DEFAULT 'Unknown device',
  user_agent_short text NOT NULL DEFAULT '',
  verified_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_trusted_device_ip
  ON public.admin_trusted_devices (user_id, device_hash, ip_hash);

CREATE INDEX IF NOT EXISTS idx_admin_trusted_devices_user
  ON public.admin_trusted_devices (user_id, expires_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_otp_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  purpose text NOT NULL,
  code_hash text NOT NULL,
  ip_hash text NOT NULL DEFAULT '',
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_otp_user_created
  ON public.admin_otp_challenges (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_security_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  status text NOT NULL,
  ip_preview text NOT NULL DEFAULT '',
  device_label text NOT NULL DEFAULT '',
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_security_logs_created
  ON public.admin_security_logs (created_at DESC);

GRANT ALL ON public.admin_security_config, public.admin_trusted_devices, public.admin_otp_challenges, public.admin_security_logs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_security_config, public.admin_trusted_devices TO authenticated;
GRANT SELECT ON public.admin_security_logs TO authenticated;

ALTER TABLE public.admin_security_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_trusted_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_otp_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_security_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_security_config_admin_only" ON public.admin_security_config;
CREATE POLICY "admin_security_config_admin_only"
  ON public.admin_security_config FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

DROP POLICY IF EXISTS "admin_trusted_devices_admin_only" ON public.admin_trusted_devices;
CREATE POLICY "admin_trusted_devices_admin_only"
  ON public.admin_trusted_devices FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

DROP POLICY IF EXISTS "admin_otp_challenges_no_client_access" ON public.admin_otp_challenges;
CREATE POLICY "admin_otp_challenges_no_client_access"
  ON public.admin_otp_challenges FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "admin_security_logs_admin_read" ON public.admin_security_logs;
CREATE POLICY "admin_security_logs_admin_read"
  ON public.admin_security_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND user_id = auth.uid());

-- =============================================================================
-- 4. AUTOMATED NIGHTLY GOOGLE DRIVE BACKUP MODULE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.backup_settings (
  id text PRIMARY KEY,
  target_email text NOT NULL DEFAULT '',
  drive_folder_name text NOT NULL DEFAULT 'AYMO Backups',
  drive_folder_id text,
  selected_tables text[] NOT NULL DEFAULT ARRAY[
    'clients', 'invoices', 'payments', 'proposals',
    'leads', 'bookings', 'quote_requests', 'contact_messages', 'newsletter_subscribers',
    'portal_clients', 'projects', 'client_tasks', 'client_messages', 'client_documents', 'staff_members',
    'services', 'portfolio', 'case_studies', 'blog_posts', 'faqs', 'testimonials', 'team_members', 'site_settings',
    'brand_settings', 'page_seo', 'seo_redirects', 'pricing_custom_quotes'
  ],
  schedule_hour_pkt integer NOT NULL DEFAULT 0 CHECK (schedule_hour_pkt BETWEEN 0 AND 23),
  retention_days integer NOT NULL DEFAULT 30 CHECK (retention_days BETWEEN 7 AND 365),
  encrypt_archives boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT false,
  google_connected boolean NOT NULL DEFAULT false,
  google_refresh_token_enc text,
  last_run_at timestamptz,
  last_status text,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.backup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by text NOT NULL CHECK (triggered_by IN ('cron', 'manual', 'download')),
  status text NOT NULL CHECK (status IN ('success', 'failed', 'skipped')),
  target_email text NOT NULL DEFAULT '',
  tables_included text[] NOT NULL DEFAULT '{}'::text[],
  row_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_rows integer NOT NULL DEFAULT 0,
  file_name text,
  file_size_bytes integer,
  drive_file_id text,
  drive_folder_url text,
  error_message text,
  duration_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_backup_logs_created_at
  ON public.backup_logs (created_at DESC);

GRANT ALL ON public.backup_settings, public.backup_logs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.backup_settings TO authenticated;
GRANT SELECT, INSERT ON public.backup_logs TO authenticated;

ALTER TABLE public.backup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "backup_settings_admin_all" ON public.backup_settings;
CREATE POLICY "backup_settings_admin_all"
  ON public.backup_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "backup_logs_admin_read" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_read"
  ON public.backup_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "backup_logs_admin_insert" ON public.backup_logs;
CREATE POLICY "backup_logs_admin_insert"
  ON public.backup_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.backup_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 5. ENCRYPTED API VAULT, AUTOMATION LOGS, CLIENT CONTRACTS & CHANGE REQUESTS
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.integration_credentials (
  key text PRIMARY KEY,
  category text NOT NULL DEFAULT 'messaging',
  label text NOT NULL,
  secret_enc text NOT NULL,
  masked_hint text NOT NULL DEFAULT '',
  is_secret boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.automation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid,
  event_type text NOT NULL,
  channel text NOT NULL,
  recipient text NOT NULL DEFAULT '',
  status text NOT NULL,
  subject text,
  error_message text,
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_automation_logs_created
  ON public.automation_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.client_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  contract_key text NOT NULL,
  title text NOT NULL,
  contract_type text NOT NULL DEFAULT 'Agreement',
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  signer_name text,
  signature_hash text,
  signed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_client_contracts_client_key
  ON public.client_contracts (client_id, contract_key);

CREATE TABLE IF NOT EXISTS public.client_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  project_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  urgency text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'submitted',
  estimated_cost numeric(12,2),
  admin_response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_change_requests_client
  ON public.client_change_requests (client_id, created_at DESC);

GRANT ALL ON public.integration_credentials, public.automation_logs, public.client_contracts, public.client_change_requests TO service_role;
GRANT SELECT ON public.automation_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_contracts, public.client_change_requests TO authenticated;

ALTER TABLE public.integration_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_change_requests ENABLE ROW LEVEL SECURITY;

-- Strict: NEVER expose encrypted API secrets to browser clients
DROP POLICY IF EXISTS "integration_credentials_no_client_access" ON public.integration_credentials;
CREATE POLICY "integration_credentials_no_client_access"
  ON public.integration_credentials FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "automation_logs_admin_read" ON public.automation_logs;
CREATE POLICY "automation_logs_admin_read"
  ON public.automation_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "client_contracts_admin_all" ON public.client_contracts;
CREATE POLICY "client_contracts_admin_all"
  ON public.client_contracts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "client_change_requests_admin_all" ON public.client_change_requests;
CREATE POLICY "client_change_requests_admin_all"
  ON public.client_change_requests FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Client-owner policies (guarded safely if portal_clients exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'portal_clients'
  ) THEN
    DROP POLICY IF EXISTS "client_contracts_owner_select" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_select"
      ON public.client_contracts FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_contracts_owner_sign" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_sign"
      ON public.client_contracts FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_contracts_owner_update" ON public.client_contracts;
    CREATE POLICY "client_contracts_owner_update"
      ON public.client_contracts FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_contracts.client_id AND pc.user_id = auth.uid()
      ));

    DROP POLICY IF EXISTS "client_change_requests_owner_rw" ON public.client_change_requests;
    CREATE POLICY "client_change_requests_owner_rw"
      ON public.client_change_requests FOR ALL TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_change_requests.client_id AND pc.user_id = auth.uid()
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.portal_clients pc
        WHERE pc.id = client_change_requests.client_id AND pc.user_id = auth.uid()
      ));
  END IF;
END $$;

-- =============================================================================
-- 6. TRACKING PIXELS RLS & GRANTS (all 17 platforms + custom head/body)
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'tracking_pixels'
  ) THEN
    GRANT SELECT ON public.tracking_pixels TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON public.tracking_pixels TO authenticated;
    GRANT ALL ON public.tracking_pixels TO service_role;

    ALTER TABLE public.tracking_pixels ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Public can read enabled pixels" ON public.tracking_pixels;
    CREATE POLICY "Public can read enabled pixels"
      ON public.tracking_pixels FOR SELECT TO anon, authenticated
      USING (enabled = true);

    DROP POLICY IF EXISTS "Admins manage pixels" ON public.tracking_pixels;
    CREATE POLICY "Admins manage pixels"
      ON public.tracking_pixels FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::public.app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- =============================================================================
-- 7. STAFF ASSIGNED PROJECTS & CLIENTS VISIBILITY FIX + RPC
-- =============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'projects'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'staff_members'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'project_assignments'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'staff_tasks'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'portal_clients'
  ) THEN
    CREATE OR REPLACE FUNCTION public.is_staff_on_project_or_task(_project uuid)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      SELECT auth.uid() IS NOT NULL AND (
        EXISTS (
          SELECT 1 FROM public.project_assignments pa
          JOIN public.staff_members s ON s.id = pa.staff_id
          WHERE pa.project_id = _project AND s.user_id = auth.uid() AND s.active
        )
        OR EXISTS (
          SELECT 1 FROM public.staff_tasks t
          JOIN public.staff_members s ON s.id = t.staff_id
          WHERE t.project_id = _project AND s.user_id = auth.uid() AND s.active
        )
      );
    $fn$;
    REVOKE ALL ON FUNCTION public.is_staff_on_project_or_task(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.is_staff_on_project_or_task(uuid) TO authenticated, service_role;

    CREATE OR REPLACE FUNCTION public.is_staff_assigned_to_client(_client_id uuid)
    RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      SELECT auth.uid() IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.client_id = _client_id
          AND public.is_staff_on_project_or_task(p.id)
      );
    $fn$;
    REVOKE ALL ON FUNCTION public.is_staff_assigned_to_client(uuid) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.is_staff_assigned_to_client(uuid) TO authenticated, service_role;

    DROP POLICY IF EXISTS "staff read assigned projects" ON public.projects;
    CREATE POLICY "staff read assigned projects" ON public.projects
      FOR SELECT TO authenticated
      USING (public.is_staff_on_project_or_task(projects.id));

    DROP POLICY IF EXISTS "staff read assigned clients" ON public.portal_clients;
    CREATE POLICY "staff read assigned clients" ON public.portal_clients
      FOR SELECT TO authenticated
      USING (public.is_staff_assigned_to_client(portal_clients.id));

    DROP POLICY IF EXISTS pa_read ON public.project_assignments;
    CREATE POLICY pa_read ON public.project_assignments
      FOR SELECT TO authenticated
      USING (
        public.my_staff_id() IS NOT NULL
        OR public.is_client_of_project(project_assignments.project_id)
      );

    DROP FUNCTION IF EXISTS public.my_assigned_projects();
    CREATE FUNCTION public.my_assigned_projects()
    RETURNS TABLE(
      assignment_id uuid,
      project_id uuid,
      title text,
      service text,
      status text,
      progress integer,
      start_date date,
      due_date date,
      summary text,
      role_on_project text,
      department_slug text,
      repo_url text,
      staging_url text,
      live_url text,
      client_id uuid,
      client_name text,
      client_company text,
      client_am_id text,
      client_avatar_url text,
      client_email text
    )
    LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
      WITH me AS (
        SELECT id FROM public.staff_members
        WHERE user_id = auth.uid() AND active
        LIMIT 1
      ),
      assigned AS (
        SELECT pa.id AS assignment_id, pa.project_id, pa.role_on_project, pa.department_slug
        FROM public.project_assignments pa
        JOIN me ON me.id = pa.staff_id
        UNION
        SELECT DISTINCT NULL::uuid, t.project_id, NULL::text, NULL::text
        FROM public.staff_tasks t
        JOIN me ON me.id = t.staff_id
        WHERE t.project_id IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.project_assignments pa2
            WHERE pa2.project_id = t.project_id AND pa2.staff_id = me.id
          )
      )
      SELECT
        a.assignment_id, p.id, p.title, p.service, p.status, p.progress,
        p.start_date, p.due_date, p.summary, a.role_on_project, a.department_slug,
        p.repo_url, p.staging_url, p.live_url,
        c.id, c.name, c.company, c.am_id, c.avatar_url, c.email
      FROM assigned a
      JOIN public.projects p ON p.id = a.project_id
      LEFT JOIN public.portal_clients c ON c.id = p.client_id
      ORDER BY p.created_at DESC;
    $fn$;

    REVOKE ALL ON FUNCTION public.my_assigned_projects() FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.my_assigned_projects() TO authenticated;
  END IF;
END $$;

-- =============================================================================
-- 8. ENTERPRISE SEO, AEO & GEO TABLES
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.brand_settings (
  id text PRIMARY KEY DEFAULT 'default',
  brand_name text NOT NULL DEFAULT 'AYMO',
  brand_logo text DEFAULT '/aymo-logo.png',
  brand_description text DEFAULT 'Digital engineering, marketing, and business automation partner helping businesses grow with measurable systems.',
  brand_tagline text DEFAULT 'Digital Engineering & Business Growth Company',
  brand_history text DEFAULT '',
  business_experience text NOT NULL DEFAULT '3 years',
  business_email text DEFAULT '',
  business_phone text DEFAULT '',
  whatsapp_number text DEFAULT '',
  website_url text NOT NULL DEFAULT 'https://aymo.digital',
  primary_address text DEFAULT '',
  social_profiles jsonb NOT NULL DEFAULT '{"linkedin":"","instagram":"","facebook":"","twitter":"","youtube":"","tiktok":""}'::jsonb,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  company_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  brand_colors jsonb NOT NULL DEFAULT '{"primary":"#7c3aed","espresso":"#1e1b4b","cocoa":"#6b21a8","copper":"#9333ea"}'::jsonb,
  default_seo_title text NOT NULL DEFAULT 'AYMO — Digital Engineering & Business Growth Company',
  default_seo_description text NOT NULL DEFAULT 'Attract more customers, generate qualified enquiries, and automate operations with practical digital engineering and marketing.',
  default_og_image text DEFAULT '/aymo-logo.png',
  organization_schema jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.brand_settings (id, brand_name, business_experience)
VALUES ('default', 'AYMO', '3 years')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.business_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  verified_address text DEFAULT '',
  city text NOT NULL,
  province text DEFAULT '',
  country text NOT NULL DEFAULT 'Pakistan',
  postal_code text DEFAULT '',
  latitude numeric(9,6),
  longitude numeric(9,6),
  phone text DEFAULT '',
  email text DEFAULT '',
  business_hours text DEFAULT '',
  google_maps_url text DEFAULT '',
  description text DEFAULT '',
  available_services text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  google_business_profile_url text DEFAULT '',
  verification_status text NOT NULL DEFAULT 'pending_verification'
    CHECK (verification_status IN ('pending_verification', 'verified', 'service_area_only', 'rejected')),
  is_active boolean NOT NULL DEFAULT false,
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  canonical_url text DEFAULT '',
  schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text UNIQUE NOT NULL,
  page_type text NOT NULL DEFAULT 'webpage',
  parent_path text DEFAULT '/',
  seo_title text DEFAULT '',
  meta_description text DEFAULT '',
  meta_robots text NOT NULL DEFAULT 'index, follow',
  canonical_url text DEFAULT '',
  primary_keyword text DEFAULT '',
  secondary_keywords text[] NOT NULL DEFAULT '{}',
  semantic_keywords text[] NOT NULL DEFAULT '{}',
  search_intent text DEFAULT 'commercial',
  short_tail_keywords text[] NOT NULL DEFAULT '{}',
  long_tail_keywords text[] NOT NULL DEFAULT '{}',
  og_title text DEFAULT '',
  og_description text DEFAULT '',
  og_image text DEFAULT '',
  og_image_width integer,
  og_image_height integer,
  twitter_card text NOT NULL DEFAULT 'summary_large_image',
  custom_schema_json jsonb,
  breadcrumbs_json jsonb,
  noindex boolean NOT NULL DEFAULT false,
  nofollow boolean NOT NULL DEFAULT false,
  author_name text DEFAULT '',
  content_language text NOT NULL DEFAULT 'en',
  last_content_update timestamptz DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type text NOT NULL DEFAULT 'manual',
  health_score integer NOT NULL CHECK (health_score BETWEEN 0 AND 100),
  total_urls integer NOT NULL DEFAULT 0,
  critical_count integer NOT NULL DEFAULT 0,
  high_count integer NOT NULL DEFAULT 0,
  medium_count integer NOT NULL DEFAULT 0,
  low_count integer NOT NULL DEFAULT 0,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id uuid REFERENCES public.seo_audits(id) ON DELETE CASCADE,
  issue_code text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  affected_url text NOT NULL,
  title text NOT NULL,
  explanation text NOT NULL,
  recommended_fix text NOT NULL,
  suggested_implementation text DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'ignored')),
  detected_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.seo_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rec_key text UNIQUE NOT NULL,
  priority text NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  category text NOT NULL,
  affected_url text NOT NULL,
  what_is_wrong text NOT NULL,
  why_it_matters text NOT NULL,
  recommended_action text NOT NULL,
  suggested_implementation text DEFAULT '',
  expected_benefit text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done', 'dismissed')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path text UNIQUE NOT NULL,
  destination_url text NOT NULL,
  status_code integer NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302, 410)),
  reason text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  hit_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sitemap_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  url text UNIQUE NOT NULL,
  page_type text NOT NULL,
  changefreq text DEFAULT 'weekly',
  priority numeric(2,1) DEFAULT 0.7,
  include_in_sitemap boolean NOT NULL DEFAULT true,
  last_modified timestamptz DEFAULT now(),
  validation_status text NOT NULL DEFAULT 'valid'
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text DEFAULT '',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text DEFAULT '',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.brand_settings, public.business_locations, public.seo_metadata, public.redirects, public.sitemap_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seo_audits, public.seo_issues, public.seo_recommendations, public.audit_logs TO authenticated;
GRANT ALL ON public.brand_settings, public.business_locations, public.seo_metadata, public.seo_audits, public.seo_issues, public.seo_recommendations, public.redirects, public.sitemap_records, public.audit_logs TO service_role;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'brand_settings', 'business_locations', 'seo_metadata',
    'seo_audits', 'seo_issues', 'seo_recommendations',
    'redirects', 'sitemap_records', 'audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Admins manage %I" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admins manage %I" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(), ''admin''::public.app_role)) WITH CHECK (public.has_role(auth.uid(), ''admin''::public.app_role))',
      tbl, tbl
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Public read brand_settings" ON public.brand_settings;
CREATE POLICY "Public read brand_settings" ON public.brand_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read verified locations" ON public.business_locations;
CREATE POLICY "Public read verified locations" ON public.business_locations FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' AND is_active = true);

DROP POLICY IF EXISTS "Public read seo_metadata" ON public.seo_metadata;
CREATE POLICY "Public read seo_metadata" ON public.seo_metadata FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public read active redirects" ON public.redirects;
CREATE POLICY "Public read active redirects" ON public.redirects FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Public read sitemap_records" ON public.sitemap_records;
CREATE POLICY "Public read sitemap_records" ON public.sitemap_records FOR SELECT TO anon, authenticated USING (include_in_sitemap = true);

-- =============================================================================

-- #############################################################################
-- PART 5: ALL REPO SEED DATA (supabase/data.sql)
-- #############################################################################
-- =============================================================================
-- AYMO DIGITAL — COMPLETE SEED DATA (/supabase/data.sql)
-- Run this AFTER /supabase/full-setup.sql in Supabase SQL Editor.
-- Safe & idempotent: uses deterministic UUIDs + ON CONFLICT DO NOTHING,
-- so re-running this file will NOT create duplicate rows.
--
-- REVENUE SUMMARY (Last 3 Months — EXACT TOTAL: PKR 700,000 / 7 Lakh)
--   Flagship (3 projects = PKR 600,000):
--     1. Pizza King (Complete 5-in-1 Restaurant Panel) .... PKR 300,000
--     2. Veloura Apparel (Clothing Full E-Commerce) ....... PKR 200,000
--     3. Vesco Science (Korean Medical Brand) ............. PKR 100,000
--   Medium (3 projects = PKR 65,000):
--     4. Nexus Real Estate (Listing Portal & Lead Funnel) . PKR  25,000
--     5. Aura Aesthetics Clinic (Booking Site & Meta Ads) . PKR  22,000
--     6. TechPulse SaaS (Product Landing & Onboarding UI) . PKR  18,000
--   Small (4 projects = PKR 35,000):
--     7. BrewCraft Roasters (Brand Identity & Packaging) .. PKR  10,000
--     8. FitZone Studio (30-Day Social Creative Pack) ..... PKR   9,000
--     9. UrbanKicks Store (Speed & Technical SEO Fix) ..... PKR   8,000
--    10. Noor Jewels (Instagram Rebrand & Ad Creatives) ... PKR   8,000
--   -------------------------------------------------------------------
--   TOTAL PAID REVENUE (3 Months) ......................... PKR 700,000
-- =============================================================================

-- [merged] BEGIN;
-- =============================================================================
-- 1. PORTAL CLIENTS (10 Clients: 3 Flagship + 3 Medium + 4 Small)
--    Note: trg_client_am_id auto-generates am_id (AM-CLT-xxxxx) on insert.
-- =============================================================================
INSERT INTO public.portal_clients (
  id, name, email, company, phone, active, website, address, admin_notes, created_at
) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Kamran Siddiqui',  'kamran@pizzaking.pk',        'Pizza King',             '+92 300 4128901', true, 'https://pizzaking.pk',          'Gulberg III, Lahore, Pakistan',       'Flagship 5-in-1 restaurant panel client (PKR 300,000).',     now() - interval '88 days'),
  ('10000000-0000-4000-8000-000000000002', 'Hira Mahmood',     'hira@velouraapparel.com',    'Veloura Apparel',        '+92 321 5583412', true, 'https://velouraapparel.com',    'DHA Phase 5, Lahore, Pakistan',       'Flagship clothing full e-commerce store (PKR 200,000).',     now() - interval '79 days'),
  ('10000000-0000-4000-8000-000000000003', 'Dr. Min-Jun Park', 'minjun@vescoscience.kr',     'Vesco Science',          '+82 10 8821 4409', true, 'https://vescoscience.kr',       'Gangnam-gu, Seoul / Remote PK',       'Korean medical brand web platform & catalogue (PKR 100,000).', now() - interval '85 days'),
  ('10000000-0000-4000-8000-000000000004', 'Tariq Qureshi',    'tariq@nexusrealestate.pk',   'Nexus Real Estate',      '+92 333 7741290', true, 'https://nexusrealestate.pk',    'Blue Area, Islamabad, Pakistan',      'Medium project: property listing portal & lead funnel.',     now() - interval '62 days'),
  ('10000000-0000-4000-8000-000000000005', 'Dr. Ayesha Noor',  'ayesha@auraaesthetics.pk',   'Aura Aesthetics Clinic', '+92 301 9923011', true, 'https://auraaesthetics.pk',     'Clifton Block 4, Karachi, Pakistan',  'Medium project: clinic booking website & Meta ads setup.',   now() - interval '70 days'),
  ('10000000-0000-4000-8000-000000000006', 'Zainab Farooq',    'zainab@techpulsesaas.io',    'TechPulse SaaS',         '+92 345 6618204', true, 'https://techpulsesaas.io',      'Johar Town, Lahore, Pakistan',        'Medium project: SaaS product landing & onboarding UI.',      now() - interval '40 days'),
  ('10000000-0000-4000-8000-000000000007', 'Usman Ghani',      'usman@brewcraft.pk',         'BrewCraft Roasters',     '+92 322 8834120', true, 'https://brewcraft.pk',          'F-7 Markaz, Islamabad, Pakistan',     'Small project: brand identity & coffee packaging kit.',      now() - interval '89 days'),
  ('10000000-0000-4000-8000-000000000008', 'Saad Malik',       'saad@fitzonestudio.pk',      'FitZone Studio',         '+92 312 4401982', true, 'https://fitzonestudio.pk',      'Model Town, Lahore, Pakistan',        'Small project: 30-day social media creative pack.',          now() - interval '44 days'),
  ('10000000-0000-4000-8000-000000000009', 'Bilal Raza',       'bilal@urbankicks.pk',        'UrbanKicks Store',       '+92 304 5109234', true, 'https://urbankicks.pk',         'PECHS, Karachi, Pakistan',            'Small project: Core Web Vitals speed & technical SEO fix.',  now() - interval '66 days'),
  ('10000000-0000-4000-8000-000000000010', 'Sana Tariq',       'sana@noorjewels.pk',         'Noor Jewels',            '+92 315 7023981', true, 'https://noorjewels.pk',         'Bahria Town, Rawalpindi, Pakistan',   'Small project: Instagram rebrand & ad creatives.',           now() - interval '21 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 2. PROJECTS (10 Projects = PKR 700,000 Total Budget)
--    budget = PKR amount | budget_usd = approx USD equivalent (PKR / 278)
-- =============================================================================
INSERT INTO public.projects (
  id, client_id, title, service, status, progress, start_date, due_date,
  budget_usd, budget, summary, description, current_phase, health, created_at
) VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Pizza King — Complete Restaurant Panel (5-in-1)',
    'Web Development',
    'completed', 100,
    (CURRENT_DATE - 68), (CURRENT_DATE - 18),
    1079.14, 300000.00,
    '5-in-1 restaurant ecosystem: Online Ordering, POS, Kitchen Display (KDS), Rider App & Admin Analytics.',
    'Full custom restaurant operations platform uniting branch POS billing, real-time kitchen display screen (KDS), customer ordering storefront, rider dispatch tracking, and live profit/sales analytics across multiple branches.',
    'Handover & Live Support', 'on_track',
    now() - interval '68 days'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000002',
    'Veloura Apparel — Clothing Full E-Commerce',
    'E-Commerce Development',
    'completed', 100,
    (CURRENT_DATE - 76), (CURRENT_DATE - 46),
    719.42, 200000.00,
    'End-to-end fashion e-commerce store with size guides, wishlist, COD/online checkout & order admin panel.',
    'High-converting clothing storefront featuring collection lookbooks, dynamic size & color variants, automated order confirmation, courier tracking, inventory sync, and conversion-focused checkout.',
    'Launched & Scaling', 'on_track',
    now() - interval '76 days'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000003',
    'Vesco Science — Korean Medical Brand Platform',
    'Web Development',
    'completed', 100,
    (CURRENT_DATE - 85), (CURRENT_DATE - 72),
    359.71, 100000.00,
    'Clinical Korean medical brand website with product catalogue, compliance docs & distributor inquiry portal.',
    'Clean, high-trust digital flagship for a Korean medical science brand featuring multilingual-ready structure, detailed formulation catalogues, certification showcase, and B2B distributor inquiries.',
    'Completed & Delivered', 'on_track',
    now() - interval '85 days'
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000004',
    'Nexus Real Estate — Lead Funnel & Listing Portal',
    'Web Development',
    'completed', 100,
    (CURRENT_DATE - 58), (CURRENT_DATE - 35),
    89.93, 25000.00,
    'Property showcase portal with instant WhatsApp lead routing and inquiry tracking.',
    'Responsive real estate landing & listing directory tailored for high-intent buyers in Islamabad, integrated with WhatsApp booking CTAs and lead capture forms.',
    'Completed', 'on_track',
    now() - interval '58 days'
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000005',
    'Aura Aesthetics Clinic — Booking Site & Meta Ads',
    'Performance Marketing',
    'completed', 100,
    (CURRENT_DATE - 69), (CURRENT_DATE - 58),
    79.14, 22000.00,
    'Appointment booking landing page paired with Meta lead generation campaign setup.',
    'Modern clinic service showcase, online consultation scheduler, Meta Pixel/CAPI setup, and launch ad creatives targeting aesthetic treatments.',
    'Completed', 'on_track',
    now() - interval '69 days'
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000006',
    'TechPulse SaaS — Product Landing & Onboarding UI',
    'UI/UX Design',
    'completed', 100,
    (CURRENT_DATE - 32), (CURRENT_DATE - 12),
    64.75, 18000.00,
    'SaaS conversion landing page, pricing matrix & interactive onboarding screens.',
    'Designed modular Figma system and coded responsive marketing + onboarding screens built to lift trial sign-ups for a B2B SaaS startup.',
    'Completed', 'on_track',
    now() - interval '32 days'
  ),
  (
    '20000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000000000007',
    'BrewCraft Roasters — Brand Identity & Packaging Kit',
    'Branding & Design',
    'completed', 100,
    (CURRENT_DATE - 88), (CURRENT_DATE - 82),
    35.97, 10000.00,
    'Logo mark, color palette, typography guide & coffee bag print-ready packaging.',
    'Craft coffee identity suite delivered with vector logo variations, label mockups, and social launch templates.',
    'Completed', 'on_track',
    now() - interval '88 days'
  ),
  (
    '20000000-0000-4000-8000-000000000008',
    '10000000-0000-4000-8000-000000000008',
    'FitZone Studio — 30-Day Social Media Creative Pack',
    'Social Media & Content',
    'completed', 100,
    (CURRENT_DATE - 40), (CURRENT_DATE - 28),
    32.37, 9000.00,
    '30 branded Instagram/Facebook posts, story templates & gym promo banners.',
    'High-energy visual calendar designed to drive monthly membership sign-ups and personal training inquiries.',
    'Completed', 'on_track',
    now() - interval '40 days'
  ),
  (
    '20000000-0000-4000-8000-000000000009',
    '10000000-0000-4000-8000-000000000009',
    'UrbanKicks Store — Speed & Technical SEO Audit Fix',
    'SEO & Analytics',
    'completed', 100,
    (CURRENT_DATE - 61), (CURRENT_DATE - 52),
    28.78, 8000.00,
    'Image compression, WebP migration, meta tags, schema markup & Core Web Vitals fix.',
    'Reduced mobile LCP under 2.4s, resolved crawl errors, and structured product schema for organic search rankings.',
    'Completed', 'on_track',
    now() - interval '61 days'
  ),
  (
    '20000000-0000-4000-8000-000000000010',
    '10000000-0000-4000-8000-000000000010',
    'Noor Jewels — Instagram Rebrand & Ad Creatives',
    'Branding & Design',
    'completed', 100,
    (CURRENT_DATE - 19), (CURRENT_DATE - 6),
    28.78, 8000.00,
    'Refined highlight covers, product carousel system & Eid/wedding campaign ad creatives.',
    'Luxury-focused social storefront refresh designed for jewelry buyers across Pakistan.',
    'Completed', 'on_track',
    now() - interval '19 days'
  )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 3. PROJECT MILESTONES (Key phases for Flagship & Medium projects)
-- =============================================================================
INSERT INTO public.project_milestones (
  id, project_id, title, description, status, start_date, due_date, sort_order, progress, completed_at
) VALUES
  -- Pizza King (5-in-1)
  ('21000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Architecture & Menu Schema',    'Database design for branches, combos, toppings & pricing.', 'completed', CURRENT_DATE - 68, CURRENT_DATE - 58, 1, 100, now() - interval '58 days'),
  ('21000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'POS & Kitchen KDS Module',      'Live order routing from cashier POS to kitchen display.',  'completed', CURRENT_DATE - 57, CURRENT_DATE - 42, 2, 100, now() - interval '42 days'),
  ('21000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'Online Ordering & Rider Panel', 'Customer storefront, live order status & rider dispatch.', 'completed', CURRENT_DATE - 41, CURRENT_DATE - 26, 3, 100, now() - interval '26 days'),
  ('21000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'Admin Analytics & Staff Train', 'Revenue dashboard, role permissions & staff onboarding.',  'completed', CURRENT_DATE - 25, CURRENT_DATE - 18, 4, 100, now() - interval '18 days'),
  -- Veloura Apparel
  ('21000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002', 'Brand UI & Lookbook Wireframe', 'Editorial clothing UX, collection grid & size guide.',     'completed', CURRENT_DATE - 76, CURRENT_DATE - 67, 1, 100, now() - interval '67 days'),
  ('21000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000002', 'Storefront & Variant Engine',   'Cart, wishlist, stock sync & dynamic SKU selectors.',      'completed', CURRENT_DATE - 66, CURRENT_DATE - 55, 2, 100, now() - interval '55 days'),
  ('21000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000002', 'Checkout, COD & Courier Hook',  'Automated order alerts, tracking & speed QA.',             'completed', CURRENT_DATE - 54, CURRENT_DATE - 46, 3, 100, now() - interval '46 days'),
  -- Vesco Science
  ('21000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000003', 'Clinical Brand Direction',      'Typography, compliance layouts & Korean visual polish.',   'completed', CURRENT_DATE - 85, CURRENT_DATE - 80, 1, 100, now() - interval '80 days'),
  ('21000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000003', 'Medical Product Catalogue',     'Detailed spec pages, certificates & B2B inquiry flow.',    'completed', CURRENT_DATE - 79, CURRENT_DATE - 72, 2, 100, now() - interval '72 days'),
  -- Medium Projects
  ('21000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000004', 'Listings UI & Search Filters',  'Area, price & property type filters.',                     'completed', CURRENT_DATE - 58, CURRENT_DATE - 44, 1, 100, now() - interval '44 days'),
  ('21000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000004', 'WhatsApp & CRM Lead Capture',   'Direct lead routing to sales team.',                       'completed', CURRENT_DATE - 43, CURRENT_DATE - 35, 2, 100, now() - interval '35 days'),
  ('21000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000005', 'Booking Flow & Pixel Setup',    'Online consultation scheduler & Meta tracking.',           'completed', CURRENT_DATE - 69, CURRENT_DATE - 58, 1, 100, now() - interval '58 days'),
  ('21000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000006', 'SaaS Landing & Onboarding UI',  'Hero, pricing cards & 4-step signup walkthrough.',         'completed', CURRENT_DATE - 32, CURRENT_DATE - 12, 1, 100, now() - interval '12 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 4. INVOICES (10 Paid PKR Invoices over Last 3 Months = EXACT PKR 700,000)
--    Month 1 (61-90d ago): Vesco 100k + BrewCraft 10k = 110,000
--    Month 2 (31-60d ago): Veloura 200k + Nexus 25k + Aura 22k + UrbanKicks 8k = 255,000
--    Month 3 (0-30d ago):  Pizza King 300k + TechPulse 18k + FitZone 9k + Noor 8k = 335,000
--    Grand Total = 700,000 PKR
-- =============================================================================
INSERT INTO public.invoices (
  id, client_id, number, client_name, client_email, currency, items,
  subtotal, tax, total, amount_paid, status, payment_method, due_date, paid_at, notes, created_at
) VALUES
  (
    '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
    'AYMO-INV-2026-101', 'Pizza King — Kamran Siddiqui', 'kamran@pizzaking.pk', 'PKR',
    '[{"name":"5-in-1 Restaurant Panel (POS, KDS, Online Ordering, Rider App, Admin Analytics)","hours":1,"price":260000},{"name":"Branch Setup, Menu Import & Staff Training","hours":1,"price":40000}]'::jsonb,
    300000, 0, 300000, 300000, 'paid', 'bank_transfer', (CURRENT_DATE - 18), now() - interval '18 days',
    'Full settlement received via bank transfer. 5-in-1 platform live.', now() - interval '35 days'
  ),
  (
    '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
    'AYMO-INV-2026-102', 'Veloura Apparel — Hira Mahmood', 'hira@velouraapparel.com', 'PKR',
    '[{"name":"Full Clothing E-Commerce Storefront & Admin Panel","hours":1,"price":170000},{"name":"Checkout, COD Workflow & Speed Optimization","hours":1,"price":30000}]'::jsonb,
    200000, 0, 200000, 200000, 'paid', 'bank_transfer', (CURRENT_DATE - 46), now() - interval '46 days',
    'Paid in full. Store launched successfully.', now() - interval '60 days'
  ),
  (
    '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003',
    'AYMO-INV-2026-103', 'Vesco Science — Dr. Min-Jun Park', 'minjun@vescoscience.kr', 'PKR',
    '[{"name":"Korean Medical Brand Website & Clinical Catalogue","hours":1,"price":85000},{"name":"Distributor Inquiry Portal & Technical SEO","hours":1,"price":15000}]'::jsonb,
    100000, 0, 100000, 100000, 'paid', 'wire_transfer', (CURRENT_DATE - 72), now() - interval '72 days',
    'Cleared via international wire transfer (PKR equivalent settled).', now() - interval '82 days'
  ),
  (
    '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004',
    'AYMO-INV-2026-104', 'Nexus Real Estate — Tariq Qureshi', 'tariq@nexusrealestate.pk', 'PKR',
    '[{"name":"Property Listing Portal & Search Filters","hours":1,"price":20000},{"name":"WhatsApp Lead Funnel Integration","hours":1,"price":5000}]'::jsonb,
    25000, 0, 25000, 25000, 'paid', 'bank_transfer', (CURRENT_DATE - 35), now() - interval '35 days',
    'Medium project settled via Raast transfer.', now() - interval '48 days'
  ),
  (
    '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005',
    'AYMO-INV-2026-105', 'Aura Aesthetics Clinic — Dr. Ayesha Noor', 'ayesha@auraaesthetics.pk', 'PKR',
    '[{"name":"Clinic Appointment Booking Website","hours":1,"price":15000},{"name":"Meta Ads Pixel & Launch Creative Setup","hours":1,"price":7000}]'::jsonb,
    22000, 0, 22000, 22000, 'paid', 'bank_transfer', (CURRENT_DATE - 58), now() - interval '58 days',
    'Paid in full before campaign launch.', now() - interval '64 days'
  ),
  (
    '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006',
    'AYMO-INV-2026-106', 'TechPulse SaaS — Zainab Farooq', 'zainab@techpulsesaas.io', 'PKR',
    '[{"name":"SaaS Product Landing Page & Pricing Matrix","hours":1,"price":12000},{"name":"Interactive Onboarding UI Screens","hours":1,"price":6000}]'::jsonb,
    18000, 0, 18000, 18000, 'paid', 'bank_transfer', (CURRENT_DATE - 12), now() - interval '12 days',
    'Paid via Meezan Bank transfer.', now() - interval '22 days'
  ),
  (
    '30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007',
    'AYMO-INV-2026-107', 'BrewCraft Roasters — Usman Ghani', 'usman@brewcraft.pk', 'PKR',
    '[{"name":"Brand Identity Logo Suite & Packaging Kit","hours":1,"price":10000}]'::jsonb,
    10000, 0, 10000, 10000, 'paid', 'jazzcash', (CURRENT_DATE - 82), now() - interval '82 days',
    'Small project settled via JazzCash.', now() - interval '86 days'
  ),
  (
    '30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000008',
    'AYMO-INV-2026-108', 'FitZone Studio — Saad Malik', 'saad@fitzonestudio.pk', 'PKR',
    '[{"name":"30-Day Social Media Creative Pack","hours":1,"price":9000}]'::jsonb,
    9000, 0, 9000, 9000, 'paid', 'easypaisa', (CURRENT_DATE - 28), now() - interval '28 days',
    'Paid in full via EasyPaisa.', now() - interval '33 days'
  ),
  (
    '30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000009',
    'AYMO-INV-2026-109', 'UrbanKicks Store — Bilal Raza', 'bilal@urbankicks.pk', 'PKR',
    '[{"name":"Store Speed Optimization & Technical SEO Audit Fix","hours":1,"price":8000}]'::jsonb,
    8000, 0, 8000, 8000, 'paid', 'bank_transfer', (CURRENT_DATE - 52), now() - interval '52 days',
    'Paid via Raast.', now() - interval '56 days'
  ),
  (
    '30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000010',
    'AYMO-INV-2026-110', 'Noor Jewels — Sana Tariq', 'sana@noorjewels.pk', 'PKR',
    '[{"name":"Instagram Rebrand & Campaign Ad Creatives","hours":1,"price":8000}]'::jsonb,
    8000, 0, 8000, 8000, 'paid', 'jazzcash', (CURRENT_DATE - 6), now() - interval '6 days',
    'Paid in full via JazzCash.', now() - interval '14 days'
  )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 5. PAYMENT TRANSACTIONS (Matching Ledger = EXACT PKR 700,000)
-- =============================================================================
INSERT INTO public.payment_transactions (
  id, invoice_id, client_id, gateway, gateway_tx_id, amount, currency,
  status, payment_method, notes, paid_at, created_at
) VALUES
  ('31000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'manual', 'TX-PK-300K-01', 300000.00, 'PKR', 'paid', 'bank_transfer', 'Pizza King 5-in-1 panel full payment',        now() - interval '18 days', now() - interval '18 days'),
  ('31000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'manual', 'TX-VA-200K-02', 200000.00, 'PKR', 'paid', 'bank_transfer', 'Veloura Apparel full e-commerce payment',     now() - interval '46 days', now() - interval '46 days'),
  ('31000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'manual', 'TX-VS-100K-03', 100000.00, 'PKR', 'paid', 'wire_transfer', 'Vesco Science Korean medical brand payment',  now() - interval '72 days', now() - interval '72 days'),
  ('31000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'manual', 'TX-NR-025K-04',  25000.00, 'PKR', 'paid', 'bank_transfer', 'Nexus Real Estate listing portal',            now() - interval '35 days', now() - interval '35 days'),
  ('31000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'manual', 'TX-AA-022K-05',  22000.00, 'PKR', 'paid', 'bank_transfer', 'Aura Aesthetics booking site & Meta ads',     now() - interval '58 days', now() - interval '58 days'),
  ('31000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'manual', 'TX-TP-018K-06',  18000.00, 'PKR', 'paid', 'bank_transfer', 'TechPulse SaaS landing & onboarding UI',      now() - interval '12 days', now() - interval '12 days'),
  ('31000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 'manual', 'TX-BC-010K-07',  10000.00, 'PKR', 'paid', 'jazzcash',      'BrewCraft Roasters brand & packaging kit',    now() - interval '82 days', now() - interval '82 days'),
  ('31000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000008', 'manual', 'TX-FZ-009K-08',   9000.00, 'PKR', 'paid', 'easypaisa',     'FitZone Studio 30-day creative pack',         now() - interval '28 days', now() - interval '28 days'),
  ('31000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000009', 'manual', 'TX-UK-008K-09',   8000.00, 'PKR', 'paid', 'bank_transfer', 'UrbanKicks speed & technical SEO audit',      now() - interval '52 days', now() - interval '52 days'),
  ('31000000-0000-4000-8000-000000000010', '30000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000010', 'manual', 'TX-NJ-008K-10',   8000.00, 'PKR', 'paid', 'jazzcash',      'Noor Jewels Instagram rebrand & creatives',   now() - interval '6 days',  now() - interval '6 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 6. BOOKINGS — Last 30 Days (14 Bookings → 9 positive = 64% Conversion!)
--    Statuses used by Admin UI: 'new', 'confirmed', 'completed', 'cancelled'
-- =============================================================================
INSERT INTO public.bookings (
  id, name, email, phone, company, service, preferred_date, preferred_time,
  meeting_type, notes, is_read, status, created_at
) VALUES
  ('40000000-0000-4000-8000-000000000001', 'Kamran Siddiqui',   'kamran@pizzaking.pk',       '+92 300 4128901',  'Pizza King',             'Restaurant 5-in-1 Panel',   CURRENT_DATE - 2,  '14:00', 'Google Meet', 'Phase 2 branch analytics walkthrough.',              true,  'completed', now() - interval '2 days'),
  ('40000000-0000-4000-8000-000000000002', 'Hira Mahmood',      'hira@velouraapparel.com',   '+92 321 5583412',  'Veloura Apparel',        'Performance Marketing',     CURRENT_DATE + 1,  '16:00', 'Zoom',        'Summer drop Meta ads scaling call.',                 true,  'confirmed', now() - interval '4 days'),
  ('40000000-0000-4000-8000-000000000003', 'Hamza Chaudhry',    'hamza@crustcraft.pk',       '+92 302 9182736',  'CrustCraft Bakery',      'E-Commerce Development',    CURRENT_DATE + 2,  '11:30', 'Google Meet', 'Interested in custom ordering like Pizza King.',     false, 'new',       now() - interval '1 day'),
  ('40000000-0000-4000-8000-000000000004', 'Dr. Min-Jun Park',  'minjun@vescoscience.kr',    '+82 10 8821 4409', 'Vesco Science',          'SEO & Analytics',           CURRENT_DATE - 5,  '10:00', 'Zoom',        'Monthly clinical search ranking review.',            true,  'completed', now() - interval '6 days'),
  ('40000000-0000-4000-8000-000000000005', 'Amina Sheikh',      'amina@lumiereskincare.pk',  '+92 331 5567120',  'Lumiere Skincare',       'E-Commerce Development',    CURRENT_DATE + 3,  '15:00', 'Google Meet', 'Needs Shopify-style custom storefront in PKR.',      false, 'new',       now() - interval '3 days'),
  ('40000000-0000-4000-8000-000000000006', 'Zainab Farooq',     'zainab@techpulsesaas.io',   '+92 345 6618204',  'TechPulse SaaS',         'UI/UX Design',              CURRENT_DATE - 9,  '13:00', 'Google Meet', 'Onboarding flow design sign-off.',                   true,  'completed', now() - interval '10 days'),
  ('40000000-0000-4000-8000-000000000007', 'Omar Al-Mansoor',   'omar@gulfdrives.ae',        '+971 50 482 1190', 'Gulf Drives Rental',     'Web Development',           CURRENT_DATE + 4,  '17:00', 'Zoom',        'Luxury car booking website with WhatsApp flow.',     true,  'confirmed', now() - interval '7 days'),
  ('40000000-0000-4000-8000-000000000008', 'Farhan Akram',      'farhan@spicehub.pk',        '+92 300 7781234',  'SpiceHub Grill',         'Restaurant 5-in-1 Panel',   CURRENT_DATE + 5,  '12:00', 'Phone Call',  'Wants POS + KDS demo for 3 branches.',               true,  'confirmed', now() - interval '12 days'),
  ('40000000-0000-4000-8000-000000000009', 'Mehwish Iqbal',     'mehwish@velvetdecor.pk',    '+92 323 1149876',  'Velvet Home Decor',      'Branding & Design',         CURRENT_DATE - 14, '16:30', 'Google Meet', 'Rescheduled — asked to follow up next quarter.',     true,  'cancelled', now() - interval '15 days'),
  ('40000000-0000-4000-8000-000000000010', 'Saad Malik',        'saad@fitzonestudio.pk',     '+92 312 4401982',  'FitZone Studio',         'Social Media & Content',    CURRENT_DATE - 18, '14:30', 'Phone Call',  'Monthly creative retainer kickoff.',                 true,  'completed', now() - interval '19 days'),
  ('40000000-0000-4000-8000-000000000011', 'Daniyal Butt',      'daniyal@novamotors.pk',     '+92 334 9081726',  'Nova Motors',            'Performance Marketing',     CURRENT_DATE + 2,  '18:00', 'Google Meet', 'Meta lead ads strategy for showroom.',               true,  'confirmed', now() - interval '21 days'),
  ('40000000-0000-4000-8000-000000000012', 'Rida Kazim',        'rida@medilifeclinic.pk',    '+92 308 3321908',  'MediLife Clinic',        'Web Development',           CURRENT_DATE + 6,  '11:00', 'Zoom',        'Patient portal & doctor appointment slots.',         false, 'new',       now() - interval '23 days'),
  ('40000000-0000-4000-8000-000000000013', 'Sana Tariq',        'sana@noorjewels.pk',        '+92 315 7023981',  'Noor Jewels',            'Branding & Design',         CURRENT_DATE - 20, '15:30', 'Google Meet', 'Rebrand moodboard & creative approval.',             true,  'confirmed', now() - interval '25 days'),
  ('40000000-0000-4000-8000-000000000014', 'Waqas Ahmed',       'waqas@quickprints.pk',      '+92 306 4412398',  'QuickPrints PK',         'SEO & Analytics',           CURRENT_DATE - 27, '10:30', 'Phone Call',  'Budget mismatch for full technical SEO package.',    true,  'cancelled', now() - interval '28 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 7. QUOTE REQUESTS — Last 30 Days (12 Requests)
--    Statuses used by Admin UI: 'new', 'contacted', 'won', 'lost'
-- =============================================================================
INSERT INTO public.quote_requests (
  id, name, email, phone, company, service, budget, timeline, message, is_read, status, created_at
) VALUES
  ('41000000-0000-4000-8000-000000000001', 'Kamran Siddiqui',   'kamran@pizzaking.pk',       '+92 300 4128901', 'Pizza King',             'Web Development',        'PKR 300,000',       '6-8 weeks',   'Need complete 5-in-1 restaurant panel with POS, KDS, ordering site, rider app & admin dashboard.', true,  'won',       now() - interval '27 days'),
  ('41000000-0000-4000-8000-000000000002', 'Hira Mahmood',      'hira@velouraapparel.com',   '+92 321 5583412', 'Veloura Apparel',        'E-Commerce Development', 'PKR 200,000',       '4-5 weeks',   'Full clothing brand e-commerce with size charts, collections & COD order management.',              true,  'won',       now() - interval '24 days'),
  ('41000000-0000-4000-8000-000000000003', 'Hamza Chaudhry',    'hamza@crustcraft.pk',       '+92 302 9182736', 'CrustCraft Bakery',      'Web Development',        'PKR 250,000',       '6 weeks',     'Looking for an online bakery ordering portal with branch pickup and delivery tracking.',             false, 'new',       now() - interval '1 day'),
  ('41000000-0000-4000-8000-000000000004', 'Amina Sheikh',      'amina@lumiereskincare.pk',  '+92 331 5567120', 'Lumiere Skincare',       'E-Commerce Development', 'PKR 150,000',       '4 weeks',     'Launching a Pakistani skincare line, need full store plus checkout & Meta Pixel.',                  false, 'new',       now() - interval '3 days'),
  ('41000000-0000-4000-8000-000000000005', 'Omar Al-Mansoor',   'omar@gulfdrives.ae',        '+971 50 482 1190', 'Gulf Drives Rental',    'Web Development',        'PKR 180,000',       '5 weeks',     'Car rental booking website with fleet filters and instant WhatsApp reservations.',                  true,  'contacted', now() - interval '6 days'),
  ('41000000-0000-4000-8000-000000000006', 'Farhan Akram',      'farhan@spicehub.pk',        '+92 300 7781234', 'SpiceHub Grill',         'Web Development',        'PKR 280,000',       '8 weeks',     'Saw your Pizza King 5-in-1 restaurant panel. Want a demo for our 3 grill branches.',                true,  'contacted', now() - interval '9 days'),
  ('41000000-0000-4000-8000-000000000007', 'Zainab Farooq',     'zainab@techpulsesaas.io',   '+92 345 6618204', 'TechPulse SaaS',         'UI/UX Design',           'PKR 18,000',        '2 weeks',     'Product landing page and interactive onboarding walkthrough in Figma + React.',                     true,  'won',       now() - interval '13 days'),
  ('41000000-0000-4000-8000-000000000008', 'Rida Kazim',        'rida@medilifeclinic.pk',    '+92 308 3321908', 'MediLife Clinic',        'Web Development',        'PKR 95,000',        '4 weeks',     'Medical clinic portal similar to Vesco Science with doctor booking slots.',                         false, 'new',       now() - interval '15 days'),
  ('41000000-0000-4000-8000-000000000009', 'Daniyal Butt',      'daniyal@novamotors.pk',     '+92 334 9081726', 'Nova Motors',            'Performance Marketing',  'PKR 45,000/mo',     'Ongoing',     'Need Meta & Google lead generation campaign for used car showroom.',                                true,  'contacted', now() - interval '18 days'),
  ('41000000-0000-4000-8000-000000000010', 'Sana Tariq',        'sana@noorjewels.pk',        '+92 315 7023981', 'Noor Jewels',            'Branding & Design',      'PKR 8,000',         '10 days',     'Instagram profile refresh, highlight icons and wedding season ad creatives.',                       true,  'won',       now() - interval '20 days'),
  ('41000000-0000-4000-8000-000000000011', 'Noman Haider',      'noman@peakgear.pk',         '+92 301 6674521', 'PeakGear Outdoor',       'SEO & Analytics',        'PKR 30,000',        '3 weeks',     'Technical SEO audit, schema markup & Core Web Vitals speed fix for WooCommerce.',                   false, 'new',       now() - interval '22 days'),
  ('41000000-0000-4000-8000-000000000012', 'Kashif Mehmood',    'kashif@budgetstore.pk',     '+92 309 1122334', 'Budget Store PK',        'E-Commerce Development', 'PKR 12,000',        '1 week',      'Asked for full multi-vendor marketplace under PKR 12k — out of scope.',                             true,  'lost',      now() - interval '29 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 8. CONTACT MESSAGES (8 Messages)
-- =============================================================================
INSERT INTO public.contact_messages (
  id, name, email, subject, message, is_read, created_at
) VALUES
  ('42000000-0000-4000-8000-000000000001', 'Adeel Khan',       'adeel@karachibites.pk',     '5-in-1 Restaurant Panel Demo',   'Assalam o Alaikum, we saw Pizza King''s 5-in-1 panel. Can we schedule a live demo for our fast-food chain this week?', false, now() - interval '1 day'),
  ('42000000-0000-4000-8000-000000000002', 'Maham Zubair',     'maham@zarafashion.pk',      'Clothing E-Commerce Inquiry',    'Hi team, we want a fast, premium clothing store like Veloura Apparel with full inventory and COD automation.',         false, now() - interval '3 days'),
  ('42000000-0000-4000-8000-000000000003', 'Ji-Hoon Kim',      'jihoon@bioheal.kr',         'Korean Brand Website Collaboration', 'We were referred by Vesco Science. Would love to discuss a corporate medical brand website and product catalogue.', true,  now() - interval '5 days'),
  ('42000000-0000-4000-8000-000000000004', 'Imran Latif',      'imran@capitalhomes.pk',     'Real Estate Lead Funnel',        'Looking to revamp our property website and connect Facebook lead forms directly with our WhatsApp sales team.',        true,  now() - interval '8 days'),
  ('42000000-0000-4000-8000-000000000005', 'Fiza Mansoor',     'fiza@glowderma.pk',         'Monthly Social Media Retainer',  'Do you offer monthly Instagram creative packs and Meta ads management for aesthetic clinics?',                         true,  now() - interval '12 days'),
  ('42000000-0000-4000-8000-000000000006', 'Salman Yousaf',    'salman@cloudledger.io',     'UI/UX Audit Request',            'We have a working SaaS dashboard and want cleaner typography, onboarding UX, and responsive mobile polish.',           true,  now() - interval '16 days'),
  ('42000000-0000-4000-8000-000000000007', 'Hina Rafiq',       'hina@petalsstudio.pk',      'Logo & Packaging Quote',         'Need a luxury logo suite, gift box design, and thank-you card templates for our gifting boutique.',                    true,  now() - interval '21 days'),
  ('42000000-0000-4000-8000-000000000008', 'Arsalan Javed',    'arsalan@sneakvault.pk',     'Website Speed Issue',            'Our online sneaker store takes 7 seconds to load on mobile. Can you run a speed and SEO fix like UrbanKicks?',         true,  now() - interval '26 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 9. NEWSLETTER SUBSCRIBERS (15 Subscribers)
-- =============================================================================
INSERT INTO public.newsletter_subscribers (email, source, created_at) VALUES
  ('kamran@pizzaking.pk',       'footer',      now() - interval '28 days'),
  ('hira@velouraapparel.com',   'footer',      now() - interval '26 days'),
  ('minjun@vescoscience.kr',    'blog',        now() - interval '25 days'),
  ('tariq@nexusrealestate.pk',  'footer',      now() - interval '23 days'),
  ('ayesha@auraaesthetics.pk',  'popup',       now() - interval '21 days'),
  ('zainab@techpulsesaas.io',   'blog',        now() - interval '19 days'),
  ('usman@brewcraft.pk',        'footer',      now() - interval '17 days'),
  ('saad@fitzonestudio.pk',     'footer',      now() - interval '15 days'),
  ('bilal@urbankicks.pk',       'blog',        now() - interval '13 days'),
  ('sana@noorjewels.pk',        'popup',       now() - interval '11 days'),
  ('hamza@crustcraft.pk',       'footer',      now() - interval '9 days'),
  ('amina@lumiereskincare.pk',  'blog',        now() - interval '7 days'),
  ('omar@gulfdrives.ae',        'footer',      now() - interval '5 days'),
  ('farhan@spicehub.pk',        'popup',       now() - interval '3 days'),
  ('rida@medilifeclinic.pk',    'footer',      now() - interval '1 day')
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- 10. CRM LEADS & LEAD NOTES (Optional CRM Pipeline Enrichment)
-- =============================================================================
INSERT INTO public.leads (
  id, name, email, phone, company, service, source, value_usd, stage, priority, notes, next_follow_up, created_at
) VALUES
  ('43000000-0000-4000-8000-000000000001', 'Kamran Siddiqui',  'kamran@pizzaking.pk',       '+92 300 4128901', 'Pizza King',             'Web Development',        'referral', 1079.14, 'won',       'high',   'PKR 300,000 paid in full. 5-in-1 restaurant panel live.',          NULL,              now() - interval '28 days'),
  ('43000000-0000-4000-8000-000000000002', 'Hira Mahmood',     'hira@velouraapparel.com',   '+92 321 5583412', 'Veloura Apparel',        'E-Commerce Development', 'website',   719.42, 'won',       'high',   'PKR 200,000 paid in full. Upsell discussion for Meta ads retainer.', CURRENT_DATE + 5,  now() - interval '25 days'),
  ('43000000-0000-4000-8000-000000000003', 'Dr. Min-Jun Park', 'minjun@vescoscience.kr',    '+82 10 8821 4409', 'Vesco Science',         'Web Development',        'website',   359.71, 'won',       'high',   'PKR 100,000 paid. Referred BioHeal Korea.',                        CURRENT_DATE + 10, now() - interval '29 days'),
  ('43000000-0000-4000-8000-000000000004', 'Farhan Akram',     'farhan@spicehub.pk',        '+92 300 7781234', 'SpiceHub Grill',         'Web Development',        'website',  1007.19, 'proposal',  'high',   'Hot lead for PKR 280k multi-branch 5-in-1 restaurant system.',     CURRENT_DATE + 2,  now() - interval '9 days'),
  ('43000000-0000-4000-8000-000000000005', 'Hamza Chaudhry',   'hamza@crustcraft.pk',       '+92 302 9182736', 'CrustCraft Bakery',      'Web Development',        'website',   899.28, 'qualified', 'high',   'Booked discovery call for PKR 250k bakery ordering suite.',        CURRENT_DATE + 2,  now() - interval '1 day'),
  ('43000000-0000-4000-8000-000000000006', 'Omar Al-Mansoor',  'omar@gulfdrives.ae',        '+971 50 482 1190', 'Gulf Drives Rental',    'Web Development',        'instagram', 647.48, 'contacted', 'medium', 'UAE rental portal inquiry — PKR 180k scope sent.',                 CURRENT_DATE + 4,  now() - interval '6 days'),
  ('43000000-0000-4000-8000-000000000007', 'Amina Sheikh',     'amina@lumiereskincare.pk',  '+92 331 5567120', 'Lumiere Skincare',       'E-Commerce Development', 'meta_ads',  539.57, 'new',       'medium', 'New skincare e-commerce lead (PKR 150k budget).',                  CURRENT_DATE + 3,  now() - interval '3 days'),
  ('43000000-0000-4000-8000-000000000008', 'Ji-Hoon Kim',      'jihoon@bioheal.kr',         '+82 10 5543 9012', 'BioHeal Korea',         'Web Development',        'referral',  503.60, 'new',       'high',   'Warm referral from Dr. Min-Jun Park (Vesco Science).',             CURRENT_DATE + 1,  now() - interval '5 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lead_notes (id, lead_id, body, kind, created_at) VALUES
  ('44000000-0000-4000-8000-000000000001', '43000000-0000-4000-8000-000000000001', 'Final handover done. All 5 modules (POS, KDS, Ordering, Rider, Admin) running live.', 'note', now() - interval '18 days'),
  ('44000000-0000-4000-8000-000000000002', '43000000-0000-4000-8000-000000000002', 'Client happy with store speed. Discussing monthly Meta Ads scaling package.',         'call', now() - interval '4 days'),
  ('44000000-0000-4000-8000-000000000004', '43000000-0000-4000-8000-000000000004', 'Shared Pizza King demo link and PKR 280,000 proposal PDF via WhatsApp.',              'email', now() - interval '7 days'),
  ('44000000-0000-4000-8000-000000000005', '43000000-0000-4000-8000-000000000005', 'Discovery call confirmed on Google Meet for bakery ordering portal.',                 'note', now() - interval '1 day'),
  ('44000000-0000-4000-8000-000000000006', '43000000-0000-4000-8000-000000000006', 'Follow up on fleet data format and WhatsApp Cloud API preference.',                   'call', now() - interval '5 days'),
  ('44000000-0000-4000-8000-000000000008', '43000000-0000-4000-8000-000000000008', 'Warm intro via Vesco Science — prepare medical showcase deck.',                       'note', now() - interval '4 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 11. SERVICES — skipped here (inserted cleanly in PART 6: sync-services.sql)
-- =============================================================================

-- =============================================================================
-- 12. PORTFOLIO (10 Published Projects — feeds Dashboard "Published projects")
--     Uses 100% verified real image files under /public/portfolio/
-- =============================================================================
INSERT INTO public.portfolio (
  id, title, category, description, image_url, link_url, featured, published, sort_order, created_at
) VALUES
  ('51000000-0000-4000-8000-000000000001', 'Pizza King — 5-in-1 Restaurant Panel',    'Web Platform',    'Complete 5-in-1 restaurant ecosystem: POS, Kitchen Display (KDS), Online Ordering, Rider App & Admin Analytics. Delivered at PKR 300,000.',     '/portfolio/web/1.webp',                 '/case-studies', true,  true, 1, now() - interval '18 days'),
  ('51000000-0000-4000-8000-000000000002', 'Veloura Apparel — Clothing E-Commerce',   'E-Commerce',      'Full clothing brand e-commerce storefront with editorial lookbooks, size variants, COD checkout & order admin panel. Delivered at PKR 200,000.', '/portfolio/web/2.webp',                 '/case-studies', true,  true, 2, now() - interval '46 days'),
  ('51000000-0000-4000-8000-000000000003', 'Vesco Science — Korean Medical Brand',    'Corporate Web',   'High-trust digital platform for a Korean medical brand with product catalogue, compliance docs & distributor portal. Delivered at PKR 100,000.', '/portfolio/web/3.webp',                 '/case-studies', true,  true, 3, now() - interval '72 days'),
  ('51000000-0000-4000-8000-000000000004', 'Nexus Real Estate — Lead Portal',         'Web Platform',    'Property listing portal with instant search filters and WhatsApp lead routing for Islamabad buyers. (PKR 25,000)',                               '/portfolio/web/4.webp',                 '/portfolio',    false, true, 4, now() - interval '35 days'),
  ('51000000-0000-4000-8000-000000000005', 'Aura Aesthetics — Booking & Meta Ads',    'Marketing',       'Clinic booking website paired with Meta Pixel/CAPI setup and lead generation creatives. (PKR 22,000)',                                          '/portfolio/marketing/1.webp',           '/portfolio',    false, true, 5, now() - interval '58 days'),
  ('51000000-0000-4000-8000-000000000006', 'TechPulse SaaS — Landing & Onboarding',   'UI/UX Design',    'B2B SaaS marketing landing page, pricing matrix and interactive onboarding UI screens. (PKR 18,000)',                                           '/portfolio/web/5.webp',                 '/portfolio',    false, true, 6, now() - interval '12 days'),
  ('51000000-0000-4000-8000-000000000007', 'BrewCraft Roasters — Brand & Packaging',  'Branding',        'Complete specialty coffee identity, vector logo suite and print-ready packaging labels. (PKR 10,000)',                                          '/portfolio/graphics/branding-1.webp',   '/portfolio',    false, true, 7, now() - interval '82 days'),
  ('51000000-0000-4000-8000-000000000008', 'FitZone Studio — 30-Day Creative Pack',   'Social Media',    '30 branded social media posts, stories and promo banners designed for gym sign-ups. (PKR 9,000)',                                               '/portfolio/graphics/creatives-1.webp',  '/portfolio',    false, true, 8, now() - interval '28 days'),
  ('51000000-0000-4000-8000-000000000009', 'UrbanKicks Store — Speed & SEO Fix',      'SEO & Speed',     'Technical SEO audit, WebP migration and Core Web Vitals optimization cutting LCP under 2.4s. (PKR 8,000)',                                      '/portfolio/marketing/2.webp',           '/portfolio',    false, true, 9, now() - interval '52 days'),
  ('51000000-0000-4000-8000-000000000010', 'Noor Jewels — Instagram Rebrand',         'Branding',        'Luxury Instagram rebrand, highlight covers and wedding campaign ad creatives. (PKR 8,000)',                                                     '/portfolio/graphics/branding-2.webp',   '/portfolio',    false, true, 10, now() - interval '6 days')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 13. CASE STUDIES (4 Detailed Case Studies)
-- =============================================================================
INSERT INTO public.case_studies (
  id, title, client, category, cover_url, summary, results, link_url, sort_order, published
) VALUES
  (
    '52000000-0000-4000-8000-000000000001',
    'Pizza King: Complete 5-in-1 Restaurant Operating System',
    'Pizza King',
    'Restaurant SaaS & POS',
    '/portfolio/web/1.webp',
    'Pizza King needed a single unified platform instead of juggling separate apps for billing, kitchen tickets, online orders, riders, and sales reports. We built a custom 5-in-1 panel delivered for PKR 300,000.',
    '5 modules unified in 1 dashboard · 42% faster kitchen ticket dispatch · Zero third-party commission on direct orders',
    '/portfolio', 1, true
  ),
  (
    '52000000-0000-4000-8000-000000000002',
    'Veloura Apparel: Scaling a Full Clothing E-Commerce Brand',
    'Veloura Apparel',
    'E-Commerce',
    '/portfolio/web/2.webp',
    'Built a fast, mobile-first fashion store with rich lookbooks, size guides, variant management, and COD-ready checkout — helping Veloura convert Instagram traffic into confirmed orders. Delivered for PKR 200,000.',
    '2.1s mobile page load · 3.4x smoother checkout completion · Automated order & stock tracking',
    '/portfolio', 2, true
  ),
  (
    '52000000-0000-4000-8000-000000000003',
    'Vesco Science: Korean Medical Brand Digital Flagship',
    'Vesco Science',
    'Medical & Corporate Web',
    '/portfolio/web/3.webp',
    'Designed a clinical, trust-centered website showcasing Korean medical formulations, lab certifications, and a streamlined B2B distributor inquiry funnel. Delivered for PKR 100,000.',
    '100% mobile-responsive clinical catalogue · Direct B2B distributor inquiries · International wire settlement completed',
    '/portfolio', 3, true
  ),
  (
    '52000000-0000-4000-8000-000000000004',
    'Nexus Real Estate: High-Intent Property Lead Funnel',
    'Nexus Real Estate',
    'Lead Generation & Web',
    '/portfolio/web/4.webp',
    'Transformed a static brochure site into a filterable property directory with instant WhatsApp routing for qualified buyers across Islamabad. Delivered for PKR 25,000.',
    '68% more direct WhatsApp inquiries · Instant area/budget filtering · Launched in under 3 weeks',
    '/portfolio', 4, true
  )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 14. TESTIMONIALS (6 Client Reviews)
-- =============================================================================
INSERT INTO public.testimonials (
  id, name, role_title, quote, stars, avatar_url, published, sort_order
) VALUES
  ('53000000-0000-4000-8000-000000000001', 'Kamran Siddiqui',  'Owner, Pizza King',                'Our entire restaurant runs on the 5-in-1 panel AYMO built — POS, kitchen screen, online orders, riders, and daily profit reports all in one place. Worth every rupee of the PKR 300,000 investment.', 5, NULL, true, 1),
  ('53000000-0000-4000-8000-000000000002', 'Hira Mahmood',     'Founder, Veloura Apparel',         'They nailed the premium look for our clothing brand and made checkout effortless for mobile shoppers. Our COD orders are organized and the store feels blazing fast.', 5, NULL, true, 2),
  ('53000000-0000-4000-8000-000000000003', 'Dr. Min-Jun Park', 'Director, Vesco Science (Korea)',  'Very professional execution for our medical brand. Clean structure, clear product specifications, and responsive communication across time zones.', 5, NULL, true, 3),
  ('53000000-0000-4000-8000-000000000004', 'Tariq Qureshi',    'Managing Partner, Nexus Real Estate', 'The new listing portal and WhatsApp funnel brought serious buyer inquiries from week one. Simple to manage and zero fluff.', 5, NULL, true, 4),
  ('53000000-0000-4000-8000-000000000005', 'Dr. Ayesha Noor',  'CEO, Aura Aesthetics Clinic',      'Booking website and Meta ads setup were delivered right on schedule. Our front desk now receives confirmed consultation requests daily.', 5, NULL, true, 5),
  ('53000000-0000-4000-8000-000000000006', 'Zainab Farooq',    'Product Lead, TechPulse SaaS',     'Sharp UI sense and fast turnaround. The redesigned landing page and onboarding screens immediately lifted our demo sign-ups.', 5, NULL, true, 6)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 15. CLIENTS & LOGOS (10 Client Brands)
-- =============================================================================
INSERT INTO public.clients (id, name, logo_url, website_url, sort_order, published) VALUES
  ('54000000-0000-4000-8000-000000000001', 'Pizza King',             '/portfolio/graphics/logofolio-1.webp', 'https://pizzaking.pk',        1,  true),
  ('54000000-0000-4000-8000-000000000002', 'Veloura Apparel',        '/portfolio/graphics/branding-1.webp',  'https://velouraapparel.com',  2,  true),
  ('54000000-0000-4000-8000-000000000003', 'Vesco Science',          '/portfolio/graphics/branding-2.webp',  'https://vescoscience.kr',     3,  true),
  ('54000000-0000-4000-8000-000000000004', 'Nexus Real Estate',      '/portfolio/graphics/branding-3.webp',  'https://nexusrealestate.pk',  4,  true),
  ('54000000-0000-4000-8000-000000000005', 'Aura Aesthetics Clinic', '/portfolio/graphics/logofolio-.webp',  'https://auraaesthetics.pk',   5,  true),
  ('54000000-0000-4000-8000-000000000006', 'TechPulse SaaS',         '/portfolio/graphics/presentation-1.webp', 'https://techpulsesaas.io', 6,  true),
  ('54000000-0000-4000-8000-000000000007', 'BrewCraft Roasters',     NULL,                                   'https://brewcraft.pk',        7,  true),
  ('54000000-0000-4000-8000-000000000008', 'FitZone Studio',         NULL,                                   'https://fitzonestudio.pk',    8,  true),
  ('54000000-0000-4000-8000-000000000009', 'UrbanKicks Store',       NULL,                                   'https://urbankicks.pk',       9,  true),
  ('54000000-0000-4000-8000-000000000010', 'Noor Jewels',            NULL,                                   'https://noorjewels.pk',       10, true)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 16. PROCESS STEPS (4 Delivery Steps)
-- =============================================================================
INSERT INTO public.process_steps (id, step_number, title, description, sort_order, published) VALUES
  ('55000000-0000-4000-8000-000000000001', '01', 'Discovery & Scope',     'We map your business model, audience, required features, budget, and timeline into a clear project blueprint.', 1, true),
  ('55000000-0000-4000-8000-000000000002', '02', 'UI/UX & Architecture',  'High-contrast wireframes, database schema, and mobile-first interface design approved before heavy coding starts.', 2, true),
  ('55000000-0000-4000-8000-000000000003', '03', 'Build & Integrations',  'Clean full-stack engineering with live client portal milestones, payment/order flows, and real-time QA testing.', 3, true),
  ('55000000-0000-4000-8000-000000000004', '04', 'Launch & Scale',        'Zero-downtime deployment, speed optimization, staff walkthrough, and ongoing marketing/technical support.', 4, true)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 17. STATS COUNTERS (4 Headline Metrics)
-- =============================================================================
INSERT INTO public.stats (id, label, value, sort_order, published) VALUES
  ('56000000-0000-4000-8000-000000000001', '3-Month Revenue',     'PKR 700K', 1, true),
  ('56000000-0000-4000-8000-000000000002', 'Delivered Projects',  '10+',      2, true),
  ('56000000-0000-4000-8000-000000000003', 'Booking Conversion',  '64%',      3, true),
  ('56000000-0000-4000-8000-000000000004', 'Avg. Response Time',  '< 24h',    4, true)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 18. PRICING PLANS (3 Clear Tiers in PKR)
-- =============================================================================
INSERT INTO public.pricing_plans (
  id, name, price, price_period, description, features, cta_label, cta_url, featured, sort_order, published
) VALUES
  (
    '57000000-0000-4000-8000-000000000001',
    'Starter & Growth',
    'PKR 25,000',
    '/project',
    'Ideal for small brands, clinics, and startups needing fast landing pages, branding, or SEO fixes.',
    ARRAY['Custom Responsive Website / Landing Page', 'Mobile Speed & SEO Setup', 'WhatsApp & Inquiry Integration', 'Brand Creative Pack Option', '14 Days Post-Launch Support'],
    'Book Free Call', '/book', false, 1, true
  ),
  (
    '57000000-0000-4000-8000-000000000002',
    'Full E-Commerce & Brand',
    'PKR 150,000',
    '/project',
    'Complete online stores like Veloura Apparel or clinical brand flagships like Vesco Science.',
    ARRAY['Full Storefront + Admin Order Panel', 'Size/Color Variants & Stock Sync', 'COD & Payment Gateway Setup', 'Meta Pixel & Conversions API', '30 Days Priority Support'],
    'Request Quote', '/quote', true, 2, true
  ),
  (
    '57000000-0000-4000-8000-000000000003',
    '5-in-1 Custom Panel',
    'PKR 300,000',
    '/project',
    'Flagship multi-module platforms like Pizza King (POS, KDS, Online Ordering, Rider App & Analytics).',
    ARRAY['POS, Kitchen KDS & Dispatch Panel', 'Customer Web Ordering Storefront', 'Role-Based Staff & Branch Controls', 'Live Revenue & Profit Analytics', 'Team Training & Dedicated Support'],
    'Schedule Demo', '/book', false, 3, true
  )
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 19. BLOG POSTS (4 Published Articles — uses real /portfolio/* cover images)
-- =============================================================================
INSERT INTO public.blog_posts (
  id, title, slug, excerpt, content, cover_url, author, tags,
  sort_order, published, published_at, content_format, reading_time_mins
) VALUES
  (
    '58000000-0000-4000-8000-000000000001',
    'How We Built Pizza King''s 5-in-1 Restaurant Panel',
    'pizza-king-5-in-1-restaurant-panel',
    'Inside the architecture that united POS billing, kitchen display (KDS), online ordering, rider dispatch, and analytics in one dashboard.',
    '## Why restaurants outgrow disconnected tools\n\nWhen Pizza King approached us, orders were coming from phone calls, walk-ins, and delivery apps with zero shared visibility. Kitchen tickets got delayed and daily profit numbers had to be tallied manually.\n\n## The 5-in-1 Architecture\n\nWe engineered a single web platform covering:\n1. **Cashier POS** with combo builders and receipt printing\n2. **Kitchen Display System (KDS)** with live prep timers\n3. **Direct Online Ordering** with zero commission\n4. **Rider Dispatch Panel** with status updates\n5. **Executive Analytics** tracking revenue, top items, and branch health\n\nDelivered at **PKR 300,000**, the system cut kitchen dispatch delays by 42% within the first month.',
    '/portfolio/web/1.webp', 'AYMO Editorial', ARRAY['Case Study', 'Restaurant Tech', 'POS'], 1, true, now() - interval '14 days', 'markdown', 5
  ),
  (
    '58000000-0000-4000-8000-000000000002',
    'Veloura Apparel: E-Commerce UX Checklist for Clothing Brands',
    'veloura-apparel-ecommerce-ux-checklist',
    'The exact layout, variant selector, and COD checkout improvements that turn Instagram traffic into repeat fashion buyers.',
    '## Mobile shoppers decide in 3 seconds\n\nFor Pakistani clothing brands like Veloura Apparel, over 85% of store visits arrive from mobile social ads. Heavy pages and clunky size selectors kill conversion immediately.\n\n## What actually moves the needle\n\n- Crisp WebP product imagery under 180KB\n- One-tap size & color swatches above the fold\n- Clear Cash on Delivery (COD) confirmation flow\n- Fast order management inside one clean admin panel\n\nCombining performance and editorial design helped Veloura launch strongly right from day one.',
    '/portfolio/web/2.webp', 'AYMO Editorial', ARRAY['E-Commerce', 'CRO', 'Fashion'], 2, true, now() - interval '28 days', 'markdown', 4
  ),
  (
    '58000000-0000-4000-8000-000000000003',
    'Designing Trust for Medical Brands: Lessons from Vesco Science',
    'vesco-science-korean-medical-brand-design',
    'Why Korean medical and skincare brands rely on clean hierarchy, verifiable proof, and effortless B2B inquiry flows.',
    '## Trust beats flashy effects in healthcare\n\nWhen building for Vesco Science, our core goal was instant clinical credibility. Distributors and doctors want verified formulation data, certifications, and fast access to product specs — not clutter.\n\n## Key Principles Applied\n\n- Generous whitespace with crisp high-contrast typography\n- Structured product catalogue cards and compliance badges\n- Frictionless distributor inquiry form tied to instant notifications\n\nSimple, confident design closes higher-value B2B partnerships.',
    '/portfolio/web/3.webp', 'AYMO Editorial', ARRAY['Branding', 'Medical Web', 'UI/UX'], 3, true, now() - interval '45 days', 'markdown', 4
  ),
  (
    '58000000-0000-4000-8000-000000000004',
    'Why Fast Websites Win More Bookings in Pakistan',
    'why-fast-websites-win-more-bookings',
    'How cutting mobile load times below 2.5 seconds improves ad ROAS, Google rankings, and WhatsApp booking conversions.',
    '## Speed is a revenue feature\n\nAcross our recent client audits — including UrbanKicks Store — fixing oversized images, missing WebP formats, and technical SEO bottlenecks delivered immediate conversion lifts without increasing ad spend.\n\n## Quick Wins You Can Apply Today\n\n- Convert PNG/JPG hero banners to WebP\n- Add clear above-the-fold CTA buttons (Book Call / Request Quote)\n- Structure FAQ and Product schema markup\n- Monitor Core Web Vitals monthly in Search Console',
    '/portfolio/marketing/2.webp', 'AYMO Editorial', ARRAY['SEO', 'Performance', 'Growth'], 4, true, now() - interval '55 days', 'markdown', 3
  )
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- 20. FAQs (8 Published FAQs across Pricing, Process, Technical & Support)
-- =============================================================================
INSERT INTO public.faqs (id, question, answer, category, sort_order, published) VALUES
  ('59000000-0000-4000-8000-000000000001', 'How much does a full e-commerce or restaurant panel cost?', 'Small projects (branding, SEO fixes, creative packs) start from PKR 8,000–25,000. Full e-commerce stores like Veloura Apparel run around PKR 200,000, medical/corporate platforms like Vesco Science around PKR 100,000, and complete 5-in-1 restaurant panels like Pizza King are PKR 300,000.', 'Pricing', 1, true),
  ('59000000-0000-4000-8000-000000000002', 'Do you build custom restaurant POS & KDS panels like Pizza King?', 'Yes! Our 5-in-1 restaurant panel includes cashier POS billing, live kitchen display screen (KDS), customer online ordering website, delivery rider panel, and executive analytics dashboard — tailored for single or multi-branch chains.', 'Technical', 2, true),
  ('59000000-0000-4000-8000-000000000003', 'How long does it take to launch a project?', 'Small design and SEO packages finish in 1–2 weeks. Full corporate or e-commerce websites take 3–5 weeks. Custom multi-module platforms like a 5-in-1 restaurant system typically take 6–8 weeks including testing and staff training.', 'Process', 3, true),
  ('59000000-0000-4000-8000-000000000004', 'Can I track my project milestones and invoices online?', 'Yes. Every active client receives private access to our Client Portal to view milestones, uploaded files, messages, invoices, and live progress updates in real time.', 'Process', 4, true),
  ('59000000-0000-4000-8000-000000000005', 'Which payment methods do you accept?', 'We accept local bank transfers (Raast / Meezan / HBL), JazzCash, EasyPaisa, and international wire transfers for overseas clients such as Korea, UAE, UK, and US.', 'Pricing', 5, true),
  ('59000000-0000-4000-8000-000000000006', 'Do you work with international clients outside Pakistan?', 'Absolutely. We actively serve clients in South Korea (e.g., Vesco Science), UAE, UK, and worldwide with async milestone updates and Zoom/Google Meet check-ins.', 'General', 6, true),
  ('59000000-0000-4000-8000-000000000007', 'Will my website be mobile-responsive and SEO-ready?', 'Every project ships mobile-first with compressed WebP media, semantic HTML, clean meta tags, OpenGraph previews, and Core Web Vitals optimization.', 'Technical', 7, true),
  ('59000000-0000-4000-8000-000000000008', 'Do you provide support after launch?', 'Yes. All projects include post-launch bug-fix support (14–30 days depending on tier), plus optional monthly maintenance, creative packs, and performance marketing retainers.', 'Support', 8, true)
ON CONFLICT (id) DO NOTHING;

-- [merged] COMMIT;

-- #############################################################################
-- PART 6: ALL 13 COMPLETE SERVICES (supabase/sync-services.sql)
-- #############################################################################
-- =============================================================================
-- AYMO DIGITAL — Full Services Sync (ALL 13 Services, ALL 23 Fields Filled)
-- Safe to run multiple times in Supabase SQL Editor.
-- Clears old public.services rows and inserts all 13 services with complete:
--   Basic info, Hero & Banner images, Long description, Features,
--   Process steps, Pricing tiers, FAQs, and SEO/OpenGraph metadata.
-- No other tables reference public.services.
-- =============================================================================

-- [merged] BEGIN;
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

-- [merged] COMMIT;

-- #############################################################################
-- PART 7: DRAFT TESTIMONIAL TEMPLATES (supabase/testimonials-templates.sql)
-- #############################################################################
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

-- =============================================================================
-- FINAL: FORCE POSTGREST SCHEMA CACHE RELOAD
-- =============================================================================
NOTIFY pgrst, 'reload schema';

-- =============================================================================
-- MASTER VERIFICATION SUMMARY (confirms schema + security + data in 1 row)
-- =============================================================================
SELECT
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public') AS total_public_tables,
  (SELECT count(*) FROM public.site_settings WHERE id = 'default') AS site_settings_ok,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('admin_security_config','admin_trusted_devices','admin_otp_challenges','admin_security_logs')) AS security_2fa_tables,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('backup_settings','backup_logs')) AS backup_tables,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('integration_credentials','automation_logs','client_contracts','client_change_requests')) AS upgrade_tables,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('brand_settings','business_locations','seo_metadata','rank_history','search_console_data','bing_data','seo_audits','seo_issues','seo_recommendations','competitors','backlinks','redirects','sitemap_records','integrations','integration_sync_logs','audit_logs')) AS seo_tables,
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'my_assigned_projects') AS staff_rpc_ok,
  (SELECT count(*) FROM public.services) AS services_count,
  (SELECT count(*) FROM public.portfolio) AS portfolio_count,
  (SELECT count(*) FROM public.case_studies) AS case_studies_count,
  (SELECT count(*) FROM public.blog_posts) AS blog_posts_count,
  (SELECT count(*) FROM public.testimonials) AS testimonials_count,
  (SELECT count(*) FROM public.projects) AS projects_count,
  (SELECT count(*) FROM public.portal_clients) AS portal_clients_count,
  (SELECT count(*) FROM public.invoices) AS invoices_count;
