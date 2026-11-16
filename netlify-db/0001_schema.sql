-- =============================================================================
--  Pumpkhaneh schema (tables, indexes, constraints)
-- =============================================================================
--  Generated from the local development database with pg_dump. Applied once, in
--  order, by scripts/netlify-db-setup.mjs during the Netlify build. Do not edit
--  a file that has already been applied; add a new numbered file instead.
-- =============================================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.5
-- Dumped by pg_dump version 18.6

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
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: customer_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.customer_type AS ENUM (
    'INDIVIDUAL',
    'COMPANY'
);


--
-- Name: document_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.document_type AS ENUM (
    'CATALOG',
    'MANUAL',
    'CERTIFICATE',
    'DATASHEET',
    'DRAWING'
);


--
-- Name: message_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.message_status AS ENUM (
    'NEW',
    'READ',
    'REPLIED',
    'ARCHIVED',
    'SPAM'
);


--
-- Name: order_event_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.order_event_type AS ENUM (
    'CREATED',
    'STATUS_CHANGED',
    'NOTE_ADDED',
    'ASSIGNED',
    'QUOTE_SENT',
    'CONTACTED',
    'PAYMENT',
    'SYSTEM'
);


--
-- Name: order_priority; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.order_priority AS ENUM (
    'LOW',
    'NORMAL',
    'HIGH',
    'URGENT'
);


--
-- Name: order_source; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.order_source AS ENUM (
    'PRODUCT_PAGE',
    'CART',
    'CONTACT_FORM',
    'PHONE',
    'ADMIN',
    'OTHER'
);


--
-- Name: order_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.order_status AS ENUM (
    'NEW',
    'REVIEWING',
    'QUOTED',
    'AWAITING_CUSTOMER',
    'CONFIRMED',
    'IN_PROGRESS',
    'SHIPPED',
    'COMPLETED',
    'CANCELLED',
    'REJECTED'
);


--
-- Name: order_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.order_type AS ENUM (
    'QUOTE',
    'ORDER'
);


--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_status AS ENUM (
    'NOT_APPLICABLE',
    'UNPAID',
    'PENDING',
    'PAID',
    'PARTIALLY_PAID',
    'REFUNDED',
    'FAILED'
);


--
-- Name: post_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.post_status AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'ARCHIVED'
);


--
-- Name: price_mode; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.price_mode AS ENUM (
    'PUBLIC',
    'ON_REQUEST',
    'CALL'
);


--
-- Name: product_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.product_status AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'ARCHIVED'
);


--
-- Name: relation_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.relation_type AS ENUM (
    'RELATED',
    'ACCESSORY',
    'ALTERNATIVE',
    'SPARE_PART'
);


--
-- Name: spec_data_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.spec_data_type AS ENUM (
    'NUMBER',
    'RANGE',
    'TEXT',
    'BOOLEAN'
);


--
-- Name: spec_filter_ui; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.spec_filter_ui AS ENUM (
    'RANGE',
    'CHECKBOX',
    'BOOLEAN',
    'NONE'
);


--
-- Name: stock_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.stock_status AS ENUM (
    'IN_STOCK',
    'LOW_STOCK',
    'ORDER_ONLY',
    'OUT_OF_STOCK',
    'DISCONTINUED'
);


--
-- Name: unit_dimension; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.unit_dimension AS ENUM (
    'POWER',
    'LENGTH',
    'FLOW',
    'PRESSURE',
    'VOLUME',
    'TEMPERATURE',
    'VOLTAGE',
    'MASS',
    'ROTATION',
    'COUNT',
    'OTHER'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'OWNER',
    'ADMIN',
    'SALES',
    'EDITOR',
    'VIEWER'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(48) NOT NULL,
    entity character varying(48) NOT NULL,
    entity_id character varying(64),
    summary text NOT NULL,
    meta jsonb,
    ip character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: brands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brands (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    slug character varying(160) NOT NULL,
    latin_name character varying(120),
    logo_url text,
    country character varying(80),
    description text,
    website text,
    is_featured boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    meta_title character varying(190),
    meta_description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(160) NOT NULL,
    slug character varying(190) NOT NULL,
    description text,
    icon character varying(48),
    image_url text,
    parent_id uuid,
    "position" integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    meta_title character varying(190),
    meta_description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: category_specs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.category_specs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id uuid NOT NULL,
    definition_id uuid NOT NULL,
    is_filterable boolean,
    is_key boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: contact_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contact_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(160) NOT NULL,
    phone character varying(24) NOT NULL,
    email character varying(190),
    subject character varying(190),
    message text NOT NULL,
    status public.message_status DEFAULT 'NEW'::public.message_status NOT NULL,
    ip character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: counters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.counters (
    key character varying(48) NOT NULL,
    value integer DEFAULT 0 NOT NULL
);


--
-- Name: customer_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    customer_id uuid NOT NULL,
    user_id uuid,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    full_name character varying(160) NOT NULL,
    phone character varying(24) NOT NULL,
    email character varying(190),
    type public.customer_type DEFAULT 'INDIVIDUAL'::public.customer_type NOT NULL,
    company_name character varying(190),
    economic_code character varying(32),
    national_id character varying(24),
    province character varying(80),
    city character varying(80),
    address text,
    postal_code character varying(16),
    tags text[] DEFAULT ARRAY[]::text[] NOT NULL,
    is_blocked boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    url text NOT NULL,
    filename character varying(220) NOT NULL,
    mime_type character varying(96) NOT NULL,
    size_kb integer DEFAULT 0 NOT NULL,
    width integer,
    height integer,
    alt character varying(220),
    folder character varying(64) DEFAULT 'general'::character varying NOT NULL,
    uploaded_by_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: order_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    user_id uuid,
    type public.order_event_type DEFAULT 'SYSTEM'::public.order_event_type NOT NULL,
    message text NOT NULL,
    meta jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: order_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    product_id uuid,
    product_name character varying(220) NOT NULL,
    product_sku character varying(64),
    product_slug character varying(250),
    image_url text,
    quantity integer DEFAULT 1 NOT NULL,
    unit character varying(32) DEFAULT 'دستگاه'::character varying NOT NULL,
    unit_price integer,
    quoted_unit_price integer,
    line_total integer,
    note text
);


--
-- Name: orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    number character varying(32) NOT NULL,
    type public.order_type DEFAULT 'QUOTE'::public.order_type NOT NULL,
    status public.order_status DEFAULT 'NEW'::public.order_status NOT NULL,
    priority public.order_priority DEFAULT 'NORMAL'::public.order_priority NOT NULL,
    source public.order_source DEFAULT 'PRODUCT_PAGE'::public.order_source NOT NULL,
    customer_id uuid,
    contact_name character varying(160) NOT NULL,
    contact_phone character varying(24) NOT NULL,
    contact_email character varying(190),
    contact_company character varying(190),
    contact_city character varying(80),
    note text,
    internal_note text,
    currency character varying(8) DEFAULT 'IRT'::character varying NOT NULL,
    subtotal integer DEFAULT 0 NOT NULL,
    discount integer DEFAULT 0 NOT NULL,
    tax integer DEFAULT 0 NOT NULL,
    shipping integer DEFAULT 0 NOT NULL,
    total integer DEFAULT 0 NOT NULL,
    quoted_at timestamp with time zone,
    quote_valid_until timestamp with time zone,
    confirmed_at timestamp with time zone,
    completed_at timestamp with time zone,
    payment_status public.payment_status DEFAULT 'NOT_APPLICABLE'::public.payment_status NOT NULL,
    payment_method character varying(48),
    paid_at timestamp with time zone,
    assigned_to_id uuid,
    ip character varying(64),
    user_agent text,
    referrer text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: page_views; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_views (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    path character varying(200) NOT NULL,
    kind character varying(16) NOT NULL,
    referrer_host character varying(120),
    visitor character varying(16) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    gateway character varying(48) NOT NULL,
    amount integer NOT NULL,
    status public.payment_status DEFAULT 'PENDING'::public.payment_status NOT NULL,
    authority character varying(190),
    ref_id character varying(190),
    card_pan character varying(32),
    raw jsonb,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(220) NOT NULL,
    slug character varying(250) NOT NULL,
    excerpt text,
    content text NOT NULL,
    cover_url text,
    category character varying(80) DEFAULT 'اخبار'::character varying NOT NULL,
    tags text[] DEFAULT ARRAY[]::text[] NOT NULL,
    status public.post_status DEFAULT 'DRAFT'::public.post_status NOT NULL,
    author_id uuid,
    reading_minutes integer DEFAULT 3 NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    meta_title character varying(190),
    meta_description text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: product_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    title character varying(190) NOT NULL,
    file_url text NOT NULL,
    type public.document_type DEFAULT 'CATALOG'::public.document_type NOT NULL,
    size_kb integer,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: product_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_images (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    url text NOT NULL,
    alt character varying(220),
    "position" integer DEFAULT 0 NOT NULL,
    is_primary boolean DEFAULT false NOT NULL,
    storage_key text,
    width integer,
    height integer,
    backdrop character varying(8)
);


--
-- Name: product_price_observations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_price_observations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    source_ref character varying(64) NOT NULL,
    source_date character varying(16) DEFAULT ''::character varying NOT NULL,
    raw_price character varying(32),
    normalized_price numeric(20,0),
    price_scale integer DEFAULT 1 NOT NULL,
    final_price integer,
    currency character varying(8),
    price_status character varying(32),
    condition_code character varying(32),
    observed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: product_relations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_relations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    source_id uuid NOT NULL,
    target_id uuid NOT NULL,
    type public.relation_type DEFAULT 'RELATED'::public.relation_type NOT NULL,
    "position" integer DEFAULT 0 NOT NULL
);


--
-- Name: product_specs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_specs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    group_name character varying(120) DEFAULT 'مشخصات عمومی'::character varying NOT NULL,
    label character varying(160) NOT NULL,
    value character varying(260) NOT NULL,
    unit character varying(32),
    "position" integer DEFAULT 0 NOT NULL,
    is_key boolean DEFAULT false NOT NULL,
    definition_id uuid,
    value_text character varying(260),
    value_num numeric(20,6),
    value_num_max numeric(20,6),
    value_bool boolean,
    unit_id uuid,
    value_base numeric(20,6),
    value_base_max numeric(20,6),
    is_unparsed boolean DEFAULT false NOT NULL
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(220) NOT NULL,
    slug character varying(250) NOT NULL,
    sku character varying(64),
    model character varying(120),
    short_description text,
    description text,
    category_id uuid NOT NULL,
    brand_id uuid,
    status public.product_status DEFAULT 'DRAFT'::public.product_status NOT NULL,
    price_mode public.price_mode DEFAULT 'ON_REQUEST'::public.price_mode NOT NULL,
    price integer,
    compare_price integer,
    currency character varying(8) DEFAULT 'IRT'::character varying NOT NULL,
    unit character varying(32) DEFAULT 'دستگاه'::character varying NOT NULL,
    stock_status public.stock_status DEFAULT 'ORDER_ONLY'::public.stock_status NOT NULL,
    lead_time_days integer,
    min_order_qty integer DEFAULT 1 NOT NULL,
    warranty_months integer,
    is_featured boolean DEFAULT false NOT NULL,
    is_new boolean DEFAULT false NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    view_count integer DEFAULT 0 NOT NULL,
    order_count integer DEFAULT 0 NOT NULL,
    tags text[] DEFAULT ARRAY[]::text[] NOT NULL,
    meta_title character varying(190),
    meta_description text,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    price_condition_code character varying(32),
    price_condition_text character varying(200),
    is_promotional boolean DEFAULT false NOT NULL,
    source_ref character varying(64)
);


--
-- Name: projects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(220) NOT NULL,
    slug character varying(250) NOT NULL,
    client character varying(190),
    location character varying(160),
    year character varying(12),
    capacity character varying(120),
    summary text,
    description text,
    cover_url text,
    gallery text[] DEFAULT ARRAY[]::text[] NOT NULL,
    tags text[] DEFAULT ARRAY[]::text[] NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: search_queries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.search_queries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    term character varying(120) NOT NULL,
    result_count integer NOT NULL,
    source character varying(16) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(128) NOT NULL,
    user_agent text,
    ip character varying(64),
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    key character varying(96) NOT NULL,
    value jsonb NOT NULL,
    "group" character varying(48) DEFAULT 'general'::character varying NOT NULL,
    label character varying(160),
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: spec_definitions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.spec_definitions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key character varying(64) NOT NULL,
    label character varying(160) NOT NULL,
    description text,
    data_type public.spec_data_type DEFAULT 'TEXT'::public.spec_data_type NOT NULL,
    dimension public.unit_dimension,
    default_unit_id uuid,
    group_name character varying(120) DEFAULT 'مشخصات عمومی'::character varying NOT NULL,
    is_filterable boolean DEFAULT false NOT NULL,
    filter_ui public.spec_filter_ui DEFAULT 'NONE'::public.spec_filter_ui NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: subscribers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscribers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(190) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: units; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.units (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character varying(32) NOT NULL,
    label character varying(64) NOT NULL,
    symbol character varying(16),
    dimension public.unit_dimension DEFAULT 'OTHER'::public.unit_dimension NOT NULL,
    to_base_factor numeric(20,10) DEFAULT '1'::numeric NOT NULL,
    is_base boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(190) NOT NULL,
    phone character varying(24),
    password_hash text NOT NULL,
    role public.user_role DEFAULT 'SALES'::public.user_role NOT NULL,
    avatar_url text,
    is_active boolean DEFAULT true NOT NULL,
    last_login_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    failed_login_count integer DEFAULT 0 NOT NULL,
    failed_login_at timestamp with time zone,
    locked_until timestamp with time zone
);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: brands brands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brands
    ADD CONSTRAINT brands_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: category_specs category_specs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.category_specs
    ADD CONSTRAINT category_specs_pkey PRIMARY KEY (id);


--
-- Name: contact_messages contact_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contact_messages
    ADD CONSTRAINT contact_messages_pkey PRIMARY KEY (id);


--
-- Name: counters counters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counters
    ADD CONSTRAINT counters_pkey PRIMARY KEY (key);


--
-- Name: customer_notes customer_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_notes
    ADD CONSTRAINT customer_notes_pkey PRIMARY KEY (id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: media media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_pkey PRIMARY KEY (id);


--
-- Name: order_events order_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_events
    ADD CONSTRAINT order_events_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: page_views page_views_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_views
    ADD CONSTRAINT page_views_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_pkey PRIMARY KEY (id);


--
-- Name: product_documents product_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_documents
    ADD CONSTRAINT product_documents_pkey PRIMARY KEY (id);


--
-- Name: product_images product_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT product_images_pkey PRIMARY KEY (id);


--
-- Name: product_price_observations product_price_observations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_observations
    ADD CONSTRAINT product_price_observations_pkey PRIMARY KEY (id);


--
-- Name: product_relations product_relations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_relations
    ADD CONSTRAINT product_relations_pkey PRIMARY KEY (id);


--
-- Name: product_specs product_specs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_specs
    ADD CONSTRAINT product_specs_pkey PRIMARY KEY (id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: search_queries search_queries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.search_queries
    ADD CONSTRAINT search_queries_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (key);


--
-- Name: spec_definitions spec_definitions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spec_definitions
    ADD CONSTRAINT spec_definitions_pkey PRIMARY KEY (id);


--
-- Name: subscribers subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscribers
    ADD CONSTRAINT subscribers_pkey PRIMARY KEY (id);


--
-- Name: units units_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.units
    ADD CONSTRAINT units_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: activity_logs_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activity_logs_created_idx ON public.activity_logs USING btree (created_at);


--
-- Name: activity_logs_entity_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX activity_logs_entity_idx ON public.activity_logs USING btree (entity, entity_id);


--
-- Name: brands_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX brands_active_idx ON public.brands USING btree (is_active, "position");


--
-- Name: brands_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX brands_slug_key ON public.brands USING btree (slug);


--
-- Name: categories_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX categories_active_idx ON public.categories USING btree (is_active);


--
-- Name: categories_parent_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX categories_parent_idx ON public.categories USING btree (parent_id, "position");


--
-- Name: categories_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX categories_slug_key ON public.categories USING btree (slug);


--
-- Name: category_specs_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX category_specs_category_idx ON public.category_specs USING btree (category_id, "position");


--
-- Name: category_specs_definition_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX category_specs_definition_idx ON public.category_specs USING btree (definition_id);


--
-- Name: category_specs_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX category_specs_key ON public.category_specs USING btree (category_id, definition_id);


--
-- Name: contact_messages_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX contact_messages_status_idx ON public.contact_messages USING btree (status, created_at);


--
-- Name: customer_notes_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX customer_notes_customer_idx ON public.customer_notes USING btree (customer_id);


--
-- Name: customers_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX customers_created_idx ON public.customers USING btree (created_at);


--
-- Name: customers_phone_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX customers_phone_key ON public.customers USING btree (phone);


--
-- Name: media_folder_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX media_folder_idx ON public.media USING btree (folder, created_at);


--
-- Name: order_events_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX order_events_order_idx ON public.order_events USING btree (order_id, created_at);


--
-- Name: order_items_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX order_items_order_idx ON public.order_items USING btree (order_id);


--
-- Name: orders_assignee_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_assignee_idx ON public.orders USING btree (assigned_to_id);


--
-- Name: orders_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_customer_idx ON public.orders USING btree (customer_id);


--
-- Name: orders_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX orders_number_key ON public.orders USING btree (number);


--
-- Name: orders_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_status_idx ON public.orders USING btree (status, created_at);


--
-- Name: orders_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX orders_type_idx ON public.orders USING btree (type, status);


--
-- Name: page_views_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX page_views_created_idx ON public.page_views USING btree (created_at);


--
-- Name: page_views_kind_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX page_views_kind_idx ON public.page_views USING btree (kind, created_at);


--
-- Name: page_views_path_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX page_views_path_idx ON public.page_views USING btree (path, created_at);


--
-- Name: page_views_referrer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX page_views_referrer_idx ON public.page_views USING btree (referrer_host, created_at);


--
-- Name: page_views_visitor_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX page_views_visitor_idx ON public.page_views USING btree (visitor, created_at);


--
-- Name: payments_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_order_idx ON public.payments USING btree (order_id);


--
-- Name: posts_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX posts_slug_key ON public.posts USING btree (slug);


--
-- Name: posts_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX posts_status_idx ON public.posts USING btree (status, published_at);


--
-- Name: price_obs_product_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX price_obs_product_idx ON public.product_price_observations USING btree (product_id, source_date);


--
-- Name: price_obs_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX price_obs_unique ON public.product_price_observations USING btree (product_id, source_ref, source_date);


--
-- Name: product_documents_product_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_documents_product_idx ON public.product_documents USING btree (product_id);


--
-- Name: product_images_product_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_images_product_idx ON public.product_images USING btree (product_id, "position");


--
-- Name: product_relations_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_relations_key ON public.product_relations USING btree (source_id, target_id, type);


--
-- Name: product_specs_definition_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_specs_definition_idx ON public.product_specs USING btree (definition_id);


--
-- Name: product_specs_numeric_filter_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_specs_numeric_filter_idx ON public.product_specs USING btree (definition_id, value_base);


--
-- Name: product_specs_product_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_specs_product_idx ON public.product_specs USING btree (product_id, "position");


--
-- Name: product_specs_text_filter_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_specs_text_filter_idx ON public.product_specs USING btree (definition_id, value_text);


--
-- Name: products_brand_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_brand_idx ON public.products USING btree (brand_id);


--
-- Name: products_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_category_idx ON public.products USING btree (category_id, status);


--
-- Name: products_featured_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_featured_idx ON public.products USING btree (status, is_featured);


--
-- Name: products_published_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_published_idx ON public.products USING btree (status, published_at);


--
-- Name: products_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX products_slug_key ON public.products USING btree (slug);


--
-- Name: projects_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX projects_active_idx ON public.projects USING btree (is_active, "position");


--
-- Name: projects_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX projects_slug_key ON public.projects USING btree (slug);


--
-- Name: search_queries_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX search_queries_created_idx ON public.search_queries USING btree (created_at);


--
-- Name: search_queries_empty_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX search_queries_empty_idx ON public.search_queries USING btree (result_count, created_at);


--
-- Name: search_queries_term_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX search_queries_term_idx ON public.search_queries USING btree (term);


--
-- Name: sessions_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_expiry_idx ON public.sessions USING btree (expires_at);


--
-- Name: sessions_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX sessions_token_key ON public.sessions USING btree (token_hash);


--
-- Name: sessions_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessions_user_idx ON public.sessions USING btree (user_id);


--
-- Name: settings_group_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX settings_group_idx ON public.settings USING btree ("group");


--
-- Name: spec_definitions_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX spec_definitions_active_idx ON public.spec_definitions USING btree (is_active, "position");


--
-- Name: spec_definitions_filterable_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX spec_definitions_filterable_idx ON public.spec_definitions USING btree (is_filterable, is_active);


--
-- Name: spec_definitions_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX spec_definitions_key_key ON public.spec_definitions USING btree (key);


--
-- Name: subscribers_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX subscribers_email_key ON public.subscribers USING btree (email);


--
-- Name: units_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX units_code_key ON public.units USING btree (code);


--
-- Name: units_dimension_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX units_dimension_idx ON public.units USING btree (dimension, "position");


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_role_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX users_role_idx ON public.users USING btree (role, is_active);


--
-- Name: activity_logs activity_logs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: categories categories_parent_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_parent_id_categories_id_fk FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: category_specs category_specs_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.category_specs
    ADD CONSTRAINT category_specs_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;


--
-- Name: category_specs category_specs_definition_id_spec_definitions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.category_specs
    ADD CONSTRAINT category_specs_definition_id_spec_definitions_id_fk FOREIGN KEY (definition_id) REFERENCES public.spec_definitions(id) ON DELETE CASCADE;


--
-- Name: customer_notes customer_notes_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_notes
    ADD CONSTRAINT customer_notes_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE CASCADE;


--
-- Name: customer_notes customer_notes_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_notes
    ADD CONSTRAINT customer_notes_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: media media_uploaded_by_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_uploaded_by_id_users_id_fk FOREIGN KEY (uploaded_by_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: order_events order_events_order_id_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_events
    ADD CONSTRAINT order_events_order_id_orders_id_fk FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_events order_events_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_events
    ADD CONSTRAINT order_events_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: order_items order_items_order_id_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_orders_id_fk FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: order_items order_items_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;


--
-- Name: orders orders_assigned_to_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_assigned_to_id_users_id_fk FOREIGN KEY (assigned_to_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: orders orders_customer_id_customers_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_customer_id_customers_id_fk FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE SET NULL;


--
-- Name: payments payments_order_id_orders_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_order_id_orders_id_fk FOREIGN KEY (order_id) REFERENCES public.orders(id) ON DELETE CASCADE;


--
-- Name: posts posts_author_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_author_id_users_id_fk FOREIGN KEY (author_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: product_documents product_documents_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_documents
    ADD CONSTRAINT product_documents_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_images product_images_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_images
    ADD CONSTRAINT product_images_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_price_observations product_price_observations_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_observations
    ADD CONSTRAINT product_price_observations_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_relations product_relations_source_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_relations
    ADD CONSTRAINT product_relations_source_id_products_id_fk FOREIGN KEY (source_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_relations product_relations_target_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_relations
    ADD CONSTRAINT product_relations_target_id_products_id_fk FOREIGN KEY (target_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_specs product_specs_definition_id_spec_definitions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_specs
    ADD CONSTRAINT product_specs_definition_id_spec_definitions_id_fk FOREIGN KEY (definition_id) REFERENCES public.spec_definitions(id) ON DELETE SET NULL;


--
-- Name: product_specs product_specs_product_id_products_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_specs
    ADD CONSTRAINT product_specs_product_id_products_id_fk FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: product_specs product_specs_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_specs
    ADD CONSTRAINT product_specs_unit_id_units_id_fk FOREIGN KEY (unit_id) REFERENCES public.units(id) ON DELETE SET NULL;


--
-- Name: products products_brand_id_brands_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_brand_id_brands_id_fk FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON DELETE SET NULL;


--
-- Name: products products_category_id_categories_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE RESTRICT;


--
-- Name: sessions sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: spec_definitions spec_definitions_default_unit_id_units_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.spec_definitions
    ADD CONSTRAINT spec_definitions_default_unit_id_units_id_fk FOREIGN KEY (default_unit_id) REFERENCES public.units(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--


