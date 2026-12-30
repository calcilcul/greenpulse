# Design System & UI/UX Specification — Greenpulse v2

> **Design Identity**: Botanical Emerald Green — Dark Forest Auth Pages (with organic notched showcase panel) + Floating Light App Shell inspired by the author's Figma & Donezo reference  
> **Accessibility Baseline**: WCAG 2.1 AA (4.5:1 normal text contrast, 3:1 large text/UI components, visible focus rings)  
> **Status**: Phase 4 — Figma + Donezo Direction Finalized

> **Note**: External Better Design MCP lookups reached the free-tier query limit (25/25) during Phase 0 drafting, so these tokens apply standard WCAG AA contrast, 4px/8px spacing rhythm, and comprehensive data-state guidelines directly.

---

## 1. Visual Identity & Color Tokens

Greenpulse preserves the recognizable botanical emerald identity of the semester 3 prototype while elevating contrast, calm visual hierarchy, and surface clarity.

### 1.1 Brand & Accent Colors
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-brand-950` | `#052E1A` | Auth page deep forest background |
| `--color-brand-900` | `#0B3D24` | Auth card surfaces & sidebar active accents |
| `--color-brand-800` | `#0F5132` | Primary action buttons, brand mark, active highlights |
| `--color-brand-700` | `#157347` | Hover state for primary buttons & links |
| `--color-brand-600` | `#198754` | Secondary accents, healthy trend lines |
| `--color-brand-100` | `#D1E7DD` | Soft active nav pill, healthy badge background |
| `--color-brand-50` | `#EDF7F2` | Subtle botanical tint for highlighted info panels |

### 1.2 Neutral Surfaces (Light App Shell)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-canvas` | `#F6F8F7` | Main application background (soft neutral green-tinted off-white) |
| `--color-surface` | `#FFFFFF` | Cards, panels, top bar, modals, dropdowns |
| `--color-surface-muted` | `#EEF2F0` | Table headers, secondary badges, input resting tint |
| `--color-border` | `#D8E0DC` | Subtle 1px structural borders |
| `--color-text-primary` | `#111815` | Headings, key metrics (contrast > 15:1 on white) |
| `--color-text-secondary` | `#4A5852` | Body copy, descriptions, table cells (contrast > 7:1 on white) |
| `--color-text-muted` | `#64746D` | Hints, timestamps, axis labels (contrast ≥ 4.6:1 on white) |

### 1.3 Neutral Surfaces (Dark Auth Screens)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-auth-bg` | `#071610` | Full-viewport dark botanical backdrop |
| `--color-auth-surface` | `#0E241A` | Form / feature showcase panel |
| `--color-auth-border` | `#1F3F30` | Input & card borders |
| `--color-auth-text` | `#F0F6F3` | Primary auth text |
| `--color-auth-muted` | `#9CB5A8` | Secondary auth labels & helper text |

### 1.4 Semantic Status Colors
| Status | Foreground | Background | Border | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Healthy** | `#0F5132` | `#D1E7DD` | `#A3CFBB` | ML predicts `need_water = false` |
| **Needs Watering** | `#8A4B08` | `#FFF3CD` | `#FFE69C` | ML predicts `need_water = true` |
| **Emergency Guardrail** | `#842029` | `#F8D7DA` | `#F1AEB5` | Moisture below plant's `min_soil_moisture` |
| **Info / IoT Source** | `#0C5460` | `#D1ECF1` | `#BEE5EB` | Wokwi ESP32 badge, VPD info, simulator notice |

> **Rule**: Never convey status by color alone — always pair color with an explicit icon and readable label (e.g., check icon + `"Healthy"`, droplet/alert icon + `"Needs Watering"`).

---

## 2. Typography

- **Font Family**: `Inter` (UI & prose, fallback `system-ui, sans-serif`) and `JetBrains Mono` (device keys, raw ADC values, API snippets).
- **Scale & Hierarchy**:
  - Page Title (`H1`): `24px / 32px`, `font-semibold` (`600`), tracking `-0.02em`
  - Section Title (`H2`): `18px / 26px`, `font-semibold` (`600`)
  - Card Title (`H3`): `15px / 22px`, `font-semibold` (`600`)
  - Body / Form Label: `14px / 20px`, `font-normal` (`400`) or `font-medium` (`500`)
  - Helper / Microcopy: `12px / 16px`, `font-normal` (`400`)
  - Hero KPI Metric (Moisture %, VPD, Prob %): `28px–32px / 36px`, `font-bold` (`700`), **`tabular-nums`** for aligned updates.

---

## 3. Spacing, Layout & Rhythm

All spacing follows a **4px base unit** (Tailwind's default scale):
- **Inline tight gap** (icon ↔ label, badge padding): `4px–8px` (`gap-1` / `gap-2`)
- **Form label ↔ input**: `6px` (`space-y-1.5`); **between form fields**: `16px` (`space-y-4`)
- **Card internal padding**: `20px–24px` (`p-5` / `p-6`)
- **Grid gutter between cards**: `16px–20px` (`gap-4` / `gap-5`)
- **Section-to-section vertical rhythm**: `24px–32px` (`space-y-6` / `space-y-8`)
- **Border Radius**: Buttons/inputs `10px` (`rounded-lg`–`xl`), cards `16px` (`rounded-2xl`), status pills `9999px` (`rounded-full`).
- **Elevation**: Prefer crisp `1px solid --color-border` with very subtle shadow (`0 1px 2px rgba(15, 23, 20, 0.04)`) over heavy drop shadows.

### Responsive Breakpoints
- **Mobile (`< 768px`)**: Single-column stacked layout, collapsible slide-over sidebar drawer, bottom padding for comfortable scrolling, horizontally scrollable tables or card fallback.
- **Tablet (`768px–1023px`)**: 2-column metric grids, slide-over sidebar drawer.
- **Desktop (`≥ 1024px`)**: Fixed `248px` left sidebar + fluid main workspace (`max-w-[1280px] mx-auto px-6 py-6`).

---

## 4. App Shell Navigation (Figma Floating Card + Donezo Polish)

- **Canvas & 3D Floating Tiles**: Soft green-tinted `#EDF2EF` outer canvas with **borderless floating `rounded-3xl` white tiles** using multi-layered ambient + contact shadows (`gp-tile`, `gp-tile-interactive`, `gp-tile-soft`, `gp-tile-mini`) instead of hard structural borders. Centered `max-w-[1380px]` shell with generous viewport padding (`sm:px-8 lg:px-10`).
- **Emerald Gradient System**: Multi-stop botanical emerald gradients (`gp-gradient-emerald`, `gp-gradient-card`, `gp-btn-gradient`) applied across primary buttons, active Sidebar indicator strip, Sidebar AI footer card, Login/SignUp showcase panel, sensor icon badges, avatar, and AI Watering Status pill.
- **Brand Mark**: Droplet + ECG heartbeat SVG (`greenpulse` wordmark).
- **Active Nav Indicator**: Signature **vertical emerald bar** (`w-1.5 rounded-r-full bg-[#19633B]`) docked to the left edge of the floating Sidebar card.
- **Table Header Style**: Deep forest emerald (`#13462A`) pill-rounded table headers across Monitoring Detail & History tables.
- **Monitoring Sub-Pages**: Clicking any sensor KPI card (`Soil Moisture`, `Temperature`, `Air Humidity`, `VPD`) opens its dedicated green area chart + delta table (`/monitoring/:metric`).
- **Control Page**: Styled with Figma's pill toggle & floating card layout, powered 100% by `POST /api/v1/predict` (AI Simulation Mode — no dummy controls).
- **Settings Tabs**: Vertical pill tabs (`Calibration & AI`, `IoT Wokwi Key`, `Model Info`).
- **Help Page**: Quick-start guide + ESP32 Wokwi integration steps.

### Left Sidebar (`248px` fixed floating card on desktop)
- **Brand Header**: Greenpulse droplet-ECG mark + `greenpulse` wordmark.
- **Primary Group (`MENU`)**:
  1. `Dashboard` (`/dashboard`)
  2. `Monitoring` (`/monitoring`)
  3. `Control` (`/control`) — AI Simulation Mode
  4. `History` (`/history`)
  5. `Settings` (`/settings`)
- **Secondary Group (`GENERAL`)**:
  6. `Profile` (`/profile`)
  7. `Help` (`/help`)
  8. `Logout`

### Top Bar (`72px` floating card)
- Mobile hamburger menu toggle (hidden on desktop).
- Rounded-full Search bar (`Search plants...`) filtering plants and linking directly to `/plants`.
- Right cluster: Circular History icon button (`/history`), circular Notification bell button with live unread badge (`/notifications`), and User avatar/name menu (`/profile`).

---

## 5. Screen-by-Screen Specifications & Data States

Every data-driven screen explicitly handles **4 states**: `Loading`, `Empty`, `Error`, and `Populated`.

### 5.1 Login (`/login`) & Sign Up (`/signup`)
- **Layout**: Split-screen dark forest theme (desktop: 50% form / 50% botanical value card with clean feature highlights; mobile: stacked form first).
- **Primary Elements**: Email, password (show/hide toggle), submit CTA, **"Try Demo Account"** prominent secondary button on Login, switch link between Login/Sign Up.
- **States**: Inline field validation; button spinner during request; dismissible error banner for invalid credentials or network failure.

### 5.2 Dashboard (`/dashboard`)
- **Layout**: Header with `Pick Plant` & `+ Add Plant` CTAs. 3-column bento grid on desktop:
  - Left/Center (8 cols): Active Plant hero card (photo, scientific name, planted date, growth status, description) + 4 sensor KPI tiles (`Soil Moisture`, `Temperature`, `Air Humidity`, `VPD`).
  - Right (4 cols): Reminders panel + **AI Watering Recommendation** card (status badge, confidence %, decision source pill `ML Model` / `Emergency Guardrail`, top contributing factor explanation, CTA to `Log Reading`).
- **States**:
  - *Loading*: Skeleton cards matching exact bento proportions.
  - *Empty (no plants)*: Welcoming botanical illustration/icon + `"Add your first plant to start monitoring"` + `+ Add Plant` CTA.
  - *Empty (plant has no readings)*: Plant card visible + `"No readings yet"` card with `Open Monitoring` CTA.
  - *Error*: Inline retry card without breaking the app shell.

### 5.3 Pick Plant (`/plants`) & Add/Edit Plant (`/plants/new`, `/plants/:id/edit`)
- **Pick Plant Layout**: Responsive card grid (1 / 2 / 3 cols). Each card shows plant photo (or clean placeholder), name, scientific name, active badge, min moisture guardrail, and action row: `Pick Plant` (or `Active`), `Edit`, `Device Key` (IoT modal), `Delete` (confirmation modal).
- **Add/Edit Plant Form**: Photo preview + URL/upload input, Plant Name, Scientific Name, Planted Date, Growth Status, Min Soil Moisture (%) slider/number with helper hint, Description, Notes.
- **States**: Empty collection state with `+ Add Plant` CTA; delete confirmation modal warning that readings & notifications for that plant will be removed.

### 5.4 Monitoring (`/monitoring`)
- **Layout**:
  - Top row: 4 KPI cards (`Soil Moisture %`, `Temperature °C`, `Air Humidity %`, `Growth / AI Status` with `"Mark as Watered"` checkbox when `Needs Watering`).
  - Middle row: Soil Moisture Radial/Donut Gauge (showing guardrail marker) + Plant Notes & Last Updated timestamp.
  - Bottom row: Manual Sensor Input Form + **Quick Sample Simulator** chips (`Dry Stress`, `Optimal`, `Hot & Humid`) + primary `Run AI & Save Reading` CTA.
- **States**: If no active plant is selected, show banner prompting user to visit `Pick Plant`. Submit button disables with spinner while predicting; toast confirms save or watering log.

### 5.5 Control / Simulation Mode (`/control`)
- **Layout**: 2-column split (Inputs on left with sliders + numeric fields; Live Hybrid AI Breakdown on right).
- **Output Breakdown**: Large decision banner (`Healthy` / `Needs Watering`), ML Probability gauge vs Decision Sensitivity marker line, mapped raw sensor value, VPD stress badge, guardrail status (`Passed` / `Triggered`), and horizontal bar breakdown of feature contributions.
- **Secondary Action**: `Save to History` button persists the simulated reading with `source="simulator"` to the active plant.
- **Banner Notice**: Clear info pill noting `"Simulation Mode — predictions are not saved until you click Save to History."`

### 5.6 History (`/history`)
- **Layout**: Header with active plant badge, `Export CSV` button, and sensor filter pills (`All`, `Soil Moisture`, `Temperature`, `Air Humidity`).
- **Components**:
  - Interactive **Trend Chart** (Recharts/equivalent responsive container) with dashed guardrail threshold line for moisture.
  - Clean paginated/scrollable table with Timestamp, Source badge (`Manual` / `Simulator` / `Wokwi IoT`), Sensor values, VPD, Confidence %, Status badge, Decision Source, and Watered indicator.
  - Bottom **Summary Panel** explicitly displaying Active Plant Name, Total Readings, Watering Recommendations, Watered Count, Average Moisture, and Latest Decision.
- **States**: Distinct skeleton rows while loading; `"No readings match this plant yet"` empty state linking to Monitoring; inline error with Retry.

### 5.7 Settings (`/settings`)
- **Layout**: 2-column split (Configuration Form left / Live Decision Preview right).
- **Controls**:
  - *Decision Sensitivity*: Radio card selector (`Conservative 35%`, `Balanced 50%`, `Aggressive 65%`) with plain-English explanations.
  - *Sensor Calibration*: `Dry Soil Value (0%)` and `Wet Soil Value (100%)` numeric inputs with live preview showing how 20%, 50%, and 80% map to raw values.
  - *Default Moisture Threshold*: Default guardrail for newly created plants.
- **Validation**: Prevent `dry_soil_value === wet_soil_value`; show save confirmation toast and reset-to-defaults button.

### 5.8 Notifications (`/notifications`) & Profile (`/profile`)
- **Notifications**: Filter (`All` / `Unread`), `Mark all as read` action, chronological feed with typed icons (watering alert, emergency guardrail, watered confirmed, IoT ingested) and link to relevant plant/history.
- **Profile**: Clean single-column card with avatar, editable bio, country, city, phone, and account badge (`Demo Account` indicator if `is_demo`).
