# Samagra Dashboard Generator – Production Executive PWA

An enterprise-grade Progressive Web Application (PWA) designed for Government District Collectors, Municipal Commissioners, and Product Architects to automatically transform raw Excel datasets (Gram Panchayat & Urban Ward onboarding data) into stunning, presentation-ready executive dashboards in seconds.

---

## 🌟 Key Features & Executive Capabilities

1. **Automated Dataset Consolidation**:
   - Accepts two standard Excel workbooks (`.xlsx`, `.xls`, or `.csv`): **Gram Panchayat Data** and **Urban Ward Data**.
   - Automatically detects column schemas (`Local Body`, `Status`, `Onboarding Status`) with case-insensitive and fuzzy matching.
   - Merges both datasets cleanly without duplicate corruption or data loss.

2. **Real-time Automated Metrics**:
   - **Completed**: Total units marked as `ASSIGNED`.
   - **Pending**: Total units marked as `To be Onboarded`.
   - **Target**: `Completed + Pending`.
   - **Achievement %**: `(Completed / Target) × 100`.
   - Automatically sorts all local bodies by **Target descending** as per executive reporting protocol.

3. **Pixel-Perfect Visual Hierarchy (Matching Official Narmadapuram Design)**:
   - Deep navy government theme (`#0b1e47`) paired with crisp glassmorphic cards and vibrant gold accents.
   - **4 Animated KPI Cards**: Total Target Units, Completed Units, Pending Units, and Overall Achievement %.
   - **Stacked Bar Chart**: Custom Chart.js data labels rendering exact completed numbers inside green bars (`#1ea744`), pending numbers inside red bars (`#e52b2b`), and floating achievement percentages (`[Pct]%` / `T=[Target]`) directly above each stacked bar.
   - **Overall Breakdown Donut Chart**: Visualizes completed vs pending proportions with an embedded center percentage label.
   - **Performance Summary Grid**: Classifies local bodies into 100% Completed, Near Completion (>95%), Partial Progress (1-95%), and Not Yet Started (0%).
   - **Automated Intelligence Engine (Key Insights)**: Generates bullet points highlighting top performing bodies, zero-progress anomalies, volume concentrations, and recommended focus areas.

4. **Multi-Format Presentation Export**:
   - **FHD 1080p PNG Export**: Renders the exact dashboard at 1920×1080 resolution.
   - **4K UHD 2160p PNG Export**: Ultra-high resolution export for large screen conference room presentations.
   - **Executive PDF Document**: Landscape presentation PDF generated via `jsPDF`.
   - **Print Optimization**: Native browser print formatting (`@media print`) removing toolbars and layout clutter.

5. **Instant Demo & Sample Data Mode**:
   - Features a built-in **Load Sample Data** engine containing exact figures from the Narmadapuram District onboarding report (16 Local Bodies, 588 total target units, 173 completed, 415 pending).
   - Allows users to download valid sample `.xlsx` files (`NARMADAPURAM_Gram_Panchayat.xlsx` and `NARMADAPURAM_Ward.xlsx`) to test the file upload engine immediately.

6. **Full PWA Offline Support**:
   - Equipped with `manifest.json` and `service-worker.js` for zero-network operation after initial caching. Works seamlessly across Android, iOS, Windows, and macOS desktop environments.

---

## 🗂️ Modular File Structure

```text
samagra-dashboard-generator/
│
├── index.html          # Main HTML5 UI entry point & dashboard layout
├── style.css           # Vanilla CSS + Government design system tokens & print rules
├── app.js              # Application controller, DOM events, & drag-and-drop handlers
├── excel.js            # SheetJS parser, column validator, dataset consolidator, sample data generator
├── charts.js           # Chart.js configuration & custom stacked bar top label plugin
├── dashboard.js        # KPI animation, summary table computation, & AI insight generator
├── export.js           # html2canvas 1080p/4K PNG renderer & jsPDF document exporter
├── manifest.json       # Progressive Web App installation manifest
├── service-worker.js   # PWA cache controller for offline support
└── README.md           # Documentation
```

---

## 🚀 Getting Started & Local Setup

Since this application is built using pure vanilla web technologies (HTML5, CSS3, ES6 JavaScript) and client-side libraries loaded via CDNs, **no Node.js build step or compilation is required**.

### Option 1: Direct File Execution
Simply open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local Web Server (Recommended for PWA Service Worker testing)
Run any simple static server inside the directory:

```bash
# Using Python 3
python -m http.server 8000

# OR using Node npx
npx serve .
```
Navigate to `http://localhost:8000` in your browser.

---

## 📋 Input File Format Guidelines

Both input workbooks (`NARMADAPURAM_Gram_Panchayat.xlsx` & `NARMADAPURAM_Ward.xlsx`) should follow this standard columnar structure:

| Local Body | Status |
| :--- | :--- |
| JP SEONI | ASSIGNED |
| JP SEONI | ASSIGNED |
| JP SOHAGPUR | To be Onboarded |
| NP NARMADAPURAM | ASSIGNED |

- **Local Body Column**: Can be named `Local Body`, `LocalBody`, `Gram Panchayat`, `Ward`, `Janpad Panchayat`, or `ULB`.
- **Status Column**: Can be named `Status`, `Onboarding Status`, or `Current Status`.
- **Status Values**:
  - `ASSIGNED` (or containing `COMPLETED` / `ASSIGNED`) → Counted towards **Completed**.
  - `To be Onboarded` (or containing `PENDING` / blank) → Counted towards **Pending**.
