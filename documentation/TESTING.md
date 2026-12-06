# Testing and phase reports

## Requirements audit against both master prompts (6 Dec 2026)

Both prompts (the master development prompt, Parts 1–15, and the additional requirements, Parts 16–18) were
compared line by line with the built website, its code and its documents. What was found, and what was done:

| Requirement | Finding | Action | Evidence |
| --- | --- | --- | --- |
| Part 4/13: no duplicated descriptions | Section O of every system page showed the hospital's demo description | Each of the 22 systems now describes its own demo | Unit check (22 distinct texts); audit suite |
| Part 5: Fleet (03) vehicle management | Vehicles were listed but could not be added or retired | Fleet manager can add (plate format checked) and retire vehicles | Audit suite |
| Part 5: Microfinance (05) loan portfolio dashboard | Missing | Portfolio panel: disbursed, outstanding, portfolio at risk, exposure, balance by business type; approved loans join it | Audit suite |
| Part 5: Events (15) QR ticket demonstration | Tickets were text codes | Real QR codes (ISO/IEC 18004, level M) on every ticket; gate scans from the ticket wallet or the camera where the browser has a QR reader | All test codes decoded by OpenCV; audit suite |
| Part 5: Fitness (17) member registration and fitness assessments | Missing | Member registration (name and Ghanaian mobile checks); baseline assessment (BMI, waist-to-height, resting heart rate, push-ups, plank, flexibility) with level, starting plan and a health-questionnaire stop | Unit and audit suites |
| Part 5: Online learning (21) video and learning resources | Missing | Captioned lesson video (original, 42 s), PDF worked example, reading link; lecturers add https links or upload video/PDF (type, size and PDF content checked) | Audit suite (video loads, captions, upload checks) |
| Part 2/7/12: diagram animations, animated data flows | Diagrams zoomed, panned and exported but did not animate | Staggered entrance and moving dashes along every arrow; toggle per diagram; off for reduced motion and in print; UML dashed lines unchanged | Audit suite |
| Part 11/13: user registration | Sign-in only | Registration on the server (Member of one chosen system; password rules, unique email, rate limit, audit) and in local mode (PBKDF2 hash in the browser) | API test 14; server suite (3 checks); audit suite (6 checks) |
| Part 16: images for every system | Image folders empty; cards showed abstract patterns | Original scene illustration per system with alt text; 70 WebP screenshots of the live demos on system pages and slide 11 (and the PowerPoint export); scene on the PowerPoint title slide; photo slot and `add_photo.py` (WebP + AVIF, credit, register row) | Unit checks; audit crawl (every image loads, every image has alt text) |
| Part 16 D: attribution register | Partial | `IMAGE_SOURCES.md` lists every asset with file, source, creator, URL, licence and attribution, plus suggested licensed searches per system | — |
| Part 17: lockfile | Missing | `package-lock.json` from the tested dependency tree, public registry addresses, esbuild for Windows, macOS and Linux | `npm ls --package-lock-only` clean |
| Part 17: INSTALLATION, ARCHITECTURE, documentation index | Missing | Written | — |
| Part 17: `database/schema/`, `public/icons/`, `public/logos/` | Missing | Full generated schema (loads into an empty PostgreSQL 16 database: 178 tables); 25 system icons; logo SVG and PNG | Loaded and counted |
| Part 17 C: broken links, image loading, console errors, responsive layout | Not run site-wide | Crawl of 73 pages (home, directory, Presentation Centre, architecture, about, sign-in, registration, and every system's page, demo and deck): links, files, images, alt text, control names, field labels, unique ids, `lang`, sideways scrolling, console errors | Audit suite; fixed a duplicated logo id and a tooltip that widened the presentation page |
| Option 1 on the API | The API refused system "00", so Option 1 demo changes could not be saved to the server | Allowed; access errors name "Option 1" | API test 14; server suite |

Already met before the audit (checked, no change needed): one platform with 21 systems plus Option 1; sections A–S; four
labelled AI modules per system with human review where required; balanced DFDs and ERD keys (validated in code);
13-slide decks with notes, timer, thumbnails, full screen, print/PDF and PowerPoint export, and now autoplay;
slide-11 demo round trip for every system; light/dark and reduced motion; search and filters; demo accounts;
hashed passwords, CSRF, rate limits, audit log; fictional data only; no secrets in the frontend; Part 18 report
(the *Implementation Plan & Technical Recommendation* covers all ten areas and the six comparisons).

### Results after the audit

| Suite | Command | Result |
| --- | --- | --- |
| Unit | `npm run test:unit` | **198 / 198** |
| Browser suites (platform, 01, 02–05, 06–10, 11–15, 16–20, 21, Option 1) | `npm run test:e2e` | **426 / 426** |
| Audit suite (new features + 73-page crawl) | `node tests/audit.e2e.mjs` (part of `test:e2e`) | **42 / 42** |
| Browser against the real API | `npm run test:server` | **19 / 19** |
| API over real HTTP | `python -m unittest discover -s tests` | **17 / 17** |
| API SQL on PostgreSQL 16 | `tests/check_postgres_sql.py` | **17 / 17 statements valid** |
| Database on PostgreSQL 16 | `database/tests/run_db_tests.sh` | **16 / 16** |
| Decks | `npm run export:decks` + LibreOffice | 22 × PPTX and PDF, 13 pages each |

### What could not be done here, and what was done instead

| Requirement | Why not | Instead |
| --- | --- | --- |
| Photographs from Unsplash, Pexels, Pixabay, Wikimedia | This build environment cannot download from image sites | Original illustrations and real screenshots; `tools/add_photo.py` and linked searches let the group add licensed photos in minutes, with attribution recorded automatically |
| Running the API against PostgreSQL through its driver | `psycopg` cannot be installed offline here | Schema, migrations, seed and all 17 API statements tested on PostgreSQL 16; API fully tested on SQLite |
| Installing from the lockfile on a fresh machine | No network here | Lockfile validated by npm; instructions cover regenerating it |
| Building the Docker image / Render deploy | No Docker daemon or network here | Files provided and documented as not build-tested |
| Trained image, OCR and speech models | Cannot be trained or downloaded here | Pixel-based vision rules and clearly labelled simulations, as approved at the start |
| FastAPI, Next.js, Tailwind, Framer Motion | Not installable here | Approved alternatives (Starlette, React + esbuild, CSS, CSS/Web Animations), explained in the technical recommendation |
| Type checking (`tsc`) | React type packages unavailable here | Removed from the scripts; how to add it is in INSTALLATION.md |

## Option 1, automatic slideshow, home layout and hosting (5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Option 1, slideshow and home layout (browser) | `node tests/option1.e2e.mjs` (part of `npm run test:e2e`) | **58 / 58 passed** |
| Unit (21 new Option 1 checks) | `npm run test:unit` | **192 / 192 passed** |
| All earlier browser suites | `npm run test:e2e` | **368 / 368 passed** |
| Browser against the real API | `npm run test:server` | **16 / 16 passed** |
| API over real HTTP | `python -m unittest discover -s tests` | **16 / 16 passed** |
| Database on PostgreSQL 16 (now 22 schemas, 172 tables, 168 foreign keys) | `database/tests/run_db_tests.sh` | **16 / 16 passed** |

What is verified:

- **Option 1**: listed first on the home page, systems page and Presentation Centre and labelled “Option 1”; 19 sections and 6 diagrams; the 7 ERD entities, 10 functional requirements, 13 use cases and 12-week plan of the proposal; DFD levels balance; the 13 original page images load and open full size with keyboard paging; the PDF is served; the 13-slide deck runs and its slide-11 demo link returns to slide 11; PPTX and 13-page PDF exported.
- **Option 1 demo**: typo-tolerant search with colour and price limits; recommendations exclude owned and out-of-stock items and change after checkout; checkout reduces stock and creates order #1047; the assistant answers order #1042 from the order record, suggests 3 gifts under GHS 200, refuses to invent unknown orders and hands unknown questions to staff; live sentiment with clause-limited negation; abusive, spam and contradictory reviews are flagged and removed only by the administrator; Holt forecasts raise the Black School Sneakers low-stock alert (4 left) and restocking clears it; sellers move orders through the stages; a product from a pending seller cannot be approved before the seller; the sales report downloads; approved products become searchable.
- **Automatic slideshow**: advances on its own at the chosen interval; P pauses (no change for 4 s) and resumes; manual navigation works while paused and restarts the slide timer; M toggles narration; starting on the last slide restarts the deck; total time shown; settings remembered after reload.
- **Home layout** at 360, 768 and 1440 px (plus a one-off sweep at 390, 1024, 1280 and 1920 px): no piece of text overlaps another anywhere on the page, the animated network draws no pixel under any hero text, and there is no sideways scrolling.
- **Hosting**: the built site works from a sub-folder (as on GitHub Pages) with no failed requests.

Fixes made during this work:

- The autoplay clock carried the previous slide's time into the next slide for one render and skipped a slide; time is now tagged with its slide.
- Sentiment negation crossed sentence boundaries (“Not good. It broke” read as “not broke”); negation now stops at the end of a clause.
- The search synonym for “bag” also matched socks through the Fashion category; synonyms now point at the item itself.
- The hero's animated network was drawn across the headline and paragraph; text and controls are now kept clear.

Not run here: the `Dockerfile` and Render Blueprint (no Docker daemon or network in this environment) and the API's PostgreSQL driver path (psycopg not installable offline; its SQL is verified on PostgreSQL 16 as before).

## Phase 10 – API, database and security (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| API over real HTTP (SQLite) | `cd backend && python -m unittest discover -s tests` | **16 / 16 passed** |
| API SQL on PostgreSQL 16 | `python tests/check_postgres_sql.py …` | **16 / 16 distinct statements valid** |
| Database on PostgreSQL 16 | `DATABASE_URL=… database/tests/run_db_tests.sh` | **16 / 16 passed** |
| Browser against the real API | `npm run test:server` | **16 / 16 passed** |
| Unit (now also checks the migration matches all ERDs) | `npm run test:unit` | **171 / 171 passed** |
| All earlier browser suites (static hosting, local mode) | `npm run test:e2e` | **368 / 368 passed** |

What is verified:

- **Database**: migrations and seed apply to an empty PostgreSQL 16 database and re-running is a no-op; 21 system schemas with 165 tables and 160 foreign keys are generated from the ERDs; placeholder rows insert into every table; foreign keys, case-insensitive unique emails, scrypt-only passwords, valid roles and the append-only audit log are enforced; AI-written columns carry comments.
- **API**: health, systems and model catalogue; identical messages for unknown emails and wrong passwords; HttpOnly SameSite session cookie; scrypt hashes with unique salts and hashed session tokens; CSRF token and cross-origin checks on writes; demo-state round trip with Unicode; Members limited to their own system, Reviewers read-only, Administrators only for audit and users; 512 KB body limit; model scoring with feature validation (the System 14 fraud claim scores 70% and the System 21 student 54.2%, as in the demos); API and browser scoring agree on 120 random inputs across all 24 models; LLM adapter returns 503 when not configured; logout and expired sessions cannot be replayed; the 6th failed sign-in is rate limited even with the right password; production refuses SQLite, insecure cookies and default demo accounts.
- **Browser + API**: the API serves the frontend under a strict Content-Security-Policy with no blocked scripts; the page detects the server; wrong passwords are refused by the API; the session cookie is invisible to page scripts; a demo change is saved to the database and restored in a fresh browser; reset clears the server copy; a System 01 member keeps other systems local and is refused by the API; a reviewer sees read-only server copies; sign-out ends the session.

Limitation: the Python PostgreSQL driver (psycopg) could not be installed in this build environment (no network), so the API's PostgreSQL connection itself was not run here. The schema, migrations and seed were applied to a real PostgreSQL 16 server, and every SQL statement the API issues was checked on that server with `PREPARE`. Run `python -m app` with a PostgreSQL `DATABASE_URL` once psycopg is installed to confirm.

Fixes made during this phase:

- The first sign-in rate limiter counted successful sign-ins too, which would have locked out a busy classroom; only failures count now.
- Static hosts logged a 404 when the page looked for the API; pages served by the API now carry a marker, and other hosts make no request.
- Demos that read their records once on first render missed state loaded from the server afterwards; the server copy is now loaded before the demo opens.

## Phase 7 – System 21 (complete, 5 Dec 2026)

All 21 systems are now built.

| Suite | Command | Result |
| --- | --- | --- |
| Unit: all definitions and AI modules 01–21 | `npm run test:unit` | **170 / 170 passed** |
| Browser: platform | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |
| Browser: Systems 02–05 | `node tests/systems02-05.e2e.mjs` | **56 / 56 passed** |
| Browser: Systems 06–10 | `node tests/systems06-10.e2e.mjs` | **67 / 67 passed** |
| Browser: Systems 11–15 | `node tests/systems11-15.e2e.mjs` | **78 / 78 passed** |
| Browser: Systems 16–20 | `node tests/systems16-20.e2e.mjs` | **68 / 68 passed** |
| Browser: System 21 | `node tests/system21.e2e.mjs` | **27 / 27 passed** |

New trained model (`python -m app.ai_services.train_phase7`): grade forecaster R² 0.82, MAE 4.8 marks.

System 21 is deliberately distinct from System 04: 04 adapts practice quizzes, tutors across a whole course and predicts dropout; 21 is the department’s course platform (authoring, lesson-scoped tutoring with exam locks, exam quality, grade forecasting and release). Unit tests check that the module names and code do not overlap.

What the System 21 suites verify: the syllabus becomes 4 modules, 8 lessons and 8 Bloom-classified outcomes; draft questions come from lesson text; the tutor quotes and highlights the source paragraph, refuses off-topic questions, gives only hints in assignment mode and is locked during the exam; unanswered exams cannot be submitted; item analysis flags the too-easy Q3, the miskeyed Q6 (negative discrimination, suggested key C) and the unused distractor in Q7; release is blocked until the miskeyed item is resolved; rekeying re-marks every script; near-identical assignments are flagged for a lecturer decision; the Head of Department sees forecast distributions and at-risk students and releases results; the student then sees the re-marked score.

Fix made during this phase: the student’s released mark was the score stored at submission, so it did not reflect the rekeyed question; it is now re-marked from the current keys. Deck file names no longer end in an underscore when the short name ends in brackets.

## Phase 6 – Systems 16–20 (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Unit: all definitions and AI modules 01–20 | `npm run test:unit` | **155 / 155 passed** |
| Browser: platform | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |
| Browser: Systems 02–05 | `node tests/systems02-05.e2e.mjs` | **56 / 56 passed** |
| Browser: Systems 06–10 | `node tests/systems06-10.e2e.mjs` | **67 / 67 passed** |
| Browser: Systems 11–15 | `node tests/systems11-15.e2e.mjs` | **78 / 78 passed** |
| Browser: Systems 16–20 | `node tests/systems16-20.e2e.mjs` | **68 / 68 passed** |

New trained models (`python -m app.ai_services.train_phase6`, generated data): drug demand R² 0.94, member churn AUC 0.76, cement use R² 0.91, milestone delay AUC 0.81, salon slot demand R² 0.84, tomato price R² 0.94, spoilage risk AUC 0.76.

What the Systems 16–20 suites verify:

- **All five**: 19 sections, six diagrams, valid definitions, 13-slide decks, slide 11 ↔ demo, no overflow at 390 px, no runtime errors.
- **16 Pharmacy**: handwriting recognition is labelled Simulated, and uploaded photos require typed text; the parser matches “Amoxycilin” to amoxicillin and decodes tds, bd, 5/7, 2/52 and 1 g = 2 × 500 mg; penicillin allergy and warfarin + ibuprofen are flagged and block dispensing until actions are recorded (allergies can only be removed); stock is issued first-expiry-first-out; generic saving of GH₵ 58 on a malaria course; short-dated paracetamol flagged; purchase order needs confirmation. The interaction table is a labelled teaching subset.
- **17 Fitness**: joint markers are located in real frame pixels; the good squat gives 3 good reps, the shallow squat and forward lean are flagged with cues; progressive overload (+2.5 kg / −5%); Mifflin–St Jeor targets (2,760 kcal, 144 g protein) with weight-loss capped at 500 kcal below maintenance; churn ranking and staff-assigned retention actions; quiet-time suggestions.
- **18 Construction**: PPE detector flags exactly the three non-compliant workers out of 14 (two without hard hats, one without a vest); alerts confirmed by the safety officer; stop-work; cement plan flags under-cover stock and orders; a late delivery feeds the delay model; two hard clashes found and one removed by lowering the duct; 50 mm under a beam is a soft clash for a duct.
- **19 Salon**: hair recoloured on real pixels; phone validation; booking saved without any overlap; owner approves discounts before they appear; rebooking reminders; stylist marks services done.
- **20 Agribusiness**: crates graded A, B and C from real pixels; prices published by the manager; matching uses the lowest acceptable grade first; route options ranked by freight + expected spoilage loss; delivery confirmation pays farmers (simulated).

Fixes made during this phase:

- Two definitions failed validation because an external system (entrance camera, SMS gateway) had flows in one direction only; return flows were added at both DFD levels.
- The salon portrait’s mouth colour was close to the hair colour and would have been recoloured; it was changed.
- The clash checker treated an exact 100 mm clearance as too small because of floating-point rounding; a tolerance was added.
- The produce matcher originally gave grade-B stock to a processing buyer who accepted grade C; it now uses the lowest acceptable grade first so better produce stays available for buyers who need it.

## Phase 5 – Systems 11–15 (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Unit: all definitions and AI modules 01–15 | `npm run test:unit` | **119 / 119 passed** |
| Browser: platform | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |
| Browser: Systems 02–05 | `node tests/systems02-05.e2e.mjs` | **56 / 56 passed** |
| Browser: Systems 06–10 | `node tests/systems06-10.e2e.mjs` | **67 / 67 passed** |
| Browser: Systems 11–15 | `node tests/systems11-15.e2e.mjs` | **78 / 78 passed** |

New trained models (`python -m app.ai_services.train_phase5`, generated data): theft detector AUC 0.77, feeder load R² 0.95, bin fill R² 0.93, claim fraud AUC 0.81, ticket sales R² 0.83, bot detector AUC 0.77. System 12 uses rules and retrieval only.

What the Systems 11–15 suites verify:

- **All five**: 19 sections, six diagrams, valid definitions, 13-slide decks, slide 11 ↔ demo, no overflow at 390 px, no runtime errors.
- **11 Energy**: bill projection with tariff bands and a safe daily usage; budget validation; outage reports; evening peak above 90% of capacity flagged; storm fault located at T3, feeder-level and single-line cases; crew dispatch and restoration; tampered meters ranked first; T2 energy balance high; inspection needs notes.
- **12 Legal**: TXT upload; 10 clauses; 4 high and 3 medium risks with party-aware rules (no false flag for mutual indemnity); plain-language glossary; non-renewal deadline 1 Sep 2027 (term end − 90 days), insurance certificate and quarterly report dates; everyday-wording clause search; sign-off blocked until every high risk is decided; obligations reach the compliance calendar; completion needs evidence.
- **13 Waste**: 7 of 16 bins selected by fill and forecast; route 19.3 km vs 45.6 km fixed; collection confirmation; sorter classifies items from real pixels (every auto-sorted item correct; amber glass sent to the picker); drain hotspot with a repeat site ranked first; recycling guide matches local item names and logs unknown ones.
- **14 Insurance**: quote with every factor (GH₵ 3,950); input validation; scratch claim estimated from pixels, approved and paid instantly; front collision (two replaced panels) routed to the adjuster; decline needs a reason; linked claims share a garage and witness; fraud confirmed only with findings.
- **15 Events**: interest-based recommendations; invalid MoMo rejected; a human purchase (real timing and pointer movement) confirmed with e-tickets; bot burst held and cancelled by the organiser; gate plan uses all stewards and lowers the worst wait; reused tickets rejected at the gate.

Fixes made during this phase:

- Fraud and bot training data had unrealistically low base rates (under 2%), which made accuracy meaningless; regenerated at 6.5% and 5.7%.
- The waste sorter confused drink cans with PET bottles; a metallic-grey feature was added, after which only deliberately ambiguous amber glass goes to the picker.
- The clause search needed a small legal synonym list to handle everyday wording; the documentation now describes it as such, not as “semantic”.
- Seed figures and wireframe mockups were aligned with the numbers the demos actually produce.

## Phase 4 – Systems 06–10 (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Unit: all definitions and AI modules 01–10 | `npm run test:unit` | **82 / 82 passed** |
| Browser: platform | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |
| Browser: Systems 02–05 | `node tests/systems02-05.e2e.mjs` | **56 / 56 passed** |
| Browser: Systems 06–10 | `node tests/systems06-10.e2e.mjs` | **67 / 67 passed** |

What the Systems 06–10 suites verify:

- **All five**: 19 sections and six diagrams render; definitions pass the consistency checks (DFD balance, ERD keys, 13 notes, 12 weeks); decks reach slide 13; slide 11 → live demo → slide 11; no horizontal overflow at 390 px; no runtime errors.
- **06 Restaurant**: empty basket rejected; association-rule suggestions with lift; order to kitchen; invalid MoMo number rejected; kitchen tickets timed so the slowest dish fires first and all finish together; waste quantity validated; purchase orders need confirmation; weekend + payday forecast above a weekday (trained model).
- **07 HR & Recruitment**: incomplete application rejected; sample CV matched (score ≥ 60); name, email and phone removed before ranking; rejection needs a reason; interviews only 08:00–17:00; biased advert blocked until fixed; attrition risk higher for an overworked new hire; action plan saved.
- **08 Real Estate**: plain-English query parsed into filters; listings labelled against the trained rent model; viewing request; photo check required; re-used and dark photos detected from real pixels; valuer rejection needs a reason; affordability bands and the 6-month advance limit.
- **09 Manufacturing**: camera feed inspects bottles from pixels (fill line and cap); capper motor above the failure threshold (trained model); stoppage minutes validated; batch release blocked until rejects are reviewed; line speed ranked as the strongest root cause; exhaustive schedule search gives 0 late orders and 3 changeovers vs FIFO's 3 late and 6; OEE formula; work order raised.
- **10 Hotel**: invalid MoMo rejected; booking confirmed; leak routed to Maintenance as urgent, taxi to Front desk; check-in blocked without a clean room; the room needed by the next arrival is first on the cleaning list; event days priced above base; rates published only after approval and used in guest quotes; rate ceiling enforced.

Fixes made during this phase:

- Rent model rescaled to realistic Accra rents (it had been trained on a scale about four times too low); seed flags and mockups updated to match.
- Scheduler changed from a grouping heuristic (which made two orders late) to an exhaustive search over all 5,040 sequences.
- CV anonymiser now removes the candidate's name line, not only contact details.
- Three platform checks made to wait for lazy-loaded pages and the preview modal instead of fixed delays.

## Phase 3 – Systems 01–05 (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Unit: definitions (all 5), AI modules 01–05 | `npm run test:unit` | **53 / 53 passed** |
| Browser: platform | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |
| Browser: Systems 02–05 | `node tests/systems02-05.e2e.mjs` | **56 / 56 passed** |

Cross-system checks: every definition balances DFD 0/1 and backs every foreign key with a relationship; no speaker note or problem statement is reused across systems; every AI module carries an implementation label and note; System 04’s scope explicitly excludes the full LMS (System 21).

| System | Trained model (held-out test) | Workflows verified in the browser |
| --- | --- | --- |
| 02 Precision Agriculture | Yield regression, R² 0.80, MAE 0.14 t/acre | Sample and uploaded leaf scans (real colour analysis; invalid file rejected); irrigation plan reacts to rain forecast; assistant answers from approved library; agronomist correction; pest alert; what-if yield; over-booking rejected; pre-booking |
| 03 Fleet & Logistics | ETA regression, R² 0.95, MAE 5.5 min | Route optimised (77 → 37 km on sample); dispatch; proof of delivery requires recipient; ETAs update; customer tracking with rain toggle; unknown tracking number; maintenance service scheduling |
| 04 Adaptive E-Learning | Dropout classifier, accuracy 73%, AUC 0.72 | Six-question adaptive quiz with changing difficulty; tutor cites the right slide; short-answer validation; lecturer confirms suggested mark; advisor ranking and intervention |
| 05 Microfinance | Credit classifier, accuracy 72%, AUC 0.72 | Ghana Card validation; CSV statement download/upload/parse; scorecard; genuine statement passes, edited statement fails balance and spike checks and blocks approval; decline needs a reason; approval within safe limit; advisor answers with figures; policy validation; reminders |

Defects found and fixed by these tests: the System 05 demo’s default phone number failed its own validation; the System 05 default request exceeded the computed safe limit; the spike check compared calendar months instead of the last 30 days; the maintenance z-score threshold was too strict for a five-vehicle fleet; map labels were clipped at the right edge.

Exported decks: `presentations/system_01` … `system_05` each hold the PowerPoint (13 slides with speaker notes, diagrams as images) and a PDF rendered from it.

## Phase 2 + System 01 vertical slice (complete, 5 Dec 2026)

| Suite | Command | Result |
| --- | --- | --- |
| Unit: registry, System 01 definition, AI modules | `npm run test:unit` | **18 / 18 passed** |
| Browser: platform (Phase 1 suite, re-run) | `node tests/e2e.mjs` | **31 / 31 passed** |
| Browser: System 01 | `node tests/system01.e2e.mjs` | **41 / 41 passed** |

What the System 01 suites verify:

- **Definition consistency**: DFD Level 1 balances with Level 0 (every context flow reappears with the same entity, direction and label); no entity–store or store–store flows; every process has input and output; every ERD foreign key references an existing entity and is backed by a drawn relationship; 13 distinct speaker notes; 12-week plan. A deliberately broken copy is rejected.
- **AI modules**: red-flag rules force Emergency; child and pregnancy routing; no-show probability rises with lead time, history, distance and missing SMS; model metrics are realistic (test AUC 0.71); Holt-Winters hold-out error under 25% for all six drugs; lab explainer flags low haemoglobin and platelets.
- **Environment**: 19 sections A–S; five diagrams plus the Gantt chart render with labels; sidebar collapses and links scroll; zoom; SVG and PNG export; full-screen viewer opens and closes with Escape.
- **Live demo workflows**: registration validation; symptom check (empty input rejected); triage result with rules; slot selection with no-show risk; booking; doctor queue ordering (Emergency first); clinician confirmation; consultation with e-prescription; doctor approval of lab summary; dispensing decrements stock; forecast chart; purchase order requires approval; patient sees approved result; audit log; reset.
- **Presentation**: 13 slides by keyboard; notes; timer; slide 11 → live demo (presenter mode) → back to slide 11; print layout with 13 pages; PowerPoint download (checked: 13 slides, 6 diagram images, speaker notes on every slide).
- **Sign-in**: demo account opens its role view; header shows user; sign out; wrong password rejected.
- **Responsive**: demo and presentation have no horizontal overflow at 390 px.

Known limitations:

- Sign-in runs in local demo mode until the API is built (Phase 10); the backend will hash passwords and enforce roles server-side.
- Vision, OCR and speech modules in later systems will be labelled Simulated (no trained image models can be built in this workspace).
- `npm run typecheck` and `package-lock.json` need `npm install` on a networked machine (packages could not be installed in the build workspace).

## Phase 1 – Foundation, design system, homepage (complete, 5 Dec 2026)

31 / 31 browser checks: all 13 homepage sections at 1440, 1024, 768 and 390 px; search, filters, empty state, quick preview, theme and motion toggles, mobile menu, skip link, all 63 card buttons.

## Completed and outstanding work

| Phase | Status |
| --- | --- |
| 1. Foundation, design system, homepage | Done |
| 2. Navigation, authentication, directory | Done (sidebar, breadcrumbs, search/filters, demo sign-in) |
| 3. Systems 01–05 | Done |
| 4. Systems 06–10 | Done |
| 5. Systems 11–15 | Done |
| 6. Systems 16–20 | Done |
| 7. System 21 | Done |
| 8. Presentation Centre | Done: all 21 decks ready and exported |
| 9. Live presentation demos | Done for all 21 systems |
| 10. Database, API, AI services, security | Done |
| 11. Testing, optimisation, deployment | Done (audit, crawl, docs, deployment files; see the audit section) |
