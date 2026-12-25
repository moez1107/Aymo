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
SET transaction_timeout = 0;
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

