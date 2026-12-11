# Prompt Engineering Framework & Deliverables Documentation

## 1. Selected Real Local Business (Sample Client)

- **Business Name:** Blue Tokai Coffee Roasters — Indiranagar
- **Business Category:** Cafe & Restaurant
- **Business Location:** No. 24, 1st Main, 3rd Cross Road, Defence Colony, Indiranagar, Domlur, Bengaluru, Karnataka 560008
- **Working Hours:** 8:00 AM – 11:00 PM (Monday to Sunday)
- **Contact Information:** `+91 9810157426`
- **Services & Offerings Supplied:**
  1. **Specialty Pour-Over & Espresso Bar** — Single-origin hot and iced pour-overs, Nitro Cold Brew, Flat Whites, and specialty hot/cold chocolate drinks (freshly roasted Indian single-origin beans, custom brew methods, hot or iced options).
  2. **All-Day Breakfast & Sourdough Kitchen** — Cinnamon Pancakes, Mushroom or Smoked Chicken Scrambled Eggs on sourdough, croissants, sourdough sandwiches, and fresh salads (freshly prepared kitchen dishes, vegetarian and egg/chicken options).
  3. **Retail Coffee Beans & Home-Brew Gear** — Packs of freshly roasted whole beans or custom-ground coffee, easy-pour drip bags, and home-brewing equipment (custom grind selection for French Press, AeroPress, Moka Pot, or Pour-Over, plus brewing guidance).
- **Target Customers:** Indiranagar and Domlur coffee enthusiasts, remote workers, neighbourhood residents, and home brewers looking for traceable Indian specialty coffee and fresh all-day food.
- **Unique Selling Proposition (USP):** Traceable Indian single-origin coffees roasted fresh alongside an all-day sourdough kitchen and take-home retail beans ground to your brewer.
- **Preferred Brand Tone:** Friendly & Welcoming
- **Verified Pricing & Offer Boundary:** Exact menu pricing and seasonal offers are intentionally left as *"Ask in-store or check the cafe menu board"* so the AI never fabricates rupee amounts or discounts.

---

## 2. Dynamic Prompt Variable Schema

All templates in `prompts/prompt-templates.json` accept standardized variables:

| Variable | Purpose |
| --- | --- |
| `{{business_name}}` | Official store or practice name |
| `{{business_category}}` | One of 8 local business categories |
| `{{business_location}}` | Street address / neighbourhood / city |
| `{{business_description}}` | Concise summary of operations |
| `{{services_offered}}` | Structured list (`Name \| Description \| Inclusions`) |
| `{{target_audience}}` | Core local customer segments |
| `{{usp}}` | Real differentiator |
| `{{customer_benefits}}` | Practical customer outcome |
| `{{brand_tone}}` | `Friendly & Welcoming`, `Professional & Trustworthy`, or `Confident & Simple` |
| `{{contact_info}}` | Verified phone, email, or desk contact |
| `{{working_hours}}` | Verified opening schedule |
| `{{pricing_info}}` | Verified rates (or `"Not provided"`) |
| `{{special_offers}}` | Verified active offer/deadline (or `"Not provided"`) |
| `{{business_experience}}` | Verified background/credentials |
| `{{brand_personality}}` | Supporting voice traits |

---

## 3. Reusable Prompt Templates

### A. Master Copywriting Prompt
```text
ROLE: You are a senior conversion copywriter specializing in local businesses.

TASK: Generate structured, publish-ready website copy for the local business below, tailored to its category ({{business_category}}) and written strictly in the '{{brand_tone}}' tone.

VERIFIED BUSINESS PROFILE:
- Business Name: {{business_name}}
- Category: {{business_category}}
- Location: {{business_location}}
- Business Description: {{business_description}}
- Products / Services Offered: {{services_offered}}
- Target Audience: {{target_audience}}
- Unique Selling Proposition (USP): {{usp}}
- Key Customer Benefits: {{customer_benefits}}
- Preferred Brand Tone: {{brand_tone}}
- Contact Information: {{contact_info}}
- Working Hours: {{working_hours}}
- Pricing Information: {{pricing_info}}
- Verified Special Offers: {{special_offers}}
- Experience / Background: {{business_experience}}
- Brand Personality: {{brand_personality}}

NON-NEGOTIABLE RESPONSIBLE AI RULES:
1. Use ONLY the verified facts supplied above. Never invent prices, discounts, credentials, awards, guarantees, or medical/legal claims.
2. If Pricing Information, Special Offers, or Working Hours say 'Not provided', do NOT invent them—either omit promotional claims or invite the customer to contact {{business_name}} directly.
3. Avoid vague AI buzzwords ('unleash', 'elevate', 'revolutionary', 'seamless synergy'). Use concrete, neighbourhood-relevant language.
4. Focus on what the customer gets, why it matters to {{target_audience}}, and the clearest next step.
```

### B. Module 1 — Homepage Copy Prompt
Generates: Main Headline (6–12 words), Value Proposition Statement, Subheadline for `{{target_audience}}`, Short Business Introduction, 3–4 Reasons Customers Choose Us, Trust-Building Block, and Primary/Secondary CTAs.

### C. Module 2 — Services & Products Prompt
Generates for each item in `{{services_offered}}`: Customer-friendly Name, Detailed Description, What Is Included bullets, Customer Benefit, Verified Pricing Note (never invented), and a category-matched Service CTA, plus category guardrails (e.g., no diagnostic/cure claims for clinics).

### D. Module 3 — CTA Prompt
Generates: Primary Action Banner (Book Appointment / Order Now / Visit Store / Request Consultation / Enquire), Contact & Enquiry Prompt, Booking/Order step reassurance, Location-Based CTA (`{{business_location}}` + `{{working_hours}}`), Trust-Building Microcopy, and Urgency CTA **only** when `{{special_offers}}` contains a verified offer.

### E. Module 4 — Tone Adaptation Prompt
Rewrites `{{existing_copy}}` between:
- **Friendly & Welcoming** (Salons, Cafes, Sweet Shops)
- **Professional & Trustworthy** (Clinics, Agencies)
- **Confident & Simple** (Xerox Centres, Coaching Institutes, Freelancers)
while enforcing 100% fact preservation.

---

## 4. Multi-Business Reusability & Testing Summary

All four test scenarios + the primary sample client are pre-loaded in `data/business-presets.json` and executable inside `app/index.html` (both the Copywriter Studio and the Live Sample Website view):

1. **Sample Client — Blue Tokai Coffee Roasters (Cafe & Restaurant, Friendly & Welcoming):**
   - Produces warm, neighbourhood-grounded cafe copy highlighting single-origin pour-overs, all-day sourdough breakfast, custom-ground retail beans, and Defence Colony location/hours without fabricating menu prices.
2. **Test 1 — Aura Glow Beauty Salon & Studio (Beauty Salon & Spa, Friendly & Welcoming):**
   - Produces inviting hair, facial, and bridal service blocks, displays supplied starting prices verbatim, and uses the verified weekday offer in the urgency CTA.
3. **Test 2 — Kesar Heritage Mithai & Bakes (Sweet Shop & Bakery, Friendly & Welcoming):**
   - Highlights morning-batch pure-ghee mithai, festive/corporate gift hampers, and 100% eggless celebration cakes with order-focused CTAs.
4. **Test 3 — CarePlus Family Clinic & Diagnostics (Clinic & Diagnostic Centre, Professional & Trustworthy):**
   - Uses calm, clinical language for general physician consultations and blood/urine collection, strictly avoiding unsupported cure/diagnostic claims.
5. **Test 4 — SwiftPrint Xerox & Document Hub (Xerox & Printing Centre, Confident & Simple):**
   - Delivers crisp, action-oriented copy emphasizing WhatsApp/email file submission, binding turnaround, and transparent per-page rates.

---

## 5. Using Generated Outputs with AI Website Builders & LLMs

- **ChatGPT / Claude / Google Gemini:** Open the **Prompt Inspector** tab in the web app (`app/index.html`), select *Master Prompt* or any individual module, click **Copy Prompt**, and paste directly into your LLM chat.
- **Lovable / Framer AI:**
  1. Generate and refine your copy inside `app/index.html` (or use the structured prompts in `prompts/prompt-templates.json`).
  2. Click **Copy All (Markdown)** in the **Export & Drafts** tab (or **Export Publishable .html Website**).
  3. Paste the structured prompt and verified copy sections directly into Lovable or Framer AI so the builder designs the live site around real, verified copy instead of placeholder text.
