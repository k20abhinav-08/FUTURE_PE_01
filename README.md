# LocalCopy AI — Website Copywriting System & Live 3D Local Business Showcase

A structured AI-powered website copywriting framework and full-stack **React + TypeScript + Vite + Tailwind CSS + Three.js + Python** application designed to help local businesses generate clear, persuasive, conversion-focused website copy without fabricating prices, offers, or unverified claims.

> **Live Website (Built with Lovable):** [local-copy-story-studio.lovable.app](https://local-copy-story-studio.lovable.app)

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

## 3. Live Website Showcase (Built with Lovable)
- **Live Website URL:** [https://local-copy-story-studio.lovable.app](https://local-copy-story-studio.lovable.app)
- **Lovable Project Reference:** [Open in Lovable](https://lovable.dev/projects/b54698dc-aafb-54be-964b-52ec57bc268d)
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

## 5. Repository Contents & Assignment Deliverables
- `prompts/prompt-templates.json` — Structured Master & Module prompts
- `data/business-presets.json` — Verified real client + Salon, Sweet Shop, Clinic, Xerox, Coaching, Agency presets
- `docs/PROMPT_ENGINEERING_FRAMEWORK.md` — Prompt logic, variable schema, and multi-business testing guide
- `docs/GENERATED_OUTPUTS.md` — Complete generated copy sets (Homepage, Services, CTAs) across sample businesses and tones
- `src/` — React + TypeScript + Tailwind + Three.js application
- `server.py` — Secure Python API server & production static host

---

## 6. Run Locally
```powershell
# 1. Install frontend packages
npm install

# 2. Build production bundle (into dist/)
npm run build

# 3. Optional: copy .env.example to .env and add GEMINI_API_KEY or OPENAI_API_KEY

# 4. Start backend + serve app on http://127.0.0.1:8000
python server.py
```
For hot-reload development, run `python server.py` in one terminal and `npm run dev` in a second terminal (`http://127.0.0.1:5173`).
