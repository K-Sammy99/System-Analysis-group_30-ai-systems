-- Complete PostgreSQL schema of the Group 30 platform (structure only, no data).
-- GENERATED with pg_dump --schema-only from a database built by database/migrate.sh.
-- For reference and review. To create a database, use migrate.sh (it records each migration once).

--
-- PostgreSQL database dump
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: core; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA core;


--
-- Name: s00_marketplace; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s00_marketplace;


--
-- Name: s01_hospital; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s01_hospital;


--
-- Name: s02_agriculture; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s02_agriculture;


--
-- Name: s03_logistics; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s03_logistics;


--
-- Name: s04_elearning; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s04_elearning;


--
-- Name: s05_microfinance; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s05_microfinance;


--
-- Name: s06_restaurant; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s06_restaurant;


--
-- Name: s07_recruitment; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s07_recruitment;


--
-- Name: s08_real_estate; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s08_real_estate;


--
-- Name: s09_manufacturing; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s09_manufacturing;


--
-- Name: s10_hotel; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s10_hotel;


--
-- Name: s11_energy; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s11_energy;


--
-- Name: s12_legal; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s12_legal;


--
-- Name: s13_waste; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s13_waste;


--
-- Name: s14_insurance; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s14_insurance;


--
-- Name: s15_events; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s15_events;


--
-- Name: s16_pharmacy; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s16_pharmacy;


--
-- Name: s17_fitness; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s17_fitness;


--
-- Name: s18_construction; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s18_construction;


--
-- Name: s19_salon; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s19_salon;


--
-- Name: s20_agribusiness; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s20_agribusiness;


--
-- Name: s21_online_learning; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA s21_online_learning;


--
-- Name: forbid_audit_change(); Type: FUNCTION; Schema: core; Owner: -
--

CREATE FUNCTION core.forbid_audit_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  RAISE EXCEPTION 'core.audit_log is append-only';
END $$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: app_user; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.app_user (
    user_id integer NOT NULL,
    email character varying(160) NOT NULL,
    full_name character varying(120) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(40) NOT NULL,
    system_num character(2),
    demo_role character varying(30),
    title character varying(60),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT app_user_password_hash_check CHECK (((password_hash)::text ~~ 'scrypt$%'::text)),
    CONSTRAINT app_user_role_check CHECK (((role)::text = ANY ((ARRAY['Administrator'::character varying, 'Reviewer'::character varying, 'Member'::character varying])::text[])))
);


--
-- Name: app_user_user_id_seq; Type: SEQUENCE; Schema: core; Owner: -
--

CREATE SEQUENCE core.app_user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: core; Owner: -
--

ALTER SEQUENCE core.app_user_user_id_seq OWNED BY core.app_user.user_id;


--
-- Name: audit_log; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.audit_log (
    audit_id bigint NOT NULL,
    at timestamp with time zone DEFAULT now() NOT NULL,
    user_id integer,
    action character varying(80) NOT NULL,
    detail jsonb DEFAULT '{}'::jsonb NOT NULL,
    ip character varying(45)
);


--
-- Name: audit_log_audit_id_seq; Type: SEQUENCE; Schema: core; Owner: -
--

CREATE SEQUENCE core.audit_log_audit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_log_audit_id_seq; Type: SEQUENCE OWNED BY; Schema: core; Owner: -
--

ALTER SEQUENCE core.audit_log_audit_id_seq OWNED BY core.audit_log.audit_id;


--
-- Name: demo_state; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.demo_state (
    user_id integer NOT NULL,
    system_num character(2) NOT NULL,
    state jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: schema_migration; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.schema_migration (
    filename text NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: session; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.session (
    token_hash character(64) NOT NULL,
    user_id integer NOT NULL,
    csrf_token character varying(64) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    ip character varying(45),
    user_agent character varying(200)
);


--
-- Name: system; Type: TABLE; Schema: core; Owner: -
--

CREATE TABLE core.system (
    num character(2) NOT NULL,
    slug character varying(40) NOT NULL,
    name character varying(120) NOT NULL,
    category character varying(40) NOT NULL,
    db_schema character varying(40) NOT NULL,
    CONSTRAINT system_num_check CHECK ((num ~ '^[0-2][0-9]$'::text))
);


--
-- Name: category; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace.category (
    category_id integer NOT NULL,
    name character varying(60) NOT NULL,
    description text
);


--
-- Name: category_category_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.category_category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: category_category_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.category_category_id_seq OWNED BY s00_marketplace.category.category_id;


--
-- Name: order; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace."order" (
    order_id integer NOT NULL,
    user_id integer NOT NULL,
    order_date timestamp with time zone NOT NULL,
    total_amount numeric(10,2) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: order_item; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace.order_item (
    item_id integer NOT NULL,
    order_id integer NOT NULL,
    product_id integer NOT NULL,
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL
);


--
-- Name: order_item_item_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.order_item_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_item_item_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.order_item_item_id_seq OWNED BY s00_marketplace.order_item.item_id;


--
-- Name: order_order_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.order_order_id_seq OWNED BY s00_marketplace."order".order_id;


--
-- Name: payment; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace.payment (
    payment_id integer NOT NULL,
    order_id integer NOT NULL,
    method character varying(20) NOT NULL,
    amount numeric(10,2) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: payment_payment_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.payment_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.payment_payment_id_seq OWNED BY s00_marketplace.payment.payment_id;


--
-- Name: product; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace.product (
    product_id integer NOT NULL,
    seller_id integer NOT NULL,
    category_id integer NOT NULL,
    name character varying(120) NOT NULL,
    price numeric(10,2) NOT NULL,
    stock_qty integer NOT NULL,
    image_url character varying(255)
);


--
-- Name: product_product_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.product_product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: product_product_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.product_product_id_seq OWNED BY s00_marketplace.product.product_id;


--
-- Name: review; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace.review (
    review_id integer NOT NULL,
    user_id integer NOT NULL,
    product_id integer NOT NULL,
    rating smallint NOT NULL,
    comment text NOT NULL,
    sentiment character varying(10) NOT NULL
);


--
-- Name: COLUMN review.sentiment; Type: COMMENT; Schema: s00_marketplace; Owner: -
--

COMMENT ON COLUMN s00_marketplace.review.sentiment IS 'Written by an AI module of System 00; reviewed as described in its definition.';


--
-- Name: review_review_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.review_review_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_review_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.review_review_id_seq OWNED BY s00_marketplace.review.review_id;


--
-- Name: user; Type: TABLE; Schema: s00_marketplace; Owner: -
--

CREATE TABLE s00_marketplace."user" (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s00_marketplace; Owner: -
--

CREATE SEQUENCE s00_marketplace.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s00_marketplace; Owner: -
--

ALTER SEQUENCE s00_marketplace.user_user_id_seq OWNED BY s00_marketplace."user".user_id;


--
-- Name: appointment; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.appointment (
    appt_id integer NOT NULL,
    patient_id integer NOT NULL,
    doctor_id integer NOT NULL,
    slot_time timestamp with time zone NOT NULL,
    status character varying(20) NOT NULL,
    no_show_prob numeric(4,3) NOT NULL
);


--
-- Name: COLUMN appointment.no_show_prob; Type: COMMENT; Schema: s01_hospital; Owner: -
--

COMMENT ON COLUMN s01_hospital.appointment.no_show_prob IS 'Written by an AI module of System 01; reviewed as described in its definition.';


--
-- Name: appointment_appt_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.appointment_appt_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: appointment_appt_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.appointment_appt_id_seq OWNED BY s01_hospital.appointment.appt_id;


--
-- Name: consultation; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.consultation (
    consult_id integer NOT NULL,
    appt_id integer NOT NULL,
    diagnosis text NOT NULL,
    notes text NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: consultation_consult_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.consultation_consult_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: consultation_consult_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.consultation_consult_id_seq OWNED BY s01_hospital.consultation.consult_id;


--
-- Name: doctor; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.doctor (
    doctor_id integer NOT NULL,
    user_id integer NOT NULL,
    clinic character varying(60) NOT NULL,
    license_no character varying(30) NOT NULL
);


--
-- Name: doctor_doctor_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.doctor_doctor_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: doctor_doctor_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.doctor_doctor_id_seq OWNED BY s01_hospital.doctor.doctor_id;


--
-- Name: drug; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.drug (
    drug_id integer NOT NULL,
    name character varying(120) NOT NULL,
    form character varying(30) NOT NULL,
    stock_qty integer NOT NULL,
    reorder_level integer NOT NULL,
    ai_forecast_30d integer NOT NULL
);


--
-- Name: COLUMN drug.ai_forecast_30d; Type: COMMENT; Schema: s01_hospital; Owner: -
--

COMMENT ON COLUMN s01_hospital.drug.ai_forecast_30d IS 'Written by an AI module of System 01; reviewed as described in its definition.';


--
-- Name: drug_drug_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.drug_drug_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: drug_drug_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.drug_drug_id_seq OWNED BY s01_hospital.drug.drug_id;


--
-- Name: lab_result; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.lab_result (
    lab_id integer NOT NULL,
    patient_id integer NOT NULL,
    test_panel character varying(60) NOT NULL,
    "values" jsonb NOT NULL,
    ai_summary text NOT NULL,
    approved_by integer
);


--
-- Name: COLUMN lab_result.ai_summary; Type: COMMENT; Schema: s01_hospital; Owner: -
--

COMMENT ON COLUMN s01_hospital.lab_result.ai_summary IS 'Written by an AI module of System 01; reviewed as described in its definition.';


--
-- Name: lab_result_lab_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.lab_result_lab_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lab_result_lab_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.lab_result_lab_id_seq OWNED BY s01_hospital.lab_result.lab_id;


--
-- Name: patient; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.patient (
    patient_id integer NOT NULL,
    user_id integer NOT NULL,
    date_of_birth date NOT NULL,
    sex character(1) NOT NULL,
    blood_group character varying(3) NOT NULL,
    allergies text,
    nhis_no character varying(20)
);


--
-- Name: patient_patient_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.patient_patient_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: patient_patient_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.patient_patient_id_seq OWNED BY s01_hospital.patient.patient_id;


--
-- Name: prescription; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.prescription (
    rx_id integer NOT NULL,
    consult_id integer NOT NULL,
    status character varying(20) NOT NULL,
    issued_at timestamp with time zone NOT NULL
);


--
-- Name: prescription_item; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.prescription_item (
    item_id integer NOT NULL,
    rx_id integer NOT NULL,
    drug_id integer NOT NULL,
    dosage character varying(80) NOT NULL,
    quantity integer NOT NULL
);


--
-- Name: prescription_item_item_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.prescription_item_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: prescription_item_item_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.prescription_item_item_id_seq OWNED BY s01_hospital.prescription_item.item_id;


--
-- Name: prescription_rx_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.prescription_rx_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: prescription_rx_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.prescription_rx_id_seq OWNED BY s01_hospital.prescription.rx_id;


--
-- Name: triage_assessment; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital.triage_assessment (
    triage_id integer NOT NULL,
    appt_id integer NOT NULL,
    symptoms jsonb NOT NULL,
    ai_urgency character varying(12) NOT NULL,
    ai_clinic character varying(60) NOT NULL,
    final_urgency character varying(12) NOT NULL,
    reviewed_by integer
);


--
-- Name: COLUMN triage_assessment.ai_urgency; Type: COMMENT; Schema: s01_hospital; Owner: -
--

COMMENT ON COLUMN s01_hospital.triage_assessment.ai_urgency IS 'Written by an AI module of System 01; reviewed as described in its definition.';


--
-- Name: COLUMN triage_assessment.ai_clinic; Type: COMMENT; Schema: s01_hospital; Owner: -
--

COMMENT ON COLUMN s01_hospital.triage_assessment.ai_clinic IS 'Written by an AI module of System 01; reviewed as described in its definition.';


--
-- Name: triage_assessment_triage_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.triage_assessment_triage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: triage_assessment_triage_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.triage_assessment_triage_id_seq OWNED BY s01_hospital.triage_assessment.triage_id;


--
-- Name: user; Type: TABLE; Schema: s01_hospital; Owner: -
--

CREATE TABLE s01_hospital."user" (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    phone character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s01_hospital; Owner: -
--

CREATE SEQUENCE s01_hospital.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s01_hospital; Owner: -
--

ALTER SEQUENCE s01_hospital.user_user_id_seq OWNED BY s01_hospital."user".user_id;


--
-- Name: crop_scan; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.crop_scan (
    scan_id integer NOT NULL,
    plot_id integer NOT NULL,
    image_url text NOT NULL,
    ai_label character varying(60) NOT NULL,
    ai_confidence numeric(4,3) NOT NULL,
    final_label character varying(60),
    verified_by integer
);


--
-- Name: COLUMN crop_scan.ai_label; Type: COMMENT; Schema: s02_agriculture; Owner: -
--

COMMENT ON COLUMN s02_agriculture.crop_scan.ai_label IS 'Written by an AI module of System 02; reviewed as described in its definition.';


--
-- Name: COLUMN crop_scan.ai_confidence; Type: COMMENT; Schema: s02_agriculture; Owner: -
--

COMMENT ON COLUMN s02_agriculture.crop_scan.ai_confidence IS 'Written by an AI module of System 02; reviewed as described in its definition.';


--
-- Name: crop_scan_scan_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.crop_scan_scan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: crop_scan_scan_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.crop_scan_scan_id_seq OWNED BY s02_agriculture.crop_scan.scan_id;


--
-- Name: farm_plot; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.farm_plot (
    plot_id integer NOT NULL,
    farmer_id integer NOT NULL,
    crop character varying(40) NOT NULL,
    acres numeric(6,2) NOT NULL,
    soil_type character varying(20) NOT NULL,
    gps point NOT NULL,
    planted_on date NOT NULL
);


--
-- Name: farm_plot_plot_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.farm_plot_plot_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: farm_plot_plot_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.farm_plot_plot_id_seq OWNED BY s02_agriculture.farm_plot.plot_id;


--
-- Name: farmer; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.farmer (
    farmer_id integer NOT NULL,
    user_id integer NOT NULL,
    cooperative character varying(80),
    language character varying(10) NOT NULL
);


--
-- Name: farmer_farmer_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.farmer_farmer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: farmer_farmer_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.farmer_farmer_id_seq OWNED BY s02_agriculture.farmer.farmer_id;


--
-- Name: harvest_booking; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.harvest_booking (
    booking_id integer NOT NULL,
    forecast_id integer NOT NULL,
    buyer_id integer NOT NULL,
    tonnes numeric(6,2) NOT NULL,
    price_per_t numeric(10,2) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: harvest_booking_booking_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.harvest_booking_booking_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: harvest_booking_booking_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.harvest_booking_booking_id_seq OWNED BY s02_agriculture.harvest_booking.booking_id;


--
-- Name: irrigation_log; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.irrigation_log (
    log_id integer NOT NULL,
    plot_id integer NOT NULL,
    day date NOT NULL,
    rain_mm numeric(5,1) NOT NULL,
    ai_water_l integer NOT NULL
);


--
-- Name: COLUMN irrigation_log.ai_water_l; Type: COMMENT; Schema: s02_agriculture; Owner: -
--

COMMENT ON COLUMN s02_agriculture.irrigation_log.ai_water_l IS 'Written by an AI module of System 02; reviewed as described in its definition.';


--
-- Name: irrigation_log_log_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.irrigation_log_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: irrigation_log_log_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.irrigation_log_log_id_seq OWNED BY s02_agriculture.irrigation_log.log_id;


--
-- Name: treatment; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.treatment (
    treatment_id integer NOT NULL,
    scan_id integer NOT NULL,
    product character varying(80) NOT NULL,
    dosage character varying(80) NOT NULL,
    apply_by date NOT NULL
);


--
-- Name: treatment_treatment_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.treatment_treatment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: treatment_treatment_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.treatment_treatment_id_seq OWNED BY s02_agriculture.treatment.treatment_id;


--
-- Name: user; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture."user" (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    region character varying(40) NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.user_user_id_seq OWNED BY s02_agriculture."user".user_id;


--
-- Name: yield_forecast; Type: TABLE; Schema: s02_agriculture; Owner: -
--

CREATE TABLE s02_agriculture.yield_forecast (
    forecast_id integer NOT NULL,
    plot_id integer NOT NULL,
    est_tonnes numeric(6,2) NOT NULL,
    harvest_date date NOT NULL,
    model_version character varying(20) NOT NULL
);


--
-- Name: COLUMN yield_forecast.est_tonnes; Type: COMMENT; Schema: s02_agriculture; Owner: -
--

COMMENT ON COLUMN s02_agriculture.yield_forecast.est_tonnes IS 'Written by an AI module of System 02; reviewed as described in its definition.';


--
-- Name: yield_forecast_forecast_id_seq; Type: SEQUENCE; Schema: s02_agriculture; Owner: -
--

CREATE SEQUENCE s02_agriculture.yield_forecast_forecast_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: yield_forecast_forecast_id_seq; Type: SEQUENCE OWNED BY; Schema: s02_agriculture; Owner: -
--

ALTER SEQUENCE s02_agriculture.yield_forecast_forecast_id_seq OWNED BY s02_agriculture.yield_forecast.forecast_id;


--
-- Name: customer; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.customer (
    customer_id integer NOT NULL,
    name character varying(120) NOT NULL,
    phone character varying(20) NOT NULL,
    address text NOT NULL
);


--
-- Name: customer_customer_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.customer_customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: customer_customer_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.customer_customer_id_seq OWNED BY s03_logistics.customer.customer_id;


--
-- Name: delivery_order; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.delivery_order (
    order_id integer NOT NULL,
    customer_id integer NOT NULL,
    tracking_no character varying(12) NOT NULL,
    gps point NOT NULL,
    weight_kg numeric(7,1) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: delivery_order_order_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.delivery_order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: delivery_order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.delivery_order_order_id_seq OWNED BY s03_logistics.delivery_order.order_id;


--
-- Name: driver; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.driver (
    driver_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    license_no character varying(30) NOT NULL,
    phone character varying(20) NOT NULL,
    safety_score numeric(4,1) NOT NULL
);


--
-- Name: COLUMN driver.safety_score; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.driver.safety_score IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: driver_driver_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.driver_driver_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: driver_driver_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.driver_driver_id_seq OWNED BY s03_logistics.driver.driver_id;


--
-- Name: maintenance_alert; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.maintenance_alert (
    alert_id integer NOT NULL,
    vehicle_id integer NOT NULL,
    component character varying(40) NOT NULL,
    risk_score numeric(4,2) NOT NULL,
    status character varying(20) NOT NULL,
    service_date date
);


--
-- Name: COLUMN maintenance_alert.risk_score; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.maintenance_alert.risk_score IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: maintenance_alert_alert_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.maintenance_alert_alert_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: maintenance_alert_alert_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.maintenance_alert_alert_id_seq OWNED BY s03_logistics.maintenance_alert.alert_id;


--
-- Name: telemetry; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.telemetry (
    reading_id bigint NOT NULL,
    vehicle_id integer NOT NULL,
    recorded_at timestamp with time zone NOT NULL,
    engine_temp_c numeric(4,1) NOT NULL,
    brake_wear_pct numeric(4,1) NOT NULL,
    harsh_brakes smallint NOT NULL
);


--
-- Name: telemetry_reading_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.telemetry_reading_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: telemetry_reading_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.telemetry_reading_id_seq OWNED BY s03_logistics.telemetry.reading_id;


--
-- Name: trip; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.trip (
    trip_id integer NOT NULL,
    vehicle_id integer NOT NULL,
    driver_id integer NOT NULL,
    trip_date date NOT NULL,
    planned_km numeric(6,1) NOT NULL,
    km_saved numeric(6,1) NOT NULL
);


--
-- Name: COLUMN trip.planned_km; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.trip.planned_km IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: COLUMN trip.km_saved; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.trip.km_saved IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: trip_stop; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.trip_stop (
    stop_id integer NOT NULL,
    trip_id integer NOT NULL,
    order_id integer NOT NULL,
    sequence smallint NOT NULL,
    eta timestamp with time zone NOT NULL,
    delivered_to character varying(80)
);


--
-- Name: COLUMN trip_stop.sequence; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.trip_stop.sequence IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: COLUMN trip_stop.eta; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.trip_stop.eta IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: trip_stop_stop_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.trip_stop_stop_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: trip_stop_stop_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.trip_stop_stop_id_seq OWNED BY s03_logistics.trip_stop.stop_id;


--
-- Name: trip_trip_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.trip_trip_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: trip_trip_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.trip_trip_id_seq OWNED BY s03_logistics.trip.trip_id;


--
-- Name: vehicle; Type: TABLE; Schema: s03_logistics; Owner: -
--

CREATE TABLE s03_logistics.vehicle (
    vehicle_id integer NOT NULL,
    plate_no character varying(15) NOT NULL,
    model character varying(60) NOT NULL,
    capacity_kg integer NOT NULL,
    odometer_km integer NOT NULL,
    health_score numeric(4,1) NOT NULL
);


--
-- Name: COLUMN vehicle.health_score; Type: COMMENT; Schema: s03_logistics; Owner: -
--

COMMENT ON COLUMN s03_logistics.vehicle.health_score IS 'Written by an AI module of System 03; reviewed as described in its definition.';


--
-- Name: vehicle_vehicle_id_seq; Type: SEQUENCE; Schema: s03_logistics; Owner: -
--

CREATE SEQUENCE s03_logistics.vehicle_vehicle_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vehicle_vehicle_id_seq; Type: SEQUENCE OWNED BY; Schema: s03_logistics; Owner: -
--

ALTER SEQUENCE s03_logistics.vehicle_vehicle_id_seq OWNED BY s03_logistics.vehicle.vehicle_id;


--
-- Name: course; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.course (
    course_id integer NOT NULL,
    code character varying(12) NOT NULL,
    title character varying(120) NOT NULL,
    lecturer_id integer NOT NULL
);


--
-- Name: course_course_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.course_course_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: course_course_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.course_course_id_seq OWNED BY s04_elearning.course.course_id;


--
-- Name: enrolment; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.enrolment (
    enrol_id integer NOT NULL,
    user_id integer NOT NULL,
    course_id integer NOT NULL,
    risk_score numeric(4,3) NOT NULL,
    risk_updated date NOT NULL
);


--
-- Name: COLUMN enrolment.risk_score; Type: COMMENT; Schema: s04_elearning; Owner: -
--

COMMENT ON COLUMN s04_elearning.enrolment.risk_score IS 'Written by an AI module of System 04; reviewed as described in its definition.';


--
-- Name: enrolment_enrol_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.enrolment_enrol_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: enrolment_enrol_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.enrolment_enrol_id_seq OWNED BY s04_elearning.enrolment.enrol_id;


--
-- Name: intervention; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.intervention (
    intervention_id integer NOT NULL,
    enrol_id integer NOT NULL,
    advisor_id integer NOT NULL,
    action character varying(60) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: intervention_intervention_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.intervention_intervention_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: intervention_intervention_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.intervention_intervention_id_seq OWNED BY s04_elearning.intervention.intervention_id;


--
-- Name: note_passage; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.note_passage (
    passage_id integer NOT NULL,
    course_id integer NOT NULL,
    slide_no smallint NOT NULL,
    text text NOT NULL,
    tfidf jsonb NOT NULL
);


--
-- Name: COLUMN note_passage.tfidf; Type: COMMENT; Schema: s04_elearning; Owner: -
--

COMMENT ON COLUMN s04_elearning.note_passage.tfidf IS 'Written by an AI module of System 04; reviewed as described in its definition.';


--
-- Name: note_passage_passage_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.note_passage_passage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: note_passage_passage_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.note_passage_passage_id_seq OWNED BY s04_elearning.note_passage.passage_id;


--
-- Name: question; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.question (
    question_id integer NOT NULL,
    course_id integer NOT NULL,
    topic character varying(40) NOT NULL,
    stem text NOT NULL,
    difficulty_b numeric(4,2) NOT NULL
);


--
-- Name: question_question_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.question_question_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: question_question_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.question_question_id_seq OWNED BY s04_elearning.question.question_id;


--
-- Name: quiz_attempt; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.quiz_attempt (
    attempt_id integer NOT NULL,
    enrol_id integer NOT NULL,
    started_at timestamp with time zone NOT NULL,
    ability_theta numeric(4,2) NOT NULL,
    mastery_pct numeric(4,1) NOT NULL
);


--
-- Name: COLUMN quiz_attempt.ability_theta; Type: COMMENT; Schema: s04_elearning; Owner: -
--

COMMENT ON COLUMN s04_elearning.quiz_attempt.ability_theta IS 'Written by an AI module of System 04; reviewed as described in its definition.';


--
-- Name: COLUMN quiz_attempt.mastery_pct; Type: COMMENT; Schema: s04_elearning; Owner: -
--

COMMENT ON COLUMN s04_elearning.quiz_attempt.mastery_pct IS 'Written by an AI module of System 04; reviewed as described in its definition.';


--
-- Name: quiz_attempt_attempt_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.quiz_attempt_attempt_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quiz_attempt_attempt_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.quiz_attempt_attempt_id_seq OWNED BY s04_elearning.quiz_attempt.attempt_id;


--
-- Name: response; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.response (
    response_id integer NOT NULL,
    attempt_id integer NOT NULL,
    question_id integer NOT NULL,
    answer text NOT NULL,
    ai_mark numeric(4,1) NOT NULL,
    final_mark numeric(4,1)
);


--
-- Name: COLUMN response.ai_mark; Type: COMMENT; Schema: s04_elearning; Owner: -
--

COMMENT ON COLUMN s04_elearning.response.ai_mark IS 'Written by an AI module of System 04; reviewed as described in its definition.';


--
-- Name: response_response_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.response_response_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: response_response_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.response_response_id_seq OWNED BY s04_elearning.response.response_id;


--
-- Name: tutor_chat; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning.tutor_chat (
    chat_id integer NOT NULL,
    enrol_id integer NOT NULL,
    question text NOT NULL,
    cited_passage integer
);


--
-- Name: tutor_chat_chat_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.tutor_chat_chat_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tutor_chat_chat_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.tutor_chat_chat_id_seq OWNED BY s04_elearning.tutor_chat.chat_id;


--
-- Name: user; Type: TABLE; Schema: s04_elearning; Owner: -
--

CREATE TABLE s04_elearning."user" (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s04_elearning; Owner: -
--

CREATE SEQUENCE s04_elearning.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s04_elearning; Owner: -
--

ALTER SEQUENCE s04_elearning.user_user_id_seq OWNED BY s04_elearning."user".user_id;


--
-- Name: applicant; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.applicant (
    applicant_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    ghana_card_no character varying(16) NOT NULL,
    phone character varying(20) NOT NULL,
    business_type character varying(60) NOT NULL
);


--
-- Name: applicant_applicant_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.applicant_applicant_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: applicant_applicant_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.applicant_applicant_id_seq OWNED BY s05_microfinance.applicant.applicant_id;


--
-- Name: document; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.document (
    doc_id integer NOT NULL,
    applicant_id integer NOT NULL,
    doc_type character varying(30) NOT NULL,
    file_url text NOT NULL,
    checks_passed boolean NOT NULL
);


--
-- Name: COLUMN document.checks_passed; Type: COMMENT; Schema: s05_microfinance; Owner: -
--

COMMENT ON COLUMN s05_microfinance.document.checks_passed IS 'Written by an AI module of System 05; reviewed as described in its definition.';


--
-- Name: document_doc_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.document_doc_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: document_doc_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.document_doc_id_seq OWNED BY s05_microfinance.document.doc_id;


--
-- Name: loan_application; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.loan_application (
    loan_id integer NOT NULL,
    applicant_id integer NOT NULL,
    requested_amt numeric(10,2) NOT NULL,
    term_weeks smallint NOT NULL,
    purpose character varying(120) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: loan_application_loan_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.loan_application_loan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: loan_application_loan_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.loan_application_loan_id_seq OWNED BY s05_microfinance.loan_application.loan_id;


--
-- Name: policy; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.policy (
    policy_id integer NOT NULL,
    min_score smallint NOT NULL,
    max_instalment_pct numeric(4,1) NOT NULL,
    set_by integer NOT NULL,
    effective_from date NOT NULL
);


--
-- Name: policy_policy_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.policy_policy_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: policy_policy_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.policy_policy_id_seq OWNED BY s05_microfinance.policy.policy_id;


--
-- Name: repayment; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.repayment (
    pay_id integer NOT NULL,
    loan_id integer NOT NULL,
    due_date date NOT NULL,
    amount_due numeric(10,2) NOT NULL,
    amount_paid numeric(10,2) NOT NULL,
    late_risk numeric(4,3) NOT NULL
);


--
-- Name: COLUMN repayment.late_risk; Type: COMMENT; Schema: s05_microfinance; Owner: -
--

COMMENT ON COLUMN s05_microfinance.repayment.late_risk IS 'Written by an AI module of System 05; reviewed as described in its definition.';


--
-- Name: repayment_pay_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.repayment_pay_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: repayment_pay_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.repayment_pay_id_seq OWNED BY s05_microfinance.repayment.pay_id;


--
-- Name: risk_report; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.risk_report (
    report_id integer NOT NULL,
    loan_id integer NOT NULL,
    ai_score smallint NOT NULL,
    ai_safe_limit numeric(10,2) NOT NULL,
    officer_id integer,
    decision character varying(20) NOT NULL,
    reason text
);


--
-- Name: COLUMN risk_report.ai_score; Type: COMMENT; Schema: s05_microfinance; Owner: -
--

COMMENT ON COLUMN s05_microfinance.risk_report.ai_score IS 'Written by an AI module of System 05; reviewed as described in its definition.';


--
-- Name: COLUMN risk_report.ai_safe_limit; Type: COMMENT; Schema: s05_microfinance; Owner: -
--

COMMENT ON COLUMN s05_microfinance.risk_report.ai_safe_limit IS 'Written by an AI module of System 05; reviewed as described in its definition.';


--
-- Name: risk_report_report_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.risk_report_report_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: risk_report_report_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.risk_report_report_id_seq OWNED BY s05_microfinance.risk_report.report_id;


--
-- Name: staff; Type: TABLE; Schema: s05_microfinance; Owner: -
--

CREATE TABLE s05_microfinance.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s05_microfinance; Owner: -
--

CREATE SEQUENCE s05_microfinance.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s05_microfinance; Owner: -
--

ALTER SEQUENCE s05_microfinance.staff_staff_id_seq OWNED BY s05_microfinance.staff.staff_id;


--
-- Name: customer_order; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.customer_order (
    order_id integer NOT NULL,
    table_id integer NOT NULL,
    status character varying(20) NOT NULL,
    total numeric(9,2) NOT NULL,
    paid_ref character varying(40),
    created_at timestamp with time zone NOT NULL
);


--
-- Name: customer_order_order_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.customer_order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: customer_order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.customer_order_order_id_seq OWNED BY s06_restaurant.customer_order.order_id;


--
-- Name: dining_table; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.dining_table (
    table_id integer NOT NULL,
    label character varying(10) NOT NULL,
    seats smallint NOT NULL,
    qr_token character varying(40) NOT NULL
);


--
-- Name: dining_table_table_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.dining_table_table_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: dining_table_table_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.dining_table_table_id_seq OWNED BY s06_restaurant.dining_table.table_id;


--
-- Name: ingredient; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.ingredient (
    ingredient_id integer NOT NULL,
    name character varying(60) NOT NULL,
    unit character varying(10) NOT NULL,
    unit_cost numeric(8,2) NOT NULL,
    stock_qty numeric(8,2) NOT NULL,
    need_tomorrow numeric(8,2) NOT NULL
);


--
-- Name: COLUMN ingredient.need_tomorrow; Type: COMMENT; Schema: s06_restaurant; Owner: -
--

COMMENT ON COLUMN s06_restaurant.ingredient.need_tomorrow IS 'Written by an AI module of System 06; reviewed as described in its definition.';


--
-- Name: ingredient_ingredient_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.ingredient_ingredient_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ingredient_ingredient_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.ingredient_ingredient_id_seq OWNED BY s06_restaurant.ingredient.ingredient_id;


--
-- Name: menu_item; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.menu_item (
    item_id integer NOT NULL,
    name character varying(80) NOT NULL,
    category character varying(30) NOT NULL,
    price numeric(8,2) NOT NULL,
    cook_minutes smallint NOT NULL,
    allergens character varying(80)
);


--
-- Name: menu_item_item_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.menu_item_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: menu_item_item_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.menu_item_item_id_seq OWNED BY s06_restaurant.menu_item.item_id;


--
-- Name: order_item; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.order_item (
    order_item_id integer NOT NULL,
    order_id integer NOT NULL,
    item_id integer NOT NULL,
    qty smallint NOT NULL,
    fire_at timestamp with time zone NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: COLUMN order_item.fire_at; Type: COMMENT; Schema: s06_restaurant; Owner: -
--

COMMENT ON COLUMN s06_restaurant.order_item.fire_at IS 'Written by an AI module of System 06; reviewed as described in its definition.';


--
-- Name: order_item_order_item_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.order_item_order_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_item_order_item_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.order_item_order_item_id_seq OWNED BY s06_restaurant.order_item.order_item_id;


--
-- Name: purchase_order; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.purchase_order (
    po_id integer NOT NULL,
    ingredient_id integer NOT NULL,
    qty numeric(8,2) NOT NULL,
    suggested_qty numeric(8,2) NOT NULL,
    approved_by integer,
    status character varying(20) NOT NULL
);


--
-- Name: COLUMN purchase_order.suggested_qty; Type: COMMENT; Schema: s06_restaurant; Owner: -
--

COMMENT ON COLUMN s06_restaurant.purchase_order.suggested_qty IS 'Written by an AI module of System 06; reviewed as described in its definition.';


--
-- Name: purchase_order_po_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.purchase_order_po_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: purchase_order_po_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.purchase_order_po_id_seq OWNED BY s06_restaurant.purchase_order.po_id;


--
-- Name: recipe_line; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.recipe_line (
    line_id integer NOT NULL,
    item_id integer NOT NULL,
    ingredient_id integer NOT NULL,
    qty_per_portion numeric(6,3) NOT NULL
);


--
-- Name: recipe_line_line_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.recipe_line_line_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: recipe_line_line_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.recipe_line_line_id_seq OWNED BY s06_restaurant.recipe_line.line_id;


--
-- Name: staff; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.staff_staff_id_seq OWNED BY s06_restaurant.staff.staff_id;


--
-- Name: waste_log; Type: TABLE; Schema: s06_restaurant; Owner: -
--

CREATE TABLE s06_restaurant.waste_log (
    waste_id integer NOT NULL,
    ingredient_id integer NOT NULL,
    qty numeric(8,2) NOT NULL,
    reason character varying(30) NOT NULL,
    logged_by integer NOT NULL
);


--
-- Name: waste_log_waste_id_seq; Type: SEQUENCE; Schema: s06_restaurant; Owner: -
--

CREATE SEQUENCE s06_restaurant.waste_log_waste_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: waste_log_waste_id_seq; Type: SEQUENCE OWNED BY; Schema: s06_restaurant; Owner: -
--

ALTER SEQUENCE s06_restaurant.waste_log_waste_id_seq OWNED BY s06_restaurant.waste_log.waste_id;


--
-- Name: action_plan; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.action_plan (
    plan_id integer NOT NULL,
    employee_id integer NOT NULL,
    owner_id integer NOT NULL,
    action character varying(80) NOT NULL,
    due_date date NOT NULL
);


--
-- Name: action_plan_plan_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.action_plan_plan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: action_plan_plan_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.action_plan_plan_id_seq OWNED BY s07_recruitment.action_plan.plan_id;


--
-- Name: application; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.application (
    application_id integer NOT NULL,
    job_id integer NOT NULL,
    candidate_id integer NOT NULL,
    match_score smallint NOT NULL,
    screen_score smallint NOT NULL,
    status character varying(20) NOT NULL,
    reason text
);


--
-- Name: COLUMN application.match_score; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.application.match_score IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: COLUMN application.screen_score; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.application.screen_score IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: application_application_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.application_application_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: application_application_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.application_application_id_seq OWNED BY s07_recruitment.application.application_id;


--
-- Name: candidate; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.candidate (
    candidate_id integer NOT NULL,
    user_id integer NOT NULL,
    cv_text text NOT NULL,
    skills text[] NOT NULL,
    years_exp numeric(4,1) NOT NULL
);


--
-- Name: COLUMN candidate.skills; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.candidate.skills IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: COLUMN candidate.years_exp; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.candidate.years_exp IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: candidate_candidate_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.candidate_candidate_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: candidate_candidate_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.candidate_candidate_id_seq OWNED BY s07_recruitment.candidate.candidate_id;


--
-- Name: employee; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.employee (
    employee_id integer NOT NULL,
    department character varying(60) NOT NULL,
    tenure_years numeric(4,1) NOT NULL,
    overtime_hrs numeric(5,1) NOT NULL,
    satisfaction numeric(2,1) NOT NULL,
    attrition_risk numeric(4,3) NOT NULL
);


--
-- Name: COLUMN employee.attrition_risk; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.employee.attrition_risk IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: employee_employee_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.employee_employee_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: employee_employee_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.employee_employee_id_seq OWNED BY s07_recruitment.employee.employee_id;


--
-- Name: interview; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.interview (
    interview_id integer NOT NULL,
    application_id integer NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    panel text NOT NULL,
    outcome character varying(20)
);


--
-- Name: interview_interview_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.interview_interview_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: interview_interview_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.interview_interview_id_seq OWNED BY s07_recruitment.interview.interview_id;


--
-- Name: job; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment.job (
    job_id integer NOT NULL,
    recruiter_id integer NOT NULL,
    title character varying(120) NOT NULL,
    required_skills text[] NOT NULL,
    min_years smallint NOT NULL,
    bias_score smallint NOT NULL
);


--
-- Name: COLUMN job.bias_score; Type: COMMENT; Schema: s07_recruitment; Owner: -
--

COMMENT ON COLUMN s07_recruitment.job.bias_score IS 'Written by an AI module of System 07; reviewed as described in its definition.';


--
-- Name: job_job_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.job_job_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: job_job_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.job_job_id_seq OWNED BY s07_recruitment.job.job_id;


--
-- Name: user; Type: TABLE; Schema: s07_recruitment; Owner: -
--

CREATE TABLE s07_recruitment."user" (
    user_id integer NOT NULL,
    email character varying(160) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s07_recruitment; Owner: -
--

CREATE SEQUENCE s07_recruitment.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s07_recruitment; Owner: -
--

ALTER SEQUENCE s07_recruitment.user_user_id_seq OWNED BY s07_recruitment."user".user_id;


--
-- Name: area; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.area (
    area_id integer NOT NULL,
    name character varying(60) NOT NULL,
    is_prime boolean NOT NULL,
    km_to_cbd numeric(5,1) NOT NULL
);


--
-- Name: area_area_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.area_area_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: area_area_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.area_area_id_seq OWNED BY s08_real_estate.area.area_id;


--
-- Name: listing; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.listing (
    listing_id integer NOT NULL,
    owner_id integer NOT NULL,
    area_id integer NOT NULL,
    bedrooms smallint NOT NULL,
    floor_sqm smallint NOT NULL,
    asking_rent numeric(10,2) NOT NULL,
    advance_months smallint NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: listing_listing_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.listing_listing_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: listing_listing_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.listing_listing_id_seq OWNED BY s08_real_estate.listing.listing_id;


--
-- Name: photo; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.photo (
    photo_id integer NOT NULL,
    listing_id integer NOT NULL,
    url text NOT NULL,
    ahash character(16) NOT NULL,
    brightness smallint NOT NULL,
    sharpness numeric(7,1) NOT NULL
);


--
-- Name: COLUMN photo.ahash; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.photo.ahash IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: COLUMN photo.brightness; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.photo.brightness IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: COLUMN photo.sharpness; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.photo.sharpness IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: photo_photo_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.photo_photo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: photo_photo_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.photo_photo_id_seq OWNED BY s08_real_estate.photo.photo_id;


--
-- Name: review; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.review (
    review_id integer NOT NULL,
    listing_id integer NOT NULL,
    valuer_id integer NOT NULL,
    decision character varying(20) NOT NULL,
    reason text NOT NULL
);


--
-- Name: review_review_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.review_review_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_review_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.review_review_id_seq OWNED BY s08_real_estate.review.review_id;


--
-- Name: user; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate."user" (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL
);


--
-- Name: user_user_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.user_user_id_seq OWNED BY s08_real_estate."user".user_id;


--
-- Name: valuation; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.valuation (
    valuation_id integer NOT NULL,
    listing_id integer NOT NULL,
    fair_rent numeric(10,2) NOT NULL,
    low numeric(10,2) NOT NULL,
    high numeric(10,2) NOT NULL,
    model_version character varying(20) NOT NULL
);


--
-- Name: COLUMN valuation.fair_rent; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.valuation.fair_rent IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: COLUMN valuation.low; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.valuation.low IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: COLUMN valuation.high; Type: COMMENT; Schema: s08_real_estate; Owner: -
--

COMMENT ON COLUMN s08_real_estate.valuation.high IS 'Written by an AI module of System 08; reviewed as described in its definition.';


--
-- Name: valuation_valuation_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.valuation_valuation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: valuation_valuation_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.valuation_valuation_id_seq OWNED BY s08_real_estate.valuation.valuation_id;


--
-- Name: viewing; Type: TABLE; Schema: s08_real_estate; Owner: -
--

CREATE TABLE s08_real_estate.viewing (
    viewing_id integer NOT NULL,
    listing_id integer NOT NULL,
    tenant_id integer NOT NULL,
    requested_for timestamp with time zone NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: viewing_viewing_id_seq; Type: SEQUENCE; Schema: s08_real_estate; Owner: -
--

CREATE SEQUENCE s08_real_estate.viewing_viewing_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: viewing_viewing_id_seq; Type: SEQUENCE OWNED BY; Schema: s08_real_estate; Owner: -
--

ALTER SEQUENCE s08_real_estate.viewing_viewing_id_seq OWNED BY s08_real_estate.viewing.viewing_id;


--
-- Name: batch; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.batch (
    batch_id integer NOT NULL,
    order_id integer NOT NULL,
    line_speed smallint NOT NULL,
    syrup_temp numeric(4,1) NOT NULL,
    defect_rate numeric(5,4) NOT NULL,
    qa_status character varying(20) NOT NULL
);


--
-- Name: batch_batch_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.batch_batch_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: batch_batch_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.batch_batch_id_seq OWNED BY s09_manufacturing.batch.batch_id;


--
-- Name: employee; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.employee (
    employee_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: employee_employee_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.employee_employee_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: employee_employee_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.employee_employee_id_seq OWNED BY s09_manufacturing.employee.employee_id;


--
-- Name: inspection; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.inspection (
    inspection_id bigint NOT NULL,
    batch_id integer NOT NULL,
    fill_pct numeric(5,1) NOT NULL,
    cap_present boolean NOT NULL,
    ai_verdict character varying(10) NOT NULL,
    qa_verdict character varying(10)
);


--
-- Name: COLUMN inspection.fill_pct; Type: COMMENT; Schema: s09_manufacturing; Owner: -
--

COMMENT ON COLUMN s09_manufacturing.inspection.fill_pct IS 'Written by an AI module of System 09; reviewed as described in its definition.';


--
-- Name: COLUMN inspection.cap_present; Type: COMMENT; Schema: s09_manufacturing; Owner: -
--

COMMENT ON COLUMN s09_manufacturing.inspection.cap_present IS 'Written by an AI module of System 09; reviewed as described in its definition.';


--
-- Name: COLUMN inspection.ai_verdict; Type: COMMENT; Schema: s09_manufacturing; Owner: -
--

COMMENT ON COLUMN s09_manufacturing.inspection.ai_verdict IS 'Written by an AI module of System 09; reviewed as described in its definition.';


--
-- Name: inspection_inspection_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.inspection_inspection_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inspection_inspection_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.inspection_inspection_id_seq OWNED BY s09_manufacturing.inspection.inspection_id;


--
-- Name: machine; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.machine (
    machine_id integer NOT NULL,
    name character varying(60) NOT NULL,
    line_no smallint NOT NULL,
    last_service timestamp with time zone NOT NULL,
    failure_prob numeric(4,3) NOT NULL
);


--
-- Name: COLUMN machine.failure_prob; Type: COMMENT; Schema: s09_manufacturing; Owner: -
--

COMMENT ON COLUMN s09_manufacturing.machine.failure_prob IS 'Written by an AI module of System 09; reviewed as described in its definition.';


--
-- Name: machine_machine_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.machine_machine_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: machine_machine_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.machine_machine_id_seq OWNED BY s09_manufacturing.machine.machine_id;


--
-- Name: production_order; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.production_order (
    order_id integer NOT NULL,
    product character varying(60) NOT NULL,
    bottle_ml smallint NOT NULL,
    quantity integer NOT NULL,
    due_at timestamp with time zone NOT NULL,
    sequence_no smallint NOT NULL
);


--
-- Name: COLUMN production_order.sequence_no; Type: COMMENT; Schema: s09_manufacturing; Owner: -
--

COMMENT ON COLUMN s09_manufacturing.production_order.sequence_no IS 'Written by an AI module of System 09; reviewed as described in its definition.';


--
-- Name: production_order_order_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.production_order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: production_order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.production_order_order_id_seq OWNED BY s09_manufacturing.production_order.order_id;


--
-- Name: sensor_reading; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.sensor_reading (
    reading_id bigint NOT NULL,
    machine_id integer NOT NULL,
    recorded_at timestamp with time zone NOT NULL,
    vibration_rms numeric(5,2) NOT NULL,
    bearing_temp numeric(4,1) NOT NULL,
    current_a numeric(4,1) NOT NULL
);


--
-- Name: sensor_reading_reading_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.sensor_reading_reading_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sensor_reading_reading_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.sensor_reading_reading_id_seq OWNED BY s09_manufacturing.sensor_reading.reading_id;


--
-- Name: work_order; Type: TABLE; Schema: s09_manufacturing; Owner: -
--

CREATE TABLE s09_manufacturing.work_order (
    wo_id integer NOT NULL,
    machine_id integer NOT NULL,
    raised_by integer NOT NULL,
    task character varying(120) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: work_order_wo_id_seq; Type: SEQUENCE; Schema: s09_manufacturing; Owner: -
--

CREATE SEQUENCE s09_manufacturing.work_order_wo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: work_order_wo_id_seq; Type: SEQUENCE OWNED BY; Schema: s09_manufacturing; Owner: -
--

ALTER SEQUENCE s09_manufacturing.work_order_wo_id_seq OWNED BY s09_manufacturing.work_order.wo_id;


--
-- Name: daily_rate; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.daily_rate (
    rate_id integer NOT NULL,
    type_id integer NOT NULL,
    stay_date date NOT NULL,
    forecast_occ numeric(4,3) NOT NULL,
    recommended numeric(8,2) NOT NULL,
    approved numeric(8,2)
);


--
-- Name: COLUMN daily_rate.forecast_occ; Type: COMMENT; Schema: s10_hotel; Owner: -
--

COMMENT ON COLUMN s10_hotel.daily_rate.forecast_occ IS 'Written by an AI module of System 10; reviewed as described in its definition.';


--
-- Name: COLUMN daily_rate.recommended; Type: COMMENT; Schema: s10_hotel; Owner: -
--

COMMENT ON COLUMN s10_hotel.daily_rate.recommended IS 'Written by an AI module of System 10; reviewed as described in its definition.';


--
-- Name: daily_rate_rate_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.daily_rate_rate_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: daily_rate_rate_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.daily_rate_rate_id_seq OWNED BY s10_hotel.daily_rate.rate_id;


--
-- Name: guest; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.guest (
    guest_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    vip boolean NOT NULL
);


--
-- Name: guest_guest_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.guest_guest_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: guest_guest_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.guest_guest_id_seq OWNED BY s10_hotel.guest.guest_id;


--
-- Name: payment; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.payment (
    payment_id integer NOT NULL,
    reservation_id integer NOT NULL,
    amount numeric(10,2) NOT NULL,
    momo_ref character varying(40) NOT NULL,
    status character varying(15) NOT NULL
);


--
-- Name: payment_payment_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.payment_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.payment_payment_id_seq OWNED BY s10_hotel.payment.payment_id;


--
-- Name: reservation; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.reservation (
    reservation_id integer NOT NULL,
    guest_id integer NOT NULL,
    type_id integer NOT NULL,
    room_no character varying(6),
    check_in date NOT NULL,
    nights smallint NOT NULL,
    status character varying(15) NOT NULL
);


--
-- Name: reservation_reservation_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.reservation_reservation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reservation_reservation_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.reservation_reservation_id_seq OWNED BY s10_hotel.reservation.reservation_id;


--
-- Name: room; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.room (
    room_no character varying(6) NOT NULL,
    type_id integer NOT NULL,
    status character varying(12) NOT NULL,
    clean_priority smallint
);


--
-- Name: COLUMN room.clean_priority; Type: COMMENT; Schema: s10_hotel; Owner: -
--

COMMENT ON COLUMN s10_hotel.room.clean_priority IS 'Written by an AI module of System 10; reviewed as described in its definition.';


--
-- Name: room_type; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.room_type (
    type_id integer NOT NULL,
    name character varying(40) NOT NULL,
    base_rate numeric(8,2) NOT NULL,
    floor_rate numeric(8,2) NOT NULL,
    ceiling_rate numeric(8,2) NOT NULL
);


--
-- Name: room_type_type_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.room_type_type_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: room_type_type_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.room_type_type_id_seq OWNED BY s10_hotel.room_type.type_id;


--
-- Name: service_request; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.service_request (
    request_id integer NOT NULL,
    reservation_id integer NOT NULL,
    text text NOT NULL,
    department character varying(20) NOT NULL,
    urgency character varying(10) NOT NULL,
    assigned_to integer,
    status character varying(12) NOT NULL
);


--
-- Name: COLUMN service_request.department; Type: COMMENT; Schema: s10_hotel; Owner: -
--

COMMENT ON COLUMN s10_hotel.service_request.department IS 'Written by an AI module of System 10; reviewed as described in its definition.';


--
-- Name: COLUMN service_request.urgency; Type: COMMENT; Schema: s10_hotel; Owner: -
--

COMMENT ON COLUMN s10_hotel.service_request.urgency IS 'Written by an AI module of System 10; reviewed as described in its definition.';


--
-- Name: service_request_request_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.service_request_request_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: service_request_request_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.service_request_request_id_seq OWNED BY s10_hotel.service_request.request_id;


--
-- Name: staff; Type: TABLE; Schema: s10_hotel; Owner: -
--

CREATE TABLE s10_hotel.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    department character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s10_hotel; Owner: -
--

CREATE SEQUENCE s10_hotel.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s10_hotel; Owner: -
--

ALTER SEQUENCE s10_hotel.staff_staff_id_seq OWNED BY s10_hotel.staff.staff_id;


--
-- Name: customer; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.customer (
    customer_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    budget_ghs numeric(8,2)
);


--
-- Name: customer_customer_id_seq; Type: SEQUENCE; Schema: s11_energy; Owner: -
--

CREATE SEQUENCE s11_energy.customer_customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: customer_customer_id_seq; Type: SEQUENCE OWNED BY; Schema: s11_energy; Owner: -
--

ALTER SEQUENCE s11_energy.customer_customer_id_seq OWNED BY s11_energy.customer.customer_id;


--
-- Name: feeder; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.feeder (
    feeder_id character varying(10) NOT NULL,
    name character varying(60) NOT NULL,
    capacity_mw numeric(5,2) NOT NULL
);


--
-- Name: inspection; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.inspection (
    inspection_id integer NOT NULL,
    meter_no character varying(12) NOT NULL,
    inspector_id integer NOT NULL,
    outcome character varying(20) NOT NULL,
    notes text NOT NULL
);


--
-- Name: inspection_inspection_id_seq; Type: SEQUENCE; Schema: s11_energy; Owner: -
--

CREATE SEQUENCE s11_energy.inspection_inspection_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: inspection_inspection_id_seq; Type: SEQUENCE OWNED BY; Schema: s11_energy; Owner: -
--

ALTER SEQUENCE s11_energy.inspection_inspection_id_seq OWNED BY s11_energy.inspection.inspection_id;


--
-- Name: meter; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.meter (
    meter_no character varying(12) NOT NULL,
    customer_id integer NOT NULL,
    transformer_id character varying(10) NOT NULL,
    theft_prob numeric(4,3) NOT NULL
);


--
-- Name: COLUMN meter.theft_prob; Type: COMMENT; Schema: s11_energy; Owner: -
--

COMMENT ON COLUMN s11_energy.meter.theft_prob IS 'Written by an AI module of System 11; reviewed as described in its definition.';


--
-- Name: outage_report; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.outage_report (
    report_id integer NOT NULL,
    meter_no character varying(12) NOT NULL,
    reported_at timestamp with time zone NOT NULL,
    located_device character varying(10),
    status character varying(15) NOT NULL
);


--
-- Name: COLUMN outage_report.located_device; Type: COMMENT; Schema: s11_energy; Owner: -
--

COMMENT ON COLUMN s11_energy.outage_report.located_device IS 'Written by an AI module of System 11; reviewed as described in its definition.';


--
-- Name: outage_report_report_id_seq; Type: SEQUENCE; Schema: s11_energy; Owner: -
--

CREATE SEQUENCE s11_energy.outage_report_report_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: outage_report_report_id_seq; Type: SEQUENCE OWNED BY; Schema: s11_energy; Owner: -
--

ALTER SEQUENCE s11_energy.outage_report_report_id_seq OWNED BY s11_energy.outage_report.report_id;


--
-- Name: reading; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.reading (
    reading_id bigint NOT NULL,
    meter_no character varying(12) NOT NULL,
    read_at timestamp with time zone NOT NULL,
    kwh numeric(8,3) NOT NULL,
    tamper_flag boolean NOT NULL
);


--
-- Name: reading_reading_id_seq; Type: SEQUENCE; Schema: s11_energy; Owner: -
--

CREATE SEQUENCE s11_energy.reading_reading_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reading_reading_id_seq; Type: SEQUENCE OWNED BY; Schema: s11_energy; Owner: -
--

ALTER SEQUENCE s11_energy.reading_reading_id_seq OWNED BY s11_energy.reading.reading_id;


--
-- Name: staff; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s11_energy; Owner: -
--

CREATE SEQUENCE s11_energy.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s11_energy; Owner: -
--

ALTER SEQUENCE s11_energy.staff_staff_id_seq OWNED BY s11_energy.staff.staff_id;


--
-- Name: transformer; Type: TABLE; Schema: s11_energy; Owner: -
--

CREATE TABLE s11_energy.transformer (
    transformer_id character varying(10) NOT NULL,
    feeder_id character varying(10) NOT NULL,
    rating_kva integer NOT NULL,
    loss_pct numeric(5,2) NOT NULL
);


--
-- Name: app_user; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.app_user (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: app_user_user_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.app_user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.app_user_user_id_seq OWNED BY s12_legal.app_user.user_id;


--
-- Name: clause; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.clause (
    clause_id integer NOT NULL,
    contract_id integer NOT NULL,
    clause_no character varying(10) NOT NULL,
    text text NOT NULL,
    risk_type character varying(40),
    risk_level character varying(10)
);


--
-- Name: COLUMN clause.risk_type; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.clause.risk_type IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: COLUMN clause.risk_level; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.clause.risk_level IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: clause_clause_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.clause_clause_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: clause_clause_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.clause_clause_id_seq OWNED BY s12_legal.clause.clause_id;


--
-- Name: contract; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.contract (
    contract_id integer NOT NULL,
    owner_id integer NOT NULL,
    title character varying(160) NOT NULL,
    counterparty character varying(120) NOT NULL,
    effective_date date NOT NULL,
    term_months smallint NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: COLUMN contract.effective_date; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.contract.effective_date IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: COLUMN contract.term_months; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.contract.term_months IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: contract_contract_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.contract_contract_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: contract_contract_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.contract_contract_id_seq OWNED BY s12_legal.contract.contract_id;


--
-- Name: contract_version; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.contract_version (
    version_id integer NOT NULL,
    contract_id integer NOT NULL,
    version_no smallint NOT NULL,
    file_ref character varying(255) NOT NULL,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: contract_version_version_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.contract_version_version_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: contract_version_version_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.contract_version_version_id_seq OWNED BY s12_legal.contract_version.version_id;


--
-- Name: obligation; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.obligation (
    obligation_id integer NOT NULL,
    contract_id integer,
    description character varying(255) NOT NULL,
    due_date date,
    recurrence character varying(20),
    status character varying(15) NOT NULL,
    evidence text
);


--
-- Name: COLUMN obligation.description; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.obligation.description IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: COLUMN obligation.due_date; Type: COMMENT; Schema: s12_legal; Owner: -
--

COMMENT ON COLUMN s12_legal.obligation.due_date IS 'Written by an AI module of System 12; reviewed as described in its definition.';


--
-- Name: obligation_obligation_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.obligation_obligation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: obligation_obligation_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.obligation_obligation_id_seq OWNED BY s12_legal.obligation.obligation_id;


--
-- Name: review_decision; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.review_decision (
    decision_id integer NOT NULL,
    clause_id integer NOT NULL,
    lawyer_id integer NOT NULL,
    std_id integer,
    decision character varying(20) NOT NULL,
    note text
);


--
-- Name: review_decision_decision_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.review_decision_decision_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_decision_decision_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.review_decision_decision_id_seq OWNED BY s12_legal.review_decision.decision_id;


--
-- Name: standard_clause; Type: TABLE; Schema: s12_legal; Owner: -
--

CREATE TABLE s12_legal.standard_clause (
    std_id integer NOT NULL,
    title character varying(120) NOT NULL,
    category character varying(40) NOT NULL,
    text text NOT NULL
);


--
-- Name: standard_clause_std_id_seq; Type: SEQUENCE; Schema: s12_legal; Owner: -
--

CREATE SEQUENCE s12_legal.standard_clause_std_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: standard_clause_std_id_seq; Type: SEQUENCE OWNED BY; Schema: s12_legal; Owner: -
--

ALTER SEQUENCE s12_legal.standard_clause_std_id_seq OWNED BY s12_legal.standard_clause.std_id;


--
-- Name: bin; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.bin (
    bin_id character varying(10) NOT NULL,
    area character varying(60) NOT NULL,
    lat numeric(9,6) NOT NULL,
    lng numeric(9,6) NOT NULL,
    households smallint NOT NULL,
    commercial boolean NOT NULL,
    daily_fill_pct numeric(5,1) NOT NULL
);


--
-- Name: COLUMN bin.daily_fill_pct; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.bin.daily_fill_pct IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: citizen; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.citizen (
    citizen_id integer NOT NULL,
    phone character varying(15) NOT NULL,
    area character varying(60) NOT NULL
);


--
-- Name: citizen_citizen_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.citizen_citizen_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: citizen_citizen_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.citizen_citizen_id_seq OWNED BY s13_waste.citizen.citizen_id;


--
-- Name: dumping_report; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.dumping_report (
    report_id integer NOT NULL,
    citizen_id integer NOT NULL,
    lat numeric(9,6) NOT NULL,
    lng numeric(9,6) NOT NULL,
    size character varying(10) NOT NULL,
    hotspot_no integer,
    status character varying(15) NOT NULL
);


--
-- Name: COLUMN dumping_report.hotspot_no; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.dumping_report.hotspot_no IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: dumping_report_report_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.dumping_report_report_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: dumping_report_report_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.dumping_report_report_id_seq OWNED BY s13_waste.dumping_report.report_id;


--
-- Name: fill_reading; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.fill_reading (
    reading_id bigint NOT NULL,
    bin_id character varying(10) NOT NULL,
    read_at timestamp with time zone NOT NULL,
    fill_pct numeric(5,1) NOT NULL
);


--
-- Name: fill_reading_reading_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.fill_reading_reading_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fill_reading_reading_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.fill_reading_reading_id_seq OWNED BY s13_waste.fill_reading.reading_id;


--
-- Name: route; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.route (
    route_id integer NOT NULL,
    driver_id integer NOT NULL,
    truck_reg character varying(15) NOT NULL,
    route_date date NOT NULL,
    distance_km numeric(6,2) NOT NULL
);


--
-- Name: COLUMN route.distance_km; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.route.distance_km IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: route_route_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.route_route_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: route_route_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.route_route_id_seq OWNED BY s13_waste.route.route_id;


--
-- Name: route_stop; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.route_stop (
    stop_id integer NOT NULL,
    route_id integer NOT NULL,
    bin_id character varying(10) NOT NULL,
    seq smallint NOT NULL,
    collected_at timestamp with time zone
);


--
-- Name: COLUMN route_stop.seq; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.route_stop.seq IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: route_stop_stop_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.route_stop_stop_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: route_stop_stop_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.route_stop_stop_id_seq OWNED BY s13_waste.route_stop.stop_id;


--
-- Name: sort_record; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.sort_record (
    sort_id bigint NOT NULL,
    operator_id integer,
    ai_material character varying(20) NOT NULL,
    confidence numeric(4,3) NOT NULL,
    final_material character varying(20) NOT NULL
);


--
-- Name: COLUMN sort_record.ai_material; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.sort_record.ai_material IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: COLUMN sort_record.confidence; Type: COMMENT; Schema: s13_waste; Owner: -
--

COMMENT ON COLUMN s13_waste.sort_record.confidence IS 'Written by an AI module of System 13; reviewed as described in its definition.';


--
-- Name: sort_record_sort_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.sort_record_sort_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sort_record_sort_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.sort_record_sort_id_seq OWNED BY s13_waste.sort_record.sort_id;


--
-- Name: staff; Type: TABLE; Schema: s13_waste; Owner: -
--

CREATE TABLE s13_waste.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s13_waste; Owner: -
--

CREATE SEQUENCE s13_waste.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s13_waste; Owner: -
--

ALTER SEQUENCE s13_waste.staff_staff_id_seq OWNED BY s13_waste.staff.staff_id;


--
-- Name: claim; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.claim (
    claim_no character varying(12) NOT NULL,
    policy_no character varying(12) NOT NULL,
    garage_id integer,
    adjuster_id integer,
    incident_at timestamp with time zone NOT NULL,
    fraud_prob numeric(4,3) NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: COLUMN claim.fraud_prob; Type: COMMENT; Schema: s14_insurance; Owner: -
--

COMMENT ON COLUMN s14_insurance.claim.fraud_prob IS 'Written by an AI module of System 14; reviewed as described in its definition.';


--
-- Name: claim_photo; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.claim_photo (
    photo_id integer NOT NULL,
    claim_no character varying(12) NOT NULL,
    file_ref character varying(255) NOT NULL,
    analysed boolean NOT NULL
);


--
-- Name: COLUMN claim_photo.analysed; Type: COMMENT; Schema: s14_insurance; Owner: -
--

COMMENT ON COLUMN s14_insurance.claim_photo.analysed IS 'Written by an AI module of System 14; reviewed as described in its definition.';


--
-- Name: claim_photo_photo_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.claim_photo_photo_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: claim_photo_photo_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.claim_photo_photo_id_seq OWNED BY s14_insurance.claim_photo.photo_id;


--
-- Name: customer; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.customer (
    customer_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    date_of_birth date NOT NULL
);


--
-- Name: customer_customer_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.customer_customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: customer_customer_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.customer_customer_id_seq OWNED BY s14_insurance.customer.customer_id;


--
-- Name: estimate_line; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.estimate_line (
    line_id integer NOT NULL,
    claim_no character varying(12) NOT NULL,
    panel character varying(30) NOT NULL,
    action character varying(10) NOT NULL,
    cost_ghs numeric(10,2) NOT NULL
);


--
-- Name: COLUMN estimate_line.action; Type: COMMENT; Schema: s14_insurance; Owner: -
--

COMMENT ON COLUMN s14_insurance.estimate_line.action IS 'Written by an AI module of System 14; reviewed as described in its definition.';


--
-- Name: COLUMN estimate_line.cost_ghs; Type: COMMENT; Schema: s14_insurance; Owner: -
--

COMMENT ON COLUMN s14_insurance.estimate_line.cost_ghs IS 'Written by an AI module of System 14; reviewed as described in its definition.';


--
-- Name: estimate_line_line_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.estimate_line_line_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: estimate_line_line_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.estimate_line_line_id_seq OWNED BY s14_insurance.estimate_line.line_id;


--
-- Name: garage; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.garage (
    garage_id integer NOT NULL,
    name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL
);


--
-- Name: garage_garage_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.garage_garage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: garage_garage_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.garage_garage_id_seq OWNED BY s14_insurance.garage.garage_id;


--
-- Name: policy; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.policy (
    policy_no character varying(12) NOT NULL,
    vehicle_id integer NOT NULL,
    cover character varying(20) NOT NULL,
    start_date date NOT NULL,
    premium_ghs numeric(10,2) NOT NULL
);


--
-- Name: COLUMN policy.premium_ghs; Type: COMMENT; Schema: s14_insurance; Owner: -
--

COMMENT ON COLUMN s14_insurance.policy.premium_ghs IS 'Written by an AI module of System 14; reviewed as described in its definition.';


--
-- Name: staff; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.staff_staff_id_seq OWNED BY s14_insurance.staff.staff_id;


--
-- Name: vehicle; Type: TABLE; Schema: s14_insurance; Owner: -
--

CREATE TABLE s14_insurance.vehicle (
    vehicle_id integer NOT NULL,
    customer_id integer NOT NULL,
    reg_no character varying(12) NOT NULL,
    model character varying(60) NOT NULL,
    value_ghs numeric(10,2) NOT NULL
);


--
-- Name: vehicle_vehicle_id_seq; Type: SEQUENCE; Schema: s14_insurance; Owner: -
--

CREATE SEQUENCE s14_insurance.vehicle_vehicle_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vehicle_vehicle_id_seq; Type: SEQUENCE OWNED BY; Schema: s14_insurance; Owner: -
--

ALTER SEQUENCE s14_insurance.vehicle_vehicle_id_seq OWNED BY s14_insurance.vehicle.vehicle_id;


--
-- Name: app_user; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.app_user (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    role character varying(20) NOT NULL,
    interests text[] NOT NULL
);


--
-- Name: app_user_user_id_seq; Type: SEQUENCE; Schema: s15_events; Owner: -
--

CREATE SEQUENCE s15_events.app_user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s15_events; Owner: -
--

ALTER SEQUENCE s15_events.app_user_user_id_seq OWNED BY s15_events.app_user.user_id;


--
-- Name: event; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.event (
    event_id integer NOT NULL,
    organiser_id integer NOT NULL,
    title character varying(120) NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    capacity integer NOT NULL,
    price_ghs numeric(8,2) NOT NULL,
    tags text[] NOT NULL,
    forecast_share numeric(4,3) NOT NULL
);


--
-- Name: COLUMN event.forecast_share; Type: COMMENT; Schema: s15_events; Owner: -
--

COMMENT ON COLUMN s15_events.event.forecast_share IS 'Written by an AI module of System 15; reviewed as described in its definition.';


--
-- Name: event_event_id_seq; Type: SEQUENCE; Schema: s15_events; Owner: -
--

CREATE SEQUENCE s15_events.event_event_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: event_event_id_seq; Type: SEQUENCE OWNED BY; Schema: s15_events; Owner: -
--

ALTER SEQUENCE s15_events.event_event_id_seq OWNED BY s15_events.event.event_id;


--
-- Name: gate; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.gate (
    gate_id integer NOT NULL,
    event_id integer NOT NULL,
    name character varying(40) NOT NULL,
    stewards smallint NOT NULL
);


--
-- Name: COLUMN gate.stewards; Type: COMMENT; Schema: s15_events; Owner: -
--

COMMENT ON COLUMN s15_events.gate.stewards IS 'Written by an AI module of System 15; reviewed as described in its definition.';


--
-- Name: gate_gate_id_seq; Type: SEQUENCE; Schema: s15_events; Owner: -
--

CREATE SEQUENCE s15_events.gate_gate_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gate_gate_id_seq; Type: SEQUENCE OWNED BY; Schema: s15_events; Owner: -
--

ALTER SEQUENCE s15_events.gate_gate_id_seq OWNED BY s15_events.gate.gate_id;


--
-- Name: purchase_session; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.purchase_session (
    session_id uuid NOT NULL,
    order_id integer,
    seconds_to_checkout integer NOT NULL,
    pointer_events integer NOT NULL,
    device_hash character(64) NOT NULL,
    ip_hash character(64) NOT NULL
);


--
-- Name: scan; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.scan (
    scan_id bigint NOT NULL,
    ticket_code character varying(16) NOT NULL,
    gate_id integer NOT NULL,
    scanned_at timestamp with time zone NOT NULL,
    result character varying(15) NOT NULL
);


--
-- Name: scan_scan_id_seq; Type: SEQUENCE; Schema: s15_events; Owner: -
--

CREATE SEQUENCE s15_events.scan_scan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: scan_scan_id_seq; Type: SEQUENCE OWNED BY; Schema: s15_events; Owner: -
--

ALTER SEQUENCE s15_events.scan_scan_id_seq OWNED BY s15_events.scan.scan_id;


--
-- Name: ticket; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.ticket (
    ticket_code character varying(16) NOT NULL,
    order_id integer NOT NULL,
    status character varying(12) NOT NULL
);


--
-- Name: ticket_order; Type: TABLE; Schema: s15_events; Owner: -
--

CREATE TABLE s15_events.ticket_order (
    order_id integer NOT NULL,
    user_id integer NOT NULL,
    event_id integer NOT NULL,
    quantity smallint NOT NULL,
    total_ghs numeric(10,2) NOT NULL,
    bot_prob numeric(4,3) NOT NULL,
    status character varying(15) NOT NULL
);


--
-- Name: COLUMN ticket_order.bot_prob; Type: COMMENT; Schema: s15_events; Owner: -
--

COMMENT ON COLUMN s15_events.ticket_order.bot_prob IS 'Written by an AI module of System 15; reviewed as described in its definition.';


--
-- Name: ticket_order_order_id_seq; Type: SEQUENCE; Schema: s15_events; Owner: -
--

CREATE SEQUENCE s15_events.ticket_order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ticket_order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s15_events; Owner: -
--

ALTER SEQUENCE s15_events.ticket_order_order_id_seq OWNED BY s15_events.ticket_order.order_id;


--
-- Name: allergy; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.allergy (
    allergy_id integer NOT NULL,
    patient_id integer NOT NULL,
    allergen_class character varying(60) NOT NULL,
    reaction character varying(120) NOT NULL
);


--
-- Name: allergy_allergy_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.allergy_allergy_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: allergy_allergy_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.allergy_allergy_id_seq OWNED BY s16_pharmacy.allergy.allergy_id;


--
-- Name: batch; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.batch (
    batch_id integer NOT NULL,
    drug_id integer NOT NULL,
    batch_no character varying(30) NOT NULL,
    expiry date NOT NULL,
    qty_on_hand integer NOT NULL
);


--
-- Name: batch_batch_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.batch_batch_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: batch_batch_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.batch_batch_id_seq OWNED BY s16_pharmacy.batch.batch_id;


--
-- Name: drug; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.drug (
    drug_id integer NOT NULL,
    product character varying(120) NOT NULL,
    ingredient character varying(80) NOT NULL,
    strength character varying(30) NOT NULL,
    form character varying(20) NOT NULL,
    unit_price numeric(8,2) NOT NULL
);


--
-- Name: drug_drug_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.drug_drug_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: drug_drug_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.drug_drug_id_seq OWNED BY s16_pharmacy.drug.drug_id;


--
-- Name: interaction; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.interaction (
    interaction_id integer NOT NULL,
    ingredient_a character varying(80) NOT NULL,
    ingredient_b character varying(80) NOT NULL,
    severity character varying(10) NOT NULL,
    advice text NOT NULL
);


--
-- Name: interaction_interaction_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.interaction_interaction_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: interaction_interaction_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.interaction_interaction_id_seq OWNED BY s16_pharmacy.interaction.interaction_id;


--
-- Name: patient; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.patient (
    patient_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    date_of_birth date NOT NULL
);


--
-- Name: patient_patient_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.patient_patient_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: patient_patient_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.patient_patient_id_seq OWNED BY s16_pharmacy.patient.patient_id;


--
-- Name: prescription; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.prescription (
    rx_id integer NOT NULL,
    patient_id integer NOT NULL,
    prescriber character varying(120) NOT NULL,
    image_ref character varying(255) NOT NULL,
    ocr_text text NOT NULL,
    status character varying(20) NOT NULL
);


--
-- Name: COLUMN prescription.ocr_text; Type: COMMENT; Schema: s16_pharmacy; Owner: -
--

COMMENT ON COLUMN s16_pharmacy.prescription.ocr_text IS 'Written by an AI module of System 16; reviewed as described in its definition.';


--
-- Name: prescription_rx_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.prescription_rx_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: prescription_rx_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.prescription_rx_id_seq OWNED BY s16_pharmacy.prescription.rx_id;


--
-- Name: rx_line; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.rx_line (
    line_id integer NOT NULL,
    rx_id integer NOT NULL,
    drug_id integer NOT NULL,
    dose character varying(30) NOT NULL,
    per_day smallint NOT NULL,
    days smallint NOT NULL,
    quantity smallint NOT NULL,
    verified_by integer
);


--
-- Name: COLUMN rx_line.dose; Type: COMMENT; Schema: s16_pharmacy; Owner: -
--

COMMENT ON COLUMN s16_pharmacy.rx_line.dose IS 'Written by an AI module of System 16; reviewed as described in its definition.';


--
-- Name: COLUMN rx_line.per_day; Type: COMMENT; Schema: s16_pharmacy; Owner: -
--

COMMENT ON COLUMN s16_pharmacy.rx_line.per_day IS 'Written by an AI module of System 16; reviewed as described in its definition.';


--
-- Name: COLUMN rx_line.days; Type: COMMENT; Schema: s16_pharmacy; Owner: -
--

COMMENT ON COLUMN s16_pharmacy.rx_line.days IS 'Written by an AI module of System 16; reviewed as described in its definition.';


--
-- Name: COLUMN rx_line.quantity; Type: COMMENT; Schema: s16_pharmacy; Owner: -
--

COMMENT ON COLUMN s16_pharmacy.rx_line.quantity IS 'Written by an AI module of System 16; reviewed as described in its definition.';


--
-- Name: rx_line_line_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.rx_line_line_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: rx_line_line_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.rx_line_line_id_seq OWNED BY s16_pharmacy.rx_line.line_id;


--
-- Name: staff; Type: TABLE; Schema: s16_pharmacy; Owner: -
--

CREATE TABLE s16_pharmacy.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    licence_no character varying(30),
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s16_pharmacy; Owner: -
--

CREATE SEQUENCE s16_pharmacy.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s16_pharmacy; Owner: -
--

ALTER SEQUENCE s16_pharmacy.staff_staff_id_seq OWNED BY s16_pharmacy.staff.staff_id;


--
-- Name: check_in; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.check_in (
    checkin_id bigint NOT NULL,
    member_id integer NOT NULL,
    checked_in_at timestamp with time zone NOT NULL
);


--
-- Name: check_in_checkin_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.check_in_checkin_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: check_in_checkin_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.check_in_checkin_id_seq OWNED BY s17_fitness.check_in.checkin_id;


--
-- Name: member; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.member (
    member_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    goal character varying(30) NOT NULL
);


--
-- Name: member_member_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.member_member_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: member_member_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.member_member_id_seq OWNED BY s17_fitness.member.member_id;


--
-- Name: membership; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.membership (
    membership_id integer NOT NULL,
    member_id integer NOT NULL,
    plan character varying(20) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    churn_prob numeric(4,3) NOT NULL
);


--
-- Name: COLUMN membership.churn_prob; Type: COMMENT; Schema: s17_fitness; Owner: -
--

COMMENT ON COLUMN s17_fitness.membership.churn_prob IS 'Written by an AI module of System 17; reviewed as described in its definition.';


--
-- Name: membership_membership_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.membership_membership_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: membership_membership_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.membership_membership_id_seq OWNED BY s17_fitness.membership.membership_id;


--
-- Name: plan_exercise; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.plan_exercise (
    item_id integer NOT NULL,
    plan_id integer NOT NULL,
    exercise character varying(60) NOT NULL,
    sets smallint NOT NULL,
    reps smallint NOT NULL,
    load_kg numeric(5,1) NOT NULL
);


--
-- Name: COLUMN plan_exercise.load_kg; Type: COMMENT; Schema: s17_fitness; Owner: -
--

COMMENT ON COLUMN s17_fitness.plan_exercise.load_kg IS 'Written by an AI module of System 17; reviewed as described in its definition.';


--
-- Name: plan_exercise_item_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.plan_exercise_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: plan_exercise_item_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.plan_exercise_item_id_seq OWNED BY s17_fitness.plan_exercise.item_id;


--
-- Name: retention_action; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.retention_action (
    action_id integer NOT NULL,
    member_id integer NOT NULL,
    staff_id integer NOT NULL,
    action character varying(60) NOT NULL,
    outcome character varying(30)
);


--
-- Name: retention_action_action_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.retention_action_action_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: retention_action_action_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.retention_action_action_id_seq OWNED BY s17_fitness.retention_action.action_id;


--
-- Name: set_log; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.set_log (
    log_id bigint NOT NULL,
    item_id integer NOT NULL,
    logged_at timestamp with time zone NOT NULL,
    reps_done smallint NOT NULL,
    rpe smallint NOT NULL,
    form_score smallint
);


--
-- Name: COLUMN set_log.form_score; Type: COMMENT; Schema: s17_fitness; Owner: -
--

COMMENT ON COLUMN s17_fitness.set_log.form_score IS 'Written by an AI module of System 17; reviewed as described in its definition.';


--
-- Name: set_log_log_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.set_log_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: set_log_log_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.set_log_log_id_seq OWNED BY s17_fitness.set_log.log_id;


--
-- Name: staff; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.staff (
    staff_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: staff_staff_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.staff_staff_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_staff_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.staff_staff_id_seq OWNED BY s17_fitness.staff.staff_id;


--
-- Name: workout_plan; Type: TABLE; Schema: s17_fitness; Owner: -
--

CREATE TABLE s17_fitness.workout_plan (
    plan_id integer NOT NULL,
    member_id integer NOT NULL,
    trainer_id integer,
    kcal_target integer NOT NULL,
    protein_g integer NOT NULL
);


--
-- Name: COLUMN workout_plan.kcal_target; Type: COMMENT; Schema: s17_fitness; Owner: -
--

COMMENT ON COLUMN s17_fitness.workout_plan.kcal_target IS 'Written by an AI module of System 17; reviewed as described in its definition.';


--
-- Name: COLUMN workout_plan.protein_g; Type: COMMENT; Schema: s17_fitness; Owner: -
--

COMMENT ON COLUMN s17_fitness.workout_plan.protein_g IS 'Written by an AI module of System 17; reviewed as described in its definition.';


--
-- Name: workout_plan_plan_id_seq; Type: SEQUENCE; Schema: s17_fitness; Owner: -
--

CREATE SEQUENCE s17_fitness.workout_plan_plan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: workout_plan_plan_id_seq; Type: SEQUENCE OWNED BY; Schema: s17_fitness; Owner: -
--

ALTER SEQUENCE s17_fitness.workout_plan_plan_id_seq OWNED BY s17_fitness.workout_plan.plan_id;


--
-- Name: clash; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.clash (
    clash_id integer NOT NULL,
    element_a character varying(12) NOT NULL,
    kind character varying(10) NOT NULL,
    overlap_mm integer NOT NULL,
    resolution text
);


--
-- Name: COLUMN clash.kind; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.clash.kind IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: COLUMN clash.overlap_mm; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.clash.overlap_mm IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: clash_clash_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.clash_clash_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: clash_clash_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.clash_clash_id_seq OWNED BY s18_construction.clash.clash_id;


--
-- Name: daily_plan; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.daily_plan (
    plan_id integer NOT NULL,
    project_id integer NOT NULL,
    work_date date NOT NULL,
    area_m2 numeric(7,1) NOT NULL,
    workers smallint NOT NULL,
    cement_forecast numeric(6,1) NOT NULL
);


--
-- Name: COLUMN daily_plan.cement_forecast; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.daily_plan.cement_forecast IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: daily_plan_plan_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.daily_plan_plan_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: daily_plan_plan_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.daily_plan_plan_id_seq OWNED BY s18_construction.daily_plan.plan_id;


--
-- Name: design_element; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.design_element (
    element_id character varying(12) NOT NULL,
    project_id integer NOT NULL,
    trade character varying(20) NOT NULL,
    min_xyz numeric[] NOT NULL,
    max_xyz numeric[] NOT NULL
);


--
-- Name: material_order; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.material_order (
    order_id integer NOT NULL,
    project_id integer NOT NULL,
    material character varying(60) NOT NULL,
    quantity integer NOT NULL,
    due_date date NOT NULL,
    delivered_late boolean
);


--
-- Name: material_order_order_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.material_order_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: material_order_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.material_order_order_id_seq OWNED BY s18_construction.material_order.order_id;


--
-- Name: milestone; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.milestone (
    milestone_id integer NOT NULL,
    project_id integer NOT NULL,
    name character varying(120) NOT NULL,
    planned_pct numeric(5,1) NOT NULL,
    actual_pct numeric(5,1) NOT NULL,
    delay_prob numeric(4,3) NOT NULL
);


--
-- Name: COLUMN milestone.delay_prob; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.milestone.delay_prob IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: milestone_milestone_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.milestone_milestone_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: milestone_milestone_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.milestone_milestone_id_seq OWNED BY s18_construction.milestone.milestone_id;


--
-- Name: ppe_event; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.ppe_event (
    event_id bigint NOT NULL,
    zone_id integer NOT NULL,
    captured_at timestamp with time zone NOT NULL,
    helmet boolean NOT NULL,
    vest boolean NOT NULL,
    officer_decision character varying(20)
);


--
-- Name: COLUMN ppe_event.helmet; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.ppe_event.helmet IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: COLUMN ppe_event.vest; Type: COMMENT; Schema: s18_construction; Owner: -
--

COMMENT ON COLUMN s18_construction.ppe_event.vest IS 'Written by an AI module of System 18; reviewed as described in its definition.';


--
-- Name: ppe_event_event_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.ppe_event_event_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ppe_event_event_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.ppe_event_event_id_seq OWNED BY s18_construction.ppe_event.event_id;


--
-- Name: project; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.project (
    project_id integer NOT NULL,
    name character varying(120) NOT NULL,
    site character varying(120) NOT NULL,
    start_date date NOT NULL
);


--
-- Name: project_project_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.project_project_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: project_project_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.project_project_id_seq OWNED BY s18_construction.project.project_id;


--
-- Name: zone; Type: TABLE; Schema: s18_construction; Owner: -
--

CREATE TABLE s18_construction.zone (
    zone_id integer NOT NULL,
    project_id integer NOT NULL,
    name character varying(60) NOT NULL,
    stop_work boolean NOT NULL
);


--
-- Name: zone_zone_id_seq; Type: SEQUENCE; Schema: s18_construction; Owner: -
--

CREATE SEQUENCE s18_construction.zone_zone_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: zone_zone_id_seq; Type: SEQUENCE OWNED BY; Schema: s18_construction; Owner: -
--

ALTER SEQUENCE s18_construction.zone_zone_id_seq OWNED BY s18_construction.zone.zone_id;


--
-- Name: booking; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.booking (
    booking_id integer NOT NULL,
    client_id integer NOT NULL,
    stylist_id integer NOT NULL,
    service_id integer NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    discount_pct smallint NOT NULL,
    status character varying(15) NOT NULL
);


--
-- Name: COLUMN booking.discount_pct; Type: COMMENT; Schema: s19_salon; Owner: -
--

COMMENT ON COLUMN s19_salon.booking.discount_pct IS 'Written by an AI module of System 19; reviewed as described in its definition.';


--
-- Name: booking_booking_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.booking_booking_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: booking_booking_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.booking_booking_id_seq OWNED BY s19_salon.booking.booking_id;


--
-- Name: client; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.client (
    client_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    phone character varying(15) NOT NULL,
    next_due date
);


--
-- Name: COLUMN client.next_due; Type: COMMENT; Schema: s19_salon; Owner: -
--

COMMENT ON COLUMN s19_salon.client.next_due IS 'Written by an AI module of System 19; reviewed as described in its definition.';


--
-- Name: client_client_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.client_client_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: client_client_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.client_client_id_seq OWNED BY s19_salon.client.client_id;


--
-- Name: discount_slot; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.discount_slot (
    slot_id integer NOT NULL,
    weekday smallint NOT NULL,
    hour smallint NOT NULL,
    forecast_util numeric(4,3) NOT NULL,
    discount_pct smallint NOT NULL,
    approved boolean NOT NULL
);


--
-- Name: COLUMN discount_slot.forecast_util; Type: COMMENT; Schema: s19_salon; Owner: -
--

COMMENT ON COLUMN s19_salon.discount_slot.forecast_util IS 'Written by an AI module of System 19; reviewed as described in its definition.';


--
-- Name: COLUMN discount_slot.discount_pct; Type: COMMENT; Schema: s19_salon; Owner: -
--

COMMENT ON COLUMN s19_salon.discount_slot.discount_pct IS 'Written by an AI module of System 19; reviewed as described in its definition.';


--
-- Name: discount_slot_slot_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.discount_slot_slot_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: discount_slot_slot_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.discount_slot_slot_id_seq OWNED BY s19_salon.discount_slot.slot_id;


--
-- Name: product; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.product (
    product_id integer NOT NULL,
    name character varying(80) NOT NULL,
    stock integer NOT NULL,
    reorder_qty integer NOT NULL
);


--
-- Name: COLUMN product.reorder_qty; Type: COMMENT; Schema: s19_salon; Owner: -
--

COMMENT ON COLUMN s19_salon.product.reorder_qty IS 'Written by an AI module of System 19; reviewed as described in its definition.';


--
-- Name: product_product_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.product_product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: product_product_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.product_product_id_seq OWNED BY s19_salon.product.product_id;


--
-- Name: service; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.service (
    service_id integer NOT NULL,
    name character varying(60) NOT NULL,
    minutes smallint NOT NULL,
    price numeric(8,2) NOT NULL
);


--
-- Name: service_product; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.service_product (
    service_id integer NOT NULL,
    product_id integer NOT NULL,
    qty_per_service numeric(5,2) NOT NULL
);


--
-- Name: service_service_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.service_service_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: service_service_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.service_service_id_seq OWNED BY s19_salon.service.service_id;


--
-- Name: stylist; Type: TABLE; Schema: s19_salon; Owner: -
--

CREATE TABLE s19_salon.stylist (
    stylist_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    skills text[] NOT NULL,
    rating numeric(2,1) NOT NULL
);


--
-- Name: stylist_stylist_id_seq; Type: SEQUENCE; Schema: s19_salon; Owner: -
--

CREATE SEQUENCE s19_salon.stylist_stylist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: stylist_stylist_id_seq; Type: SEQUENCE OWNED BY; Schema: s19_salon; Owner: -
--

ALTER SEQUENCE s19_salon.stylist_stylist_id_seq OWNED BY s19_salon.stylist.stylist_id;


--
-- Name: allocation; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.allocation (
    allocation_id integer NOT NULL,
    lot_id integer NOT NULL,
    order_id integer NOT NULL,
    crates smallint NOT NULL,
    approved boolean NOT NULL
);


--
-- Name: COLUMN allocation.crates; Type: COMMENT; Schema: s20_agribusiness; Owner: -
--

COMMENT ON COLUMN s20_agribusiness.allocation.crates IS 'Written by an AI module of System 20; reviewed as described in its definition.';


--
-- Name: allocation_allocation_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.allocation_allocation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: allocation_allocation_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.allocation_allocation_id_seq OWNED BY s20_agribusiness.allocation.allocation_id;


--
-- Name: buyer; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.buyer (
    buyer_id integer NOT NULL,
    name character varying(120) NOT NULL,
    city character varying(60) NOT NULL,
    phone character varying(15) NOT NULL
);


--
-- Name: buyer_buyer_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.buyer_buyer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: buyer_buyer_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.buyer_buyer_id_seq OWNED BY s20_agribusiness.buyer.buyer_id;


--
-- Name: farmer; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.farmer (
    farmer_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    community character varying(80) NOT NULL,
    momo_number character varying(15) NOT NULL
);


--
-- Name: farmer_farmer_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.farmer_farmer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: farmer_farmer_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.farmer_farmer_id_seq OWNED BY s20_agribusiness.farmer.farmer_id;


--
-- Name: lot; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.lot (
    lot_id integer NOT NULL,
    farmer_id integer NOT NULL,
    crop character varying(30) NOT NULL,
    crates smallint NOT NULL,
    harvested_on date NOT NULL,
    grade character(1) NOT NULL,
    ripeness numeric(4,3) NOT NULL
);


--
-- Name: COLUMN lot.grade; Type: COMMENT; Schema: s20_agribusiness; Owner: -
--

COMMENT ON COLUMN s20_agribusiness.lot.grade IS 'Written by an AI module of System 20; reviewed as described in its definition.';


--
-- Name: COLUMN lot.ripeness; Type: COMMENT; Schema: s20_agribusiness; Owner: -
--

COMMENT ON COLUMN s20_agribusiness.lot.ripeness IS 'Written by an AI module of System 20; reviewed as described in its definition.';


--
-- Name: lot_lot_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.lot_lot_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lot_lot_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.lot_lot_id_seq OWNED BY s20_agribusiness.lot.lot_id;


--
-- Name: market_price; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.market_price (
    price_id integer NOT NULL,
    crop character varying(30) NOT NULL,
    week_start date NOT NULL,
    wholesale_ghs numeric(8,2) NOT NULL,
    forecast_ghs numeric(8,2) NOT NULL,
    farm_gate_ghs numeric(8,2) NOT NULL
);


--
-- Name: COLUMN market_price.forecast_ghs; Type: COMMENT; Schema: s20_agribusiness; Owner: -
--

COMMENT ON COLUMN s20_agribusiness.market_price.forecast_ghs IS 'Written by an AI module of System 20; reviewed as described in its definition.';


--
-- Name: market_price_price_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.market_price_price_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: market_price_price_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.market_price_price_id_seq OWNED BY s20_agribusiness.market_price.price_id;


--
-- Name: order_req; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.order_req (
    order_id integer NOT NULL,
    buyer_id integer NOT NULL,
    min_grade character(1) NOT NULL,
    crates smallint NOT NULL,
    max_price numeric(8,2) NOT NULL,
    status character varying(15) NOT NULL
);


--
-- Name: order_req_order_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.order_req_order_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_req_order_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.order_req_order_id_seq OWNED BY s20_agribusiness.order_req.order_id;


--
-- Name: payment; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.payment (
    payment_id integer NOT NULL,
    allocation_id integer NOT NULL,
    amount numeric(10,2) NOT NULL,
    momo_ref character varying(40) NOT NULL,
    paid_at timestamp with time zone NOT NULL
);


--
-- Name: payment_payment_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.payment_payment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_payment_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.payment_payment_id_seq OWNED BY s20_agribusiness.payment.payment_id;


--
-- Name: shipment; Type: TABLE; Schema: s20_agribusiness; Owner: -
--

CREATE TABLE s20_agribusiness.shipment (
    shipment_id integer NOT NULL,
    order_id integer NOT NULL,
    option character varying(30) NOT NULL,
    spoil_prob numeric(4,3) NOT NULL,
    spoiled_pct numeric(4,1)
);


--
-- Name: COLUMN shipment.spoil_prob; Type: COMMENT; Schema: s20_agribusiness; Owner: -
--

COMMENT ON COLUMN s20_agribusiness.shipment.spoil_prob IS 'Written by an AI module of System 20; reviewed as described in its definition.';


--
-- Name: shipment_shipment_id_seq; Type: SEQUENCE; Schema: s20_agribusiness; Owner: -
--

CREATE SEQUENCE s20_agribusiness.shipment_shipment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shipment_shipment_id_seq; Type: SEQUENCE OWNED BY; Schema: s20_agribusiness; Owner: -
--

ALTER SEQUENCE s20_agribusiness.shipment_shipment_id_seq OWNED BY s20_agribusiness.shipment.shipment_id;


--
-- Name: app_user; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.app_user (
    user_id integer NOT NULL,
    full_name character varying(120) NOT NULL,
    index_no character varying(20),
    role character varying(20) NOT NULL,
    password_hash character varying(255) NOT NULL
);


--
-- Name: app_user_user_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.app_user_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_user_user_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.app_user_user_id_seq OWNED BY s21_online_learning.app_user.user_id;


--
-- Name: attempt; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.attempt (
    attempt_id bigint NOT NULL,
    enrolment_id integer NOT NULL,
    question_id integer NOT NULL,
    answer character(1) NOT NULL,
    correct boolean NOT NULL
);


--
-- Name: attempt_attempt_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.attempt_attempt_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: attempt_attempt_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.attempt_attempt_id_seq OWNED BY s21_online_learning.attempt.attempt_id;


--
-- Name: course; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.course (
    course_id integer NOT NULL,
    lecturer_id integer NOT NULL,
    code character varying(12) NOT NULL,
    title character varying(120) NOT NULL,
    semester character varying(12) NOT NULL
);


--
-- Name: course_course_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.course_course_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: course_course_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.course_course_id_seq OWNED BY s21_online_learning.course.course_id;


--
-- Name: enrolment; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.enrolment (
    enrolment_id integer NOT NULL,
    user_id integer NOT NULL,
    course_id integer NOT NULL,
    attendance_pct numeric(5,1) NOT NULL,
    forecast_mark numeric(5,1) NOT NULL,
    final_mark numeric(5,1),
    released boolean NOT NULL
);


--
-- Name: COLUMN enrolment.forecast_mark; Type: COMMENT; Schema: s21_online_learning; Owner: -
--

COMMENT ON COLUMN s21_online_learning.enrolment.forecast_mark IS 'Written by an AI module of System 21; reviewed as described in its definition.';


--
-- Name: enrolment_enrolment_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.enrolment_enrolment_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: enrolment_enrolment_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.enrolment_enrolment_id_seq OWNED BY s21_online_learning.enrolment.enrolment_id;


--
-- Name: lesson; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.lesson (
    lesson_id integer NOT NULL,
    course_id integer NOT NULL,
    module_no smallint NOT NULL,
    title character varying(120) NOT NULL,
    body text NOT NULL,
    outcome_bloom character varying(12) NOT NULL
);


--
-- Name: COLUMN lesson.outcome_bloom; Type: COMMENT; Schema: s21_online_learning; Owner: -
--

COMMENT ON COLUMN s21_online_learning.lesson.outcome_bloom IS 'Written by an AI module of System 21; reviewed as described in its definition.';


--
-- Name: lesson_lesson_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.lesson_lesson_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lesson_lesson_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.lesson_lesson_id_seq OWNED BY s21_online_learning.lesson.lesson_id;


--
-- Name: lesson_progress; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.lesson_progress (
    enrolment_id integer NOT NULL,
    lesson_id integer NOT NULL,
    completed_at timestamp with time zone NOT NULL
);


--
-- Name: question; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.question (
    question_id integer NOT NULL,
    course_id integer NOT NULL,
    stem text NOT NULL,
    options jsonb NOT NULL,
    answer_key character(1) NOT NULL,
    difficulty numeric(4,3) NOT NULL,
    discrimination numeric(4,3) NOT NULL,
    status character varying(12) NOT NULL
);


--
-- Name: COLUMN question.difficulty; Type: COMMENT; Schema: s21_online_learning; Owner: -
--

COMMENT ON COLUMN s21_online_learning.question.difficulty IS 'Written by an AI module of System 21; reviewed as described in its definition.';


--
-- Name: COLUMN question.discrimination; Type: COMMENT; Schema: s21_online_learning; Owner: -
--

COMMENT ON COLUMN s21_online_learning.question.discrimination IS 'Written by an AI module of System 21; reviewed as described in its definition.';


--
-- Name: question_question_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.question_question_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: question_question_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.question_question_id_seq OWNED BY s21_online_learning.question.question_id;


--
-- Name: submission; Type: TABLE; Schema: s21_online_learning; Owner: -
--

CREATE TABLE s21_online_learning.submission (
    submission_id integer NOT NULL,
    enrolment_id integer NOT NULL,
    assignment character varying(80) NOT NULL,
    text text NOT NULL,
    max_similarity numeric(4,3) NOT NULL,
    mark numeric(5,1)
);


--
-- Name: COLUMN submission.max_similarity; Type: COMMENT; Schema: s21_online_learning; Owner: -
--

COMMENT ON COLUMN s21_online_learning.submission.max_similarity IS 'Written by an AI module of System 21; reviewed as described in its definition.';


--
-- Name: submission_submission_id_seq; Type: SEQUENCE; Schema: s21_online_learning; Owner: -
--

CREATE SEQUENCE s21_online_learning.submission_submission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: submission_submission_id_seq; Type: SEQUENCE OWNED BY; Schema: s21_online_learning; Owner: -
--

ALTER SEQUENCE s21_online_learning.submission_submission_id_seq OWNED BY s21_online_learning.submission.submission_id;


--
-- Name: app_user user_id; Type: DEFAULT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.app_user ALTER COLUMN user_id SET DEFAULT nextval('core.app_user_user_id_seq'::regclass);


--
-- Name: audit_log audit_id; Type: DEFAULT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.audit_log ALTER COLUMN audit_id SET DEFAULT nextval('core.audit_log_audit_id_seq'::regclass);


--
-- Name: category category_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.category ALTER COLUMN category_id SET DEFAULT nextval('s00_marketplace.category_category_id_seq'::regclass);


--
-- Name: order order_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace."order" ALTER COLUMN order_id SET DEFAULT nextval('s00_marketplace.order_order_id_seq'::regclass);


--
-- Name: order_item item_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.order_item ALTER COLUMN item_id SET DEFAULT nextval('s00_marketplace.order_item_item_id_seq'::regclass);


--
-- Name: payment payment_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.payment ALTER COLUMN payment_id SET DEFAULT nextval('s00_marketplace.payment_payment_id_seq'::regclass);


--
-- Name: product product_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.product ALTER COLUMN product_id SET DEFAULT nextval('s00_marketplace.product_product_id_seq'::regclass);


--
-- Name: review review_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.review ALTER COLUMN review_id SET DEFAULT nextval('s00_marketplace.review_review_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace."user" ALTER COLUMN user_id SET DEFAULT nextval('s00_marketplace.user_user_id_seq'::regclass);


--
-- Name: appointment appt_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.appointment ALTER COLUMN appt_id SET DEFAULT nextval('s01_hospital.appointment_appt_id_seq'::regclass);


--
-- Name: consultation consult_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.consultation ALTER COLUMN consult_id SET DEFAULT nextval('s01_hospital.consultation_consult_id_seq'::regclass);


--
-- Name: doctor doctor_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.doctor ALTER COLUMN doctor_id SET DEFAULT nextval('s01_hospital.doctor_doctor_id_seq'::regclass);


--
-- Name: drug drug_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.drug ALTER COLUMN drug_id SET DEFAULT nextval('s01_hospital.drug_drug_id_seq'::regclass);


--
-- Name: lab_result lab_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.lab_result ALTER COLUMN lab_id SET DEFAULT nextval('s01_hospital.lab_result_lab_id_seq'::regclass);


--
-- Name: patient patient_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.patient ALTER COLUMN patient_id SET DEFAULT nextval('s01_hospital.patient_patient_id_seq'::regclass);


--
-- Name: prescription rx_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription ALTER COLUMN rx_id SET DEFAULT nextval('s01_hospital.prescription_rx_id_seq'::regclass);


--
-- Name: prescription_item item_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription_item ALTER COLUMN item_id SET DEFAULT nextval('s01_hospital.prescription_item_item_id_seq'::regclass);


--
-- Name: triage_assessment triage_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.triage_assessment ALTER COLUMN triage_id SET DEFAULT nextval('s01_hospital.triage_assessment_triage_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital."user" ALTER COLUMN user_id SET DEFAULT nextval('s01_hospital.user_user_id_seq'::regclass);


--
-- Name: crop_scan scan_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.crop_scan ALTER COLUMN scan_id SET DEFAULT nextval('s02_agriculture.crop_scan_scan_id_seq'::regclass);


--
-- Name: farm_plot plot_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farm_plot ALTER COLUMN plot_id SET DEFAULT nextval('s02_agriculture.farm_plot_plot_id_seq'::regclass);


--
-- Name: farmer farmer_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farmer ALTER COLUMN farmer_id SET DEFAULT nextval('s02_agriculture.farmer_farmer_id_seq'::regclass);


--
-- Name: harvest_booking booking_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.harvest_booking ALTER COLUMN booking_id SET DEFAULT nextval('s02_agriculture.harvest_booking_booking_id_seq'::regclass);


--
-- Name: irrigation_log log_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.irrigation_log ALTER COLUMN log_id SET DEFAULT nextval('s02_agriculture.irrigation_log_log_id_seq'::regclass);


--
-- Name: treatment treatment_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.treatment ALTER COLUMN treatment_id SET DEFAULT nextval('s02_agriculture.treatment_treatment_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture."user" ALTER COLUMN user_id SET DEFAULT nextval('s02_agriculture.user_user_id_seq'::regclass);


--
-- Name: yield_forecast forecast_id; Type: DEFAULT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.yield_forecast ALTER COLUMN forecast_id SET DEFAULT nextval('s02_agriculture.yield_forecast_forecast_id_seq'::regclass);


--
-- Name: customer customer_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.customer ALTER COLUMN customer_id SET DEFAULT nextval('s03_logistics.customer_customer_id_seq'::regclass);


--
-- Name: delivery_order order_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.delivery_order ALTER COLUMN order_id SET DEFAULT nextval('s03_logistics.delivery_order_order_id_seq'::regclass);


--
-- Name: driver driver_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.driver ALTER COLUMN driver_id SET DEFAULT nextval('s03_logistics.driver_driver_id_seq'::regclass);


--
-- Name: maintenance_alert alert_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.maintenance_alert ALTER COLUMN alert_id SET DEFAULT nextval('s03_logistics.maintenance_alert_alert_id_seq'::regclass);


--
-- Name: telemetry reading_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.telemetry ALTER COLUMN reading_id SET DEFAULT nextval('s03_logistics.telemetry_reading_id_seq'::regclass);


--
-- Name: trip trip_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip ALTER COLUMN trip_id SET DEFAULT nextval('s03_logistics.trip_trip_id_seq'::regclass);


--
-- Name: trip_stop stop_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip_stop ALTER COLUMN stop_id SET DEFAULT nextval('s03_logistics.trip_stop_stop_id_seq'::regclass);


--
-- Name: vehicle vehicle_id; Type: DEFAULT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.vehicle ALTER COLUMN vehicle_id SET DEFAULT nextval('s03_logistics.vehicle_vehicle_id_seq'::regclass);


--
-- Name: course course_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.course ALTER COLUMN course_id SET DEFAULT nextval('s04_elearning.course_course_id_seq'::regclass);


--
-- Name: enrolment enrol_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.enrolment ALTER COLUMN enrol_id SET DEFAULT nextval('s04_elearning.enrolment_enrol_id_seq'::regclass);


--
-- Name: intervention intervention_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.intervention ALTER COLUMN intervention_id SET DEFAULT nextval('s04_elearning.intervention_intervention_id_seq'::regclass);


--
-- Name: note_passage passage_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.note_passage ALTER COLUMN passage_id SET DEFAULT nextval('s04_elearning.note_passage_passage_id_seq'::regclass);


--
-- Name: question question_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.question ALTER COLUMN question_id SET DEFAULT nextval('s04_elearning.question_question_id_seq'::regclass);


--
-- Name: quiz_attempt attempt_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.quiz_attempt ALTER COLUMN attempt_id SET DEFAULT nextval('s04_elearning.quiz_attempt_attempt_id_seq'::regclass);


--
-- Name: response response_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.response ALTER COLUMN response_id SET DEFAULT nextval('s04_elearning.response_response_id_seq'::regclass);


--
-- Name: tutor_chat chat_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.tutor_chat ALTER COLUMN chat_id SET DEFAULT nextval('s04_elearning.tutor_chat_chat_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning."user" ALTER COLUMN user_id SET DEFAULT nextval('s04_elearning.user_user_id_seq'::regclass);


--
-- Name: applicant applicant_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.applicant ALTER COLUMN applicant_id SET DEFAULT nextval('s05_microfinance.applicant_applicant_id_seq'::regclass);


--
-- Name: document doc_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.document ALTER COLUMN doc_id SET DEFAULT nextval('s05_microfinance.document_doc_id_seq'::regclass);


--
-- Name: loan_application loan_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.loan_application ALTER COLUMN loan_id SET DEFAULT nextval('s05_microfinance.loan_application_loan_id_seq'::regclass);


--
-- Name: policy policy_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.policy ALTER COLUMN policy_id SET DEFAULT nextval('s05_microfinance.policy_policy_id_seq'::regclass);


--
-- Name: repayment pay_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.repayment ALTER COLUMN pay_id SET DEFAULT nextval('s05_microfinance.repayment_pay_id_seq'::regclass);


--
-- Name: risk_report report_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.risk_report ALTER COLUMN report_id SET DEFAULT nextval('s05_microfinance.risk_report_report_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.staff ALTER COLUMN staff_id SET DEFAULT nextval('s05_microfinance.staff_staff_id_seq'::regclass);


--
-- Name: customer_order order_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.customer_order ALTER COLUMN order_id SET DEFAULT nextval('s06_restaurant.customer_order_order_id_seq'::regclass);


--
-- Name: dining_table table_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.dining_table ALTER COLUMN table_id SET DEFAULT nextval('s06_restaurant.dining_table_table_id_seq'::regclass);


--
-- Name: ingredient ingredient_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.ingredient ALTER COLUMN ingredient_id SET DEFAULT nextval('s06_restaurant.ingredient_ingredient_id_seq'::regclass);


--
-- Name: menu_item item_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.menu_item ALTER COLUMN item_id SET DEFAULT nextval('s06_restaurant.menu_item_item_id_seq'::regclass);


--
-- Name: order_item order_item_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.order_item ALTER COLUMN order_item_id SET DEFAULT nextval('s06_restaurant.order_item_order_item_id_seq'::regclass);


--
-- Name: purchase_order po_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.purchase_order ALTER COLUMN po_id SET DEFAULT nextval('s06_restaurant.purchase_order_po_id_seq'::regclass);


--
-- Name: recipe_line line_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.recipe_line ALTER COLUMN line_id SET DEFAULT nextval('s06_restaurant.recipe_line_line_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.staff ALTER COLUMN staff_id SET DEFAULT nextval('s06_restaurant.staff_staff_id_seq'::regclass);


--
-- Name: waste_log waste_id; Type: DEFAULT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.waste_log ALTER COLUMN waste_id SET DEFAULT nextval('s06_restaurant.waste_log_waste_id_seq'::regclass);


--
-- Name: action_plan plan_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.action_plan ALTER COLUMN plan_id SET DEFAULT nextval('s07_recruitment.action_plan_plan_id_seq'::regclass);


--
-- Name: application application_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.application ALTER COLUMN application_id SET DEFAULT nextval('s07_recruitment.application_application_id_seq'::regclass);


--
-- Name: candidate candidate_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.candidate ALTER COLUMN candidate_id SET DEFAULT nextval('s07_recruitment.candidate_candidate_id_seq'::regclass);


--
-- Name: employee employee_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.employee ALTER COLUMN employee_id SET DEFAULT nextval('s07_recruitment.employee_employee_id_seq'::regclass);


--
-- Name: interview interview_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.interview ALTER COLUMN interview_id SET DEFAULT nextval('s07_recruitment.interview_interview_id_seq'::regclass);


--
-- Name: job job_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.job ALTER COLUMN job_id SET DEFAULT nextval('s07_recruitment.job_job_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment."user" ALTER COLUMN user_id SET DEFAULT nextval('s07_recruitment.user_user_id_seq'::regclass);


--
-- Name: area area_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.area ALTER COLUMN area_id SET DEFAULT nextval('s08_real_estate.area_area_id_seq'::regclass);


--
-- Name: listing listing_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.listing ALTER COLUMN listing_id SET DEFAULT nextval('s08_real_estate.listing_listing_id_seq'::regclass);


--
-- Name: photo photo_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.photo ALTER COLUMN photo_id SET DEFAULT nextval('s08_real_estate.photo_photo_id_seq'::regclass);


--
-- Name: review review_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.review ALTER COLUMN review_id SET DEFAULT nextval('s08_real_estate.review_review_id_seq'::regclass);


--
-- Name: user user_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate."user" ALTER COLUMN user_id SET DEFAULT nextval('s08_real_estate.user_user_id_seq'::regclass);


--
-- Name: valuation valuation_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.valuation ALTER COLUMN valuation_id SET DEFAULT nextval('s08_real_estate.valuation_valuation_id_seq'::regclass);


--
-- Name: viewing viewing_id; Type: DEFAULT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.viewing ALTER COLUMN viewing_id SET DEFAULT nextval('s08_real_estate.viewing_viewing_id_seq'::regclass);


--
-- Name: batch batch_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.batch ALTER COLUMN batch_id SET DEFAULT nextval('s09_manufacturing.batch_batch_id_seq'::regclass);


--
-- Name: employee employee_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.employee ALTER COLUMN employee_id SET DEFAULT nextval('s09_manufacturing.employee_employee_id_seq'::regclass);


--
-- Name: inspection inspection_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.inspection ALTER COLUMN inspection_id SET DEFAULT nextval('s09_manufacturing.inspection_inspection_id_seq'::regclass);


--
-- Name: machine machine_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.machine ALTER COLUMN machine_id SET DEFAULT nextval('s09_manufacturing.machine_machine_id_seq'::regclass);


--
-- Name: production_order order_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.production_order ALTER COLUMN order_id SET DEFAULT nextval('s09_manufacturing.production_order_order_id_seq'::regclass);


--
-- Name: sensor_reading reading_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.sensor_reading ALTER COLUMN reading_id SET DEFAULT nextval('s09_manufacturing.sensor_reading_reading_id_seq'::regclass);


--
-- Name: work_order wo_id; Type: DEFAULT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.work_order ALTER COLUMN wo_id SET DEFAULT nextval('s09_manufacturing.work_order_wo_id_seq'::regclass);


--
-- Name: daily_rate rate_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.daily_rate ALTER COLUMN rate_id SET DEFAULT nextval('s10_hotel.daily_rate_rate_id_seq'::regclass);


--
-- Name: guest guest_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.guest ALTER COLUMN guest_id SET DEFAULT nextval('s10_hotel.guest_guest_id_seq'::regclass);


--
-- Name: payment payment_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.payment ALTER COLUMN payment_id SET DEFAULT nextval('s10_hotel.payment_payment_id_seq'::regclass);


--
-- Name: reservation reservation_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.reservation ALTER COLUMN reservation_id SET DEFAULT nextval('s10_hotel.reservation_reservation_id_seq'::regclass);


--
-- Name: room_type type_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.room_type ALTER COLUMN type_id SET DEFAULT nextval('s10_hotel.room_type_type_id_seq'::regclass);


--
-- Name: service_request request_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.service_request ALTER COLUMN request_id SET DEFAULT nextval('s10_hotel.service_request_request_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.staff ALTER COLUMN staff_id SET DEFAULT nextval('s10_hotel.staff_staff_id_seq'::regclass);


--
-- Name: customer customer_id; Type: DEFAULT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.customer ALTER COLUMN customer_id SET DEFAULT nextval('s11_energy.customer_customer_id_seq'::regclass);


--
-- Name: inspection inspection_id; Type: DEFAULT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.inspection ALTER COLUMN inspection_id SET DEFAULT nextval('s11_energy.inspection_inspection_id_seq'::regclass);


--
-- Name: outage_report report_id; Type: DEFAULT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.outage_report ALTER COLUMN report_id SET DEFAULT nextval('s11_energy.outage_report_report_id_seq'::regclass);


--
-- Name: reading reading_id; Type: DEFAULT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.reading ALTER COLUMN reading_id SET DEFAULT nextval('s11_energy.reading_reading_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.staff ALTER COLUMN staff_id SET DEFAULT nextval('s11_energy.staff_staff_id_seq'::regclass);


--
-- Name: app_user user_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.app_user ALTER COLUMN user_id SET DEFAULT nextval('s12_legal.app_user_user_id_seq'::regclass);


--
-- Name: clause clause_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.clause ALTER COLUMN clause_id SET DEFAULT nextval('s12_legal.clause_clause_id_seq'::regclass);


--
-- Name: contract contract_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract ALTER COLUMN contract_id SET DEFAULT nextval('s12_legal.contract_contract_id_seq'::regclass);


--
-- Name: contract_version version_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract_version ALTER COLUMN version_id SET DEFAULT nextval('s12_legal.contract_version_version_id_seq'::regclass);


--
-- Name: obligation obligation_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.obligation ALTER COLUMN obligation_id SET DEFAULT nextval('s12_legal.obligation_obligation_id_seq'::regclass);


--
-- Name: review_decision decision_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.review_decision ALTER COLUMN decision_id SET DEFAULT nextval('s12_legal.review_decision_decision_id_seq'::regclass);


--
-- Name: standard_clause std_id; Type: DEFAULT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.standard_clause ALTER COLUMN std_id SET DEFAULT nextval('s12_legal.standard_clause_std_id_seq'::regclass);


--
-- Name: citizen citizen_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.citizen ALTER COLUMN citizen_id SET DEFAULT nextval('s13_waste.citizen_citizen_id_seq'::regclass);


--
-- Name: dumping_report report_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.dumping_report ALTER COLUMN report_id SET DEFAULT nextval('s13_waste.dumping_report_report_id_seq'::regclass);


--
-- Name: fill_reading reading_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.fill_reading ALTER COLUMN reading_id SET DEFAULT nextval('s13_waste.fill_reading_reading_id_seq'::regclass);


--
-- Name: route route_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route ALTER COLUMN route_id SET DEFAULT nextval('s13_waste.route_route_id_seq'::regclass);


--
-- Name: route_stop stop_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route_stop ALTER COLUMN stop_id SET DEFAULT nextval('s13_waste.route_stop_stop_id_seq'::regclass);


--
-- Name: sort_record sort_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.sort_record ALTER COLUMN sort_id SET DEFAULT nextval('s13_waste.sort_record_sort_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.staff ALTER COLUMN staff_id SET DEFAULT nextval('s13_waste.staff_staff_id_seq'::regclass);


--
-- Name: claim_photo photo_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim_photo ALTER COLUMN photo_id SET DEFAULT nextval('s14_insurance.claim_photo_photo_id_seq'::regclass);


--
-- Name: customer customer_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.customer ALTER COLUMN customer_id SET DEFAULT nextval('s14_insurance.customer_customer_id_seq'::regclass);


--
-- Name: estimate_line line_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.estimate_line ALTER COLUMN line_id SET DEFAULT nextval('s14_insurance.estimate_line_line_id_seq'::regclass);


--
-- Name: garage garage_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.garage ALTER COLUMN garage_id SET DEFAULT nextval('s14_insurance.garage_garage_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.staff ALTER COLUMN staff_id SET DEFAULT nextval('s14_insurance.staff_staff_id_seq'::regclass);


--
-- Name: vehicle vehicle_id; Type: DEFAULT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.vehicle ALTER COLUMN vehicle_id SET DEFAULT nextval('s14_insurance.vehicle_vehicle_id_seq'::regclass);


--
-- Name: app_user user_id; Type: DEFAULT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.app_user ALTER COLUMN user_id SET DEFAULT nextval('s15_events.app_user_user_id_seq'::regclass);


--
-- Name: event event_id; Type: DEFAULT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.event ALTER COLUMN event_id SET DEFAULT nextval('s15_events.event_event_id_seq'::regclass);


--
-- Name: gate gate_id; Type: DEFAULT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.gate ALTER COLUMN gate_id SET DEFAULT nextval('s15_events.gate_gate_id_seq'::regclass);


--
-- Name: scan scan_id; Type: DEFAULT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.scan ALTER COLUMN scan_id SET DEFAULT nextval('s15_events.scan_scan_id_seq'::regclass);


--
-- Name: ticket_order order_id; Type: DEFAULT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket_order ALTER COLUMN order_id SET DEFAULT nextval('s15_events.ticket_order_order_id_seq'::regclass);


--
-- Name: allergy allergy_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.allergy ALTER COLUMN allergy_id SET DEFAULT nextval('s16_pharmacy.allergy_allergy_id_seq'::regclass);


--
-- Name: batch batch_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.batch ALTER COLUMN batch_id SET DEFAULT nextval('s16_pharmacy.batch_batch_id_seq'::regclass);


--
-- Name: drug drug_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.drug ALTER COLUMN drug_id SET DEFAULT nextval('s16_pharmacy.drug_drug_id_seq'::regclass);


--
-- Name: interaction interaction_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.interaction ALTER COLUMN interaction_id SET DEFAULT nextval('s16_pharmacy.interaction_interaction_id_seq'::regclass);


--
-- Name: patient patient_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.patient ALTER COLUMN patient_id SET DEFAULT nextval('s16_pharmacy.patient_patient_id_seq'::regclass);


--
-- Name: prescription rx_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.prescription ALTER COLUMN rx_id SET DEFAULT nextval('s16_pharmacy.prescription_rx_id_seq'::regclass);


--
-- Name: rx_line line_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.rx_line ALTER COLUMN line_id SET DEFAULT nextval('s16_pharmacy.rx_line_line_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.staff ALTER COLUMN staff_id SET DEFAULT nextval('s16_pharmacy.staff_staff_id_seq'::regclass);


--
-- Name: check_in checkin_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.check_in ALTER COLUMN checkin_id SET DEFAULT nextval('s17_fitness.check_in_checkin_id_seq'::regclass);


--
-- Name: member member_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.member ALTER COLUMN member_id SET DEFAULT nextval('s17_fitness.member_member_id_seq'::regclass);


--
-- Name: membership membership_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.membership ALTER COLUMN membership_id SET DEFAULT nextval('s17_fitness.membership_membership_id_seq'::regclass);


--
-- Name: plan_exercise item_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.plan_exercise ALTER COLUMN item_id SET DEFAULT nextval('s17_fitness.plan_exercise_item_id_seq'::regclass);


--
-- Name: retention_action action_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.retention_action ALTER COLUMN action_id SET DEFAULT nextval('s17_fitness.retention_action_action_id_seq'::regclass);


--
-- Name: set_log log_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.set_log ALTER COLUMN log_id SET DEFAULT nextval('s17_fitness.set_log_log_id_seq'::regclass);


--
-- Name: staff staff_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.staff ALTER COLUMN staff_id SET DEFAULT nextval('s17_fitness.staff_staff_id_seq'::regclass);


--
-- Name: workout_plan plan_id; Type: DEFAULT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.workout_plan ALTER COLUMN plan_id SET DEFAULT nextval('s17_fitness.workout_plan_plan_id_seq'::regclass);


--
-- Name: clash clash_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.clash ALTER COLUMN clash_id SET DEFAULT nextval('s18_construction.clash_clash_id_seq'::regclass);


--
-- Name: daily_plan plan_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.daily_plan ALTER COLUMN plan_id SET DEFAULT nextval('s18_construction.daily_plan_plan_id_seq'::regclass);


--
-- Name: material_order order_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.material_order ALTER COLUMN order_id SET DEFAULT nextval('s18_construction.material_order_order_id_seq'::regclass);


--
-- Name: milestone milestone_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.milestone ALTER COLUMN milestone_id SET DEFAULT nextval('s18_construction.milestone_milestone_id_seq'::regclass);


--
-- Name: ppe_event event_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.ppe_event ALTER COLUMN event_id SET DEFAULT nextval('s18_construction.ppe_event_event_id_seq'::regclass);


--
-- Name: project project_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.project ALTER COLUMN project_id SET DEFAULT nextval('s18_construction.project_project_id_seq'::regclass);


--
-- Name: zone zone_id; Type: DEFAULT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.zone ALTER COLUMN zone_id SET DEFAULT nextval('s18_construction.zone_zone_id_seq'::regclass);


--
-- Name: booking booking_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.booking ALTER COLUMN booking_id SET DEFAULT nextval('s19_salon.booking_booking_id_seq'::regclass);


--
-- Name: client client_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.client ALTER COLUMN client_id SET DEFAULT nextval('s19_salon.client_client_id_seq'::regclass);


--
-- Name: discount_slot slot_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.discount_slot ALTER COLUMN slot_id SET DEFAULT nextval('s19_salon.discount_slot_slot_id_seq'::regclass);


--
-- Name: product product_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.product ALTER COLUMN product_id SET DEFAULT nextval('s19_salon.product_product_id_seq'::regclass);


--
-- Name: service service_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.service ALTER COLUMN service_id SET DEFAULT nextval('s19_salon.service_service_id_seq'::regclass);


--
-- Name: stylist stylist_id; Type: DEFAULT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.stylist ALTER COLUMN stylist_id SET DEFAULT nextval('s19_salon.stylist_stylist_id_seq'::regclass);


--
-- Name: allocation allocation_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.allocation ALTER COLUMN allocation_id SET DEFAULT nextval('s20_agribusiness.allocation_allocation_id_seq'::regclass);


--
-- Name: buyer buyer_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.buyer ALTER COLUMN buyer_id SET DEFAULT nextval('s20_agribusiness.buyer_buyer_id_seq'::regclass);


--
-- Name: farmer farmer_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.farmer ALTER COLUMN farmer_id SET DEFAULT nextval('s20_agribusiness.farmer_farmer_id_seq'::regclass);


--
-- Name: lot lot_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.lot ALTER COLUMN lot_id SET DEFAULT nextval('s20_agribusiness.lot_lot_id_seq'::regclass);


--
-- Name: market_price price_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.market_price ALTER COLUMN price_id SET DEFAULT nextval('s20_agribusiness.market_price_price_id_seq'::regclass);


--
-- Name: order_req order_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.order_req ALTER COLUMN order_id SET DEFAULT nextval('s20_agribusiness.order_req_order_id_seq'::regclass);


--
-- Name: payment payment_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.payment ALTER COLUMN payment_id SET DEFAULT nextval('s20_agribusiness.payment_payment_id_seq'::regclass);


--
-- Name: shipment shipment_id; Type: DEFAULT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.shipment ALTER COLUMN shipment_id SET DEFAULT nextval('s20_agribusiness.shipment_shipment_id_seq'::regclass);


--
-- Name: app_user user_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.app_user ALTER COLUMN user_id SET DEFAULT nextval('s21_online_learning.app_user_user_id_seq'::regclass);


--
-- Name: attempt attempt_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.attempt ALTER COLUMN attempt_id SET DEFAULT nextval('s21_online_learning.attempt_attempt_id_seq'::regclass);


--
-- Name: course course_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.course ALTER COLUMN course_id SET DEFAULT nextval('s21_online_learning.course_course_id_seq'::regclass);


--
-- Name: enrolment enrolment_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.enrolment ALTER COLUMN enrolment_id SET DEFAULT nextval('s21_online_learning.enrolment_enrolment_id_seq'::regclass);


--
-- Name: lesson lesson_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson ALTER COLUMN lesson_id SET DEFAULT nextval('s21_online_learning.lesson_lesson_id_seq'::regclass);


--
-- Name: question question_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.question ALTER COLUMN question_id SET DEFAULT nextval('s21_online_learning.question_question_id_seq'::regclass);


--
-- Name: submission submission_id; Type: DEFAULT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.submission ALTER COLUMN submission_id SET DEFAULT nextval('s21_online_learning.submission_submission_id_seq'::regclass);


--
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (user_id);


--
-- Name: audit_log audit_log_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.audit_log
    ADD CONSTRAINT audit_log_pkey PRIMARY KEY (audit_id);


--
-- Name: demo_state demo_state_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.demo_state
    ADD CONSTRAINT demo_state_pkey PRIMARY KEY (user_id, system_num);


--
-- Name: schema_migration schema_migration_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.schema_migration
    ADD CONSTRAINT schema_migration_pkey PRIMARY KEY (filename);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (token_hash);


--
-- Name: system system_db_schema_key; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.system
    ADD CONSTRAINT system_db_schema_key UNIQUE (db_schema);


--
-- Name: system system_pkey; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.system
    ADD CONSTRAINT system_pkey PRIMARY KEY (num);


--
-- Name: system system_slug_key; Type: CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.system
    ADD CONSTRAINT system_slug_key UNIQUE (slug);


--
-- Name: category category_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.category
    ADD CONSTRAINT category_pkey PRIMARY KEY (category_id);


--
-- Name: order_item order_item_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.order_item
    ADD CONSTRAINT order_item_pkey PRIMARY KEY (item_id);


--
-- Name: order order_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace."order"
    ADD CONSTRAINT order_pkey PRIMARY KEY (order_id);


--
-- Name: payment payment_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.payment
    ADD CONSTRAINT payment_pkey PRIMARY KEY (payment_id);


--
-- Name: product product_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (product_id);


--
-- Name: review review_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.review
    ADD CONSTRAINT review_pkey PRIMARY KEY (review_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: appointment appointment_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.appointment
    ADD CONSTRAINT appointment_pkey PRIMARY KEY (appt_id);


--
-- Name: consultation consultation_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.consultation
    ADD CONSTRAINT consultation_pkey PRIMARY KEY (consult_id);


--
-- Name: doctor doctor_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.doctor
    ADD CONSTRAINT doctor_pkey PRIMARY KEY (doctor_id);


--
-- Name: drug drug_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.drug
    ADD CONSTRAINT drug_pkey PRIMARY KEY (drug_id);


--
-- Name: lab_result lab_result_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.lab_result
    ADD CONSTRAINT lab_result_pkey PRIMARY KEY (lab_id);


--
-- Name: patient patient_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.patient
    ADD CONSTRAINT patient_pkey PRIMARY KEY (patient_id);


--
-- Name: prescription_item prescription_item_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription_item
    ADD CONSTRAINT prescription_item_pkey PRIMARY KEY (item_id);


--
-- Name: prescription prescription_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription
    ADD CONSTRAINT prescription_pkey PRIMARY KEY (rx_id);


--
-- Name: triage_assessment triage_assessment_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.triage_assessment
    ADD CONSTRAINT triage_assessment_pkey PRIMARY KEY (triage_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: crop_scan crop_scan_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.crop_scan
    ADD CONSTRAINT crop_scan_pkey PRIMARY KEY (scan_id);


--
-- Name: farm_plot farm_plot_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farm_plot
    ADD CONSTRAINT farm_plot_pkey PRIMARY KEY (plot_id);


--
-- Name: farmer farmer_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farmer
    ADD CONSTRAINT farmer_pkey PRIMARY KEY (farmer_id);


--
-- Name: harvest_booking harvest_booking_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.harvest_booking
    ADD CONSTRAINT harvest_booking_pkey PRIMARY KEY (booking_id);


--
-- Name: irrigation_log irrigation_log_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.irrigation_log
    ADD CONSTRAINT irrigation_log_pkey PRIMARY KEY (log_id);


--
-- Name: treatment treatment_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.treatment
    ADD CONSTRAINT treatment_pkey PRIMARY KEY (treatment_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: yield_forecast yield_forecast_pkey; Type: CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.yield_forecast
    ADD CONSTRAINT yield_forecast_pkey PRIMARY KEY (forecast_id);


--
-- Name: customer customer_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.customer
    ADD CONSTRAINT customer_pkey PRIMARY KEY (customer_id);


--
-- Name: delivery_order delivery_order_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.delivery_order
    ADD CONSTRAINT delivery_order_pkey PRIMARY KEY (order_id);


--
-- Name: driver driver_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.driver
    ADD CONSTRAINT driver_pkey PRIMARY KEY (driver_id);


--
-- Name: maintenance_alert maintenance_alert_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.maintenance_alert
    ADD CONSTRAINT maintenance_alert_pkey PRIMARY KEY (alert_id);


--
-- Name: telemetry telemetry_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.telemetry
    ADD CONSTRAINT telemetry_pkey PRIMARY KEY (reading_id);


--
-- Name: trip trip_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip
    ADD CONSTRAINT trip_pkey PRIMARY KEY (trip_id);


--
-- Name: trip_stop trip_stop_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip_stop
    ADD CONSTRAINT trip_stop_pkey PRIMARY KEY (stop_id);


--
-- Name: vehicle vehicle_pkey; Type: CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.vehicle
    ADD CONSTRAINT vehicle_pkey PRIMARY KEY (vehicle_id);


--
-- Name: course course_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.course
    ADD CONSTRAINT course_pkey PRIMARY KEY (course_id);


--
-- Name: enrolment enrolment_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.enrolment
    ADD CONSTRAINT enrolment_pkey PRIMARY KEY (enrol_id);


--
-- Name: intervention intervention_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.intervention
    ADD CONSTRAINT intervention_pkey PRIMARY KEY (intervention_id);


--
-- Name: note_passage note_passage_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.note_passage
    ADD CONSTRAINT note_passage_pkey PRIMARY KEY (passage_id);


--
-- Name: question question_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.question
    ADD CONSTRAINT question_pkey PRIMARY KEY (question_id);


--
-- Name: quiz_attempt quiz_attempt_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.quiz_attempt
    ADD CONSTRAINT quiz_attempt_pkey PRIMARY KEY (attempt_id);


--
-- Name: response response_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.response
    ADD CONSTRAINT response_pkey PRIMARY KEY (response_id);


--
-- Name: tutor_chat tutor_chat_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.tutor_chat
    ADD CONSTRAINT tutor_chat_pkey PRIMARY KEY (chat_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: applicant applicant_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.applicant
    ADD CONSTRAINT applicant_pkey PRIMARY KEY (applicant_id);


--
-- Name: document document_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.document
    ADD CONSTRAINT document_pkey PRIMARY KEY (doc_id);


--
-- Name: loan_application loan_application_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.loan_application
    ADD CONSTRAINT loan_application_pkey PRIMARY KEY (loan_id);


--
-- Name: policy policy_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.policy
    ADD CONSTRAINT policy_pkey PRIMARY KEY (policy_id);


--
-- Name: repayment repayment_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.repayment
    ADD CONSTRAINT repayment_pkey PRIMARY KEY (pay_id);


--
-- Name: risk_report risk_report_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.risk_report
    ADD CONSTRAINT risk_report_pkey PRIMARY KEY (report_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: customer_order customer_order_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.customer_order
    ADD CONSTRAINT customer_order_pkey PRIMARY KEY (order_id);


--
-- Name: dining_table dining_table_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.dining_table
    ADD CONSTRAINT dining_table_pkey PRIMARY KEY (table_id);


--
-- Name: ingredient ingredient_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.ingredient
    ADD CONSTRAINT ingredient_pkey PRIMARY KEY (ingredient_id);


--
-- Name: menu_item menu_item_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.menu_item
    ADD CONSTRAINT menu_item_pkey PRIMARY KEY (item_id);


--
-- Name: order_item order_item_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.order_item
    ADD CONSTRAINT order_item_pkey PRIMARY KEY (order_item_id);


--
-- Name: purchase_order purchase_order_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.purchase_order
    ADD CONSTRAINT purchase_order_pkey PRIMARY KEY (po_id);


--
-- Name: recipe_line recipe_line_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.recipe_line
    ADD CONSTRAINT recipe_line_pkey PRIMARY KEY (line_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: waste_log waste_log_pkey; Type: CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.waste_log
    ADD CONSTRAINT waste_log_pkey PRIMARY KEY (waste_id);


--
-- Name: action_plan action_plan_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.action_plan
    ADD CONSTRAINT action_plan_pkey PRIMARY KEY (plan_id);


--
-- Name: application application_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.application
    ADD CONSTRAINT application_pkey PRIMARY KEY (application_id);


--
-- Name: candidate candidate_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.candidate
    ADD CONSTRAINT candidate_pkey PRIMARY KEY (candidate_id);


--
-- Name: employee employee_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.employee
    ADD CONSTRAINT employee_pkey PRIMARY KEY (employee_id);


--
-- Name: interview interview_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.interview
    ADD CONSTRAINT interview_pkey PRIMARY KEY (interview_id);


--
-- Name: job job_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.job
    ADD CONSTRAINT job_pkey PRIMARY KEY (job_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: area area_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.area
    ADD CONSTRAINT area_pkey PRIMARY KEY (area_id);


--
-- Name: listing listing_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.listing
    ADD CONSTRAINT listing_pkey PRIMARY KEY (listing_id);


--
-- Name: photo photo_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.photo
    ADD CONSTRAINT photo_pkey PRIMARY KEY (photo_id);


--
-- Name: review review_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.review
    ADD CONSTRAINT review_pkey PRIMARY KEY (review_id);


--
-- Name: user user_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate."user"
    ADD CONSTRAINT user_pkey PRIMARY KEY (user_id);


--
-- Name: valuation valuation_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.valuation
    ADD CONSTRAINT valuation_pkey PRIMARY KEY (valuation_id);


--
-- Name: viewing viewing_pkey; Type: CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.viewing
    ADD CONSTRAINT viewing_pkey PRIMARY KEY (viewing_id);


--
-- Name: batch batch_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.batch
    ADD CONSTRAINT batch_pkey PRIMARY KEY (batch_id);


--
-- Name: employee employee_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.employee
    ADD CONSTRAINT employee_pkey PRIMARY KEY (employee_id);


--
-- Name: inspection inspection_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.inspection
    ADD CONSTRAINT inspection_pkey PRIMARY KEY (inspection_id);


--
-- Name: machine machine_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.machine
    ADD CONSTRAINT machine_pkey PRIMARY KEY (machine_id);


--
-- Name: production_order production_order_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.production_order
    ADD CONSTRAINT production_order_pkey PRIMARY KEY (order_id);


--
-- Name: sensor_reading sensor_reading_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.sensor_reading
    ADD CONSTRAINT sensor_reading_pkey PRIMARY KEY (reading_id);


--
-- Name: work_order work_order_pkey; Type: CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.work_order
    ADD CONSTRAINT work_order_pkey PRIMARY KEY (wo_id);


--
-- Name: daily_rate daily_rate_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.daily_rate
    ADD CONSTRAINT daily_rate_pkey PRIMARY KEY (rate_id);


--
-- Name: guest guest_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.guest
    ADD CONSTRAINT guest_pkey PRIMARY KEY (guest_id);


--
-- Name: payment payment_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.payment
    ADD CONSTRAINT payment_pkey PRIMARY KEY (payment_id);


--
-- Name: reservation reservation_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.reservation
    ADD CONSTRAINT reservation_pkey PRIMARY KEY (reservation_id);


--
-- Name: room room_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.room
    ADD CONSTRAINT room_pkey PRIMARY KEY (room_no);


--
-- Name: room_type room_type_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.room_type
    ADD CONSTRAINT room_type_pkey PRIMARY KEY (type_id);


--
-- Name: service_request service_request_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.service_request
    ADD CONSTRAINT service_request_pkey PRIMARY KEY (request_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: customer customer_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.customer
    ADD CONSTRAINT customer_pkey PRIMARY KEY (customer_id);


--
-- Name: feeder feeder_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.feeder
    ADD CONSTRAINT feeder_pkey PRIMARY KEY (feeder_id);


--
-- Name: inspection inspection_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.inspection
    ADD CONSTRAINT inspection_pkey PRIMARY KEY (inspection_id);


--
-- Name: meter meter_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.meter
    ADD CONSTRAINT meter_pkey PRIMARY KEY (meter_no);


--
-- Name: outage_report outage_report_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.outage_report
    ADD CONSTRAINT outage_report_pkey PRIMARY KEY (report_id);


--
-- Name: reading reading_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.reading
    ADD CONSTRAINT reading_pkey PRIMARY KEY (reading_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: transformer transformer_pkey; Type: CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.transformer
    ADD CONSTRAINT transformer_pkey PRIMARY KEY (transformer_id);


--
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (user_id);


--
-- Name: clause clause_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.clause
    ADD CONSTRAINT clause_pkey PRIMARY KEY (clause_id);


--
-- Name: contract contract_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract
    ADD CONSTRAINT contract_pkey PRIMARY KEY (contract_id);


--
-- Name: contract_version contract_version_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract_version
    ADD CONSTRAINT contract_version_pkey PRIMARY KEY (version_id);


--
-- Name: obligation obligation_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.obligation
    ADD CONSTRAINT obligation_pkey PRIMARY KEY (obligation_id);


--
-- Name: review_decision review_decision_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.review_decision
    ADD CONSTRAINT review_decision_pkey PRIMARY KEY (decision_id);


--
-- Name: standard_clause standard_clause_pkey; Type: CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.standard_clause
    ADD CONSTRAINT standard_clause_pkey PRIMARY KEY (std_id);


--
-- Name: bin bin_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.bin
    ADD CONSTRAINT bin_pkey PRIMARY KEY (bin_id);


--
-- Name: citizen citizen_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.citizen
    ADD CONSTRAINT citizen_pkey PRIMARY KEY (citizen_id);


--
-- Name: dumping_report dumping_report_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.dumping_report
    ADD CONSTRAINT dumping_report_pkey PRIMARY KEY (report_id);


--
-- Name: fill_reading fill_reading_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.fill_reading
    ADD CONSTRAINT fill_reading_pkey PRIMARY KEY (reading_id);


--
-- Name: route route_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route
    ADD CONSTRAINT route_pkey PRIMARY KEY (route_id);


--
-- Name: route_stop route_stop_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route_stop
    ADD CONSTRAINT route_stop_pkey PRIMARY KEY (stop_id);


--
-- Name: sort_record sort_record_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.sort_record
    ADD CONSTRAINT sort_record_pkey PRIMARY KEY (sort_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: claim_photo claim_photo_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim_photo
    ADD CONSTRAINT claim_photo_pkey PRIMARY KEY (photo_id);


--
-- Name: claim claim_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim
    ADD CONSTRAINT claim_pkey PRIMARY KEY (claim_no);


--
-- Name: customer customer_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.customer
    ADD CONSTRAINT customer_pkey PRIMARY KEY (customer_id);


--
-- Name: estimate_line estimate_line_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.estimate_line
    ADD CONSTRAINT estimate_line_pkey PRIMARY KEY (line_id);


--
-- Name: garage garage_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.garage
    ADD CONSTRAINT garage_pkey PRIMARY KEY (garage_id);


--
-- Name: policy policy_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.policy
    ADD CONSTRAINT policy_pkey PRIMARY KEY (policy_no);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: vehicle vehicle_pkey; Type: CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.vehicle
    ADD CONSTRAINT vehicle_pkey PRIMARY KEY (vehicle_id);


--
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (user_id);


--
-- Name: event event_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.event
    ADD CONSTRAINT event_pkey PRIMARY KEY (event_id);


--
-- Name: gate gate_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.gate
    ADD CONSTRAINT gate_pkey PRIMARY KEY (gate_id);


--
-- Name: purchase_session purchase_session_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.purchase_session
    ADD CONSTRAINT purchase_session_pkey PRIMARY KEY (session_id);


--
-- Name: scan scan_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.scan
    ADD CONSTRAINT scan_pkey PRIMARY KEY (scan_id);


--
-- Name: ticket_order ticket_order_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket_order
    ADD CONSTRAINT ticket_order_pkey PRIMARY KEY (order_id);


--
-- Name: ticket ticket_pkey; Type: CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket
    ADD CONSTRAINT ticket_pkey PRIMARY KEY (ticket_code);


--
-- Name: allergy allergy_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.allergy
    ADD CONSTRAINT allergy_pkey PRIMARY KEY (allergy_id);


--
-- Name: batch batch_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.batch
    ADD CONSTRAINT batch_pkey PRIMARY KEY (batch_id);


--
-- Name: drug drug_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.drug
    ADD CONSTRAINT drug_pkey PRIMARY KEY (drug_id);


--
-- Name: interaction interaction_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.interaction
    ADD CONSTRAINT interaction_pkey PRIMARY KEY (interaction_id);


--
-- Name: patient patient_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.patient
    ADD CONSTRAINT patient_pkey PRIMARY KEY (patient_id);


--
-- Name: prescription prescription_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.prescription
    ADD CONSTRAINT prescription_pkey PRIMARY KEY (rx_id);


--
-- Name: rx_line rx_line_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.rx_line
    ADD CONSTRAINT rx_line_pkey PRIMARY KEY (line_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: check_in check_in_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.check_in
    ADD CONSTRAINT check_in_pkey PRIMARY KEY (checkin_id);


--
-- Name: member member_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.member
    ADD CONSTRAINT member_pkey PRIMARY KEY (member_id);


--
-- Name: membership membership_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.membership
    ADD CONSTRAINT membership_pkey PRIMARY KEY (membership_id);


--
-- Name: plan_exercise plan_exercise_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.plan_exercise
    ADD CONSTRAINT plan_exercise_pkey PRIMARY KEY (item_id);


--
-- Name: retention_action retention_action_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.retention_action
    ADD CONSTRAINT retention_action_pkey PRIMARY KEY (action_id);


--
-- Name: set_log set_log_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.set_log
    ADD CONSTRAINT set_log_pkey PRIMARY KEY (log_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (staff_id);


--
-- Name: workout_plan workout_plan_pkey; Type: CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.workout_plan
    ADD CONSTRAINT workout_plan_pkey PRIMARY KEY (plan_id);


--
-- Name: clash clash_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.clash
    ADD CONSTRAINT clash_pkey PRIMARY KEY (clash_id);


--
-- Name: daily_plan daily_plan_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.daily_plan
    ADD CONSTRAINT daily_plan_pkey PRIMARY KEY (plan_id);


--
-- Name: design_element design_element_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.design_element
    ADD CONSTRAINT design_element_pkey PRIMARY KEY (element_id);


--
-- Name: material_order material_order_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.material_order
    ADD CONSTRAINT material_order_pkey PRIMARY KEY (order_id);


--
-- Name: milestone milestone_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.milestone
    ADD CONSTRAINT milestone_pkey PRIMARY KEY (milestone_id);


--
-- Name: ppe_event ppe_event_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.ppe_event
    ADD CONSTRAINT ppe_event_pkey PRIMARY KEY (event_id);


--
-- Name: project project_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.project
    ADD CONSTRAINT project_pkey PRIMARY KEY (project_id);


--
-- Name: zone zone_pkey; Type: CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.zone
    ADD CONSTRAINT zone_pkey PRIMARY KEY (zone_id);


--
-- Name: booking booking_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.booking
    ADD CONSTRAINT booking_pkey PRIMARY KEY (booking_id);


--
-- Name: client client_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.client
    ADD CONSTRAINT client_pkey PRIMARY KEY (client_id);


--
-- Name: discount_slot discount_slot_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.discount_slot
    ADD CONSTRAINT discount_slot_pkey PRIMARY KEY (slot_id);


--
-- Name: product product_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (product_id);


--
-- Name: service service_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.service
    ADD CONSTRAINT service_pkey PRIMARY KEY (service_id);


--
-- Name: service_product service_product_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.service_product
    ADD CONSTRAINT service_product_pkey PRIMARY KEY (service_id, product_id);


--
-- Name: stylist stylist_pkey; Type: CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.stylist
    ADD CONSTRAINT stylist_pkey PRIMARY KEY (stylist_id);


--
-- Name: allocation allocation_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.allocation
    ADD CONSTRAINT allocation_pkey PRIMARY KEY (allocation_id);


--
-- Name: buyer buyer_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.buyer
    ADD CONSTRAINT buyer_pkey PRIMARY KEY (buyer_id);


--
-- Name: farmer farmer_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.farmer
    ADD CONSTRAINT farmer_pkey PRIMARY KEY (farmer_id);


--
-- Name: lot lot_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.lot
    ADD CONSTRAINT lot_pkey PRIMARY KEY (lot_id);


--
-- Name: market_price market_price_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.market_price
    ADD CONSTRAINT market_price_pkey PRIMARY KEY (price_id);


--
-- Name: order_req order_req_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.order_req
    ADD CONSTRAINT order_req_pkey PRIMARY KEY (order_id);


--
-- Name: payment payment_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.payment
    ADD CONSTRAINT payment_pkey PRIMARY KEY (payment_id);


--
-- Name: shipment shipment_pkey; Type: CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.shipment
    ADD CONSTRAINT shipment_pkey PRIMARY KEY (shipment_id);


--
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (user_id);


--
-- Name: attempt attempt_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.attempt
    ADD CONSTRAINT attempt_pkey PRIMARY KEY (attempt_id);


--
-- Name: course course_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.course
    ADD CONSTRAINT course_pkey PRIMARY KEY (course_id);


--
-- Name: enrolment enrolment_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.enrolment
    ADD CONSTRAINT enrolment_pkey PRIMARY KEY (enrolment_id);


--
-- Name: lesson lesson_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson
    ADD CONSTRAINT lesson_pkey PRIMARY KEY (lesson_id);


--
-- Name: lesson_progress lesson_progress_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson_progress
    ADD CONSTRAINT lesson_progress_pkey PRIMARY KEY (enrolment_id, lesson_id);


--
-- Name: question question_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.question
    ADD CONSTRAINT question_pkey PRIMARY KEY (question_id);


--
-- Name: submission submission_pkey; Type: CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.submission
    ADD CONSTRAINT submission_pkey PRIMARY KEY (submission_id);


--
-- Name: ix_audit_at; Type: INDEX; Schema: core; Owner: -
--

CREATE INDEX ix_audit_at ON core.audit_log USING btree (at DESC);


--
-- Name: ix_session_expiry; Type: INDEX; Schema: core; Owner: -
--

CREATE INDEX ix_session_expiry ON core.session USING btree (expires_at);


--
-- Name: ix_session_user; Type: INDEX; Schema: core; Owner: -
--

CREATE INDEX ix_session_user ON core.session USING btree (user_id);


--
-- Name: ux_app_user_email; Type: INDEX; Schema: core; Owner: -
--

CREATE UNIQUE INDEX ux_app_user_email ON core.app_user USING btree (lower((email)::text));


--
-- Name: ix_s00_marketplace_order_item_order_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_order_item_order_id ON s00_marketplace.order_item USING btree (order_id);


--
-- Name: ix_s00_marketplace_order_item_product_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_order_item_product_id ON s00_marketplace.order_item USING btree (product_id);


--
-- Name: ix_s00_marketplace_order_user_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_order_user_id ON s00_marketplace."order" USING btree (user_id);


--
-- Name: ix_s00_marketplace_payment_order_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_payment_order_id ON s00_marketplace.payment USING btree (order_id);


--
-- Name: ix_s00_marketplace_product_category_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_product_category_id ON s00_marketplace.product USING btree (category_id);


--
-- Name: ix_s00_marketplace_product_seller_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_product_seller_id ON s00_marketplace.product USING btree (seller_id);


--
-- Name: ix_s00_marketplace_review_product_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_review_product_id ON s00_marketplace.review USING btree (product_id);


--
-- Name: ix_s00_marketplace_review_user_id; Type: INDEX; Schema: s00_marketplace; Owner: -
--

CREATE INDEX ix_s00_marketplace_review_user_id ON s00_marketplace.review USING btree (user_id);


--
-- Name: ix_s01_hospital_appointment_doctor_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_appointment_doctor_id ON s01_hospital.appointment USING btree (doctor_id);


--
-- Name: ix_s01_hospital_appointment_patient_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_appointment_patient_id ON s01_hospital.appointment USING btree (patient_id);


--
-- Name: ix_s01_hospital_consultation_appt_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_consultation_appt_id ON s01_hospital.consultation USING btree (appt_id);


--
-- Name: ix_s01_hospital_doctor_user_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_doctor_user_id ON s01_hospital.doctor USING btree (user_id);


--
-- Name: ix_s01_hospital_lab_result_approved_by; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_lab_result_approved_by ON s01_hospital.lab_result USING btree (approved_by);


--
-- Name: ix_s01_hospital_lab_result_patient_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_lab_result_patient_id ON s01_hospital.lab_result USING btree (patient_id);


--
-- Name: ix_s01_hospital_patient_user_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_patient_user_id ON s01_hospital.patient USING btree (user_id);


--
-- Name: ix_s01_hospital_prescription_consult_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_prescription_consult_id ON s01_hospital.prescription USING btree (consult_id);


--
-- Name: ix_s01_hospital_prescription_item_drug_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_prescription_item_drug_id ON s01_hospital.prescription_item USING btree (drug_id);


--
-- Name: ix_s01_hospital_prescription_item_rx_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_prescription_item_rx_id ON s01_hospital.prescription_item USING btree (rx_id);


--
-- Name: ix_s01_hospital_triage_assessment_appt_id; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_triage_assessment_appt_id ON s01_hospital.triage_assessment USING btree (appt_id);


--
-- Name: ix_s01_hospital_triage_assessment_reviewed_by; Type: INDEX; Schema: s01_hospital; Owner: -
--

CREATE INDEX ix_s01_hospital_triage_assessment_reviewed_by ON s01_hospital.triage_assessment USING btree (reviewed_by);


--
-- Name: ix_s02_agriculture_crop_scan_plot_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_crop_scan_plot_id ON s02_agriculture.crop_scan USING btree (plot_id);


--
-- Name: ix_s02_agriculture_crop_scan_verified_by; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_crop_scan_verified_by ON s02_agriculture.crop_scan USING btree (verified_by);


--
-- Name: ix_s02_agriculture_farm_plot_farmer_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_farm_plot_farmer_id ON s02_agriculture.farm_plot USING btree (farmer_id);


--
-- Name: ix_s02_agriculture_farmer_user_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_farmer_user_id ON s02_agriculture.farmer USING btree (user_id);


--
-- Name: ix_s02_agriculture_harvest_booking_buyer_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_harvest_booking_buyer_id ON s02_agriculture.harvest_booking USING btree (buyer_id);


--
-- Name: ix_s02_agriculture_harvest_booking_forecast_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_harvest_booking_forecast_id ON s02_agriculture.harvest_booking USING btree (forecast_id);


--
-- Name: ix_s02_agriculture_irrigation_log_plot_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_irrigation_log_plot_id ON s02_agriculture.irrigation_log USING btree (plot_id);


--
-- Name: ix_s02_agriculture_treatment_scan_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_treatment_scan_id ON s02_agriculture.treatment USING btree (scan_id);


--
-- Name: ix_s02_agriculture_yield_forecast_plot_id; Type: INDEX; Schema: s02_agriculture; Owner: -
--

CREATE INDEX ix_s02_agriculture_yield_forecast_plot_id ON s02_agriculture.yield_forecast USING btree (plot_id);


--
-- Name: ix_s03_logistics_delivery_order_customer_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_delivery_order_customer_id ON s03_logistics.delivery_order USING btree (customer_id);


--
-- Name: ix_s03_logistics_maintenance_alert_vehicle_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_maintenance_alert_vehicle_id ON s03_logistics.maintenance_alert USING btree (vehicle_id);


--
-- Name: ix_s03_logistics_telemetry_vehicle_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_telemetry_vehicle_id ON s03_logistics.telemetry USING btree (vehicle_id);


--
-- Name: ix_s03_logistics_trip_driver_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_trip_driver_id ON s03_logistics.trip USING btree (driver_id);


--
-- Name: ix_s03_logistics_trip_stop_order_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_trip_stop_order_id ON s03_logistics.trip_stop USING btree (order_id);


--
-- Name: ix_s03_logistics_trip_stop_trip_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_trip_stop_trip_id ON s03_logistics.trip_stop USING btree (trip_id);


--
-- Name: ix_s03_logistics_trip_vehicle_id; Type: INDEX; Schema: s03_logistics; Owner: -
--

CREATE INDEX ix_s03_logistics_trip_vehicle_id ON s03_logistics.trip USING btree (vehicle_id);


--
-- Name: ix_s04_elearning_course_lecturer_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_course_lecturer_id ON s04_elearning.course USING btree (lecturer_id);


--
-- Name: ix_s04_elearning_enrolment_course_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_enrolment_course_id ON s04_elearning.enrolment USING btree (course_id);


--
-- Name: ix_s04_elearning_enrolment_user_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_enrolment_user_id ON s04_elearning.enrolment USING btree (user_id);


--
-- Name: ix_s04_elearning_intervention_advisor_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_intervention_advisor_id ON s04_elearning.intervention USING btree (advisor_id);


--
-- Name: ix_s04_elearning_intervention_enrol_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_intervention_enrol_id ON s04_elearning.intervention USING btree (enrol_id);


--
-- Name: ix_s04_elearning_note_passage_course_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_note_passage_course_id ON s04_elearning.note_passage USING btree (course_id);


--
-- Name: ix_s04_elearning_question_course_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_question_course_id ON s04_elearning.question USING btree (course_id);


--
-- Name: ix_s04_elearning_quiz_attempt_enrol_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_quiz_attempt_enrol_id ON s04_elearning.quiz_attempt USING btree (enrol_id);


--
-- Name: ix_s04_elearning_response_attempt_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_response_attempt_id ON s04_elearning.response USING btree (attempt_id);


--
-- Name: ix_s04_elearning_response_question_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_response_question_id ON s04_elearning.response USING btree (question_id);


--
-- Name: ix_s04_elearning_tutor_chat_cited_passage; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_tutor_chat_cited_passage ON s04_elearning.tutor_chat USING btree (cited_passage);


--
-- Name: ix_s04_elearning_tutor_chat_enrol_id; Type: INDEX; Schema: s04_elearning; Owner: -
--

CREATE INDEX ix_s04_elearning_tutor_chat_enrol_id ON s04_elearning.tutor_chat USING btree (enrol_id);


--
-- Name: ix_s05_microfinance_document_applicant_id; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_document_applicant_id ON s05_microfinance.document USING btree (applicant_id);


--
-- Name: ix_s05_microfinance_loan_application_applicant_id; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_loan_application_applicant_id ON s05_microfinance.loan_application USING btree (applicant_id);


--
-- Name: ix_s05_microfinance_policy_set_by; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_policy_set_by ON s05_microfinance.policy USING btree (set_by);


--
-- Name: ix_s05_microfinance_repayment_loan_id; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_repayment_loan_id ON s05_microfinance.repayment USING btree (loan_id);


--
-- Name: ix_s05_microfinance_risk_report_loan_id; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_risk_report_loan_id ON s05_microfinance.risk_report USING btree (loan_id);


--
-- Name: ix_s05_microfinance_risk_report_officer_id; Type: INDEX; Schema: s05_microfinance; Owner: -
--

CREATE INDEX ix_s05_microfinance_risk_report_officer_id ON s05_microfinance.risk_report USING btree (officer_id);


--
-- Name: ix_s06_restaurant_customer_order_table_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_customer_order_table_id ON s06_restaurant.customer_order USING btree (table_id);


--
-- Name: ix_s06_restaurant_order_item_item_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_order_item_item_id ON s06_restaurant.order_item USING btree (item_id);


--
-- Name: ix_s06_restaurant_order_item_order_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_order_item_order_id ON s06_restaurant.order_item USING btree (order_id);


--
-- Name: ix_s06_restaurant_purchase_order_approved_by; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_purchase_order_approved_by ON s06_restaurant.purchase_order USING btree (approved_by);


--
-- Name: ix_s06_restaurant_purchase_order_ingredient_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_purchase_order_ingredient_id ON s06_restaurant.purchase_order USING btree (ingredient_id);


--
-- Name: ix_s06_restaurant_recipe_line_ingredient_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_recipe_line_ingredient_id ON s06_restaurant.recipe_line USING btree (ingredient_id);


--
-- Name: ix_s06_restaurant_recipe_line_item_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_recipe_line_item_id ON s06_restaurant.recipe_line USING btree (item_id);


--
-- Name: ix_s06_restaurant_waste_log_ingredient_id; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_waste_log_ingredient_id ON s06_restaurant.waste_log USING btree (ingredient_id);


--
-- Name: ix_s06_restaurant_waste_log_logged_by; Type: INDEX; Schema: s06_restaurant; Owner: -
--

CREATE INDEX ix_s06_restaurant_waste_log_logged_by ON s06_restaurant.waste_log USING btree (logged_by);


--
-- Name: ix_s07_recruitment_action_plan_employee_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_action_plan_employee_id ON s07_recruitment.action_plan USING btree (employee_id);


--
-- Name: ix_s07_recruitment_action_plan_owner_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_action_plan_owner_id ON s07_recruitment.action_plan USING btree (owner_id);


--
-- Name: ix_s07_recruitment_application_candidate_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_application_candidate_id ON s07_recruitment.application USING btree (candidate_id);


--
-- Name: ix_s07_recruitment_application_job_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_application_job_id ON s07_recruitment.application USING btree (job_id);


--
-- Name: ix_s07_recruitment_candidate_user_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_candidate_user_id ON s07_recruitment.candidate USING btree (user_id);


--
-- Name: ix_s07_recruitment_interview_application_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_interview_application_id ON s07_recruitment.interview USING btree (application_id);


--
-- Name: ix_s07_recruitment_job_recruiter_id; Type: INDEX; Schema: s07_recruitment; Owner: -
--

CREATE INDEX ix_s07_recruitment_job_recruiter_id ON s07_recruitment.job USING btree (recruiter_id);


--
-- Name: ix_s08_real_estate_listing_area_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_listing_area_id ON s08_real_estate.listing USING btree (area_id);


--
-- Name: ix_s08_real_estate_listing_owner_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_listing_owner_id ON s08_real_estate.listing USING btree (owner_id);


--
-- Name: ix_s08_real_estate_photo_listing_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_photo_listing_id ON s08_real_estate.photo USING btree (listing_id);


--
-- Name: ix_s08_real_estate_review_listing_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_review_listing_id ON s08_real_estate.review USING btree (listing_id);


--
-- Name: ix_s08_real_estate_review_valuer_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_review_valuer_id ON s08_real_estate.review USING btree (valuer_id);


--
-- Name: ix_s08_real_estate_valuation_listing_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_valuation_listing_id ON s08_real_estate.valuation USING btree (listing_id);


--
-- Name: ix_s08_real_estate_viewing_listing_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_viewing_listing_id ON s08_real_estate.viewing USING btree (listing_id);


--
-- Name: ix_s08_real_estate_viewing_tenant_id; Type: INDEX; Schema: s08_real_estate; Owner: -
--

CREATE INDEX ix_s08_real_estate_viewing_tenant_id ON s08_real_estate.viewing USING btree (tenant_id);


--
-- Name: ix_s09_manufacturing_batch_order_id; Type: INDEX; Schema: s09_manufacturing; Owner: -
--

CREATE INDEX ix_s09_manufacturing_batch_order_id ON s09_manufacturing.batch USING btree (order_id);


--
-- Name: ix_s09_manufacturing_inspection_batch_id; Type: INDEX; Schema: s09_manufacturing; Owner: -
--

CREATE INDEX ix_s09_manufacturing_inspection_batch_id ON s09_manufacturing.inspection USING btree (batch_id);


--
-- Name: ix_s09_manufacturing_sensor_reading_machine_id; Type: INDEX; Schema: s09_manufacturing; Owner: -
--

CREATE INDEX ix_s09_manufacturing_sensor_reading_machine_id ON s09_manufacturing.sensor_reading USING btree (machine_id);


--
-- Name: ix_s09_manufacturing_work_order_machine_id; Type: INDEX; Schema: s09_manufacturing; Owner: -
--

CREATE INDEX ix_s09_manufacturing_work_order_machine_id ON s09_manufacturing.work_order USING btree (machine_id);


--
-- Name: ix_s09_manufacturing_work_order_raised_by; Type: INDEX; Schema: s09_manufacturing; Owner: -
--

CREATE INDEX ix_s09_manufacturing_work_order_raised_by ON s09_manufacturing.work_order USING btree (raised_by);


--
-- Name: ix_s10_hotel_daily_rate_type_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_daily_rate_type_id ON s10_hotel.daily_rate USING btree (type_id);


--
-- Name: ix_s10_hotel_payment_reservation_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_payment_reservation_id ON s10_hotel.payment USING btree (reservation_id);


--
-- Name: ix_s10_hotel_reservation_guest_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_reservation_guest_id ON s10_hotel.reservation USING btree (guest_id);


--
-- Name: ix_s10_hotel_reservation_room_no; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_reservation_room_no ON s10_hotel.reservation USING btree (room_no);


--
-- Name: ix_s10_hotel_reservation_type_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_reservation_type_id ON s10_hotel.reservation USING btree (type_id);


--
-- Name: ix_s10_hotel_room_type_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_room_type_id ON s10_hotel.room USING btree (type_id);


--
-- Name: ix_s10_hotel_service_request_assigned_to; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_service_request_assigned_to ON s10_hotel.service_request USING btree (assigned_to);


--
-- Name: ix_s10_hotel_service_request_reservation_id; Type: INDEX; Schema: s10_hotel; Owner: -
--

CREATE INDEX ix_s10_hotel_service_request_reservation_id ON s10_hotel.service_request USING btree (reservation_id);


--
-- Name: ix_s11_energy_inspection_inspector_id; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_inspection_inspector_id ON s11_energy.inspection USING btree (inspector_id);


--
-- Name: ix_s11_energy_inspection_meter_no; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_inspection_meter_no ON s11_energy.inspection USING btree (meter_no);


--
-- Name: ix_s11_energy_meter_customer_id; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_meter_customer_id ON s11_energy.meter USING btree (customer_id);


--
-- Name: ix_s11_energy_meter_transformer_id; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_meter_transformer_id ON s11_energy.meter USING btree (transformer_id);


--
-- Name: ix_s11_energy_outage_report_meter_no; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_outage_report_meter_no ON s11_energy.outage_report USING btree (meter_no);


--
-- Name: ix_s11_energy_reading_meter_no; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_reading_meter_no ON s11_energy.reading USING btree (meter_no);


--
-- Name: ix_s11_energy_transformer_feeder_id; Type: INDEX; Schema: s11_energy; Owner: -
--

CREATE INDEX ix_s11_energy_transformer_feeder_id ON s11_energy.transformer USING btree (feeder_id);


--
-- Name: ix_s12_legal_clause_contract_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_clause_contract_id ON s12_legal.clause USING btree (contract_id);


--
-- Name: ix_s12_legal_contract_owner_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_contract_owner_id ON s12_legal.contract USING btree (owner_id);


--
-- Name: ix_s12_legal_contract_version_contract_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_contract_version_contract_id ON s12_legal.contract_version USING btree (contract_id);


--
-- Name: ix_s12_legal_obligation_contract_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_obligation_contract_id ON s12_legal.obligation USING btree (contract_id);


--
-- Name: ix_s12_legal_review_decision_clause_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_review_decision_clause_id ON s12_legal.review_decision USING btree (clause_id);


--
-- Name: ix_s12_legal_review_decision_lawyer_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_review_decision_lawyer_id ON s12_legal.review_decision USING btree (lawyer_id);


--
-- Name: ix_s12_legal_review_decision_std_id; Type: INDEX; Schema: s12_legal; Owner: -
--

CREATE INDEX ix_s12_legal_review_decision_std_id ON s12_legal.review_decision USING btree (std_id);


--
-- Name: ix_s13_waste_dumping_report_citizen_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_dumping_report_citizen_id ON s13_waste.dumping_report USING btree (citizen_id);


--
-- Name: ix_s13_waste_fill_reading_bin_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_fill_reading_bin_id ON s13_waste.fill_reading USING btree (bin_id);


--
-- Name: ix_s13_waste_route_driver_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_route_driver_id ON s13_waste.route USING btree (driver_id);


--
-- Name: ix_s13_waste_route_stop_bin_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_route_stop_bin_id ON s13_waste.route_stop USING btree (bin_id);


--
-- Name: ix_s13_waste_route_stop_route_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_route_stop_route_id ON s13_waste.route_stop USING btree (route_id);


--
-- Name: ix_s13_waste_sort_record_operator_id; Type: INDEX; Schema: s13_waste; Owner: -
--

CREATE INDEX ix_s13_waste_sort_record_operator_id ON s13_waste.sort_record USING btree (operator_id);


--
-- Name: ix_s14_insurance_claim_adjuster_id; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_claim_adjuster_id ON s14_insurance.claim USING btree (adjuster_id);


--
-- Name: ix_s14_insurance_claim_garage_id; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_claim_garage_id ON s14_insurance.claim USING btree (garage_id);


--
-- Name: ix_s14_insurance_claim_photo_claim_no; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_claim_photo_claim_no ON s14_insurance.claim_photo USING btree (claim_no);


--
-- Name: ix_s14_insurance_claim_policy_no; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_claim_policy_no ON s14_insurance.claim USING btree (policy_no);


--
-- Name: ix_s14_insurance_estimate_line_claim_no; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_estimate_line_claim_no ON s14_insurance.estimate_line USING btree (claim_no);


--
-- Name: ix_s14_insurance_policy_vehicle_id; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_policy_vehicle_id ON s14_insurance.policy USING btree (vehicle_id);


--
-- Name: ix_s14_insurance_vehicle_customer_id; Type: INDEX; Schema: s14_insurance; Owner: -
--

CREATE INDEX ix_s14_insurance_vehicle_customer_id ON s14_insurance.vehicle USING btree (customer_id);


--
-- Name: ix_s15_events_event_organiser_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_event_organiser_id ON s15_events.event USING btree (organiser_id);


--
-- Name: ix_s15_events_gate_event_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_gate_event_id ON s15_events.gate USING btree (event_id);


--
-- Name: ix_s15_events_purchase_session_order_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_purchase_session_order_id ON s15_events.purchase_session USING btree (order_id);


--
-- Name: ix_s15_events_scan_gate_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_scan_gate_id ON s15_events.scan USING btree (gate_id);


--
-- Name: ix_s15_events_scan_ticket_code; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_scan_ticket_code ON s15_events.scan USING btree (ticket_code);


--
-- Name: ix_s15_events_ticket_order_event_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_ticket_order_event_id ON s15_events.ticket_order USING btree (event_id);


--
-- Name: ix_s15_events_ticket_order_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_ticket_order_id ON s15_events.ticket USING btree (order_id);


--
-- Name: ix_s15_events_ticket_order_user_id; Type: INDEX; Schema: s15_events; Owner: -
--

CREATE INDEX ix_s15_events_ticket_order_user_id ON s15_events.ticket_order USING btree (user_id);


--
-- Name: ix_s16_pharmacy_allergy_patient_id; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_allergy_patient_id ON s16_pharmacy.allergy USING btree (patient_id);


--
-- Name: ix_s16_pharmacy_batch_drug_id; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_batch_drug_id ON s16_pharmacy.batch USING btree (drug_id);


--
-- Name: ix_s16_pharmacy_prescription_patient_id; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_prescription_patient_id ON s16_pharmacy.prescription USING btree (patient_id);


--
-- Name: ix_s16_pharmacy_rx_line_drug_id; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_rx_line_drug_id ON s16_pharmacy.rx_line USING btree (drug_id);


--
-- Name: ix_s16_pharmacy_rx_line_rx_id; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_rx_line_rx_id ON s16_pharmacy.rx_line USING btree (rx_id);


--
-- Name: ix_s16_pharmacy_rx_line_verified_by; Type: INDEX; Schema: s16_pharmacy; Owner: -
--

CREATE INDEX ix_s16_pharmacy_rx_line_verified_by ON s16_pharmacy.rx_line USING btree (verified_by);


--
-- Name: ix_s17_fitness_check_in_member_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_check_in_member_id ON s17_fitness.check_in USING btree (member_id);


--
-- Name: ix_s17_fitness_membership_member_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_membership_member_id ON s17_fitness.membership USING btree (member_id);


--
-- Name: ix_s17_fitness_plan_exercise_plan_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_plan_exercise_plan_id ON s17_fitness.plan_exercise USING btree (plan_id);


--
-- Name: ix_s17_fitness_retention_action_member_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_retention_action_member_id ON s17_fitness.retention_action USING btree (member_id);


--
-- Name: ix_s17_fitness_retention_action_staff_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_retention_action_staff_id ON s17_fitness.retention_action USING btree (staff_id);


--
-- Name: ix_s17_fitness_set_log_item_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_set_log_item_id ON s17_fitness.set_log USING btree (item_id);


--
-- Name: ix_s17_fitness_workout_plan_member_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_workout_plan_member_id ON s17_fitness.workout_plan USING btree (member_id);


--
-- Name: ix_s17_fitness_workout_plan_trainer_id; Type: INDEX; Schema: s17_fitness; Owner: -
--

CREATE INDEX ix_s17_fitness_workout_plan_trainer_id ON s17_fitness.workout_plan USING btree (trainer_id);


--
-- Name: ix_s18_construction_clash_element_a; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_clash_element_a ON s18_construction.clash USING btree (element_a);


--
-- Name: ix_s18_construction_daily_plan_project_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_daily_plan_project_id ON s18_construction.daily_plan USING btree (project_id);


--
-- Name: ix_s18_construction_design_element_project_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_design_element_project_id ON s18_construction.design_element USING btree (project_id);


--
-- Name: ix_s18_construction_material_order_project_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_material_order_project_id ON s18_construction.material_order USING btree (project_id);


--
-- Name: ix_s18_construction_milestone_project_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_milestone_project_id ON s18_construction.milestone USING btree (project_id);


--
-- Name: ix_s18_construction_ppe_event_zone_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_ppe_event_zone_id ON s18_construction.ppe_event USING btree (zone_id);


--
-- Name: ix_s18_construction_zone_project_id; Type: INDEX; Schema: s18_construction; Owner: -
--

CREATE INDEX ix_s18_construction_zone_project_id ON s18_construction.zone USING btree (project_id);


--
-- Name: ix_s19_salon_booking_client_id; Type: INDEX; Schema: s19_salon; Owner: -
--

CREATE INDEX ix_s19_salon_booking_client_id ON s19_salon.booking USING btree (client_id);


--
-- Name: ix_s19_salon_booking_service_id; Type: INDEX; Schema: s19_salon; Owner: -
--

CREATE INDEX ix_s19_salon_booking_service_id ON s19_salon.booking USING btree (service_id);


--
-- Name: ix_s19_salon_booking_stylist_id; Type: INDEX; Schema: s19_salon; Owner: -
--

CREATE INDEX ix_s19_salon_booking_stylist_id ON s19_salon.booking USING btree (stylist_id);


--
-- Name: ix_s19_salon_service_product_product_id; Type: INDEX; Schema: s19_salon; Owner: -
--

CREATE INDEX ix_s19_salon_service_product_product_id ON s19_salon.service_product USING btree (product_id);


--
-- Name: ix_s19_salon_service_product_service_id; Type: INDEX; Schema: s19_salon; Owner: -
--

CREATE INDEX ix_s19_salon_service_product_service_id ON s19_salon.service_product USING btree (service_id);


--
-- Name: ix_s20_agribusiness_allocation_lot_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_allocation_lot_id ON s20_agribusiness.allocation USING btree (lot_id);


--
-- Name: ix_s20_agribusiness_allocation_order_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_allocation_order_id ON s20_agribusiness.allocation USING btree (order_id);


--
-- Name: ix_s20_agribusiness_lot_farmer_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_lot_farmer_id ON s20_agribusiness.lot USING btree (farmer_id);


--
-- Name: ix_s20_agribusiness_order_req_buyer_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_order_req_buyer_id ON s20_agribusiness.order_req USING btree (buyer_id);


--
-- Name: ix_s20_agribusiness_payment_allocation_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_payment_allocation_id ON s20_agribusiness.payment USING btree (allocation_id);


--
-- Name: ix_s20_agribusiness_shipment_order_id; Type: INDEX; Schema: s20_agribusiness; Owner: -
--

CREATE INDEX ix_s20_agribusiness_shipment_order_id ON s20_agribusiness.shipment USING btree (order_id);


--
-- Name: ix_s21_online_learning_attempt_enrolment_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_attempt_enrolment_id ON s21_online_learning.attempt USING btree (enrolment_id);


--
-- Name: ix_s21_online_learning_attempt_question_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_attempt_question_id ON s21_online_learning.attempt USING btree (question_id);


--
-- Name: ix_s21_online_learning_course_lecturer_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_course_lecturer_id ON s21_online_learning.course USING btree (lecturer_id);


--
-- Name: ix_s21_online_learning_enrolment_course_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_enrolment_course_id ON s21_online_learning.enrolment USING btree (course_id);


--
-- Name: ix_s21_online_learning_enrolment_user_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_enrolment_user_id ON s21_online_learning.enrolment USING btree (user_id);


--
-- Name: ix_s21_online_learning_lesson_course_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_lesson_course_id ON s21_online_learning.lesson USING btree (course_id);


--
-- Name: ix_s21_online_learning_lesson_progress_enrolment_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_lesson_progress_enrolment_id ON s21_online_learning.lesson_progress USING btree (enrolment_id);


--
-- Name: ix_s21_online_learning_lesson_progress_lesson_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_lesson_progress_lesson_id ON s21_online_learning.lesson_progress USING btree (lesson_id);


--
-- Name: ix_s21_online_learning_question_course_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_question_course_id ON s21_online_learning.question USING btree (course_id);


--
-- Name: ix_s21_online_learning_submission_enrolment_id; Type: INDEX; Schema: s21_online_learning; Owner: -
--

CREATE INDEX ix_s21_online_learning_submission_enrolment_id ON s21_online_learning.submission USING btree (enrolment_id);


--
-- Name: audit_log trg_audit_append_only; Type: TRIGGER; Schema: core; Owner: -
--

CREATE TRIGGER trg_audit_append_only BEFORE DELETE OR UPDATE ON core.audit_log FOR EACH ROW EXECUTE FUNCTION core.forbid_audit_change();


--
-- Name: app_user app_user_system_num_fkey; Type: FK CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.app_user
    ADD CONSTRAINT app_user_system_num_fkey FOREIGN KEY (system_num) REFERENCES core.system(num);


--
-- Name: audit_log audit_log_user_id_fkey; Type: FK CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.audit_log
    ADD CONSTRAINT audit_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.app_user(user_id) ON DELETE SET NULL;


--
-- Name: demo_state demo_state_system_num_fkey; Type: FK CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.demo_state
    ADD CONSTRAINT demo_state_system_num_fkey FOREIGN KEY (system_num) REFERENCES core.system(num);


--
-- Name: demo_state demo_state_user_id_fkey; Type: FK CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.demo_state
    ADD CONSTRAINT demo_state_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.app_user(user_id) ON DELETE CASCADE;


--
-- Name: session session_user_id_fkey; Type: FK CONSTRAINT; Schema: core; Owner: -
--

ALTER TABLE ONLY core.session
    ADD CONSTRAINT session_user_id_fkey FOREIGN KEY (user_id) REFERENCES core.app_user(user_id) ON DELETE CASCADE;


--
-- Name: order_item fk_order_item_order_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.order_item
    ADD CONSTRAINT fk_order_item_order_id FOREIGN KEY (order_id) REFERENCES s00_marketplace."order"(order_id);


--
-- Name: order_item fk_order_item_product_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.order_item
    ADD CONSTRAINT fk_order_item_product_id FOREIGN KEY (product_id) REFERENCES s00_marketplace.product(product_id);


--
-- Name: order fk_order_user_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace."order"
    ADD CONSTRAINT fk_order_user_id FOREIGN KEY (user_id) REFERENCES s00_marketplace."user"(user_id);


--
-- Name: payment fk_payment_order_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.payment
    ADD CONSTRAINT fk_payment_order_id FOREIGN KEY (order_id) REFERENCES s00_marketplace."order"(order_id);


--
-- Name: product fk_product_category_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.product
    ADD CONSTRAINT fk_product_category_id FOREIGN KEY (category_id) REFERENCES s00_marketplace.category(category_id);


--
-- Name: product fk_product_seller_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.product
    ADD CONSTRAINT fk_product_seller_id FOREIGN KEY (seller_id) REFERENCES s00_marketplace."user"(user_id);


--
-- Name: review fk_review_product_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.review
    ADD CONSTRAINT fk_review_product_id FOREIGN KEY (product_id) REFERENCES s00_marketplace.product(product_id);


--
-- Name: review fk_review_user_id; Type: FK CONSTRAINT; Schema: s00_marketplace; Owner: -
--

ALTER TABLE ONLY s00_marketplace.review
    ADD CONSTRAINT fk_review_user_id FOREIGN KEY (user_id) REFERENCES s00_marketplace."user"(user_id);


--
-- Name: appointment fk_appointment_doctor_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.appointment
    ADD CONSTRAINT fk_appointment_doctor_id FOREIGN KEY (doctor_id) REFERENCES s01_hospital.doctor(doctor_id);


--
-- Name: appointment fk_appointment_patient_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.appointment
    ADD CONSTRAINT fk_appointment_patient_id FOREIGN KEY (patient_id) REFERENCES s01_hospital.patient(patient_id);


--
-- Name: consultation fk_consultation_appt_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.consultation
    ADD CONSTRAINT fk_consultation_appt_id FOREIGN KEY (appt_id) REFERENCES s01_hospital.appointment(appt_id);


--
-- Name: doctor fk_doctor_user_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.doctor
    ADD CONSTRAINT fk_doctor_user_id FOREIGN KEY (user_id) REFERENCES s01_hospital."user"(user_id);


--
-- Name: lab_result fk_lab_result_approved_by; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.lab_result
    ADD CONSTRAINT fk_lab_result_approved_by FOREIGN KEY (approved_by) REFERENCES s01_hospital.doctor(doctor_id);


--
-- Name: lab_result fk_lab_result_patient_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.lab_result
    ADD CONSTRAINT fk_lab_result_patient_id FOREIGN KEY (patient_id) REFERENCES s01_hospital.patient(patient_id);


--
-- Name: patient fk_patient_user_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.patient
    ADD CONSTRAINT fk_patient_user_id FOREIGN KEY (user_id) REFERENCES s01_hospital."user"(user_id);


--
-- Name: prescription fk_prescription_consult_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription
    ADD CONSTRAINT fk_prescription_consult_id FOREIGN KEY (consult_id) REFERENCES s01_hospital.consultation(consult_id);


--
-- Name: prescription_item fk_prescription_item_drug_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription_item
    ADD CONSTRAINT fk_prescription_item_drug_id FOREIGN KEY (drug_id) REFERENCES s01_hospital.drug(drug_id);


--
-- Name: prescription_item fk_prescription_item_rx_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.prescription_item
    ADD CONSTRAINT fk_prescription_item_rx_id FOREIGN KEY (rx_id) REFERENCES s01_hospital.prescription(rx_id);


--
-- Name: triage_assessment fk_triage_assessment_appt_id; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.triage_assessment
    ADD CONSTRAINT fk_triage_assessment_appt_id FOREIGN KEY (appt_id) REFERENCES s01_hospital.appointment(appt_id);


--
-- Name: triage_assessment fk_triage_assessment_reviewed_by; Type: FK CONSTRAINT; Schema: s01_hospital; Owner: -
--

ALTER TABLE ONLY s01_hospital.triage_assessment
    ADD CONSTRAINT fk_triage_assessment_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES s01_hospital.doctor(doctor_id);


--
-- Name: crop_scan fk_crop_scan_plot_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.crop_scan
    ADD CONSTRAINT fk_crop_scan_plot_id FOREIGN KEY (plot_id) REFERENCES s02_agriculture.farm_plot(plot_id);


--
-- Name: crop_scan fk_crop_scan_verified_by; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.crop_scan
    ADD CONSTRAINT fk_crop_scan_verified_by FOREIGN KEY (verified_by) REFERENCES s02_agriculture."user"(user_id);


--
-- Name: farm_plot fk_farm_plot_farmer_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farm_plot
    ADD CONSTRAINT fk_farm_plot_farmer_id FOREIGN KEY (farmer_id) REFERENCES s02_agriculture.farmer(farmer_id);


--
-- Name: farmer fk_farmer_user_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.farmer
    ADD CONSTRAINT fk_farmer_user_id FOREIGN KEY (user_id) REFERENCES s02_agriculture."user"(user_id);


--
-- Name: harvest_booking fk_harvest_booking_buyer_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.harvest_booking
    ADD CONSTRAINT fk_harvest_booking_buyer_id FOREIGN KEY (buyer_id) REFERENCES s02_agriculture."user"(user_id);


--
-- Name: harvest_booking fk_harvest_booking_forecast_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.harvest_booking
    ADD CONSTRAINT fk_harvest_booking_forecast_id FOREIGN KEY (forecast_id) REFERENCES s02_agriculture.yield_forecast(forecast_id);


--
-- Name: irrigation_log fk_irrigation_log_plot_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.irrigation_log
    ADD CONSTRAINT fk_irrigation_log_plot_id FOREIGN KEY (plot_id) REFERENCES s02_agriculture.farm_plot(plot_id);


--
-- Name: treatment fk_treatment_scan_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.treatment
    ADD CONSTRAINT fk_treatment_scan_id FOREIGN KEY (scan_id) REFERENCES s02_agriculture.crop_scan(scan_id);


--
-- Name: yield_forecast fk_yield_forecast_plot_id; Type: FK CONSTRAINT; Schema: s02_agriculture; Owner: -
--

ALTER TABLE ONLY s02_agriculture.yield_forecast
    ADD CONSTRAINT fk_yield_forecast_plot_id FOREIGN KEY (plot_id) REFERENCES s02_agriculture.farm_plot(plot_id);


--
-- Name: delivery_order fk_delivery_order_customer_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.delivery_order
    ADD CONSTRAINT fk_delivery_order_customer_id FOREIGN KEY (customer_id) REFERENCES s03_logistics.customer(customer_id);


--
-- Name: maintenance_alert fk_maintenance_alert_vehicle_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.maintenance_alert
    ADD CONSTRAINT fk_maintenance_alert_vehicle_id FOREIGN KEY (vehicle_id) REFERENCES s03_logistics.vehicle(vehicle_id);


--
-- Name: telemetry fk_telemetry_vehicle_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.telemetry
    ADD CONSTRAINT fk_telemetry_vehicle_id FOREIGN KEY (vehicle_id) REFERENCES s03_logistics.vehicle(vehicle_id);


--
-- Name: trip fk_trip_driver_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip
    ADD CONSTRAINT fk_trip_driver_id FOREIGN KEY (driver_id) REFERENCES s03_logistics.driver(driver_id);


--
-- Name: trip_stop fk_trip_stop_order_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip_stop
    ADD CONSTRAINT fk_trip_stop_order_id FOREIGN KEY (order_id) REFERENCES s03_logistics.delivery_order(order_id);


--
-- Name: trip_stop fk_trip_stop_trip_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip_stop
    ADD CONSTRAINT fk_trip_stop_trip_id FOREIGN KEY (trip_id) REFERENCES s03_logistics.trip(trip_id);


--
-- Name: trip fk_trip_vehicle_id; Type: FK CONSTRAINT; Schema: s03_logistics; Owner: -
--

ALTER TABLE ONLY s03_logistics.trip
    ADD CONSTRAINT fk_trip_vehicle_id FOREIGN KEY (vehicle_id) REFERENCES s03_logistics.vehicle(vehicle_id);


--
-- Name: course fk_course_lecturer_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.course
    ADD CONSTRAINT fk_course_lecturer_id FOREIGN KEY (lecturer_id) REFERENCES s04_elearning."user"(user_id);


--
-- Name: enrolment fk_enrolment_course_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.enrolment
    ADD CONSTRAINT fk_enrolment_course_id FOREIGN KEY (course_id) REFERENCES s04_elearning.course(course_id);


--
-- Name: enrolment fk_enrolment_user_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.enrolment
    ADD CONSTRAINT fk_enrolment_user_id FOREIGN KEY (user_id) REFERENCES s04_elearning."user"(user_id);


--
-- Name: intervention fk_intervention_advisor_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.intervention
    ADD CONSTRAINT fk_intervention_advisor_id FOREIGN KEY (advisor_id) REFERENCES s04_elearning."user"(user_id);


--
-- Name: intervention fk_intervention_enrol_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.intervention
    ADD CONSTRAINT fk_intervention_enrol_id FOREIGN KEY (enrol_id) REFERENCES s04_elearning.enrolment(enrol_id);


--
-- Name: note_passage fk_note_passage_course_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.note_passage
    ADD CONSTRAINT fk_note_passage_course_id FOREIGN KEY (course_id) REFERENCES s04_elearning.course(course_id);


--
-- Name: question fk_question_course_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.question
    ADD CONSTRAINT fk_question_course_id FOREIGN KEY (course_id) REFERENCES s04_elearning.course(course_id);


--
-- Name: quiz_attempt fk_quiz_attempt_enrol_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.quiz_attempt
    ADD CONSTRAINT fk_quiz_attempt_enrol_id FOREIGN KEY (enrol_id) REFERENCES s04_elearning.enrolment(enrol_id);


--
-- Name: response fk_response_attempt_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.response
    ADD CONSTRAINT fk_response_attempt_id FOREIGN KEY (attempt_id) REFERENCES s04_elearning.quiz_attempt(attempt_id);


--
-- Name: response fk_response_question_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.response
    ADD CONSTRAINT fk_response_question_id FOREIGN KEY (question_id) REFERENCES s04_elearning.question(question_id);


--
-- Name: tutor_chat fk_tutor_chat_cited_passage; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.tutor_chat
    ADD CONSTRAINT fk_tutor_chat_cited_passage FOREIGN KEY (cited_passage) REFERENCES s04_elearning.note_passage(passage_id);


--
-- Name: tutor_chat fk_tutor_chat_enrol_id; Type: FK CONSTRAINT; Schema: s04_elearning; Owner: -
--

ALTER TABLE ONLY s04_elearning.tutor_chat
    ADD CONSTRAINT fk_tutor_chat_enrol_id FOREIGN KEY (enrol_id) REFERENCES s04_elearning.enrolment(enrol_id);


--
-- Name: document fk_document_applicant_id; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.document
    ADD CONSTRAINT fk_document_applicant_id FOREIGN KEY (applicant_id) REFERENCES s05_microfinance.applicant(applicant_id);


--
-- Name: loan_application fk_loan_application_applicant_id; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.loan_application
    ADD CONSTRAINT fk_loan_application_applicant_id FOREIGN KEY (applicant_id) REFERENCES s05_microfinance.applicant(applicant_id);


--
-- Name: policy fk_policy_set_by; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.policy
    ADD CONSTRAINT fk_policy_set_by FOREIGN KEY (set_by) REFERENCES s05_microfinance.staff(staff_id);


--
-- Name: repayment fk_repayment_loan_id; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.repayment
    ADD CONSTRAINT fk_repayment_loan_id FOREIGN KEY (loan_id) REFERENCES s05_microfinance.loan_application(loan_id);


--
-- Name: risk_report fk_risk_report_loan_id; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.risk_report
    ADD CONSTRAINT fk_risk_report_loan_id FOREIGN KEY (loan_id) REFERENCES s05_microfinance.loan_application(loan_id);


--
-- Name: risk_report fk_risk_report_officer_id; Type: FK CONSTRAINT; Schema: s05_microfinance; Owner: -
--

ALTER TABLE ONLY s05_microfinance.risk_report
    ADD CONSTRAINT fk_risk_report_officer_id FOREIGN KEY (officer_id) REFERENCES s05_microfinance.staff(staff_id);


--
-- Name: customer_order fk_customer_order_table_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.customer_order
    ADD CONSTRAINT fk_customer_order_table_id FOREIGN KEY (table_id) REFERENCES s06_restaurant.dining_table(table_id);


--
-- Name: order_item fk_order_item_item_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.order_item
    ADD CONSTRAINT fk_order_item_item_id FOREIGN KEY (item_id) REFERENCES s06_restaurant.menu_item(item_id);


--
-- Name: order_item fk_order_item_order_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.order_item
    ADD CONSTRAINT fk_order_item_order_id FOREIGN KEY (order_id) REFERENCES s06_restaurant.customer_order(order_id);


--
-- Name: purchase_order fk_purchase_order_approved_by; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.purchase_order
    ADD CONSTRAINT fk_purchase_order_approved_by FOREIGN KEY (approved_by) REFERENCES s06_restaurant.staff(staff_id);


--
-- Name: purchase_order fk_purchase_order_ingredient_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.purchase_order
    ADD CONSTRAINT fk_purchase_order_ingredient_id FOREIGN KEY (ingredient_id) REFERENCES s06_restaurant.ingredient(ingredient_id);


--
-- Name: recipe_line fk_recipe_line_ingredient_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.recipe_line
    ADD CONSTRAINT fk_recipe_line_ingredient_id FOREIGN KEY (ingredient_id) REFERENCES s06_restaurant.ingredient(ingredient_id);


--
-- Name: recipe_line fk_recipe_line_item_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.recipe_line
    ADD CONSTRAINT fk_recipe_line_item_id FOREIGN KEY (item_id) REFERENCES s06_restaurant.menu_item(item_id);


--
-- Name: waste_log fk_waste_log_ingredient_id; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.waste_log
    ADD CONSTRAINT fk_waste_log_ingredient_id FOREIGN KEY (ingredient_id) REFERENCES s06_restaurant.ingredient(ingredient_id);


--
-- Name: waste_log fk_waste_log_logged_by; Type: FK CONSTRAINT; Schema: s06_restaurant; Owner: -
--

ALTER TABLE ONLY s06_restaurant.waste_log
    ADD CONSTRAINT fk_waste_log_logged_by FOREIGN KEY (logged_by) REFERENCES s06_restaurant.staff(staff_id);


--
-- Name: action_plan fk_action_plan_employee_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.action_plan
    ADD CONSTRAINT fk_action_plan_employee_id FOREIGN KEY (employee_id) REFERENCES s07_recruitment.employee(employee_id);


--
-- Name: action_plan fk_action_plan_owner_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.action_plan
    ADD CONSTRAINT fk_action_plan_owner_id FOREIGN KEY (owner_id) REFERENCES s07_recruitment."user"(user_id);


--
-- Name: application fk_application_candidate_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.application
    ADD CONSTRAINT fk_application_candidate_id FOREIGN KEY (candidate_id) REFERENCES s07_recruitment.candidate(candidate_id);


--
-- Name: application fk_application_job_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.application
    ADD CONSTRAINT fk_application_job_id FOREIGN KEY (job_id) REFERENCES s07_recruitment.job(job_id);


--
-- Name: candidate fk_candidate_user_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.candidate
    ADD CONSTRAINT fk_candidate_user_id FOREIGN KEY (user_id) REFERENCES s07_recruitment."user"(user_id);


--
-- Name: interview fk_interview_application_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.interview
    ADD CONSTRAINT fk_interview_application_id FOREIGN KEY (application_id) REFERENCES s07_recruitment.application(application_id);


--
-- Name: job fk_job_recruiter_id; Type: FK CONSTRAINT; Schema: s07_recruitment; Owner: -
--

ALTER TABLE ONLY s07_recruitment.job
    ADD CONSTRAINT fk_job_recruiter_id FOREIGN KEY (recruiter_id) REFERENCES s07_recruitment."user"(user_id);


--
-- Name: listing fk_listing_area_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.listing
    ADD CONSTRAINT fk_listing_area_id FOREIGN KEY (area_id) REFERENCES s08_real_estate.area(area_id);


--
-- Name: listing fk_listing_owner_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.listing
    ADD CONSTRAINT fk_listing_owner_id FOREIGN KEY (owner_id) REFERENCES s08_real_estate."user"(user_id);


--
-- Name: photo fk_photo_listing_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.photo
    ADD CONSTRAINT fk_photo_listing_id FOREIGN KEY (listing_id) REFERENCES s08_real_estate.listing(listing_id);


--
-- Name: review fk_review_listing_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.review
    ADD CONSTRAINT fk_review_listing_id FOREIGN KEY (listing_id) REFERENCES s08_real_estate.listing(listing_id);


--
-- Name: review fk_review_valuer_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.review
    ADD CONSTRAINT fk_review_valuer_id FOREIGN KEY (valuer_id) REFERENCES s08_real_estate."user"(user_id);


--
-- Name: valuation fk_valuation_listing_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.valuation
    ADD CONSTRAINT fk_valuation_listing_id FOREIGN KEY (listing_id) REFERENCES s08_real_estate.listing(listing_id);


--
-- Name: viewing fk_viewing_listing_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.viewing
    ADD CONSTRAINT fk_viewing_listing_id FOREIGN KEY (listing_id) REFERENCES s08_real_estate.listing(listing_id);


--
-- Name: viewing fk_viewing_tenant_id; Type: FK CONSTRAINT; Schema: s08_real_estate; Owner: -
--

ALTER TABLE ONLY s08_real_estate.viewing
    ADD CONSTRAINT fk_viewing_tenant_id FOREIGN KEY (tenant_id) REFERENCES s08_real_estate."user"(user_id);


--
-- Name: batch fk_batch_order_id; Type: FK CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.batch
    ADD CONSTRAINT fk_batch_order_id FOREIGN KEY (order_id) REFERENCES s09_manufacturing.production_order(order_id);


--
-- Name: inspection fk_inspection_batch_id; Type: FK CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.inspection
    ADD CONSTRAINT fk_inspection_batch_id FOREIGN KEY (batch_id) REFERENCES s09_manufacturing.batch(batch_id);


--
-- Name: sensor_reading fk_sensor_reading_machine_id; Type: FK CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.sensor_reading
    ADD CONSTRAINT fk_sensor_reading_machine_id FOREIGN KEY (machine_id) REFERENCES s09_manufacturing.machine(machine_id);


--
-- Name: work_order fk_work_order_machine_id; Type: FK CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.work_order
    ADD CONSTRAINT fk_work_order_machine_id FOREIGN KEY (machine_id) REFERENCES s09_manufacturing.machine(machine_id);


--
-- Name: work_order fk_work_order_raised_by; Type: FK CONSTRAINT; Schema: s09_manufacturing; Owner: -
--

ALTER TABLE ONLY s09_manufacturing.work_order
    ADD CONSTRAINT fk_work_order_raised_by FOREIGN KEY (raised_by) REFERENCES s09_manufacturing.employee(employee_id);


--
-- Name: daily_rate fk_daily_rate_type_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.daily_rate
    ADD CONSTRAINT fk_daily_rate_type_id FOREIGN KEY (type_id) REFERENCES s10_hotel.room_type(type_id);


--
-- Name: payment fk_payment_reservation_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.payment
    ADD CONSTRAINT fk_payment_reservation_id FOREIGN KEY (reservation_id) REFERENCES s10_hotel.reservation(reservation_id);


--
-- Name: reservation fk_reservation_guest_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.reservation
    ADD CONSTRAINT fk_reservation_guest_id FOREIGN KEY (guest_id) REFERENCES s10_hotel.guest(guest_id);


--
-- Name: reservation fk_reservation_room_no; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.reservation
    ADD CONSTRAINT fk_reservation_room_no FOREIGN KEY (room_no) REFERENCES s10_hotel.room(room_no);


--
-- Name: reservation fk_reservation_type_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.reservation
    ADD CONSTRAINT fk_reservation_type_id FOREIGN KEY (type_id) REFERENCES s10_hotel.room_type(type_id);


--
-- Name: room fk_room_type_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.room
    ADD CONSTRAINT fk_room_type_id FOREIGN KEY (type_id) REFERENCES s10_hotel.room_type(type_id);


--
-- Name: service_request fk_service_request_assigned_to; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.service_request
    ADD CONSTRAINT fk_service_request_assigned_to FOREIGN KEY (assigned_to) REFERENCES s10_hotel.staff(staff_id);


--
-- Name: service_request fk_service_request_reservation_id; Type: FK CONSTRAINT; Schema: s10_hotel; Owner: -
--

ALTER TABLE ONLY s10_hotel.service_request
    ADD CONSTRAINT fk_service_request_reservation_id FOREIGN KEY (reservation_id) REFERENCES s10_hotel.reservation(reservation_id);


--
-- Name: inspection fk_inspection_inspector_id; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.inspection
    ADD CONSTRAINT fk_inspection_inspector_id FOREIGN KEY (inspector_id) REFERENCES s11_energy.staff(staff_id);


--
-- Name: inspection fk_inspection_meter_no; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.inspection
    ADD CONSTRAINT fk_inspection_meter_no FOREIGN KEY (meter_no) REFERENCES s11_energy.meter(meter_no);


--
-- Name: meter fk_meter_customer_id; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.meter
    ADD CONSTRAINT fk_meter_customer_id FOREIGN KEY (customer_id) REFERENCES s11_energy.customer(customer_id);


--
-- Name: meter fk_meter_transformer_id; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.meter
    ADD CONSTRAINT fk_meter_transformer_id FOREIGN KEY (transformer_id) REFERENCES s11_energy.transformer(transformer_id);


--
-- Name: outage_report fk_outage_report_meter_no; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.outage_report
    ADD CONSTRAINT fk_outage_report_meter_no FOREIGN KEY (meter_no) REFERENCES s11_energy.meter(meter_no);


--
-- Name: reading fk_reading_meter_no; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.reading
    ADD CONSTRAINT fk_reading_meter_no FOREIGN KEY (meter_no) REFERENCES s11_energy.meter(meter_no);


--
-- Name: transformer fk_transformer_feeder_id; Type: FK CONSTRAINT; Schema: s11_energy; Owner: -
--

ALTER TABLE ONLY s11_energy.transformer
    ADD CONSTRAINT fk_transformer_feeder_id FOREIGN KEY (feeder_id) REFERENCES s11_energy.feeder(feeder_id);


--
-- Name: clause fk_clause_contract_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.clause
    ADD CONSTRAINT fk_clause_contract_id FOREIGN KEY (contract_id) REFERENCES s12_legal.contract(contract_id);


--
-- Name: contract fk_contract_owner_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract
    ADD CONSTRAINT fk_contract_owner_id FOREIGN KEY (owner_id) REFERENCES s12_legal.app_user(user_id);


--
-- Name: contract_version fk_contract_version_contract_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.contract_version
    ADD CONSTRAINT fk_contract_version_contract_id FOREIGN KEY (contract_id) REFERENCES s12_legal.contract(contract_id);


--
-- Name: obligation fk_obligation_contract_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.obligation
    ADD CONSTRAINT fk_obligation_contract_id FOREIGN KEY (contract_id) REFERENCES s12_legal.contract(contract_id);


--
-- Name: review_decision fk_review_decision_clause_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.review_decision
    ADD CONSTRAINT fk_review_decision_clause_id FOREIGN KEY (clause_id) REFERENCES s12_legal.clause(clause_id);


--
-- Name: review_decision fk_review_decision_lawyer_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.review_decision
    ADD CONSTRAINT fk_review_decision_lawyer_id FOREIGN KEY (lawyer_id) REFERENCES s12_legal.app_user(user_id);


--
-- Name: review_decision fk_review_decision_std_id; Type: FK CONSTRAINT; Schema: s12_legal; Owner: -
--

ALTER TABLE ONLY s12_legal.review_decision
    ADD CONSTRAINT fk_review_decision_std_id FOREIGN KEY (std_id) REFERENCES s12_legal.standard_clause(std_id);


--
-- Name: dumping_report fk_dumping_report_citizen_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.dumping_report
    ADD CONSTRAINT fk_dumping_report_citizen_id FOREIGN KEY (citizen_id) REFERENCES s13_waste.citizen(citizen_id);


--
-- Name: fill_reading fk_fill_reading_bin_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.fill_reading
    ADD CONSTRAINT fk_fill_reading_bin_id FOREIGN KEY (bin_id) REFERENCES s13_waste.bin(bin_id);


--
-- Name: route fk_route_driver_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route
    ADD CONSTRAINT fk_route_driver_id FOREIGN KEY (driver_id) REFERENCES s13_waste.staff(staff_id);


--
-- Name: route_stop fk_route_stop_bin_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route_stop
    ADD CONSTRAINT fk_route_stop_bin_id FOREIGN KEY (bin_id) REFERENCES s13_waste.bin(bin_id);


--
-- Name: route_stop fk_route_stop_route_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.route_stop
    ADD CONSTRAINT fk_route_stop_route_id FOREIGN KEY (route_id) REFERENCES s13_waste.route(route_id);


--
-- Name: sort_record fk_sort_record_operator_id; Type: FK CONSTRAINT; Schema: s13_waste; Owner: -
--

ALTER TABLE ONLY s13_waste.sort_record
    ADD CONSTRAINT fk_sort_record_operator_id FOREIGN KEY (operator_id) REFERENCES s13_waste.staff(staff_id);


--
-- Name: claim fk_claim_adjuster_id; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim
    ADD CONSTRAINT fk_claim_adjuster_id FOREIGN KEY (adjuster_id) REFERENCES s14_insurance.staff(staff_id);


--
-- Name: claim fk_claim_garage_id; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim
    ADD CONSTRAINT fk_claim_garage_id FOREIGN KEY (garage_id) REFERENCES s14_insurance.garage(garage_id);


--
-- Name: claim_photo fk_claim_photo_claim_no; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim_photo
    ADD CONSTRAINT fk_claim_photo_claim_no FOREIGN KEY (claim_no) REFERENCES s14_insurance.claim(claim_no);


--
-- Name: claim fk_claim_policy_no; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.claim
    ADD CONSTRAINT fk_claim_policy_no FOREIGN KEY (policy_no) REFERENCES s14_insurance.policy(policy_no);


--
-- Name: estimate_line fk_estimate_line_claim_no; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.estimate_line
    ADD CONSTRAINT fk_estimate_line_claim_no FOREIGN KEY (claim_no) REFERENCES s14_insurance.claim(claim_no);


--
-- Name: policy fk_policy_vehicle_id; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.policy
    ADD CONSTRAINT fk_policy_vehicle_id FOREIGN KEY (vehicle_id) REFERENCES s14_insurance.vehicle(vehicle_id);


--
-- Name: vehicle fk_vehicle_customer_id; Type: FK CONSTRAINT; Schema: s14_insurance; Owner: -
--

ALTER TABLE ONLY s14_insurance.vehicle
    ADD CONSTRAINT fk_vehicle_customer_id FOREIGN KEY (customer_id) REFERENCES s14_insurance.customer(customer_id);


--
-- Name: event fk_event_organiser_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.event
    ADD CONSTRAINT fk_event_organiser_id FOREIGN KEY (organiser_id) REFERENCES s15_events.app_user(user_id);


--
-- Name: gate fk_gate_event_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.gate
    ADD CONSTRAINT fk_gate_event_id FOREIGN KEY (event_id) REFERENCES s15_events.event(event_id);


--
-- Name: purchase_session fk_purchase_session_order_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.purchase_session
    ADD CONSTRAINT fk_purchase_session_order_id FOREIGN KEY (order_id) REFERENCES s15_events.ticket_order(order_id);


--
-- Name: scan fk_scan_gate_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.scan
    ADD CONSTRAINT fk_scan_gate_id FOREIGN KEY (gate_id) REFERENCES s15_events.gate(gate_id);


--
-- Name: scan fk_scan_ticket_code; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.scan
    ADD CONSTRAINT fk_scan_ticket_code FOREIGN KEY (ticket_code) REFERENCES s15_events.ticket(ticket_code);


--
-- Name: ticket_order fk_ticket_order_event_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket_order
    ADD CONSTRAINT fk_ticket_order_event_id FOREIGN KEY (event_id) REFERENCES s15_events.event(event_id);


--
-- Name: ticket fk_ticket_order_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket
    ADD CONSTRAINT fk_ticket_order_id FOREIGN KEY (order_id) REFERENCES s15_events.ticket_order(order_id);


--
-- Name: ticket_order fk_ticket_order_user_id; Type: FK CONSTRAINT; Schema: s15_events; Owner: -
--

ALTER TABLE ONLY s15_events.ticket_order
    ADD CONSTRAINT fk_ticket_order_user_id FOREIGN KEY (user_id) REFERENCES s15_events.app_user(user_id);


--
-- Name: allergy fk_allergy_patient_id; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.allergy
    ADD CONSTRAINT fk_allergy_patient_id FOREIGN KEY (patient_id) REFERENCES s16_pharmacy.patient(patient_id);


--
-- Name: batch fk_batch_drug_id; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.batch
    ADD CONSTRAINT fk_batch_drug_id FOREIGN KEY (drug_id) REFERENCES s16_pharmacy.drug(drug_id);


--
-- Name: prescription fk_prescription_patient_id; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.prescription
    ADD CONSTRAINT fk_prescription_patient_id FOREIGN KEY (patient_id) REFERENCES s16_pharmacy.patient(patient_id);


--
-- Name: rx_line fk_rx_line_drug_id; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.rx_line
    ADD CONSTRAINT fk_rx_line_drug_id FOREIGN KEY (drug_id) REFERENCES s16_pharmacy.drug(drug_id);


--
-- Name: rx_line fk_rx_line_rx_id; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.rx_line
    ADD CONSTRAINT fk_rx_line_rx_id FOREIGN KEY (rx_id) REFERENCES s16_pharmacy.prescription(rx_id);


--
-- Name: rx_line fk_rx_line_verified_by; Type: FK CONSTRAINT; Schema: s16_pharmacy; Owner: -
--

ALTER TABLE ONLY s16_pharmacy.rx_line
    ADD CONSTRAINT fk_rx_line_verified_by FOREIGN KEY (verified_by) REFERENCES s16_pharmacy.staff(staff_id);


--
-- Name: check_in fk_check_in_member_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.check_in
    ADD CONSTRAINT fk_check_in_member_id FOREIGN KEY (member_id) REFERENCES s17_fitness.member(member_id);


--
-- Name: membership fk_membership_member_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.membership
    ADD CONSTRAINT fk_membership_member_id FOREIGN KEY (member_id) REFERENCES s17_fitness.member(member_id);


--
-- Name: plan_exercise fk_plan_exercise_plan_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.plan_exercise
    ADD CONSTRAINT fk_plan_exercise_plan_id FOREIGN KEY (plan_id) REFERENCES s17_fitness.workout_plan(plan_id);


--
-- Name: retention_action fk_retention_action_member_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.retention_action
    ADD CONSTRAINT fk_retention_action_member_id FOREIGN KEY (member_id) REFERENCES s17_fitness.member(member_id);


--
-- Name: retention_action fk_retention_action_staff_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.retention_action
    ADD CONSTRAINT fk_retention_action_staff_id FOREIGN KEY (staff_id) REFERENCES s17_fitness.staff(staff_id);


--
-- Name: set_log fk_set_log_item_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.set_log
    ADD CONSTRAINT fk_set_log_item_id FOREIGN KEY (item_id) REFERENCES s17_fitness.plan_exercise(item_id);


--
-- Name: workout_plan fk_workout_plan_member_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.workout_plan
    ADD CONSTRAINT fk_workout_plan_member_id FOREIGN KEY (member_id) REFERENCES s17_fitness.member(member_id);


--
-- Name: workout_plan fk_workout_plan_trainer_id; Type: FK CONSTRAINT; Schema: s17_fitness; Owner: -
--

ALTER TABLE ONLY s17_fitness.workout_plan
    ADD CONSTRAINT fk_workout_plan_trainer_id FOREIGN KEY (trainer_id) REFERENCES s17_fitness.staff(staff_id);


--
-- Name: clash fk_clash_element_a; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.clash
    ADD CONSTRAINT fk_clash_element_a FOREIGN KEY (element_a) REFERENCES s18_construction.design_element(element_id);


--
-- Name: daily_plan fk_daily_plan_project_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.daily_plan
    ADD CONSTRAINT fk_daily_plan_project_id FOREIGN KEY (project_id) REFERENCES s18_construction.project(project_id);


--
-- Name: design_element fk_design_element_project_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.design_element
    ADD CONSTRAINT fk_design_element_project_id FOREIGN KEY (project_id) REFERENCES s18_construction.project(project_id);


--
-- Name: material_order fk_material_order_project_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.material_order
    ADD CONSTRAINT fk_material_order_project_id FOREIGN KEY (project_id) REFERENCES s18_construction.project(project_id);


--
-- Name: milestone fk_milestone_project_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.milestone
    ADD CONSTRAINT fk_milestone_project_id FOREIGN KEY (project_id) REFERENCES s18_construction.project(project_id);


--
-- Name: ppe_event fk_ppe_event_zone_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.ppe_event
    ADD CONSTRAINT fk_ppe_event_zone_id FOREIGN KEY (zone_id) REFERENCES s18_construction.zone(zone_id);


--
-- Name: zone fk_zone_project_id; Type: FK CONSTRAINT; Schema: s18_construction; Owner: -
--

ALTER TABLE ONLY s18_construction.zone
    ADD CONSTRAINT fk_zone_project_id FOREIGN KEY (project_id) REFERENCES s18_construction.project(project_id);


--
-- Name: booking fk_booking_client_id; Type: FK CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.booking
    ADD CONSTRAINT fk_booking_client_id FOREIGN KEY (client_id) REFERENCES s19_salon.client(client_id);


--
-- Name: booking fk_booking_service_id; Type: FK CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.booking
    ADD CONSTRAINT fk_booking_service_id FOREIGN KEY (service_id) REFERENCES s19_salon.service(service_id);


--
-- Name: booking fk_booking_stylist_id; Type: FK CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.booking
    ADD CONSTRAINT fk_booking_stylist_id FOREIGN KEY (stylist_id) REFERENCES s19_salon.stylist(stylist_id);


--
-- Name: service_product fk_service_product_product_id; Type: FK CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.service_product
    ADD CONSTRAINT fk_service_product_product_id FOREIGN KEY (product_id) REFERENCES s19_salon.product(product_id);


--
-- Name: service_product fk_service_product_service_id; Type: FK CONSTRAINT; Schema: s19_salon; Owner: -
--

ALTER TABLE ONLY s19_salon.service_product
    ADD CONSTRAINT fk_service_product_service_id FOREIGN KEY (service_id) REFERENCES s19_salon.service(service_id);


--
-- Name: allocation fk_allocation_lot_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.allocation
    ADD CONSTRAINT fk_allocation_lot_id FOREIGN KEY (lot_id) REFERENCES s20_agribusiness.lot(lot_id);


--
-- Name: allocation fk_allocation_order_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.allocation
    ADD CONSTRAINT fk_allocation_order_id FOREIGN KEY (order_id) REFERENCES s20_agribusiness.order_req(order_id);


--
-- Name: lot fk_lot_farmer_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.lot
    ADD CONSTRAINT fk_lot_farmer_id FOREIGN KEY (farmer_id) REFERENCES s20_agribusiness.farmer(farmer_id);


--
-- Name: order_req fk_order_req_buyer_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.order_req
    ADD CONSTRAINT fk_order_req_buyer_id FOREIGN KEY (buyer_id) REFERENCES s20_agribusiness.buyer(buyer_id);


--
-- Name: payment fk_payment_allocation_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.payment
    ADD CONSTRAINT fk_payment_allocation_id FOREIGN KEY (allocation_id) REFERENCES s20_agribusiness.allocation(allocation_id);


--
-- Name: shipment fk_shipment_order_id; Type: FK CONSTRAINT; Schema: s20_agribusiness; Owner: -
--

ALTER TABLE ONLY s20_agribusiness.shipment
    ADD CONSTRAINT fk_shipment_order_id FOREIGN KEY (order_id) REFERENCES s20_agribusiness.order_req(order_id);


--
-- Name: attempt fk_attempt_enrolment_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.attempt
    ADD CONSTRAINT fk_attempt_enrolment_id FOREIGN KEY (enrolment_id) REFERENCES s21_online_learning.enrolment(enrolment_id);


--
-- Name: attempt fk_attempt_question_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.attempt
    ADD CONSTRAINT fk_attempt_question_id FOREIGN KEY (question_id) REFERENCES s21_online_learning.question(question_id);


--
-- Name: course fk_course_lecturer_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.course
    ADD CONSTRAINT fk_course_lecturer_id FOREIGN KEY (lecturer_id) REFERENCES s21_online_learning.app_user(user_id);


--
-- Name: enrolment fk_enrolment_course_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.enrolment
    ADD CONSTRAINT fk_enrolment_course_id FOREIGN KEY (course_id) REFERENCES s21_online_learning.course(course_id);


--
-- Name: enrolment fk_enrolment_user_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.enrolment
    ADD CONSTRAINT fk_enrolment_user_id FOREIGN KEY (user_id) REFERENCES s21_online_learning.app_user(user_id);


--
-- Name: lesson fk_lesson_course_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson
    ADD CONSTRAINT fk_lesson_course_id FOREIGN KEY (course_id) REFERENCES s21_online_learning.course(course_id);


--
-- Name: lesson_progress fk_lesson_progress_enrolment_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson_progress
    ADD CONSTRAINT fk_lesson_progress_enrolment_id FOREIGN KEY (enrolment_id) REFERENCES s21_online_learning.enrolment(enrolment_id);


--
-- Name: lesson_progress fk_lesson_progress_lesson_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.lesson_progress
    ADD CONSTRAINT fk_lesson_progress_lesson_id FOREIGN KEY (lesson_id) REFERENCES s21_online_learning.lesson(lesson_id);


--
-- Name: question fk_question_course_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.question
    ADD CONSTRAINT fk_question_course_id FOREIGN KEY (course_id) REFERENCES s21_online_learning.course(course_id);


--
-- Name: submission fk_submission_enrolment_id; Type: FK CONSTRAINT; Schema: s21_online_learning; Owner: -
--

ALTER TABLE ONLY s21_online_learning.submission
    ADD CONSTRAINT fk_submission_enrolment_id FOREIGN KEY (enrolment_id) REFERENCES s21_online_learning.enrolment(enrolment_id);


--
-- PostgreSQL database dump complete
--


