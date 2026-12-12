# LocalCopy AI — Website Copywriting System & Live 3D Local Business Showcase

A structured AI-powered website copywriting framework and full-stack **React + TypeScript + Vite + Tailwind CSS + Three.js + Python** application designed to help local businesses generate clear, persuasive, conversion-focused website copy without fabricating prices, offers, or unverified claims.

> **Live App (GitHub Pages):** [k20abhinav-08.github.io/FUTURE_PE_01](https://k20abhinav-08.github.io/FUTURE_PE_01/)
> **Live Website Showcase (Lovable):** [local-copy-story-studio.lovable.app](https://local-copy-story-studio.lovable.app)

---

## 1. Selected Real Local Business (Sample Client)
- **Business Name:** Blue Tokai Coffee Roasters — Indiranagar
- **Category:** Cafe & Restaurant
- **Location:** No. 24, 1st Main, 3rd Cross Road, Defence Colony, Indiranagar, Domlur, Bengaluru, Karnataka 560008
- **Working Hours:** 8:00 AM – 11:00 PM (Monday to Sunday)
- **Contact:** `+91 9810157426`
- **Verified Offerings:**
  1. Specialty Pour-Over & Espresso Bar (single-origin hot/iced pour-overs, Nitro Cold Brew, Flat Whites, hot/cold chocolate)
  2. All-Day Breakfast & Sourdough Kitchen (Cinnamon Pancakes, Mushroom/Smoked Chicken Scrambled Eggs on sourdough, croissants, sandwiches, salads)
  3. Retail Coffee Beans & Home-Brew Gear (freshly roasted whole/custom-ground beans, drip bags, brewing equipment)
- **Missing Info Safeguard:** Exact menu pricing and seasonal discounts are intentionally omitted so the copy system directs customers in-store rather than inventing rupee prices.

---

## 2. Prompt Logic & Framework Architecture
All prompt templates live in [prompts/prompt-templates.json](prompts/prompt-templates.json) and are documented in [docs/PROMPT_ENGINEERING_FRAMEWORK.md](docs/PROMPT_ENGINEERING_FRAMEWORK.md):

1. **Master Prompt (`masterPrompt`):** Combines verified business inputs, category conventions, tone directives, and non-fabrication guardrails into a single orchestrating template.
2. **Module 1 — Homepage Copy (`homepagePrompt`):** Generates Headline, Value Proposition, Subheadline, Short Intro, Why Choose Us bullets, Trust Statement, and Primary/Secondary CTAs.
3. **Module 2 — Services & Products (`servicesPrompt`):** Generates benefit-led service descriptions, inclusions, verified pricing notes, and category-appropriate CTAs (with strict non-claim rules for clinics).
4. **Module 3 — Conversion CTAs (`ctaPrompt`):** Generates Contact, Booking/Order, Location, Trust, and Offer-verified Urgency CTAs.
5. **Module 4 — Tone Adaptation (`toneAdaptationPrompt`):** Rewrites copy across **Friendly & Welcoming**, **Professional & Trustworthy**, and **Confident & Simple** with **40–50% structural & vocabulary differentiation** while preserving 100% of verified facts.
6. **Multi-Angle Regeneration (`variationIndex`):** Cycles through 4 copywriting angles (*Benefit-First*, *Neighbourhood-First*, *USP-First*, *Simplicity-First*) on each Regenerate action.

---

## 3. Visual Previews & Live Website Deployment
- **GitHub Pages Live App:** [https://k20abhinav-08.github.io/FUTURE_PE_01/](https://k20abhinav-08.github.io/FUTURE_PE_01/) (auto-deployed from `app/` via `.github/workflows/deploy-pages.yml`)
- **Coffee Output Redirect (Live):** [https://k20abhinav-08.github.io/FUTURE_PE_01/output/coffee.html](https://k20abhinav-08.github.io/FUTURE_PE_01/output/coffee.html) → redirects to `prompts/coffee-website.html`
- **Clinic Output Redirect (Live):** [https://k20abhinav-08.github.io/FUTURE_PE_01/output/clinic.html](https://k20abhinav-08.github.io/FUTURE_PE_01/output/clinic.html) → redirects to `prompts/clinic-website.html`
- **Sweets Shop Output Redirect (Live):** [https://k20abhinav-08.github.io/FUTURE_PE_01/output/sweets.html](https://k20abhinav-08.github.io/FUTURE_PE_01/output/sweets.html) → redirects to `prompts/sweets-website.html`
- **Lovable Website Showcase:** [https://local-copy-story-studio.lovable.app](https://local-copy-story-studio.lovable.app)
- **Lovable Project Reference:** [Open in Lovable](https://lovable.dev/projects/b54698dc-aafb-54be-964b-52ec57bc268d)

### Lovable Live Website & Studio
![Lovable Live Website Preview](Screenshots/previews/lovable-preview.png)

### Coffee Website Output (Blue Tokai Coffee Roasters — Indiranagar)
![Coffee Website Preview](Screenshots/coffee%20shop/Screenshot%202026-12-12%20134448.png)

### Clinic Website Output (CarePlus Family Clinic & Diagnostics)
![Clinic Website Preview](Screenshots/clinic%20shop/Screenshot%202026-12-12%20134613.png)

### Sweets Shop Website Output (Kesar Heritage Mithai & Bakes)
![Sweets Shop Website Preview](Screenshots/sweets%20shop/Screenshot%202026-12-12%20134919.png)
- **What Was Built:** The complete local-business website generated from our structured prompt + verified copy set in **Lovable**, featuring Homepage copy, Services/Menu blocks, Conversion CTAs, and a Three.js 3D hero visual with continuous **10°/sec auto-rotation** (replacing pointer-follow tilt for smooth passive motion).

---

## 4. Tools & Technologies Used
- **AI Website Builder:** **Lovable** (`lovable.dev`) — used to generate and deploy the live website UI from our structured prompt specification
- **Prompt & Copy Testing:** Compatible with **ChatGPT**, **Claude**, and **Google Gemini** (exportable Master & Module prompts)
- **Local Studio & Reference App:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, GSAP, Lenis smooth scrolling
- **3D Visuals:** Three.js category-themed Hero backdrops:
  - *Sweet Shop & Bakery:* Transparent 3D glass display box/counter with arranged Indian sweets inside
  - *Xerox & Printing Centre:* Floating 3D paper sheets, CMYK color rollers, and stylized printing machine
  - *Cafe & Restaurant:* Floating 3D coffee beans, coffee cup with crema, and sourdough bread loaf
  - *Salon / Clinic / Coaching / Agency:* Subtle category-matched 3D geometric accents
- **Backend & AI Integration:** Python 3.13 (`server.py`) with `/api/generate`, `/api/chat`, `/api/bookings` — supports server-side `GEMINI_API_KEY` or `OPENAI_API_KEY` via `.env` plus an automatic deterministic offline fallback engine.

---

## 5. Repository Structure & Assignment Deliverables
- `prompts/` — Structured Master & Module prompt templates (`prompts/prompt-templates.json`) + standalone generated website code for Coffee (`prompts/coffee-website.html`), Clinic (`prompts/clinic-website.html`), and Sweets Shop (`prompts/sweets-website.html`)
- `output/` — Visual launch index (`output/README.md`) and direct client redirect pages (`output/coffee.html`, `output/clinic.html`, `output/sweets.html`)
- `Screenshots/` — Visual gallery (`Screenshots/README.md`) with Lovable captures for `coffee shop/`, `clinic shop/`, `sweets shop/`, and `previews/`
- `docs/` — Prompt logic & multi-business testing guide (`docs/PROMPT_ENGINEERING_FRAMEWORK.md`) + complete generated copy outputs (`docs/GENERATED_OUTPUTS.md`)
- `data/` — Verified real client + Salon, Sweet Shop, Clinic, Xerox, Coaching, Agency presets (`data/business-presets.json`)
- `app/` — Full React + TypeScript + Tailwind + Three.js studio (`app/src/`) and secure Python API server (`app/server.py`)

---

## 6. Run Locally
```powershell
# 1. Enter the app directory
cd app

# 2. Install frontend packages
npm install

# 3. Build production bundle (into app/dist/)
npm run build

# 4. Optional: copy .env.example to .env and add GEMINI_API_KEY or OPENAI_API_KEY

# 5. Start backend + serve app on http://127.0.0.1:8000
python server.py
```
For hot-reload development, run `python server.py` in one terminal and `npm run dev` in a second terminal inside `app/` (`http://127.0.0.1:5173`).
