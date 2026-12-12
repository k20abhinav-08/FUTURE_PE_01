#!/usr/bin/env python3
"""
LocalCopy AI — Backend Server & Structured Prompt Engine
Serves the React+Vite build (dist/) or static files, handles secure server-side
Gemini/OpenAI calls, runs a 40-50% tone-contrasted & multi-angle deterministic
copy engine fallback, and manages Responsible AI customer chat and bookings.
"""

from __future__ import annotations

import datetime
import json
import os
import re
import ssl
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent
DIST_DIR = BASE_DIR / "dist"
PROMPTS_FILE = ROOT_DIR / "prompts" / "prompt-templates.json"
BOOKINGS_FILE = ROOT_DIR / "data" / "bookings.json"


def load_env_file() -> None:
    """Load key=value pairs from .env without overwriting OS environment variables."""
    for env_path in (BASE_DIR / ".env", ROOT_DIR / ".env"):
        if not env_path.exists():
            continue
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return default


def save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def get_ai_provider() -> tuple[str, str]:
    if os.environ.get("GEMINI_API_KEY"):
        return "gemini", os.environ["GEMINI_API_KEY"]
    if os.environ.get("OPENAI_API_KEY"):
        return "openai", os.environ["OPENAI_API_KEY"]
    return "local-structured-engine", ""


def safe_text(val: Any, fallback: str = "Not provided") -> str:
    if isinstance(val, list):
        cleaned = [str(item).strip() for item in val if str(item).strip()]
        return "\n".join(f"- {item}" for item in cleaned) if cleaned else fallback
    text = str(val or "").strip()
    return text if text else fallback


def parse_services(raw_services: Any) -> list[dict[str, str]]:
    if isinstance(raw_services, list):
        lines = [str(item).strip() for item in raw_services if str(item).strip()]
    else:
        lines = [line.strip() for line in str(raw_services or "").splitlines() if line.strip()]

    parsed: list[dict[str, str]] = []
    for line in lines:
        clean_line = re.sub(r"^[-*•\d.)\s]+", "", line).strip()
        if not clean_line:
            continue
        parts = [p.strip() for p in clean_line.split("|")]
        parsed.append(
            {
                "name": parts[0],
                "description": parts[1] if len(parts) > 1 and parts[1] else "",
                "inclusions": parts[2] if len(parts) > 2 and parts[2] else "",
            }
        )
    return parsed


def normalize_tone(tone: str) -> str:
    t = (tone or "friendly").strip().lower()
    if "prof" in t or "trust" in t:
        return "professional"
    if "conf" in t or "simple" in t:
        return "confident"
    return "friendly"


def tone_label(tone_key: str) -> str:
    return {
        "friendly": "Friendly & Welcoming",
        "professional": "Professional & Trustworthy",
        "confident": "Confident & Simple",
    }.get(normalize_tone(tone_key), "Friendly & Welcoming")


def short_location(location: str) -> str:
    parts = [p.strip() for p in (location or "").split(",") if p.strip()]
    if len(parts) >= 3 and re.search(r"\d{5,6}", parts[-1]):
        parts = parts[:-1]
    if len(parts) >= 2:
        return ", ".join(parts[-2:])
    return location.strip() or "your neighbourhood"


def lowercase_first(text: str) -> str:
    s = (text or "").strip()
    if not s:
        return s
    if len(s) > 1 and s[:2].isupper():
        return s
    return s[0].lower() + s[1:]


def compact_sentence(text: str, max_words: int = 16) -> str:
    """Shorten verbose clauses into punchy statements for Confident & Simple tone."""
    cleaned = re.sub(r"\s+", " ", (text or "").strip())
    first_clause = re.split(r"[.;]", cleaned)[0].strip()
    words = first_clause.split()
    if len(words) <= max_words:
        return first_clause.rstrip(".") + "."
    return " ".join(words[:max_words]).rstrip(",;:") + "."


def category_action_verb(category: str, tone_key: str) -> dict[str, str]:
    c = (category or "").lower()
    if "salon" in c or "spa" in c:
        by_tone = {
            "friendly": ("Save Your Salon Chair", "Browse Treatments", "Book This Look"),
            "professional": ("Schedule a Salon Appointment", "Review Treatment Menu", "Request Appointment"),
            "confident": ("Book Your Slot", "See Services", "Book Now"),
        }
    elif "sweet" in c or "bakery" in c:
        by_tone = {
            "friendly": ("Order Fresh Sweets Today", "Peek Inside the Counter", "Order Fresh Box"),
            "professional": ("Place a Fresh Counter Order", "Review Mithai & Bakery List", "Submit Order Enquiry"),
            "confident": ("Order Fresh Today", "View Menu", "Order Now"),
        }
    elif "clinic" in c or "diagnostic" in c or "medical" in c:
        by_tone = {
            "friendly": ("Book a Calm Visit", "See Clinic Services", "Request Your Slot"),
            "professional": ("Schedule a Medical Consultation", "Review Clinical Services", "Request Consultation"),
            "confident": ("Book Clinic Visit", "View Tests & Care", "Book Slot"),
        }
    elif "xerox" in c or "print" in c:
        by_tone = {
            "friendly": ("Send Your Files Ahead", "See Print & Binding Options", "Send Print Request"),
            "professional": ("Submit a Document Print Order", "Review Print Specifications", "Request Print Job"),
            "confident": ("Print Without Waiting", "View Print Rates", "Print Now"),
        }
    elif "cafe" in c or "restaurant" in c:
        by_tone = {
            "friendly": ("Pull Up a Chair Today", "Explore Our Coffee & Kitchen", "Try This at the Cafe"),
            "professional": ("Reserve a Table or Pre-Order", "View Verified Cafe Menu", "Request Table or Order"),
            "confident": ("Visit or Order Now", "See Menu", "Order Today"),
        }
    elif "coach" in c or "educat" in c:
        by_tone = {
            "friendly": ("Chat With Our Mentors", "See Class Batches", "Ask About This Batch"),
            "professional": ("Schedule an Academic Counselling Session", "Review Batch Curriculum", "Request Counselling"),
            "confident": ("Join Your Batch", "View Batches", "Enquire Now"),
        }
    elif "agency" in c or "marketing" in c:
        by_tone = {
            "friendly": ("Let's Talk About Your Growth", "See How We Help", "Chat About This Service"),
            "professional": ("Request a Strategy Consultation", "Examine Service Scope", "Request Formal Proposal"),
            "confident": ("Book Discovery Call", "See Services", "Get Started"),
        }
    else:
        by_tone = {
            "friendly": ("Say Hello Today", "See What We Offer", "Ask About This"),
            "professional": ("Schedule a Consultation", "Review Service Scope", "Submit Enquiry"),
            "confident": ("Get Started", "View Services", "Enquire Now"),
        }
    p, s, svc = by_tone.get(tone_key, by_tone["friendly"])
    return {"primary": p, "secondary": s, "serviceCta": svc}


def detect_missing_fields(biz: dict[str, Any]) -> list[str]:
    checks = [
        ("pricingInfo", "Pricing information is not specified; copy directs visitors to contact you for rates."),
        ("specialOffers", "No active special offer provided; urgency CTAs remain calm and availability-focused."),
        ("workingHours", "Working hours are missing; visitors will be asked to confirm timings before visiting."),
        ("businessExperience", "Experience/background is empty; trust section relies strictly on your USP and location."),
        ("contactInfo", "Direct contact info is missing; add a phone number or email before publishing."),
    ]
    return [note for key, note in checks if not str(biz.get(key, "")).strip()]


def build_prompt(
    template_key: str,
    biz: dict[str, Any],
    target_tone: str = "",
    existing_copy: str = "",
    variation_index: int = 0,
) -> str:
    templates_data = load_json(PROMPTS_FILE, {}).get("templates", {})
    tpl = templates_data.get(template_key, {}).get("template", "")
    if not tpl:
        return ""

    effective_tone = tone_label(target_tone or biz.get("brandTone", "friendly"))
    source_tone = tone_label(biz.get("brandTone", "friendly"))

    mapping = {
        "business_name": safe_text(biz.get("businessName"), "Your Local Business"),
        "business_category": safe_text(biz.get("businessCategory"), "Local Business"),
        "business_location": safe_text(biz.get("businessLocation"), "Not provided"),
        "business_description": safe_text(biz.get("businessDescription"), "Not provided"),
        "services_offered": safe_text(biz.get("servicesOffered"), "Not provided"),
        "target_audience": safe_text(biz.get("targetAudience"), "Local customers"),
        "usp": safe_text(biz.get("usp"), "Not provided"),
        "customer_benefits": safe_text(biz.get("customerBenefits"), "Clear, reliable local service"),
        "brand_tone": effective_tone,
        "source_tone": source_tone,
        "target_tone": effective_tone,
        "contact_info": safe_text(biz.get("contactInfo"), "Not provided"),
        "working_hours": safe_text(biz.get("workingHours"), "Not provided"),
        "pricing_info": safe_text(biz.get("pricingInfo"), "Not provided"),
        "special_offers": safe_text(biz.get("specialOffers"), "Not provided"),
        "business_experience": safe_text(biz.get("businessExperience"), "Not provided"),
        "brand_personality": safe_text(biz.get("brandPersonality"), "Helpful and customer-focused"),
        "existing_copy": existing_copy or "No prior copy supplied.",
    }
    for k, v in mapping.items():
        tpl = tpl.replace("{{" + k + "}}", v)

    angles = [
        "Customer-Outcome & Benefit-First",
        "Neighbourhood & Local Accessibility-First",
        "USP & Craft/Process-First",
        "Direct Problem-Solution & Simplicity-First",
    ]
    chosen_angle = angles[variation_index % len(angles)]
    tpl += (
        f"\n\nVARIATION ANGLE #{(variation_index % len(angles)) + 1}: Emphasize '{chosen_angle}'.\n"
        f"TONE CONTRAST REQUIREMENT: Ensure at least 40-50% structural and vocabulary distinction for '{effective_tone}' "
        f"(Friendly = warm conversational hospitality with contractions; Professional = formal, consultative, zero contractions; "
        f"Confident & Simple = short, punchy 6-12 word sentences with zero fluff)."
    )
    return tpl


def generate_local_homepage(biz: dict[str, Any], tone_key: str, var_idx: int) -> dict[str, Any]:
    name = safe_text(biz.get("businessName"), "Local Business")
    cat = safe_text(biz.get("businessCategory"), "Local Service")
    loc = safe_text(biz.get("businessLocation"), "your area")
    area = short_location(loc)
    desc = safe_text(biz.get("businessDescription"), f"A local {cat.lower()} serving customers in {area}.")
    audience = safe_text(biz.get("targetAudience"), "local residents and regulars")
    usp = safe_text(biz.get("usp"), f"Dependable, customer-first {cat.lower()} care.")
    benefits = safe_text(biz.get("customerBenefits"), "Clear service, honest communication, and easy local access.")
    hours = str(biz.get("workingHours", "")).strip()
    exp = str(biz.get("businessExperience", "")).strip()
    actions = category_action_verb(cat, tone_key)
    v = var_idx % 4

    if tone_key == "professional":
        headlines = [
            f"Reliable {cat} Standards in {area} | {name}",
            f"{name}: Structured {cat} Care for {area}",
            f"Transparent, Appointment-Ready {cat} in {area}",
            f"Established {cat} Services at {loc}",
        ]
        value_props = [
            f"At {name}, every service is delivered with documented care and {lowercase_first(usp)}",
            f"Serving {area} through disciplined standards: {usp}",
            f"We pair verified local accountability with {lowercase_first(usp)}",
            f"Designed around clear expectations, punctual slots, and {lowercase_first(usp)}",
        ]
        subheadlines = [
            f"Prepared specifically for {audience} seeking verified processes and consistent outcomes: {benefits}",
            f"Whether planning ahead or visiting locally in {area}, {audience} receive structured support. {benefits}",
            f"Clear scope, accurate schedules, and attentive service tailored to {audience}.",
            f"No ambiguity—just verified information and dependable execution for {audience}.",
        ]
        intros = [
            f"Situated at {loc}, {name} operates with a clear commitment to transparent communication and verified quality. {desc}",
            f"{name} serves {area} from {loc}, ensuring clients understand every step, timing, and inclusion upfront. {desc}",
            f"From first enquiry to completion at {loc}, {name} maintains calm, consistent standards. {desc}",
            f"Clients across {area} rely on {name} ({loc}) for accurate schedules and grounded expertise. {desc}",
        ]
        why_choose = [
            f"Verified Differentiator: {usp}",
            f"Client-Focused Outcome: {benefits}",
            f"Conveniently Located: {loc}" + (f" (Operating Hours: {hours})." if hours else "."),
        ]
        trust_statement = (
            f"Verified Background: {exp}. All hours, services, and rates listed here reflect confirmed store records."
            if exp
            else f"Verified Operations: All service details and schedules at {loc} are published transparently without exaggerated claims."
        )
        cta_helper = "Please select a convenient slot below or contact our desk to confirm availability."

    elif tone_key == "confident":
        headlines = [
            f"Simple. Reliable {cat} in {area}.",
            f"{name} — Done Right in {area}.",
            f"No Guesswork. Just Quality {cat}.",
            f"Your Local {cat} in {area}, Simplified.",
        ]
        value_props = [
            f"{compact_sentence(usp, 14)}",
            f"Fast, clear, local: {compact_sentence(usp, 12)}",
            f"Built for real schedules in {area}. {compact_sentence(usp, 12)}",
            f"Straight answers. Solid work. {compact_sentence(usp, 12)}",
        ]
        subheadlines = [
            f"Made for {compact_sentence(audience, 10).rstrip('.')}. {compact_sentence(benefits, 12)}",
            f"{compact_sentence(benefits, 14)} Right here in {area}.",
            f"Pick what you need. Book your time. Show up in {area}.",
            f"Clear options for {compact_sentence(audience, 10).rstrip('.')}—zero clutter.",
        ]
        intros = [
            f"Visit {name} at {loc}. {compact_sentence(desc, 18)} Clear options, honest timing, local team.",
            f"We're right in {area} ({loc}). {compact_sentence(desc, 16)} Get in, get helped, move on with your day.",
            f"{name} keeps things practical at {loc}. {compact_sentence(desc, 16)}",
            f"Skip the back-and-forth. {name} at {loc} delivers straightforward {cat.lower()} service.",
        ]
        why_choose = [
            f"Edge: {compact_sentence(usp, 13)}",
            f"Result: {compact_sentence(benefits, 13)}",
            f"Access: {area}" + (f" ({hours})." if hours else "."),
        ]
        trust_statement = (
            f"{compact_sentence(exp, 14)} Facts only—no padded promises."
            if exp
            else f"Real local team at {loc}. Clear details upfront."
        )
        cta_helper = "Takes 30 seconds. Pick your slot below."

    else:  # friendly
        headlines = [
            f"Hey {area} — Welcome Home to {name}!",
            f"Warm, Neighbourly {cat} Right Here in {area}",
            f"Drop By {name} for Something Made Just for You",
            f"Your Friendly {area} Spot for {cat}: {name}",
        ]
        value_props = [
            f"We're all about making your day easier and brighter—{lowercase_first(usp)}",
            f"Around {area}, neighbours know us for one simple thing: {lowercase_first(usp)}",
            f"Every visit starts with a warm hello and {lowercase_first(usp)}",
            f"We care deeply about the details you notice: {lowercase_first(usp)}",
        ]
        subheadlines = [
            f"Whether you're part of {audience}, you'll always feel looked after here: {benefits}",
            f"Pull up a moment in {area}—we built this space for {audience} who love {lowercase_first(benefits)}",
            f"From regulars to first-timers among {audience}, we're here so you enjoy {lowercase_first(benefits)}",
            f"No stiff sales talk—just friendly help for {audience} looking for {lowercase_first(benefits)}",
        ]
        intros = [
            f"Tucked right into {loc}, {name} is the kind of local spot where you're greeted like a neighbour. {desc}",
            f"Come visit us at {loc}! At {name}, we love taking our time so you leave happy. {desc}",
            f"Living or working near {area}? Swing by {name} at {loc} whenever you need a welcoming hand. {desc}",
            f"We've made {name} at {loc} easy to drop into, easy to chat with, and easy to trust. {desc}",
        ]
        why_choose = [
            f"Why regulars love us: {usp}",
            f"How you'll feel after visiting: {benefits}",
            f"Right around the corner at {loc}" + (f" — open {hours}!" if hours else "!"),
        ]
        trust_statement = (
            f"We're proud to share that {lowercase_first(exp)}—and we always keep our hours, menu, and info honest."
            if exp
            else f"We're a genuine neighbourhood team at {loc}, and we'll never guess a price or promise something we can't verify."
        )
        cta_helper = "Got a question or ready to pop in? Send a quick note below—we'd love to hear from you!"

    return {
        "headline": headlines[v],
        "valueProposition": value_props[v],
        "subheadline": subheadlines[v],
        "shortIntro": intros[v],
        "whyChooseUs": why_choose,
        "trustStatement": trust_statement,
        "primaryCta": actions["primary"],
        "secondaryCta": actions["secondary"],
        "ctaHelperText": cta_helper,
    }


def generate_local_services(biz: dict[str, Any], tone_key: str, var_idx: int) -> dict[str, Any]:
    name = safe_text(biz.get("businessName"), "Local Business")
    cat = safe_text(biz.get("businessCategory"), "Local Service")
    audience = safe_text(biz.get("targetAudience"), "local customers")
    usp = safe_text(biz.get("usp"), "consistent quality and attentive service")
    pricing = str(biz.get("pricingInfo", "")).strip()
    actions = category_action_verb(cat, tone_key)
    parsed = parse_services(biz.get("servicesOffered", ""))
    v = var_idx % 4

    if not parsed:
        parsed = [
            {
                "name": f"Core {cat} Service",
                "description": f"Tailored {cat.lower()} support provided by {name}.",
                "inclusions": "Personal consultation, attentive delivery, clear follow-up",
            }
        ]

    is_clinic = "clinic" in cat.lower() or "diagnostic" in cat.lower()
    items = []
    for idx, svc in enumerate(parsed):
        s_name = svc["name"]
        raw_desc = svc["description"] or f"Prepared for {audience} seeking dependable {s_name.lower()}."
        inclusions = (
            [x.strip() for x in re.split(r"[,;]+", svc["inclusions"]) if x.strip()]
            if svc["inclusions"]
            else ["Dedicated guidance from our local team", "Clear scheduling and transparent follow-up"]
        )

        if is_clinic:
            if tone_key == "confident":
                desc = f"{compact_sentence(raw_desc, 14)} Clear slot timing. Written next steps."
                benefit = "Fast outpatient scheduling with clear doctor or lab communication."
            elif tone_key == "friendly":
                desc = f"{raw_desc} We'll walk you through every step gently so nothing feels rushed or confusing."
                benefit = f"Gives {audience} calm, unhurried care close to home."
            else:
                desc = f"{raw_desc} Conducted under standard outpatient protocols with clear patient documentation."
                benefit = f"Ensures {audience} receive structured medical attention without unsupported claims."
        elif tone_key == "professional":
            openers = [
                f"Structured delivery: {raw_desc}",
                f"Executed with verified attention to detail: {raw_desc}",
                f"Tailored to client specifications: {raw_desc}",
                f"Consistent, accountable quality: {raw_desc}",
            ]
            desc = openers[(v + idx) % 4]
            benefit = f"Provides {audience} with predictable standards and clear inclusions."
        elif tone_key == "confident":
            desc = f"{compact_sentence(raw_desc, 14)} Zero fluff. Ready on schedule."
            benefit = f"Saves time and delivers exactly what {compact_sentence(audience, 8).rstrip('.')} need."
        else:
            openers = [
                f"A customer favourite! {raw_desc} Take your time and let us tailor it to your liking.",
                f"Crafted with care: {raw_desc} We're always happy to customize small details for you.",
                f"Perfect whether it's your first visit or your tenth: {raw_desc}",
                f"Made to brighten your routine: {raw_desc} Just tell us what you prefer!",
            ]
            desc = openers[(v + idx) % 4]
            benefit = f"Helps {audience} enjoy a relaxed, welcoming experience from start to finish."

        items.append(
            {
                "name": s_name,
                "description": desc,
                "included": inclusions,
                "customerBenefit": benefit,
                "pricingNote": pricing if pricing else f"Ask {name} directly for verified current pricing.",
                "ctaLabel": actions["serviceCta"],
            }
        )

    if tone_key == "confident":
        reasons = [
            f"Clear edge: {compact_sentence(usp, 12)}",
            f"Built for {compact_sentence(audience, 10)}",
            pricing if pricing else f"Direct pricing from {name}—no hidden add-ons.",
        ]
    elif tone_key == "professional":
        reasons = [
            f"Grounded in verified standards: {usp}",
            f"Structured specifically for {audience}",
            pricing if pricing else f"Transparent rate confirmation provided directly by {name}.",
        ]
    else:
        reasons = [
            f"What neighbours appreciate most: {usp}",
            f"Thoughtfully tuned for {audience}",
            pricing if pricing else f"We'll always share honest rates upfront—just ask {name}!",
        ]

    return {"services": items, "reasonsToChoose": reasons}


def generate_local_cta(biz: dict[str, Any], tone_key: str, var_idx: int) -> dict[str, Any]:
    name = safe_text(biz.get("businessName"), "Local Business")
    cat = safe_text(biz.get("businessCategory"), "Local Service")
    loc = safe_text(biz.get("businessLocation"), "our store")
    area = short_location(loc)
    hours = str(biz.get("workingHours", "")).strip()
    contact = str(biz.get("contactInfo", "")).strip()
    offer = str(biz.get("specialOffers", "")).strip()
    actions = category_action_verb(cat, tone_key)
    v = var_idx % 4

    if tone_key == "professional":
        headlines = [
            f"Schedule Your Next Step With {name}",
            f"Connect With Our {area} Team",
            f"Confirm Availability at {name}",
            f"Request Dedicated Assistance in {area}",
        ]
        banner_body = f"Submit your preferred service and time below, or reach our {area} desk directly for confirmed scheduling."
        trust_msg = f"All enquiries go directly to {name}'s staff with transparent terms and zero automated guesswork."
        contact_prompt = f"Direct Desk Contact: {contact}" if contact else f"Submit the enquiry form for a prompt response from {name}."
        booking_prompt = f"Choose your service, date, and preferred time slot. {name} will review and confirm your appointment status."
        location_cta = f"Store / Practice Address: {loc}." + (f" Verified Hours: {hours}." if hours else " Please confirm today's hours before visiting.")
    elif tone_key == "confident":
        headlines = [
            f"{actions['primary']} — Fast & Easy",
            f"Ready? Let's Get Started at {name}.",
            f"Lock In Your Slot in {area}",
            f"Visit or Book {name} Today",
        ]
        banner_body = f"Pick a service, choose a time, done. No waiting around in {area}."
        trust_msg = f"Direct booking with {name}. Clear timings. No surprises."
        contact_prompt = f"Call or message: {contact}" if contact else f"Fill out the quick form—we reply fast."
        booking_prompt = "Pick your service, date, and time below. Instant slot check."
        location_cta = f"Find us: {loc}." + (f" Open {hours}." if hours else "")
    else:
        headlines = [
            f"We'd Love to See You at {name}!",
            f"Ready to Drop By or Say Hello in {area}?",
            f"Save Your Spot—We'll Keep Everything Ready!",
            f"Have a Question? Let's Chat, Neighbour!",
        ]
        banner_body = f"Whether you're ready to visit us in {area} or just want quick advice first, send a friendly request below."
        trust_msg = f"You're always talking to real, helpful folks at {name}—no pushy sales scripts, ever."
        contact_prompt = (
            f"Prefer a quick chat? Call or message us at {contact}—we're happy to help!"
            if contact
            else f"Drop us a note using the form below and we'll get right back to you!"
        )
        booking_prompt = f"Pick what sounds good, choose a day and time that suits you, and we'll confirm right away."
        location_cta = f"Come say hi at {loc}!" + (f" We're open {hours}." if hours else " Give us a quick ring to check today's hours.")

    if offer:
        urgency_cta = f"Verified Current Offer: {offer} — mention this when booking or visiting."
    elif tone_key == "confident":
        urgency_cta = f"Grab your preferred {area} slot ahead of peak hours."
    elif tone_key == "professional":
        urgency_cta = f"Advance Slot Advisory: Reserving ahead helps our {area} team prepare without delays."
    else:
        urgency_cta = f"Tip: Book your preferred time early so we can have everything waiting just for you!"

    return {
        "bannerHeadline": headlines[v],
        "bannerBody": banner_body,
        "primaryButton": actions["primary"],
        "secondaryButton": actions["secondary"],
        "contactPrompt": contact_prompt,
        "bookingPrompt": booking_prompt,
        "locationCta": location_cta,
        "trustMessage": trust_msg,
        "urgencyCta": urgency_cta,
    }


def generate_local_copy(
    module: str,
    biz: dict[str, Any],
    target_tone: str = "",
    existing_content: dict[str, Any] | None = None,
    variation_index: int = 0,
) -> dict[str, Any]:
    tone_key = normalize_tone(target_tone or biz.get("brandTone", "friendly"))
    result: dict[str, Any] = {}

    if module in ("all", "homepage", "tone"):
        result["homepage"] = generate_local_homepage(biz, tone_key, variation_index)
    if module in ("all", "services", "tone"):
        result["servicesSection"] = generate_local_services(biz, tone_key, variation_index)
    if module in ("all", "cta", "tone"):
        result["ctaSection"] = generate_local_cta(biz, tone_key, variation_index)

    if module == "tone" and existing_content and isinstance(existing_content.get("servicesSection"), dict):
        old_services = existing_content["servicesSection"].get("services", [])
        new_services = result.get("servicesSection", {}).get("services", [])
        if old_services and len(old_services) == len(new_services):
            for i, old_s in enumerate(old_services):
                if old_s.get("name"):
                    new_services[i]["name"] = old_s["name"]
                if old_s.get("pricingNote"):
                    new_services[i]["pricingNote"] = old_s["pricingNote"]

    result["appliedTone"] = tone_label(tone_key)
    result["appliedToneKey"] = tone_key
    result["variationIndex"] = variation_index
    result["missingInfoChecklist"] = detect_missing_fields(biz)
    return result


def call_gemini_api(prompt: str, api_key: str) -> dict[str, Any] | None:
    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    schema_instruction = (
        prompt
        + "\n\nIMPORTANT: Return ONLY valid JSON with keys: "
        + '"homepage" ({headline, valueProposition, subheadline, shortIntro, whyChooseUs: [], trustStatement, primaryCta, secondaryCta, ctaHelperText}), '
        + '"servicesSection" ({services: [{name, description, included: [], customerBenefit, pricingNote, ctaLabel}], reasonsToChoose: []}), '
        + '"ctaSection" ({bannerHeadline, bannerBody, primaryButton, secondaryButton, contactPrompt, bookingPrompt, locationCta, trustMessage, urgencyCta}), '
        + '"missingInfoChecklist" ([]).'
    )
    payload = json.dumps(
        {
            "contents": [{"parts": [{"text": schema_instruction}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.65},
        }
    ).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=22, context=ctx) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(text)


def call_openai_api(prompt: str, api_key: str) -> dict[str, Any] | None:
    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
    url = "https://api.openai.com/v1/chat/completions"
    schema_instruction = (
        prompt
        + "\n\nReturn strictly valid JSON with keys: homepage, servicesSection, ctaSection, missingInfoChecklist."
    )
    payload = json.dumps(
        {
            "model": model,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": "You are a precise, responsible local business copywriter. Never invent facts."},
                {"role": "user", "content": schema_instruction},
            ],
            "temperature": 0.65,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        method="POST",
    )
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=22, context=ctx) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["choices"][0]["message"]["content"]
    return json.loads(text)


def answer_customer_chat(message: str, biz: dict[str, Any]) -> dict[str, Any]:
    q = (message or "").strip().lower()
    name = safe_text(biz.get("businessName"), "our business")
    loc = str(biz.get("businessLocation", "")).strip()
    hours = str(biz.get("workingHours", "")).strip()
    contact = str(biz.get("contactInfo", "")).strip()
    email = str(biz.get("email", "")).strip()
    whatsapp = str(biz.get("whatsapp", "")).strip()
    pricing = str(biz.get("pricingInfo", "")).strip()
    offers = str(biz.get("specialOffers", "")).strip()
    services = parse_services(biz.get("servicesOffered", ""))

    contact_line = contact or email or "our front desk"
    if whatsapp and whatsapp not in contact_line:
        contact_line += f" (WhatsApp: {whatsapp})"

    if not q:
        return {
            "reply": f"Hello! I'm the AI Customer Assistant for {name}. Ask me about our services, hours, location, or booking—I only share verified business details.",
            "needsHuman": False,
        }

    if any(word in q for word in ["diagnose", "prescription", "cure", "medicine", "symptom", "guarantee", "refund policy", "warranty"]):
        return {
            "reply": (
                f"I cannot provide medical diagnoses, guarantees, or unverified policy claims. "
                f"Please speak directly with a representative at {name} via {contact_line} for accurate guidance."
            ),
            "needsHuman": True,
        }

    if any(word in q for word in ["hour", "open", "close", "timing", "time", "when", "sunday", "monday"]):
        if hours:
            return {
                "reply": f"{name}'s verified working hours are: {hours}. You can contact us directly at {contact_line}.",
                "needsHuman": False,
            }
        return {
            "reply": f"I don't have verified working hours on file right now. Please call or message {name} at {contact_line} to confirm today's timings.",
            "needsHuman": True,
        }

    if any(word in q for word in ["where", "location", "address", "reach", "directions", "map", "located"]):
        if loc:
            return {
                "reply": f"You can find {name} at: {loc}." + (f" Open {hours}." if hours else ""),
                "needsHuman": False,
            }
        return {
            "reply": f"Exact street address details aren't listed here yet. Please reach us at {contact_line} for directions.",
            "needsHuman": True,
        }

    if any(word in q for word in ["price", "cost", "rate", "fee", "charge", "how much", "discount", "offer", "deal", "promo"]):
        parts = []
        if pricing:
            parts.append(f"Verified pricing info: {pricing}")
        else:
            parts.append(f"I don't have exact item pricing listed here—please contact {name} at {contact_line} for current rates.")
        if any(k in q for k in ["discount", "offer", "deal", "promo"]):
            if offers:
                parts.append(f"Verified current offer: {offers}")
            else:
                parts.append("There are no verified promotional discounts listed right now.")
        return {"reply": " ".join(parts), "needsHuman": not bool(pricing)}

    if any(word in q for word in ["book", "appointment", "reserve", "order", "slot", "schedule", "enquir"]):
        return {
            "reply": (
                f"You can submit a booking or enquiry right in the 'Book & Enquire' section on this page—just select a service, date, and time slot. "
                f"Or reach {name} directly at {contact_line}."
            ),
            "needsHuman": False,
        }

    if any(word in q for word in ["human", "person", "staff", "manager", "call", "phone", "whatsapp", "email", "representative"]):
        return {
            "reply": f"You can reach a real representative at {name} directly via {contact_line}.",
            "needsHuman": True,
        }

    matched = [
        s
        for s in services
        if any(tok in (s["name"] + " " + s["description"] + " " + s["inclusions"]).lower() for tok in re.findall(r"[a-z]{4,}", q))
    ]
    explicit_service_query = any(
        phrase in q
        for phrase in ["service", "services", "menu", "what do you offer", "what do you sell", "recommend", "which suits", "offerings"]
    )
    if matched or explicit_service_query:
        target_list = matched if matched else services
        if target_list:
            summary = "; ".join(
                f"{s['name']}" + (f" ({s['description']})" if s["description"] else "")
                for s in target_list[:4]
            )
            return {
                "reply": (
                    f"Based on {name}'s verified offerings, here is what matches: {summary}. "
                    + (f"Pricing note: {pricing} " if pricing else "")
                    + "Would you like to book or enquire about one of these?"
                ),
                "needsHuman": False,
            }

    return {
        "reply": (
            f"I want to be transparent—I don't have verified information on that specific question for {name}, and I never guess details. "
            f"Please contact our team directly at {contact_line} and a staff member will gladly help."
        ),
        "needsHuman": True,
    }


class LocalCopyHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        serve_dir = DIST_DIR if (DIST_DIR / "index.html").exists() else BASE_DIR
        super().__init__(*args, directory=str(serve_dir), **kwargs)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, payload: Any) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 1_000_000:
            return {}
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except json.JSONDecodeError:
            return {}

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            provider, api_key = get_ai_provider()
            self._send_json(
                200,
                {
                    "status": "ok",
                    "aiProvider": provider,
                    "hasExternalKey": bool(api_key),
                    "serverTime": datetime.datetime.now().isoformat(),
                },
            )
            return
        if parsed.path == "/api/bookings":
            self._send_json(200, {"bookings": load_json(BOOKINGS_FILE, [])})
            return
        # Serve shared data/prompts/output assets cleanly even when serving from dist/
        if parsed.path in (
            "/prompts/prompt-templates.json",
            "/data/business-presets.json",
            "/prompts/coffee-website.html",
            "/prompts/clinic-website.html",
            "/prompts/sweets-website.html",
            "/output/coffee.html",
            "/output/clinic.html",
            "/output/sweets.html",
        ):
            target = ROOT_DIR / parsed.path.lstrip("/")
            if target.exists():
                data = target.read_bytes()
                ctype = (
                    "text/html; charset=utf-8"
                    if target.suffix.lower() == ".html"
                    else "application/json; charset=utf-8"
                )
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        body = self._read_json_body()

        if parsed.path == "/api/generate":
            module = body.get("module", "all")
            biz = body.get("businessData") or {}
            target_tone = body.get("targetTone") or biz.get("brandTone", "friendly")
            existing_content = body.get("existingContent")
            variation_index = int(body.get("variationIndex") or 0)

            if not str(biz.get("businessName", "")).strip():
                self._send_json(400, {"error": "Business name is required to generate website copy."})
                return

            template_map = {
                "all": "masterPrompt",
                "homepage": "homepagePrompt",
                "services": "servicesPrompt",
                "cta": "ctaPrompt",
                "tone": "toneAdaptationPrompt",
            }
            tpl_key = template_map.get(module, "masterPrompt")
            existing_str = json.dumps(existing_content, indent=2) if existing_content else ""
            assembled_prompt = build_prompt(tpl_key, biz, target_tone, existing_str, variation_index)

            provider, api_key = get_ai_provider()
            generated = None
            used_provider = "local-structured-engine"
            fallback_note = ""

            if provider == "gemini" and api_key:
                try:
                    generated = call_gemini_api(assembled_prompt, api_key)
                    used_provider = "gemini-api"
                except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as exc:
                    fallback_note = f"Gemini fallback ({exc.__class__.__name__})."
            elif provider == "openai" and api_key:
                try:
                    generated = call_openai_api(assembled_prompt, api_key)
                    used_provider = "openai-api"
                except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as exc:
                    fallback_note = f"OpenAI fallback ({exc.__class__.__name__})."

            if not isinstance(generated, dict):
                generated = generate_local_copy(module, biz, target_tone, existing_content, variation_index)
            else:
                tone_key = normalize_tone(target_tone)
                generated["appliedTone"] = tone_label(tone_key)
                generated["appliedToneKey"] = tone_key
                generated["variationIndex"] = variation_index

            self._send_json(
                200,
                {
                    "content": generated,
                    "assembledPrompt": assembled_prompt,
                    "provider": used_provider,
                    "fallbackNote": fallback_note,
                    "missingInfoChecklist": detect_missing_fields(biz),
                },
            )
            return

        if parsed.path == "/api/chat":
            message = str(body.get("message", ""))
            biz = body.get("businessData") or {}
            self._send_json(200, answer_customer_chat(message, biz))
            return

        if parsed.path == "/api/bookings":
            customer_name = str(body.get("customerName", "")).strip()
            customer_contact = str(body.get("customerContact", "")).strip()
            service = str(body.get("service", "")).strip()
            date_str = str(body.get("date", "")).strip()
            time_slot = str(body.get("timeSlot", "")).strip()
            business_name = str(body.get("businessName", "")).strip()
            notes = str(body.get("notes", "")).strip()

            if not customer_name or not customer_contact or not service or not date_str or not time_slot:
                self._send_json(400, {"error": "Please fill in your name, contact info, service, date, and time slot."})
                return

            try:
                chosen_date = datetime.date.fromisoformat(date_str)
                if chosen_date < datetime.date.today():
                    self._send_json(400, {"error": "Please select today or a future date."})
                    return
            except ValueError:
                self._send_json(400, {"error": "Invalid booking date format."})
                return

            bookings = load_json(BOOKINGS_FILE, [])
            conflict = any(
                b.get("businessName") == business_name
                and b.get("date") == date_str
                and b.get("timeSlot") == time_slot
                and b.get("status") == "Confirmed"
                for b in bookings
            )
            status = "Unavailable" if conflict else ("Requested" if notes else "Confirmed")
            record = {
                "id": f"BK-{len(bookings) + 101}",
                "businessName": business_name or "Local Business",
                "customerName": customer_name,
                "customerContact": customer_contact,
                "service": service,
                "date": date_str,
                "timeSlot": time_slot,
                "notes": notes,
                "status": status,
                "createdAt": datetime.datetime.now().isoformat(),
            }
            if status != "Unavailable":
                bookings.insert(0, record)
                save_json(BOOKINGS_FILE, bookings[:50])

            self._send_json(201 if status != "Unavailable" else 409, {"booking": record})
            return

        self._send_json(404, {"error": "API endpoint not found."})


def main() -> None:
    load_env_file()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), LocalCopyHandler)
    provider, _ = get_ai_provider()
    print(f"LocalCopy AI server running at http://127.0.0.1:{port} (AI mode: {provider})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down LocalCopy AI server.")
        server.server_close()


if __name__ == "__main__":
    main()
