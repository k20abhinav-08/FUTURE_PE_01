import type {
  BusinessData,
  CtaSectionCopy,
  GeneratedCopy,
  HomepageCopy,
  PromptTemplatesJson,
  ServiceItem,
  ToneKey,
} from "../types";

export const TONE_LABELS: Record<ToneKey, string> = {
  friendly: "Friendly & Welcoming",
  professional: "Professional & Trustworthy",
  confident: "Confident & Simple",
};

export const VARIATION_ANGLES = [
  "Customer-Outcome & Benefit-First",
  "Neighbourhood & Local Accessibility-First",
  "USP & Craft/Process-First",
  "Direct Problem-Solution & Simplicity-First",
];

export function normalizeTone(tone?: string): ToneKey {
  const t = String(tone || "friendly").toLowerCase();
  if (t.includes("prof") || t.includes("trust")) return "professional";
  if (t.includes("conf") || t.includes("simple")) return "confident";
  return "friendly";
}

export function safeText(val: string | string[] | undefined, fallback = "Not provided"): string {
  if (Array.isArray(val)) {
    const cleaned = val.map((v) => String(v || "").trim()).filter(Boolean);
    return cleaned.length ? cleaned.map((v) => `- ${v}`).join("\n") : fallback;
  }
  const str = String(val || "").trim();
  return str || fallback;
}

export function parseServices(rawServices: string | string[] | undefined) {
  const lines = Array.isArray(rawServices)
    ? rawServices.map((x) => String(x || "").trim()).filter(Boolean)
    : String(rawServices || "")
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);

  return lines
    .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      return {
        name: parts[0] || "Service",
        description: parts[1] || "",
        inclusions: parts[2] || "",
      };
    });
}

function shortLocation(loc: string): string {
  let parts = String(loc || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3 && /\d{5,6}/.test(parts[parts.length - 1])) {
    parts = parts.slice(0, -1);
  }
  return parts.length >= 2 ? parts.slice(-2).join(", ") : String(loc || "").trim() || "your neighbourhood";
}

function lowercaseFirst(text: string): string {
  const s = String(text || "").trim();
  if (!s) return s;
  if (s.length > 1 && s[0] === s[0].toUpperCase() && s[1] === s[1].toUpperCase()) return s;
  return s[0].toLowerCase() + s.slice(1);
}

function compactSentence(text: string, maxWords = 15): string {
  const cleaned = String(text || "").replace(/\s+/g, " ").trim();
  const firstClause = cleaned.split(/[.;]/)[0].trim();
  const words = firstClause.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return `${firstClause.replace(/\.+$/, "")}.`;
  return `${words.slice(0, maxWords).join(" ").replace(/[,;:]+$/, "")}.`;
}

function categoryActionVerb(category: string, toneKey: ToneKey) {
  const c = String(category || "").toLowerCase();
  let map: Record<ToneKey, [string, string, string]>;
  if (c.includes("salon") || c.includes("spa")) {
    map = {
      friendly: ["Save Your Salon Chair", "Browse Treatments", "Book This Look"],
      professional: ["Schedule a Salon Appointment", "Review Treatment Menu", "Request Appointment"],
      confident: ["Book Your Slot", "See Services", "Book Now"],
    };
  } else if (c.includes("sweet") || c.includes("bakery")) {
    map = {
      friendly: ["Order Fresh Sweets Today", "Peek Inside the Counter", "Order Fresh Box"],
      professional: ["Place a Fresh Counter Order", "Review Mithai & Bakery List", "Submit Order Enquiry"],
      confident: ["Order Fresh Today", "View Menu", "Order Now"],
    };
  } else if (c.includes("clinic") || c.includes("diagnostic")) {
    map = {
      friendly: ["Book a Calm Visit", "See Clinic Services", "Request Your Slot"],
      professional: ["Schedule a Medical Consultation", "Review Clinical Services", "Request Consultation"],
      confident: ["Book Clinic Visit", "View Tests & Care", "Book Slot"],
    };
  } else if (c.includes("xerox") || c.includes("print")) {
    map = {
      friendly: ["Send Your Files Ahead", "See Print & Binding Options", "Send Print Request"],
      professional: ["Submit a Document Print Order", "Review Print Specifications", "Request Print Job"],
      confident: ["Print Without Waiting", "View Print Rates", "Print Now"],
    };
  } else if (c.includes("cafe") || c.includes("restaurant")) {
    map = {
      friendly: ["Pull Up a Chair Today", "Explore Our Coffee & Kitchen", "Try This at the Cafe"],
      professional: ["Reserve a Table or Pre-Order", "View Verified Cafe Menu", "Request Table or Order"],
      confident: ["Visit or Order Now", "See Menu", "Order Today"],
    };
  } else if (c.includes("coach") || c.includes("educat")) {
    map = {
      friendly: ["Chat With Our Mentors", "See Class Batches", "Ask About This Batch"],
      professional: ["Schedule an Academic Counselling Session", "Review Batch Curriculum", "Request Counselling"],
      confident: ["Join Your Batch", "View Batches", "Enquire Now"],
    };
  } else if (c.includes("agency") || c.includes("marketing")) {
    map = {
      friendly: ["Let's Talk About Your Growth", "See How We Help", "Chat About This Service"],
      professional: ["Request a Strategy Consultation", "Examine Service Scope", "Request Formal Proposal"],
      confident: ["Book Discovery Call", "See Services", "Get Started"],
    };
  } else {
    map = {
      friendly: ["Say Hello Today", "See What We Offer", "Ask About This"],
      professional: ["Schedule a Consultation", "Review Service Scope", "Submit Enquiry"],
      confident: ["Get Started", "View Services", "Enquire Now"],
    };
  }
  const [primary, secondary, serviceCta] = map[toneKey];
  return { primary, secondary, serviceCta };
}

export function detectMissingInfo(biz: Partial<BusinessData>): string[] {
  const checks: [keyof BusinessData, string][] = [
    ["pricingInfo", "Pricing information is not specified; copy directs visitors to contact you for rates."],
    ["specialOffers", "No active special offer provided; urgency CTAs remain calm and availability-focused."],
    ["workingHours", "Working hours are missing; visitors will be asked to confirm timings before visiting."],
    ["businessExperience", "Experience/background is empty; trust section relies strictly on your USP and location."],
    ["contactInfo", "Direct contact info is missing; add a phone number or email before publishing."],
  ];
  return checks.filter(([k]) => !String(biz[k] || "").trim()).map(([, msg]) => msg);
}

export function assemblePrompt(
  templatesJson: PromptTemplatesJson | null,
  templateKey: string,
  biz: BusinessData,
  targetTone?: string,
  existingContent?: GeneratedCopy | null,
  variationIndex = 0
): string {
  const tpl = templatesJson?.templates?.[templateKey]?.template || "";
  if (!tpl) return "";

  const effToneKey = normalizeTone(targetTone || biz.brandTone);
  const srcToneKey = normalizeTone(biz.brandTone);

  const vars: Record<string, string> = {
    business_name: safeText(biz.businessName, "Your Local Business"),
    business_category: safeText(biz.businessCategory, "Local Business"),
    business_location: safeText(biz.businessLocation, "Not provided"),
    business_description: safeText(biz.businessDescription, "Not provided"),
    services_offered: safeText(biz.servicesOffered, "Not provided"),
    target_audience: safeText(biz.targetAudience, "Local customers"),
    usp: safeText(biz.usp, "Not provided"),
    customer_benefits: safeText(biz.customerBenefits, "Clear, reliable local service"),
    brand_tone: TONE_LABELS[effToneKey],
    source_tone: TONE_LABELS[srcToneKey],
    target_tone: TONE_LABELS[effToneKey],
    contact_info: safeText(biz.contactInfo, "Not provided"),
    working_hours: safeText(biz.workingHours, "Not provided"),
    pricing_info: safeText(biz.pricingInfo, "Not provided"),
    special_offers: safeText(biz.specialOffers, "Not provided"),
    business_experience: safeText(biz.businessExperience, "Not provided"),
    brand_personality: safeText(biz.brandPersonality, "Helpful and customer-focused"),
    existing_copy: existingContent ? JSON.stringify(existingContent, null, 2) : "No prior copy supplied.",
  };

  let output = tpl;
  for (const [key, value] of Object.entries(vars)) {
    output = output.split(`{{${key}}}`).join(value);
  }
  const chosenAngle = VARIATION_ANGLES[variationIndex % VARIATION_ANGLES.length];
  output += `\n\nVARIATION ANGLE #${(variationIndex % 4) + 1}: ${chosenAngle}.\nTONE CONTRAST: Ensure 40-50% structural and vocabulary distinction for '${TONE_LABELS[effToneKey]}'.`;
  return output;
}

export function generateFallbackCopy(
  _module: string,
  biz: BusinessData,
  targetTone?: string,
  variationIndex = 0
): GeneratedCopy {
  const toneKey = normalizeTone(targetTone || biz.brandTone);
  const name = safeText(biz.businessName, "Local Business");
  const cat = safeText(biz.businessCategory, "Local Service");
  const loc = safeText(biz.businessLocation, "your area");
  const area = shortLocation(loc);
  const desc = safeText(biz.businessDescription, `A local ${cat.toLowerCase()} serving ${area}.`);
  const audience = safeText(biz.targetAudience, "local customers");
  const usp = safeText(biz.usp, `Dependable local ${cat.toLowerCase()} service.`);
  const benefits = safeText(biz.customerBenefits, "Clear service and reliable local support.");
  const hours = String(biz.workingHours || "").trim();
  const pricing = String(biz.pricingInfo || "").trim();
  const offers = String(biz.specialOffers || "").trim();
  const contact = String(biz.contactInfo || "").trim();
  const exp = String(biz.businessExperience || "").trim();
  const actions = categoryActionVerb(cat, toneKey);
  const v = variationIndex % 4;

  let homepage: HomepageCopy;
  if (toneKey === "professional") {
    const h = [
      `Reliable ${cat} Standards in ${area} | ${name}`,
      `${name}: Structured ${cat} Care for ${area}`,
      `Transparent, Appointment-Ready ${cat} in ${area}`,
      `Established ${cat} Services at ${loc}`,
    ];
    const vp = [
      `At ${name}, every service is delivered with documented care and ${lowercaseFirst(usp)}`,
      `Serving ${area} through disciplined standards: ${usp}`,
      `We pair verified local accountability with ${lowercaseFirst(usp)}`,
      `Designed around clear expectations, punctual slots, and ${lowercaseFirst(usp)}`,
    ];
    const sh = [
      `Prepared specifically for ${audience} seeking verified processes and consistent outcomes: ${benefits}`,
      `Whether planning ahead or visiting locally in ${area}, ${audience} receive structured support. ${benefits}`,
      `Clear scope, accurate schedules, and attentive service tailored to ${audience}.`,
      `No ambiguity—just verified information and dependable execution for ${audience}.`,
    ];
    const intro = [
      `Situated at ${loc}, ${name} operates with a clear commitment to transparent communication and verified quality. ${desc}`,
      `${name} serves ${area} from ${loc}, ensuring clients understand every step, timing, and inclusion upfront. ${desc}`,
      `From first enquiry to completion at ${loc}, ${name} maintains calm, consistent standards. ${desc}`,
      `Clients across ${area} rely on ${name} (${loc}) for accurate schedules and grounded expertise. ${desc}`,
    ];
    homepage = {
      headline: h[v],
      valueProposition: vp[v],
      subheadline: sh[v],
      shortIntro: intro[v],
      whyChooseUs: [
        `Verified Differentiator: ${usp}`,
        `Client-Focused Outcome: ${benefits}`,
        `Conveniently Located: ${loc}${hours ? ` (Operating Hours: ${hours}).` : "."}`,
      ],
      trustStatement: exp
        ? `Verified Background: ${exp}. All hours, services, and rates listed reflect confirmed store records.`
        : `Verified Operations: All service details and schedules at ${loc} are published transparently without exaggerated claims.`,
      primaryCta: actions.primary,
      secondaryCta: actions.secondary,
      ctaHelperText: "Please select a convenient slot below or contact our desk to confirm availability.",
    };
  } else if (toneKey === "confident") {
    const h = [
      `Simple. Reliable ${cat} in ${area}.`,
      `${name} — Done Right in ${area}.`,
      `No Guesswork. Just Quality ${cat}.`,
      `Your Local {cat} in ${area}, Simplified.`.replace("{cat}", cat),
    ];
    const vp = [
      compactSentence(usp, 14),
      `Fast, clear, local: ${compactSentence(usp, 12)}`,
      `Built for real schedules in ${area}. ${compactSentence(usp, 12)}`,
      `Straight answers. Solid work. ${compactSentence(usp, 12)}`,
    ];
    const sh = [
      `Made for ${compactSentence(audience, 10).replace(/\.$/, "")}. ${compactSentence(benefits, 12)}`,
      `${compactSentence(benefits, 14)} Right here in ${area}.`,
      `Pick what you need. Book your time. Show up in ${area}.`,
      `Clear options for ${compactSentence(audience, 10).replace(/\.$/, "")}—zero clutter.`,
    ];
    const intro = [
      `Visit ${name} at ${loc}. ${compactSentence(desc, 18)} Clear options, honest timing, local team.`,
      `We're right in ${area} (${loc}). ${compactSentence(desc, 16)} Get in, get helped, move on with your day.`,
      `${name} keeps things practical at ${loc}. ${compactSentence(desc, 16)}`,
      `Skip the back-and-forth. ${name} at ${loc} delivers straightforward ${cat.toLowerCase()} service.`,
    ];
    homepage = {
      headline: h[v],
      valueProposition: vp[v],
      subheadline: sh[v],
      shortIntro: intro[v],
      whyChooseUs: [
        `Edge: ${compactSentence(usp, 13)}`,
        `Result: ${compactSentence(benefits, 13)}`,
        `Access: ${area}${hours ? ` (${hours}).` : "."}`,
      ],
      trustStatement: exp
        ? `${compactSentence(exp, 14)} Facts only—no padded promises.`
        : `Real local team at ${loc}. Clear details upfront.`,
      primaryCta: actions.primary,
      secondaryCta: actions.secondary,
      ctaHelperText: "Takes 30 seconds. Pick your slot below.",
    };
  } else {
    const h = [
      `Hey ${area} — Welcome Home to ${name}!`,
      `Warm, Neighbourly ${cat} Right Here in ${area}`,
      `Drop By ${name} for Something Made Just for You`,
      `Your Friendly ${area} Spot for ${cat}: ${name}`,
    ];
    const vp = [
      `We're all about making your day easier and brighter—${lowercaseFirst(usp)}`,
      `Around ${area}, neighbours know us for one simple thing: ${lowercaseFirst(usp)}`,
      `Every visit starts with a warm hello and ${lowercaseFirst(usp)}`,
      `We care deeply about the details you notice: ${lowercaseFirst(usp)}`,
    ];
    const sh = [
      `Whether you're part of ${audience}, you'll always feel looked after here: ${benefits}`,
      `Pull up a moment in ${area}—we built this space for ${audience} who love ${lowercaseFirst(benefits)}`,
      `From regulars to first-timers among ${audience}, we're here so you enjoy ${lowercaseFirst(benefits)}`,
      `No stiff sales talk—just friendly help for ${audience} looking for ${lowercaseFirst(benefits)}`,
    ];
    const intro = [
      `Tucked right into ${loc}, ${name} is the kind of local spot where you're greeted like a neighbour. ${desc}`,
      `Come visit us at ${loc}! At ${name}, we love taking our time so you leave happy. ${desc}`,
      `Living or working near ${area}? Swing by ${name} at ${loc} whenever you need a welcoming hand. ${desc}`,
      `We've made ${name} at ${loc} easy to drop into, easy to chat with, and easy to trust. ${desc}`,
    ];
    homepage = {
      headline: h[v],
      valueProposition: vp[v],
      subheadline: sh[v],
      shortIntro: intro[v],
      whyChooseUs: [
        `Why regulars love us: ${usp}`,
        `How you'll feel after visiting: ${benefits}`,
        `Right around the corner at ${loc}${hours ? ` — open ${hours}!` : "!"}`,
      ],
      trustStatement: exp
        ? `We're proud to share that ${lowercaseFirst(exp)}—and we always keep our hours, menu, and info honest.`
        : `We're a genuine neighbourhood team at ${loc}, and we'll never guess a price or promise something we can't verify.`,
      primaryCta: actions.primary,
      secondaryCta: actions.secondary,
      ctaHelperText: "Got a question or ready to pop in? Send a quick note below—we'd love to hear from you!",
    };
  }

  const parsedSvcs = parseServices(biz.servicesOffered);
  const isClinic = cat.toLowerCase().includes("clinic") || cat.toLowerCase().includes("diagnostic");
  const services: ServiceItem[] = (
    parsedSvcs.length
      ? parsedSvcs
      : [{ name: `Core ${cat} Service`, description: desc, inclusions: "Personal guidance, clear delivery" }]
  ).map((s, idx) => {
    const rawDesc = s.description || `Prepared for ${audience} seeking dependable ${s.name.toLowerCase()}.`;
    let serviceDesc = rawDesc;
    let customerBenefit = "";

    if (isClinic) {
      if (toneKey === "confident") {
        serviceDesc = `${compactSentence(rawDesc, 14)} Clear slot timing. Written next steps.`;
        customerBenefit = "Fast outpatient scheduling with clear doctor or lab communication.";
      } else if (toneKey === "friendly") {
        serviceDesc = `${rawDesc} We'll walk you through every step gently so nothing feels rushed.`;
        customerBenefit = `Gives ${audience} calm, unhurried care close to home.`;
      } else {
        serviceDesc = `${rawDesc} Conducted under standard outpatient protocols with clear patient documentation.`;
        customerBenefit = `Ensures ${audience} receive structured medical attention without unsupported claims.`;
      }
    } else if (toneKey === "professional") {
      const openers = [
        `Structured delivery: ${rawDesc}`,
        `Executed with verified attention to detail: ${rawDesc}`,
        `Tailored to client specifications: ${rawDesc}`,
        `Consistent, accountable quality: ${rawDesc}`,
      ];
      serviceDesc = openers[(v + idx) % 4];
      customerBenefit = `Provides ${audience} with predictable standards and clear inclusions.`;
    } else if (toneKey === "confident") {
      serviceDesc = `${compactSentence(rawDesc, 14)} Zero fluff. Ready on schedule.`;
      customerBenefit = `Saves time and delivers exactly what ${compactSentence(audience, 8).replace(/\.$/, "")} need.`;
    } else {
      const openers = [
        `A customer favourite! ${rawDesc} Take your time and let us tailor it to your liking.`,
        `Crafted with care: ${rawDesc} We're always happy to customize small details for you.`,
        `Perfect whether it's your first visit or your tenth: ${rawDesc}`,
        `Made to brighten your routine: ${rawDesc} Just tell us what you prefer!`,
      ];
      serviceDesc = openers[(v + idx) % 4];
      customerBenefit = `Helps ${audience} enjoy a relaxed, welcoming experience from start to finish.`;
    }

    return {
      name: s.name,
      description: serviceDesc,
      included: s.inclusions
        ? s.inclusions.split(/[,;]+/).map((x) => x.trim()).filter(Boolean)
        : ["Dedicated local support", "Clear scheduling and communication"],
      customerBenefit,
      pricingNote: pricing || `Ask ${name} directly for verified current pricing.`,
      ctaLabel: actions.serviceCta,
    };
  });

  const ctaSection: CtaSectionCopy =
    toneKey === "professional"
      ? {
          bannerHeadline: [
            `Schedule Your Next Step With ${name}`,
            `Connect With Our ${area} Team`,
            `Confirm Availability at ${name}`,
            `Request Dedicated Assistance in ${area}`,
          ][v],
          bannerBody: `Submit your preferred service and time below, or reach our ${area} desk directly for confirmed scheduling.`,
          primaryButton: actions.primary,
          secondaryButton: actions.secondary,
          contactPrompt: contact ? `Direct Desk Contact: ${contact}` : `Submit the enquiry form for a prompt response from ${name}.`,
          bookingPrompt: `Choose your service, date, and preferred time slot. ${name} will review and confirm your appointment status.`,
          locationCta: `Store / Practice Address: ${loc}.${hours ? ` Verified Hours: ${hours}.` : " Please confirm today's hours before visiting."}`,
          trustMessage: `All enquiries go directly to ${name}'s staff with transparent terms and zero automated guesswork.`,
          urgencyCta: offers
            ? `Verified Current Offer: ${offers} — mention this when booking or visiting.`
            : `Advance Slot Advisory: Reserving ahead helps our ${area} team prepare without delays.`,
        }
      : toneKey === "confident"
      ? {
          bannerHeadline: [
            `${actions.primary} — Fast & Easy`,
            `Ready? Let's Get Started at ${name}.`,
            `Lock In Your Slot in ${area}`,
            `Visit or Book ${name} Today`,
          ][v],
          bannerBody: `Pick a service, choose a time, done. No waiting around in ${area}.`,
          primaryButton: actions.primary,
          secondaryButton: actions.secondary,
          contactPrompt: contact ? `Call or message: ${contact}` : `Fill out the quick form—we reply fast.`,
          bookingPrompt: "Pick your service, date, and time below. Instant slot check.",
          locationCta: `Find us: ${loc}.${hours ? ` Open ${hours}.` : ""}`,
          trustMessage: `Direct booking with ${name}. Clear timings. No surprises.`,
          urgencyCta: offers
            ? `Verified Current Offer: ${offers} — mention this when booking or visiting.`
            : `Grab your preferred ${area} slot ahead of peak hours.`,
        }
      : {
          bannerHeadline: [
            `We'd Love to See You at ${name}!`,
            `Ready to Drop By or Say Hello in ${area}?`,
            `Save Your Spot—We'll Keep Everything Ready!`,
            `Have a Question? Let's Chat, Neighbour!`,
          ][v],
          bannerBody: `Whether you're ready to visit us in ${area} or just want quick advice first, send a friendly request below.`,
          primaryButton: actions.primary,
          secondaryButton: actions.secondary,
          contactPrompt: contact
            ? `Prefer a quick chat? Call or message us at ${contact}—we're happy to help!`
            : `Drop us a note using the form below and we'll get right back to you!`,
          bookingPrompt: "Pick what sounds good, choose a day and time that suits you, and we'll confirm right away.",
          locationCta: `Come say hi at ${loc}!${hours ? ` We're open ${hours}.` : " Give us a quick ring to check today's hours."}`,
          trustMessage: `You're always talking to real, helpful folks at ${name}—no pushy sales scripts, ever.`,
          urgencyCta: offers
            ? `Verified Current Offer: ${offers} — mention this when booking or visiting.`
            : `Tip: Book your preferred time early so we can have everything waiting just for you!`,
        };

  return {
    homepage,
    servicesSection: {
      services,
      reasonsToChoose:
        toneKey === "confident"
          ? [`Clear edge: ${compactSentence(usp, 12)}`, `Built for ${compactSentence(audience, 10)}`, pricing || `Direct pricing from ${name}.`]
          : toneKey === "professional"
          ? [`Grounded in verified standards: ${usp}`, `Structured specifically for ${audience}`, pricing || `Transparent rate confirmation provided directly by ${name}.`]
          : [`What neighbours appreciate most: ${usp}`, `Thoughtfully tuned for ${audience}`, pricing || `We'll always share honest rates upfront—just ask ${name}!`],
    },
    ctaSection,
    appliedTone: TONE_LABELS[toneKey],
    appliedToneKey: toneKey,
    variationIndex,
    missingInfoChecklist: detectMissingInfo(biz),
  };
}

export function exportAsMarkdown(biz: BusinessData, copy: GeneratedCopy): string {
  const hp = copy.homepage;
  const svcs = copy.servicesSection.services || [];
  const cta = copy.ctaSection;

  const lines = [
    `# ${biz.businessName || "Local Business"} — Website Copy`,
    ``,
    `- **Category:** ${biz.businessCategory}`,
    `- **Location:** ${biz.businessLocation}`,
    `- **Applied Brand Tone:** ${copy.appliedTone}`,
    `- **Working Hours:** ${biz.workingHours || "Not provided"}`,
    `- **Contact:** ${biz.contactInfo || "Not provided"}`,
    ``,
    `---`,
    ``,
    `## 1. Homepage Copy`,
    `### Headline`,
    hp.headline,
    ``,
    `### Value Proposition`,
    hp.valueProposition,
    ``,
    `### Subheadline`,
    hp.subheadline,
    ``,
    `### Short Introduction`,
    hp.shortIntro,
    ``,
    `### Why Customers Choose Us`,
    ...hp.whyChooseUs.map((w) => `- ${w}`),
    ``,
    `### Trust Statement`,
    hp.trustStatement,
    ``,
    `- **Primary CTA:** ${hp.primaryCta}`,
    `- **Secondary CTA:** ${hp.secondaryCta}`,
    ``,
    `---`,
    ``,
    `## 2. Services & Products`,
  ];

  svcs.forEach((s, i) => {
    lines.push(`### ${i + 1}. ${s.name}`, s.description, ``, `**What Is Included:**`);
    s.included.forEach((inc) => lines.push(`- ${inc}`));
    lines.push(``, `- **Customer Benefit:** ${s.customerBenefit}`, `- **Pricing Note:** ${s.pricingNote}`, `- **CTA:** ${s.ctaLabel}`, ``);
  });

  lines.push(
    `---`,
    ``,
    `## 3. Call-to-Action (CTA) Sections`,
    `- **Primary Banner:** ${cta.bannerHeadline} — ${cta.bannerBody}`,
    `- **Contact Prompt:** ${cta.contactPrompt}`,
    `- **Booking Prompt:** ${cta.bookingPrompt}`,
    `- **Location CTA:** ${cta.locationCta}`,
    `- **Trust Message:** ${cta.trustMessage}`,
    `- **Urgency / Availability CTA:** ${cta.urgencyCta}`
  );

  if (copy.missingInfoChecklist?.length) {
    lines.push(``, `---`, ``, `## 4. Missing Information Checklist`);
    copy.missingInfoChecklist.forEach((m) => lines.push(`- [ ] ${m}`));
  }

  return lines.join("\n");
}

function escapeHtml(str: string) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function exportAsStandaloneHtml(biz: BusinessData, copy: GeneratedCopy): string {
  const hp = copy.homepage;
  const svcs = copy.servicesSection.services || [];
  const cta = copy.ctaSection;

  const servicesHtml = svcs
    .map(
      (s) => `
      <article class="card">
        <h3>${escapeHtml(s.name)}</h3>
        <p>${escapeHtml(s.description)}</p>
        <ul>${s.included.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
        <p class="meta"><strong>Benefit:</strong> ${escapeHtml(s.customerBenefit)}</p>
        <p class="meta"><strong>Pricing:</strong> ${escapeHtml(s.pricingNote)}</p>
        <a class="btn" href="#contact">${escapeHtml(s.ctaLabel)}</a>
      </article>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(biz.businessName)} | ${escapeHtml(biz.businessCategory)}</title>
  <style>
    :root { --bg: #faf7f2; --surface: #ffffff; --ink: #1f1b18; --muted: #5e564f; --accent: #b8502c; --border: #e5ddd2; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.6; }
    .wrap { max-width: 1080px; margin: 0 auto; padding: 2rem 1.25rem; }
    .hero { background: linear-gradient(135deg, #241e1a, #3b2d24); color: #faf7f2; padding: 3rem 2rem; border-radius: 18px; }
    .btn { display: inline-block; background: var(--accent); color: #fff; padding: 0.72rem 1.2rem; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 0.75rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem; margin-top: 1.5rem; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 1.4rem; }
    .meta { font-size: 0.9rem; color: var(--muted); }
  </style>
</head>
<body>
  <main class="wrap">
    <section class="hero">
      <p style="text-transform:uppercase;font-size:0.8rem;letter-spacing:0.08em;color:#f3b59c;">${escapeHtml(biz.businessCategory)} • ${escapeHtml(biz.businessLocation)}</p>
      <h1>${escapeHtml(hp.headline)}</h1>
      <p>${escapeHtml(hp.valueProposition)}</p>
      <p style="color:#dfd6cc;">${escapeHtml(hp.subheadline)}</p>
      <a class="btn" href="#contact">${escapeHtml(hp.primaryCta)}</a>
    </section>
    <section class="card" style="margin-top:2rem;">
      <h2>About ${escapeHtml(biz.businessName)}</h2>
      <p>${escapeHtml(hp.shortIntro)}</p>
      <ul>${hp.whyChooseUs.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>
      <p class="meta">${escapeHtml(hp.trustStatement)}</p>
    </section>
    <section style="margin-top:2rem;">
      <h2>Services &amp; Offerings</h2>
      <div class="grid">${servicesHtml}</div>
    </section>
    <section id="contact" class="card" style="margin-top:2rem;">
      <h2>${escapeHtml(cta.bannerHeadline)}</h2>
      <p>${escapeHtml(cta.bannerBody)}</p>
      <p><strong>Location:</strong> ${escapeHtml(cta.locationCta)}</p>
      <p><strong>Contact:</strong> ${escapeHtml(cta.contactPrompt)}</p>
      <p class="meta">${escapeHtml(cta.trustMessage)}</p>
    </section>
  </main>
</body>
</html>`;
}

export function localChatFallback(question: string, biz: BusinessData): string {
  const q = String(question || "").toLowerCase();
  const name = biz.businessName || "our business";
  const contact = biz.contactInfo || biz.email || "our front desk";
  const svcs = parseServices(biz.servicesOffered);

  if (/diagnos|cure|prescrib|symptom|guarantee|refund/.test(q)) {
    return `I cannot provide medical diagnoses, guarantees, or unverified policy claims. Please contact ${name} directly via ${contact}.`;
  }
  if (/hour|open|close|timing|time/.test(q)) {
    return biz.workingHours
      ? `${name}'s verified hours are: ${biz.workingHours}.`
      : `Working hours aren't listed on file yet—please contact ${contact}.`;
  }
  if (/where|location|address|reach|map/.test(q)) {
    return biz.businessLocation
      ? `We are located at: ${biz.businessLocation}.`
      : `Exact address details aren't listed yet—please contact ${contact}.`;
  }
  if (/price|cost|rate|fee|how much|discount|offer/.test(q)) {
    const p = biz.pricingInfo || `Exact pricing isn't listed here—please reach out to ${contact} for current rates.`;
    const o = biz.specialOffers ? ` Verified offer: ${biz.specialOffers}` : "";
    return `${p}${o}`;
  }
  if (/human|person|staff|call|phone|whatsapp|email/.test(q)) {
    return `You can speak directly with a representative at ${name} via ${contact}.`;
  }
  const tokens = q.match(/[a-z]{4,}/g) || [];
  const matched = svcs.filter((s) =>
    tokens.some((tok) => `${s.name} ${s.description} ${s.inclusions}`.toLowerCase().includes(tok))
  );
  if (matched.length || /service|menu|offer|book|order|recommend/.test(q)) {
    const list = (matched.length ? matched : svcs).map((s) => s.name).join(", ");
    return `Our verified offerings include: ${list || biz.businessDescription}. You can submit a request in the Book & Enquire section on this page.`;
  }
  return `I want to be transparent—I don't have verified information on that specific question for ${name}, and I never guess details. Please contact our team directly at ${contact}.`;
}
