-- GENERATED: placeholder rows that exercise every key and foreign key; run inside a transaction and rolled back.
INSERT INTO s00_marketplace."user" (user_id, full_name, email, password_hash, role, created_at) VALUES
  (1, 'X1', 'X1', 'X1', 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 'X2', 'X2', 'X2', 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 'X3', 'X3', 'X3', 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s00_marketplace.category (category_id, name, description) VALUES
  (1, 'X1', 'X1'),
  (2, 'X2', 'X2'),
  (3, 'X3', 'X3');
INSERT INTO s00_marketplace.product (product_id, seller_id, category_id, name, price, stock_qty, image_url) VALUES
  (1, 1, 1, 'X1', 1.50, 1, 'X1'),
  (2, 2, 2, 'X2', 2.50, 2, 'X2'),
  (3, 3, 3, 'X3', 3.50, 3, 'X3');
INSERT INTO s00_marketplace."order" (order_id, user_id, order_date, total_amount, status) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.50, 'X1'),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.50, 'X2'),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.50, 'X3');
INSERT INTO s00_marketplace.order_item (item_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1, 1, 1, 1.50),
  (2, 2, 2, 2, 2.50),
  (3, 3, 3, 3, 3.50);
INSERT INTO s00_marketplace.payment (payment_id, order_id, method, amount, status) VALUES
  (1, 1, 'X1', 1.50, 'X1'),
  (2, 2, 'X2', 2.50, 'X2'),
  (3, 3, 'X3', 3.50, 'X3');
INSERT INTO s00_marketplace.review (review_id, user_id, product_id, rating, comment, sentiment) VALUES
  (1, 1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 3, 'X3', 'X3');

INSERT INTO s01_hospital."user" (user_id, full_name, email, phone, password_hash, role, created_at) VALUES
  (1, 'X1', 'X1', 'X1', 'X1', 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 'X2', 'X2', 'X2', 'X2', 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 'X3', 'X3', 'X3', 'X3', 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s01_hospital.patient (patient_id, user_id, date_of_birth, sex, blood_group, allergies, nhis_no) VALUES
  (1, 1, DATE '2026-01-01', 'A', 'X1', 'X1', 'X1'),
  (2, 2, DATE '2026-01-02', 'B', 'X2', 'X2', 'X2'),
  (3, 3, DATE '2026-01-03', 'C', 'X3', 'X3', 'X3');
INSERT INTO s01_hospital.doctor (doctor_id, user_id, clinic, license_no) VALUES
  (1, 1, 'X1', 'X1'),
  (2, 2, 'X2', 'X2'),
  (3, 3, 'X3', 'X3');
INSERT INTO s01_hospital.appointment (appt_id, patient_id, doctor_id, slot_time, status, no_show_prob) VALUES
  (1, 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1', 1.500),
  (2, 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2', 2.500),
  (3, 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3', 3.500);
INSERT INTO s01_hospital.triage_assessment (triage_id, appt_id, symptoms, ai_urgency, ai_clinic, final_urgency, reviewed_by) VALUES
  (1, 1, '{"sample": 1}', 'X1', 'X1', 'X1', 1),
  (2, 2, '{"sample": 2}', 'X2', 'X2', 'X2', 2),
  (3, 3, '{"sample": 3}', 'X3', 'X3', 'X3', 3);
INSERT INTO s01_hospital.consultation (consult_id, appt_id, diagnosis, notes, created_at) VALUES
  (1, 1, 'X1', 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 'X2', 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 'X3', 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s01_hospital.lab_result (lab_id, patient_id, test_panel, values, ai_summary, approved_by) VALUES
  (1, 1, 'X1', '{"sample": 1}', 'X1', 1),
  (2, 2, 'X2', '{"sample": 2}', 'X2', 2),
  (3, 3, 'X3', '{"sample": 3}', 'X3', 3);
INSERT INTO s01_hospital.prescription (rx_id, consult_id, status, issued_at) VALUES
  (1, 1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s01_hospital.drug (drug_id, name, form, stock_qty, reorder_level, ai_forecast_30d) VALUES
  (1, 'X1', 'X1', 1, 1, 1),
  (2, 'X2', 'X2', 2, 2, 2),
  (3, 'X3', 'X3', 3, 3, 3);
INSERT INTO s01_hospital.prescription_item (item_id, rx_id, drug_id, dosage, quantity) VALUES
  (1, 1, 1, 'X1', 1),
  (2, 2, 2, 'X2', 2),
  (3, 3, 3, 'X3', 3);

INSERT INTO s02_agriculture."user" (user_id, full_name, phone, password_hash, role, region) VALUES
  (1, 'X1', 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3', 'X3');
INSERT INTO s02_agriculture.farmer (farmer_id, user_id, cooperative, language) VALUES
  (1, 1, 'X1', 'X1'),
  (2, 2, 'X2', 'X2'),
  (3, 3, 'X3', 'X3');
INSERT INTO s02_agriculture.farm_plot (plot_id, farmer_id, crop, acres, soil_type, gps, planted_on) VALUES
  (1, 1, 'X1', 1.50, 'X1', '(5.6,-0.1)', DATE '2026-01-01'),
  (2, 2, 'X2', 2.50, 'X2', '(5.6,-0.2)', DATE '2026-01-02'),
  (3, 3, 'X3', 3.50, 'X3', '(5.6,-0.3)', DATE '2026-01-03');
INSERT INTO s02_agriculture.crop_scan (scan_id, plot_id, image_url, ai_label, ai_confidence, final_label, verified_by) VALUES
  (1, 1, 'X1', 'X1', 1.500, 'X1', 1),
  (2, 2, 'X2', 'X2', 2.500, 'X2', 2),
  (3, 3, 'X3', 'X3', 3.500, 'X3', 3);
INSERT INTO s02_agriculture.treatment (treatment_id, scan_id, product, dosage, apply_by) VALUES
  (1, 1, 'X1', 'X1', DATE '2026-01-01'),
  (2, 2, 'X2', 'X2', DATE '2026-01-02'),
  (3, 3, 'X3', 'X3', DATE '2026-01-03');
INSERT INTO s02_agriculture.irrigation_log (log_id, plot_id, day, rain_mm, ai_water_l) VALUES
  (1, 1, DATE '2026-01-01', 1.5, 1),
  (2, 2, DATE '2026-01-02', 2.5, 2),
  (3, 3, DATE '2026-01-03', 3.5, 3);
INSERT INTO s02_agriculture.yield_forecast (forecast_id, plot_id, est_tonnes, harvest_date, model_version) VALUES
  (1, 1, 1.50, DATE '2026-01-01', 'X1'),
  (2, 2, 2.50, DATE '2026-01-02', 'X2'),
  (3, 3, 3.50, DATE '2026-01-03', 'X3');
INSERT INTO s02_agriculture.harvest_booking (booking_id, forecast_id, buyer_id, tonnes, price_per_t, status) VALUES
  (1, 1, 1, 1.50, 1.50, 'X1'),
  (2, 2, 2, 2.50, 2.50, 'X2'),
  (3, 3, 3, 3.50, 3.50, 'X3');

INSERT INTO s03_logistics.vehicle (vehicle_id, plate_no, model, capacity_kg, odometer_km, health_score) VALUES
  (1, 'X1', 'X1', 1, 1, 1.5),
  (2, 'X2', 'X2', 2, 2, 2.5),
  (3, 'X3', 'X3', 3, 3, 3.5);
INSERT INTO s03_logistics.driver (driver_id, full_name, license_no, phone, safety_score) VALUES
  (1, 'X1', 'X1', 'X1', 1.5),
  (2, 'X2', 'X2', 'X2', 2.5),
  (3, 'X3', 'X3', 'X3', 3.5);
INSERT INTO s03_logistics.customer (customer_id, name, phone, address) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s03_logistics.delivery_order (order_id, customer_id, tracking_no, gps, weight_kg, status) VALUES
  (1, 1, 'X1', '(5.6,-0.1)', 1.5, 'X1'),
  (2, 2, 'X2', '(5.6,-0.2)', 2.5, 'X2'),
  (3, 3, 'X3', '(5.6,-0.3)', 3.5, 'X3');
INSERT INTO s03_logistics.trip (trip_id, vehicle_id, driver_id, trip_date, planned_km, km_saved) VALUES
  (1, 1, 1, DATE '2026-01-01', 1.5, 1.5),
  (2, 2, 2, DATE '2026-01-02', 2.5, 2.5),
  (3, 3, 3, DATE '2026-01-03', 3.5, 3.5);
INSERT INTO s03_logistics.trip_stop (stop_id, trip_id, order_id, sequence, eta, delivered_to) VALUES
  (1, 1, 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1'),
  (2, 2, 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2'),
  (3, 3, 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3');
INSERT INTO s03_logistics.telemetry (reading_id, vehicle_id, recorded_at, engine_temp_c, brake_wear_pct, harsh_brakes) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.5, 1.5, 1),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.5, 2.5, 2),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.5, 3.5, 3);
INSERT INTO s03_logistics.maintenance_alert (alert_id, vehicle_id, component, risk_score, status, service_date) VALUES
  (1, 1, 'X1', 1.50, 'X1', DATE '2026-01-01'),
  (2, 2, 'X2', 2.50, 'X2', DATE '2026-01-02'),
  (3, 3, 'X3', 3.50, 'X3', DATE '2026-01-03');

INSERT INTO s04_elearning."user" (user_id, full_name, email, password_hash, role) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s04_elearning.course (course_id, code, title, lecturer_id) VALUES
  (1, 'X1', 'X1', 1),
  (2, 'X2', 'X2', 2),
  (3, 'X3', 'X3', 3);
INSERT INTO s04_elearning.enrolment (enrol_id, user_id, course_id, risk_score, risk_updated) VALUES
  (1, 1, 1, 1.500, DATE '2026-01-01'),
  (2, 2, 2, 2.500, DATE '2026-01-02'),
  (3, 3, 3, 3.500, DATE '2026-01-03');
INSERT INTO s04_elearning.note_passage (passage_id, course_id, slide_no, text, tfidf) VALUES
  (1, 1, 1, 'X1', '{"sample": 1}'),
  (2, 2, 2, 'X2', '{"sample": 2}'),
  (3, 3, 3, 'X3', '{"sample": 3}');
INSERT INTO s04_elearning.question (question_id, course_id, topic, stem, difficulty_b) VALUES
  (1, 1, 'X1', 'X1', 1.50),
  (2, 2, 'X2', 'X2', 2.50),
  (3, 3, 'X3', 'X3', 3.50);
INSERT INTO s04_elearning.quiz_attempt (attempt_id, enrol_id, started_at, ability_theta, mastery_pct) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.50, 1.5),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.50, 2.5),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.50, 3.5);
INSERT INTO s04_elearning.response (response_id, attempt_id, question_id, answer, ai_mark, final_mark) VALUES
  (1, 1, 1, 'X1', 1.5, 1.5),
  (2, 2, 2, 'X2', 2.5, 2.5),
  (3, 3, 3, 'X3', 3.5, 3.5);
INSERT INTO s04_elearning.tutor_chat (chat_id, enrol_id, question, cited_passage) VALUES
  (1, 1, 'X1', 1),
  (2, 2, 'X2', 2),
  (3, 3, 'X3', 3);
INSERT INTO s04_elearning.intervention (intervention_id, enrol_id, advisor_id, action, created_at) VALUES
  (1, 1, 1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');

INSERT INTO s05_microfinance.applicant (applicant_id, full_name, ghana_card_no, phone, business_type) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s05_microfinance.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s05_microfinance.document (doc_id, applicant_id, doc_type, file_url, checks_passed) VALUES
  (1, 1, 'X1', 'X1', true),
  (2, 2, 'X2', 'X2', false),
  (3, 3, 'X3', 'X3', true);
INSERT INTO s05_microfinance.loan_application (loan_id, applicant_id, requested_amt, term_weeks, purpose, status) VALUES
  (1, 1, 1.50, 1, 'X1', 'X1'),
  (2, 2, 2.50, 2, 'X2', 'X2'),
  (3, 3, 3.50, 3, 'X3', 'X3');
INSERT INTO s05_microfinance.risk_report (report_id, loan_id, ai_score, ai_safe_limit, officer_id, decision, reason) VALUES
  (1, 1, 1, 1.50, 1, 'X1', 'X1'),
  (2, 2, 2, 2.50, 2, 'X2', 'X2'),
  (3, 3, 3, 3.50, 3, 'X3', 'X3');
INSERT INTO s05_microfinance.repayment (pay_id, loan_id, due_date, amount_due, amount_paid, late_risk) VALUES
  (1, 1, DATE '2026-01-01', 1.50, 1.50, 1.500),
  (2, 2, DATE '2026-01-02', 2.50, 2.50, 2.500),
  (3, 3, DATE '2026-01-03', 3.50, 3.50, 3.500);
INSERT INTO s05_microfinance.policy (policy_id, min_score, max_instalment_pct, set_by, effective_from) VALUES
  (1, 1, 1.5, 1, DATE '2026-01-01'),
  (2, 2, 2.5, 2, DATE '2026-01-02'),
  (3, 3, 3.5, 3, DATE '2026-01-03');

INSERT INTO s06_restaurant.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s06_restaurant.dining_table (table_id, label, seats, qr_token) VALUES
  (1, 'X1', 1, 'X1'),
  (2, 'X2', 2, 'X2'),
  (3, 'X3', 3, 'X3');
INSERT INTO s06_restaurant.menu_item (item_id, name, category, price, cook_minutes, allergens) VALUES
  (1, 'X1', 'X1', 1.50, 1, 'X1'),
  (2, 'X2', 'X2', 2.50, 2, 'X2'),
  (3, 'X3', 'X3', 3.50, 3, 'X3');
INSERT INTO s06_restaurant.ingredient (ingredient_id, name, unit, unit_cost, stock_qty, need_tomorrow) VALUES
  (1, 'X1', 'X1', 1.50, 1.50, 1.50),
  (2, 'X2', 'X2', 2.50, 2.50, 2.50),
  (3, 'X3', 'X3', 3.50, 3.50, 3.50);
INSERT INTO s06_restaurant.recipe_line (line_id, item_id, ingredient_id, qty_per_portion) VALUES
  (1, 1, 1, 1.500),
  (2, 2, 2, 2.500),
  (3, 3, 3, 3.500);
INSERT INTO s06_restaurant.customer_order (order_id, table_id, status, total, paid_ref, created_at) VALUES
  (1, 1, 'X1', 1.50, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 'X2', 2.50, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 'X3', 3.50, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s06_restaurant.order_item (order_item_id, order_id, item_id, qty, fire_at, status) VALUES
  (1, 1, 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1'),
  (2, 2, 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2'),
  (3, 3, 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3');
INSERT INTO s06_restaurant.waste_log (waste_id, ingredient_id, qty, reason, logged_by) VALUES
  (1, 1, 1.50, 'X1', 1),
  (2, 2, 2.50, 'X2', 2),
  (3, 3, 3.50, 'X3', 3);
INSERT INTO s06_restaurant.purchase_order (po_id, ingredient_id, qty, suggested_qty, approved_by, status) VALUES
  (1, 1, 1.50, 1.50, 1, 'X1'),
  (2, 2, 2.50, 2.50, 2, 'X2'),
  (3, 3, 3.50, 3.50, 3, 'X3');

INSERT INTO s07_recruitment."user" (user_id, email, password_hash, role) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s07_recruitment.job (job_id, recruiter_id, title, required_skills, min_years, bias_score) VALUES
  (1, 1, 'X1', '{"a","b"}', 1, 1),
  (2, 2, 'X2', '{"a","b"}', 2, 2),
  (3, 3, 'X3', '{"a","b"}', 3, 3);
INSERT INTO s07_recruitment.candidate (candidate_id, user_id, cv_text, skills, years_exp) VALUES
  (1, 1, 'X1', '{"a","b"}', 1.5),
  (2, 2, 'X2', '{"a","b"}', 2.5),
  (3, 3, 'X3', '{"a","b"}', 3.5);
INSERT INTO s07_recruitment.application (application_id, job_id, candidate_id, match_score, screen_score, status, reason) VALUES
  (1, 1, 1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 3, 3, 'X3', 'X3');
INSERT INTO s07_recruitment.interview (interview_id, application_id, starts_at, panel, outcome) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1', 'X1'),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2', 'X2'),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3', 'X3');
INSERT INTO s07_recruitment.employee (employee_id, department, tenure_years, overtime_hrs, satisfaction, attrition_risk) VALUES
  (1, 'X1', 1.5, 1.5, 1.5, 1.500),
  (2, 'X2', 2.5, 2.5, 2.5, 2.500),
  (3, 'X3', 3.5, 3.5, 3.5, 3.500);
INSERT INTO s07_recruitment.action_plan (plan_id, employee_id, owner_id, action, due_date) VALUES
  (1, 1, 1, 'X1', DATE '2026-01-01'),
  (2, 2, 2, 'X2', DATE '2026-01-02'),
  (3, 3, 3, 'X3', DATE '2026-01-03');

INSERT INTO s08_real_estate."user" (user_id, full_name, phone, password_hash, role) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s08_real_estate.area (area_id, name, is_prime, km_to_cbd) VALUES
  (1, 'X1', true, 1.5),
  (2, 'X2', false, 2.5),
  (3, 'X3', true, 3.5);
INSERT INTO s08_real_estate.listing (listing_id, owner_id, area_id, bedrooms, floor_sqm, asking_rent, advance_months, status) VALUES
  (1, 1, 1, 1, 1, 1.50, 1, 'X1'),
  (2, 2, 2, 2, 2, 2.50, 2, 'X2'),
  (3, 3, 3, 3, 3, 3.50, 3, 'X3');
INSERT INTO s08_real_estate.photo (photo_id, listing_id, url, ahash, brightness, sharpness) VALUES
  (1, 1, 'X1', 'X1', 1, 1.5),
  (2, 2, 'X2', 'X2', 2, 2.5),
  (3, 3, 'X3', 'X3', 3, 3.5);
INSERT INTO s08_real_estate.valuation (valuation_id, listing_id, fair_rent, low, high, model_version) VALUES
  (1, 1, 1.50, 1.50, 1.50, 'X1'),
  (2, 2, 2.50, 2.50, 2.50, 'X2'),
  (3, 3, 3.50, 3.50, 3.50, 'X3');
INSERT INTO s08_real_estate.viewing (viewing_id, listing_id, tenant_id, requested_for, status) VALUES
  (1, 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1'),
  (2, 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2'),
  (3, 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3');
INSERT INTO s08_real_estate.review (review_id, listing_id, valuer_id, decision, reason) VALUES
  (1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 'X3', 'X3');

INSERT INTO s09_manufacturing.machine (machine_id, name, line_no, last_service, failure_prob) VALUES
  (1, 'X1', 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.500),
  (2, 'X2', 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.500),
  (3, 'X3', 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.500);
INSERT INTO s09_manufacturing.sensor_reading (reading_id, machine_id, recorded_at, vibration_rms, bearing_temp, current_a) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.50, 1.5, 1.5),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.50, 2.5, 2.5),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.50, 3.5, 3.5);
INSERT INTO s09_manufacturing.employee (employee_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s09_manufacturing.work_order (wo_id, machine_id, raised_by, task, status) VALUES
  (1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 'X3', 'X3');
INSERT INTO s09_manufacturing.production_order (order_id, product, bottle_ml, quantity, due_at, sequence_no) VALUES
  (1, 'X1', 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1),
  (2, 'X2', 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2),
  (3, 'X3', 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3);
INSERT INTO s09_manufacturing.batch (batch_id, order_id, line_speed, syrup_temp, defect_rate, qa_status) VALUES
  (1, 1, 1, 1.5, 1.5000, 'X1'),
  (2, 2, 2, 2.5, 2.5000, 'X2'),
  (3, 3, 3, 3.5, 3.5000, 'X3');
INSERT INTO s09_manufacturing.inspection (inspection_id, batch_id, fill_pct, cap_present, ai_verdict, qa_verdict) VALUES
  (1, 1, 1.5, true, 'X1', 'X1'),
  (2, 2, 2.5, false, 'X2', 'X2'),
  (3, 3, 3.5, true, 'X3', 'X3');

INSERT INTO s10_hotel.guest (guest_id, full_name, phone, vip) VALUES
  (1, 'X1', 'X1', true),
  (2, 'X2', 'X2', false),
  (3, 'X3', 'X3', true);
INSERT INTO s10_hotel.room_type (type_id, name, base_rate, floor_rate, ceiling_rate) VALUES
  (1, 'X1', 1.50, 1.50, 1.50),
  (2, 'X2', 2.50, 2.50, 2.50),
  (3, 'X3', 3.50, 3.50, 3.50);
INSERT INTO s10_hotel.room (room_no, type_id, status, clean_priority) VALUES
  ('X1', 1, 'X1', 1),
  ('X2', 2, 'X2', 2),
  ('X3', 3, 'X3', 3);
INSERT INTO s10_hotel.reservation (reservation_id, guest_id, type_id, room_no, check_in, nights, status) VALUES
  (1, 1, 1, 'X1', DATE '2026-01-01', 1, 'X1'),
  (2, 2, 2, 'X2', DATE '2026-01-02', 2, 'X2'),
  (3, 3, 3, 'X3', DATE '2026-01-03', 3, 'X3');
INSERT INTO s10_hotel.payment (payment_id, reservation_id, amount, momo_ref, status) VALUES
  (1, 1, 1.50, 'X1', 'X1'),
  (2, 2, 2.50, 'X2', 'X2'),
  (3, 3, 3.50, 'X3', 'X3');
INSERT INTO s10_hotel.staff (staff_id, full_name, department, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s10_hotel.service_request (request_id, reservation_id, text, department, urgency, assigned_to, status) VALUES
  (1, 1, 'X1', 'X1', 'X1', 1, 'X1'),
  (2, 2, 'X2', 'X2', 'X2', 2, 'X2'),
  (3, 3, 'X3', 'X3', 'X3', 3, 'X3');
INSERT INTO s10_hotel.daily_rate (rate_id, type_id, stay_date, forecast_occ, recommended, approved) VALUES
  (1, 1, DATE '2026-01-01', 1.500, 1.50, 1.50),
  (2, 2, DATE '2026-01-02', 2.500, 2.50, 2.50),
  (3, 3, DATE '2026-01-03', 3.500, 3.50, 3.50);

INSERT INTO s11_energy.feeder (feeder_id, name, capacity_mw) VALUES
  ('X1', 'X1', 1.50),
  ('X2', 'X2', 2.50),
  ('X3', 'X3', 3.50);
INSERT INTO s11_energy.transformer (transformer_id, feeder_id, rating_kva, loss_pct) VALUES
  ('X1', 'X1', 1, 1.50),
  ('X2', 'X2', 2, 2.50),
  ('X3', 'X3', 3, 3.50);
INSERT INTO s11_energy.customer (customer_id, full_name, phone, budget_ghs) VALUES
  (1, 'X1', 'X1', 1.50),
  (2, 'X2', 'X2', 2.50),
  (3, 'X3', 'X3', 3.50);
INSERT INTO s11_energy.meter (meter_no, customer_id, transformer_id, theft_prob) VALUES
  ('X1', 1, 'X1', 1.500),
  ('X2', 2, 'X2', 2.500),
  ('X3', 3, 'X3', 3.500);
INSERT INTO s11_energy.reading (reading_id, meter_no, read_at, kwh, tamper_flag) VALUES
  (1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.500, true),
  (2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.500, false),
  (3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.500, true);
INSERT INTO s11_energy.outage_report (report_id, meter_no, reported_at, located_device, status) VALUES
  (1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1', 'X1'),
  (2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2', 'X2'),
  (3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3', 'X3');
INSERT INTO s11_energy.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s11_energy.inspection (inspection_id, meter_no, inspector_id, outcome, notes) VALUES
  (1, 'X1', 1, 'X1', 'X1'),
  (2, 'X2', 2, 'X2', 'X2'),
  (3, 'X3', 3, 'X3', 'X3');

INSERT INTO s12_legal.app_user (user_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s12_legal.contract (contract_id, owner_id, title, counterparty, effective_date, term_months, status) VALUES
  (1, 1, 'X1', 'X1', DATE '2026-01-01', 1, 'X1'),
  (2, 2, 'X2', 'X2', DATE '2026-01-02', 2, 'X2'),
  (3, 3, 'X3', 'X3', DATE '2026-01-03', 3, 'X3');
INSERT INTO s12_legal.contract_version (version_id, contract_id, version_no, file_ref, created_at) VALUES
  (1, 1, 1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s12_legal.clause (clause_id, contract_id, clause_no, text, risk_type, risk_level) VALUES
  (1, 1, 'X1', 'X1', 'X1', 'X1'),
  (2, 2, 'X2', 'X2', 'X2', 'X2'),
  (3, 3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s12_legal.standard_clause (std_id, title, category, text) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s12_legal.review_decision (decision_id, clause_id, lawyer_id, std_id, decision, note) VALUES
  (1, 1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 3, 'X3', 'X3');
INSERT INTO s12_legal.obligation (obligation_id, contract_id, description, due_date, recurrence, status, evidence) VALUES
  (1, 1, 'X1', DATE '2026-01-01', 'X1', 'X1', 'X1'),
  (2, 2, 'X2', DATE '2026-01-02', 'X2', 'X2', 'X2'),
  (3, 3, 'X3', DATE '2026-01-03', 'X3', 'X3', 'X3');

INSERT INTO s13_waste.bin (bin_id, area, lat, lng, households, commercial, daily_fill_pct) VALUES
  ('X1', 'X1', 1.500000, 1.500000, 1, true, 1.5),
  ('X2', 'X2', 2.500000, 2.500000, 2, false, 2.5),
  ('X3', 'X3', 3.500000, 3.500000, 3, true, 3.5);
INSERT INTO s13_waste.fill_reading (reading_id, bin_id, read_at, fill_pct) VALUES
  (1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.5),
  (2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.5),
  (3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.5);
INSERT INTO s13_waste.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s13_waste.route (route_id, driver_id, truck_reg, route_date, distance_km) VALUES
  (1, 1, 'X1', DATE '2026-01-01', 1.50),
  (2, 2, 'X2', DATE '2026-01-02', 2.50),
  (3, 3, 'X3', DATE '2026-01-03', 3.50);
INSERT INTO s13_waste.route_stop (stop_id, route_id, bin_id, seq, collected_at) VALUES
  (1, 1, 'X1', 1, TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 'X2', 2, TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 'X3', 3, TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s13_waste.sort_record (sort_id, operator_id, ai_material, confidence, final_material) VALUES
  (1, 1, 'X1', 1.500, 'X1'),
  (2, 2, 'X2', 2.500, 'X2'),
  (3, 3, 'X3', 3.500, 'X3');
INSERT INTO s13_waste.citizen (citizen_id, phone, area) VALUES
  (1, 'X1', 'X1'),
  (2, 'X2', 'X2'),
  (3, 'X3', 'X3');
INSERT INTO s13_waste.dumping_report (report_id, citizen_id, lat, lng, size, hotspot_no, status) VALUES
  (1, 1, 1.500000, 1.500000, 'X1', 1, 'X1'),
  (2, 2, 2.500000, 2.500000, 'X2', 2, 'X2'),
  (3, 3, 3.500000, 3.500000, 'X3', 3, 'X3');

INSERT INTO s14_insurance.customer (customer_id, full_name, phone, date_of_birth) VALUES
  (1, 'X1', 'X1', DATE '2026-01-01'),
  (2, 'X2', 'X2', DATE '2026-01-02'),
  (3, 'X3', 'X3', DATE '2026-01-03');
INSERT INTO s14_insurance.vehicle (vehicle_id, customer_id, reg_no, model, value_ghs) VALUES
  (1, 1, 'X1', 'X1', 1.50),
  (2, 2, 'X2', 'X2', 2.50),
  (3, 3, 'X3', 'X3', 3.50);
INSERT INTO s14_insurance.policy (policy_no, vehicle_id, cover, start_date, premium_ghs) VALUES
  ('X1', 1, 'X1', DATE '2026-01-01', 1.50),
  ('X2', 2, 'X2', DATE '2026-01-02', 2.50),
  ('X3', 3, 'X3', DATE '2026-01-03', 3.50);
INSERT INTO s14_insurance.garage (garage_id, name, phone) VALUES
  (1, 'X1', 'X1'),
  (2, 'X2', 'X2'),
  (3, 'X3', 'X3');
INSERT INTO s14_insurance.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s14_insurance.claim (claim_no, policy_no, garage_id, adjuster_id, incident_at, fraud_prob, status) VALUES
  ('X1', 'X1', 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1.500, 'X1'),
  ('X2', 'X2', 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2.500, 'X2'),
  ('X3', 'X3', 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3.500, 'X3');
INSERT INTO s14_insurance.claim_photo (photo_id, claim_no, file_ref, analysed) VALUES
  (1, 'X1', 'X1', true),
  (2, 'X2', 'X2', false),
  (3, 'X3', 'X3', true);
INSERT INTO s14_insurance.estimate_line (line_id, claim_no, panel, action, cost_ghs) VALUES
  (1, 'X1', 'X1', 'X1', 1.50),
  (2, 'X2', 'X2', 'X2', 2.50),
  (3, 'X3', 'X3', 'X3', 3.50);

INSERT INTO s15_events.app_user (user_id, full_name, phone, role, interests) VALUES
  (1, 'X1', 'X1', 'X1', '{"a","b"}'),
  (2, 'X2', 'X2', 'X2', '{"a","b"}'),
  (3, 'X3', 'X3', 'X3', '{"a","b"}');
INSERT INTO s15_events.event (event_id, organiser_id, title, starts_at, capacity, price_ghs, tags, forecast_share) VALUES
  (1, 1, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00', 1, 1.50, '{"a","b"}', 1.500),
  (2, 2, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00', 2, 2.50, '{"a","b"}', 2.500),
  (3, 3, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00', 3, 3.50, '{"a","b"}', 3.500);
INSERT INTO s15_events.ticket_order (order_id, user_id, event_id, quantity, total_ghs, bot_prob, status) VALUES
  (1, 1, 1, 1, 1.50, 1.500, 'X1'),
  (2, 2, 2, 2, 2.50, 2.500, 'X2'),
  (3, 3, 3, 3, 3.50, 3.500, 'X3');
INSERT INTO s15_events.purchase_session (session_id, order_id, seconds_to_checkout, pointer_events, device_hash, ip_hash) VALUES
  ('00000000-0000-4000-8000-000000000001', 1, 1, 1, 'X1', 'X1'),
  ('00000000-0000-4000-8000-000000000002', 2, 2, 2, 'X2', 'X2'),
  ('00000000-0000-4000-8000-000000000003', 3, 3, 3, 'X3', 'X3');
INSERT INTO s15_events.ticket (ticket_code, order_id, status) VALUES
  ('X1', 1, 'X1'),
  ('X2', 2, 'X2'),
  ('X3', 3, 'X3');
INSERT INTO s15_events.gate (gate_id, event_id, name, stewards) VALUES
  (1, 1, 'X1', 1),
  (2, 2, 'X2', 2),
  (3, 3, 'X3', 3);
INSERT INTO s15_events.scan (scan_id, ticket_code, gate_id, scanned_at, result) VALUES
  (1, 'X1', 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 'X1'),
  (2, 'X2', 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 'X2'),
  (3, 'X3', 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 'X3');

INSERT INTO s16_pharmacy.patient (patient_id, full_name, phone, date_of_birth) VALUES
  (1, 'X1', 'X1', DATE '2026-01-01'),
  (2, 'X2', 'X2', DATE '2026-01-02'),
  (3, 'X3', 'X3', DATE '2026-01-03');
INSERT INTO s16_pharmacy.allergy (allergy_id, patient_id, allergen_class, reaction) VALUES
  (1, 1, 'X1', 'X1'),
  (2, 2, 'X2', 'X2'),
  (3, 3, 'X3', 'X3');
INSERT INTO s16_pharmacy.prescription (rx_id, patient_id, prescriber, image_ref, ocr_text, status) VALUES
  (1, 1, 'X1', 'X1', 'X1', 'X1'),
  (2, 2, 'X2', 'X2', 'X2', 'X2'),
  (3, 3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s16_pharmacy.drug (drug_id, product, ingredient, strength, form, unit_price) VALUES
  (1, 'X1', 'X1', 'X1', 'X1', 1.50),
  (2, 'X2', 'X2', 'X2', 'X2', 2.50),
  (3, 'X3', 'X3', 'X3', 'X3', 3.50);
INSERT INTO s16_pharmacy.staff (staff_id, full_name, role, licence_no, password_hash) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s16_pharmacy.rx_line (line_id, rx_id, drug_id, dose, per_day, days, quantity, verified_by) VALUES
  (1, 1, 1, 'X1', 1, 1, 1, 1),
  (2, 2, 2, 'X2', 2, 2, 2, 2),
  (3, 3, 3, 'X3', 3, 3, 3, 3);
INSERT INTO s16_pharmacy.batch (batch_id, drug_id, batch_no, expiry, qty_on_hand) VALUES
  (1, 1, 'X1', DATE '2026-01-01', 1),
  (2, 2, 'X2', DATE '2026-01-02', 2),
  (3, 3, 'X3', DATE '2026-01-03', 3);
INSERT INTO s16_pharmacy.interaction (interaction_id, ingredient_a, ingredient_b, severity, advice) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');

INSERT INTO s17_fitness.member (member_id, full_name, phone, goal) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s17_fitness.membership (membership_id, member_id, plan, start_date, end_date, churn_prob) VALUES
  (1, 1, 'X1', DATE '2026-01-01', DATE '2026-01-01', 1.500),
  (2, 2, 'X2', DATE '2026-01-02', DATE '2026-01-02', 2.500),
  (3, 3, 'X3', DATE '2026-01-03', DATE '2026-01-03', 3.500);
INSERT INTO s17_fitness.check_in (checkin_id, member_id, checked_in_at) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00');
INSERT INTO s17_fitness.staff (staff_id, full_name, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s17_fitness.workout_plan (plan_id, member_id, trainer_id, kcal_target, protein_g) VALUES
  (1, 1, 1, 1, 1),
  (2, 2, 2, 2, 2),
  (3, 3, 3, 3, 3);
INSERT INTO s17_fitness.plan_exercise (item_id, plan_id, exercise, sets, reps, load_kg) VALUES
  (1, 1, 'X1', 1, 1, 1.5),
  (2, 2, 'X2', 2, 2, 2.5),
  (3, 3, 'X3', 3, 3, 3.5);
INSERT INTO s17_fitness.set_log (log_id, item_id, logged_at, reps_done, rpe, form_score) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1, 1, 1),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2, 2, 2),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3, 3, 3);
INSERT INTO s17_fitness.retention_action (action_id, member_id, staff_id, action, outcome) VALUES
  (1, 1, 1, 'X1', 'X1'),
  (2, 2, 2, 'X2', 'X2'),
  (3, 3, 3, 'X3', 'X3');

INSERT INTO s18_construction.project (project_id, name, site, start_date) VALUES
  (1, 'X1', 'X1', DATE '2026-01-01'),
  (2, 'X2', 'X2', DATE '2026-01-02'),
  (3, 'X3', 'X3', DATE '2026-01-03');
INSERT INTO s18_construction.zone (zone_id, project_id, name, stop_work) VALUES
  (1, 1, 'X1', true),
  (2, 2, 'X2', false),
  (3, 3, 'X3', true);
INSERT INTO s18_construction.ppe_event (event_id, zone_id, captured_at, helmet, vest, officer_decision) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', true, true, 'X1'),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', false, false, 'X2'),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', true, true, 'X3');
INSERT INTO s18_construction.milestone (milestone_id, project_id, name, planned_pct, actual_pct, delay_prob) VALUES
  (1, 1, 'X1', 1.5, 1.5, 1.500),
  (2, 2, 'X2', 2.5, 2.5, 2.500),
  (3, 3, 'X3', 3.5, 3.5, 3.500);
INSERT INTO s18_construction.daily_plan (plan_id, project_id, work_date, area_m2, workers, cement_forecast) VALUES
  (1, 1, DATE '2026-01-01', 1.5, 1, 1.5),
  (2, 2, DATE '2026-01-02', 2.5, 2, 2.5),
  (3, 3, DATE '2026-01-03', 3.5, 3, 3.5);
INSERT INTO s18_construction.material_order (order_id, project_id, material, quantity, due_date, delivered_late) VALUES
  (1, 1, 'X1', 1, DATE '2026-01-01', true),
  (2, 2, 'X2', 2, DATE '2026-01-02', false),
  (3, 3, 'X3', 3, DATE '2026-01-03', true);
INSERT INTO s18_construction.design_element (element_id, project_id, trade, min_xyz, max_xyz) VALUES
  ('X1', 1, 'X1', '{1,2,3}', '{1,2,3}'),
  ('X2', 2, 'X2', '{1,2,3}', '{1,2,3}'),
  ('X3', 3, 'X3', '{1,2,3}', '{1,2,3}');
INSERT INTO s18_construction.clash (clash_id, element_a, kind, overlap_mm, resolution) VALUES
  (1, 'X1', 'X1', 1, 'X1'),
  (2, 'X2', 'X2', 2, 'X2'),
  (3, 'X3', 'X3', 3, 'X3');

INSERT INTO s19_salon.client (client_id, full_name, phone, next_due) VALUES
  (1, 'X1', 'X1', DATE '2026-01-01'),
  (2, 'X2', 'X2', DATE '2026-01-02'),
  (3, 'X3', 'X3', DATE '2026-01-03');
INSERT INTO s19_salon.stylist (stylist_id, full_name, skills, rating) VALUES
  (1, 'X1', '{"a","b"}', 1.5),
  (2, 'X2', '{"a","b"}', 2.5),
  (3, 'X3', '{"a","b"}', 3.5);
INSERT INTO s19_salon.service (service_id, name, minutes, price) VALUES
  (1, 'X1', 1, 1.50),
  (2, 'X2', 2, 2.50),
  (3, 'X3', 3, 3.50);
INSERT INTO s19_salon.booking (booking_id, client_id, stylist_id, service_id, starts_at, discount_pct, status) VALUES
  (1, 1, 1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00', 1, 'X1'),
  (2, 2, 2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00', 2, 'X2'),
  (3, 3, 3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00', 3, 'X3');
INSERT INTO s19_salon.discount_slot (slot_id, weekday, hour, forecast_util, discount_pct, approved) VALUES
  (1, 1, 1, 1.500, 1, true),
  (2, 2, 2, 2.500, 2, false),
  (3, 3, 3, 3.500, 3, true);
INSERT INTO s19_salon.product (product_id, name, stock, reorder_qty) VALUES
  (1, 'X1', 1, 1),
  (2, 'X2', 2, 2),
  (3, 'X3', 3, 3);
INSERT INTO s19_salon.service_product (service_id, product_id, qty_per_service) VALUES
  (1, 1, 1.50),
  (2, 2, 2.50),
  (3, 3, 3.50);

INSERT INTO s20_agribusiness.farmer (farmer_id, full_name, community, momo_number) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s20_agribusiness.lot (lot_id, farmer_id, crop, crates, harvested_on, grade, ripeness) VALUES
  (1, 1, 'X1', 1, DATE '2026-01-01', 'A', 1.500),
  (2, 2, 'X2', 2, DATE '2026-01-02', 'B', 2.500),
  (3, 3, 'X3', 3, DATE '2026-01-03', 'C', 3.500);
INSERT INTO s20_agribusiness.market_price (price_id, crop, week_start, wholesale_ghs, forecast_ghs, farm_gate_ghs) VALUES
  (1, 'X1', DATE '2026-01-01', 1.50, 1.50, 1.50),
  (2, 'X2', DATE '2026-01-02', 2.50, 2.50, 2.50),
  (3, 'X3', DATE '2026-01-03', 3.50, 3.50, 3.50);
INSERT INTO s20_agribusiness.buyer (buyer_id, name, city, phone) VALUES
  (1, 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3');
INSERT INTO s20_agribusiness.order_req (order_id, buyer_id, min_grade, crates, max_price, status) VALUES
  (1, 1, 'A', 1, 1.50, 'X1'),
  (2, 2, 'B', 2, 2.50, 'X2'),
  (3, 3, 'C', 3, 3.50, 'X3');
INSERT INTO s20_agribusiness.allocation (allocation_id, lot_id, order_id, crates, approved) VALUES
  (1, 1, 1, 1, true),
  (2, 2, 2, 2, false),
  (3, 3, 3, 3, true);
INSERT INTO s20_agribusiness.shipment (shipment_id, order_id, option, spoil_prob, spoiled_pct) VALUES
  (1, 1, 'X1', 1.500, 1.5),
  (2, 2, 'X2', 2.500, 2.5),
  (3, 3, 'X3', 3.500, 3.5);
INSERT INTO s20_agribusiness.payment (payment_id, allocation_id, amount, momo_ref, paid_at) VALUES
  (1, 1, 1.50, 'X1', TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, 2.50, 'X2', TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, 3.50, 'X3', TIMESTAMPTZ '2026-01-03 09:00:00+00');

INSERT INTO s21_online_learning.app_user (user_id, full_name, index_no, role, password_hash) VALUES
  (1, 'X1', 'X1', 'X1', 'X1'),
  (2, 'X2', 'X2', 'X2', 'X2'),
  (3, 'X3', 'X3', 'X3', 'X3');
INSERT INTO s21_online_learning.course (course_id, lecturer_id, code, title, semester) VALUES
  (1, 1, 'X1', 'X1', 'X1'),
  (2, 2, 'X2', 'X2', 'X2'),
  (3, 3, 'X3', 'X3', 'X3');
INSERT INTO s21_online_learning.lesson (lesson_id, course_id, module_no, title, body, outcome_bloom) VALUES
  (1, 1, 1, 'X1', 'X1', 'X1'),
  (2, 2, 2, 'X2', 'X2', 'X2'),
  (3, 3, 3, 'X3', 'X3', 'X3');
INSERT INTO s21_online_learning.enrolment (enrolment_id, user_id, course_id, attendance_pct, forecast_mark, final_mark, released) VALUES
  (1, 1, 1, 1.5, 1.5, 1.5, true),
  (2, 2, 2, 2.5, 2.5, 2.5, false),
  (3, 3, 3, 3.5, 3.5, 3.5, true);
INSERT INTO s21_online_learning.question (question_id, course_id, stem, options, answer_key, difficulty, discrimination, status) VALUES
  (1, 1, 'X1', '{"sample": 1}', 'A', 1.500, 1.500, 'X1'),
  (2, 2, 'X2', '{"sample": 2}', 'B', 2.500, 2.500, 'X2'),
  (3, 3, 'X3', '{"sample": 3}', 'C', 3.500, 3.500, 'X3');
INSERT INTO s21_online_learning.attempt (attempt_id, enrolment_id, question_id, answer, correct) VALUES
  (1, 1, 1, 'A', true),
  (2, 2, 2, 'B', false),
  (3, 3, 3, 'C', true);
INSERT INTO s21_online_learning.submission (submission_id, enrolment_id, assignment, text, max_similarity, mark) VALUES
  (1, 1, 'X1', 'X1', 1.500, 1.5),
  (2, 2, 'X2', 'X2', 2.500, 2.5),
  (3, 3, 'X3', 'X3', 3.500, 3.5);
INSERT INTO s21_online_learning.lesson_progress (enrolment_id, lesson_id, completed_at) VALUES
  (1, 1, TIMESTAMPTZ '2026-01-01 09:00:00+00'),
  (2, 2, TIMESTAMPTZ '2026-01-02 09:00:00+00'),
  (3, 3, TIMESTAMPTZ '2026-01-03 09:00:00+00');
