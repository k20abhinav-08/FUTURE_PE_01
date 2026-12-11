import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import {
  ArrowLeft,
  Bell,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { BookingRecord, BusinessData, GeneratedCopy, PresetClient } from "../types";
import { TONE_LABELS, generateFallbackCopy, localChatFallback, normalizeTone } from "../utils/copyEngine";
import { CategoryThreeCanvas, getCategoryTheme } from "./CategoryThreeCanvas";

interface SampleWebsiteProps {
  presets: PresetClient[];
  studioBusiness: BusinessData;
  studioCopy: GeneratedCopy | null;
  onBackToStudio: () => void;
}

const BOOKINGS_STORAGE_KEY = "localcopy_bookings_v2";

function getInitials(name: string): string {
  return String(name || "LB")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

function parseHoursOpenNow(hoursText: string) {
  const match = String(hoursText || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return { known: false, isOpen: true, label: hoursText ? "Check Schedule" : "Confirm Hours" };
  const toMins = (h: string, m: string, ap: string) => {
    let hr = parseInt(h, 10) % 12;
    if (ap.toUpperCase() === "PM") hr += 12;
    return hr * 60 + parseInt(m, 10);
  };
  const start = toMins(match[1], match[2], match[3]);
  const end = toMins(match[4], match[5], match[6]);
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const isOpen = cur >= start && cur <= end;
  return { known: true, isOpen, label: isOpen ? "Open Now" : "Currently Closed" };
}

export function SampleWebsite({ presets, studioBusiness, studioCopy, onBackToStudio }: SampleWebsiteProps) {
  const [selectedClientKey, setSelectedClientKey] = useState<string>("__studio__");
  const [nowClock, setNowClock] = useState<Date>(() => new Date());

  // Determine active business & copy (either Studio live edits or selected preset)
  const { activeBiz, activeCopy } = useMemo(() => {
    if (selectedClientKey === "__studio__" && studioBusiness.businessName) {
      return {
        activeBiz: studioBusiness,
        activeCopy: studioCopy || generateFallbackCopy("all", studioBusiness, studioBusiness.brandTone),
      };
    }
    const found = presets.find((p) => p.id === selectedClientKey) || presets[0];
    if (!found) {
      return {
        activeBiz: studioBusiness,
        activeCopy: studioCopy || generateFallbackCopy("all", studioBusiness, studioBusiness.brandTone),
      };
    }
    const normalized: BusinessData = {
      ...found,
      servicesOffered: Array.isArray(found.servicesOffered)
        ? found.servicesOffered.join("\n")
        : String(found.servicesOffered || ""),
    };
    return {
      activeBiz: normalized,
      activeCopy: generateFallbackCopy("all", normalized, normalized.brandTone),
    };
  }, [selectedClientKey, studioBusiness, studioCopy, presets]);

  const theme = getCategoryTheme(activeBiz.businessCategory);
  const openStatus = parseHoursOpenNow(activeBiz.workingHours);

  // Smooth scrolling (Lenis) + subtle GSAP reveal
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
    let rafId = 0;
    const raf = (t: number) => {
      lenis.raf(t);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const ctx = gsap.context(() => {
      gsap.from(".gsap-section", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, rootRef);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      ctx.revert();
    };
  }, [selectedClientKey]);

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Booking State
  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const [bkName, setBkName] = useState("");
  const [bkContact, setBkContact] = useState("");
  const [bkService, setBkService] = useState("");
  const [bkDate, setBkDate] = useState(todayIso);
  const [bkTime, setBkTime] = useState("");
  const [bkNotes, setBkNotes] = useState("");
  const [bkFileNote, setBkFileNote] = useState("");
  const [bkErrors, setBkErrors] = useState<Record<string, string>>({});
  const [bookingBanner, setBookingBanner] = useState<{ status: BookingRecord["status"]; message: string } | null>(null);
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(BOOKINGS_STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  // Assistant State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<{ role: "bot" | "user"; text: string }[]>([]);

  useEffect(() => {
    setMessages([
      {
        role: "bot",
        text: `Hi! I'm the AI Customer Assistant for ${activeBiz.businessName}. I answer strictly using verified business details—ask me about services, hours, location, or booking.`,
      },
    ]);
  }, [activeBiz.businessName]);

  const submitBooking = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!bkName.trim()) errs.name = "Please enter your name.";
    if (!bkContact.trim() || bkContact.trim().length < 5) errs.contact = "Please enter a valid phone or email.";
    if (!bkService) errs.service = "Please choose a service.";
    if (!bkDate || bkDate < todayIso) errs.date = "Please pick today or a future date.";
    if (!bkTime) errs.time = "Please select a time slot.";

    setBkErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      businessName: activeBiz.businessName,
      customerName: bkName.trim(),
      customerContact: bkContact.trim(),
      service: bkService,
      date: bkDate,
      timeSlot: bkTime,
      notes: bkNotes.trim(),
    };

    let record: BookingRecord | null = null;
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 409) {
        setBookingBanner({
          status: "Unavailable",
          message: "That time slot is already booked. Please choose another available slot.",
        });
        return;
      }
      if (res.ok) {
        const data = await res.json();
        record = data.booking;
      }
    } catch {
      // Offline fallback below
    }

    if (!record) {
      const conflict = recentBookings.some(
        (b) =>
          b.businessName === payload.businessName &&
          b.date === payload.date &&
          b.timeSlot === payload.timeSlot &&
          b.status === "Confirmed"
      );
      if (conflict) {
        setBookingBanner({
          status: "Unavailable",
          message: "That slot is already reserved on this device. Please select another slot.",
        });
        return;
      }
      record = {
        ...payload,
        id: `BK-${recentBookings.length + 101}`,
        status: payload.notes ? "Requested" : "Confirmed",
      };
    }

    const updated = [record, ...recentBookings].slice(0, 10);
    setRecentBookings(updated);
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(updated));

    const msg =
      record.status === "Confirmed"
        ? `Reference ${record.id}: Confirmed for ${record.service} on ${record.date} at ${record.timeSlot}.`
        : `Reference ${record.id}: Request received for ${record.service} on ${record.date} at ${record.timeSlot}. Our team will confirm shortly.`;

    setBookingBanner({ status: record.status, message: msg });
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(`${activeBiz.businessName} — ${record.status}`, { body: msg });
    }
    setBkName("");
    setBkContact("");
    setBkNotes("");
    setBkFileNote("");
  };

  const askAssistant = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setChatInput("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, businessData: activeBiz }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "bot", text: data.reply }]);
        return;
      }
    } catch {
      // Offline fallback
    }
    setMessages((prev) => [...prev, { role: "bot", text: localChatFallback(trimmed, activeBiz) }]);
  };

  const startVoiceInput = () => {
    const SR =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SR) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SR as any)();
    rec.lang = "en-IN";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev: { results?: { 0?: { 0?: { transcript?: string } } } }) => {
      const text = ev.results?.[0]?.[0]?.transcript || "";
      if (text) setChatInput(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const phoneMatch = String(activeBiz.contactInfo || "").match(/\+?\d[\d\s-]{7,}/);
  const waNum = String(activeBiz.whatsapp || "").replace(/[^\d]/g, "");
  const hp = activeCopy.homepage;
  const svcs = activeCopy.servicesSection.services;
  const cta = activeCopy.ctaSection;

  return (
    <div ref={rootRef} className="min-h-screen bg-[#fdfaf6] text-stone-900">
      {/* Studio Switcher Top Strip */}
      <div className="bg-stone-950 text-stone-200 px-4 py-2 text-xs">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-orange-200">
              <Sparkles className="w-3 h-3" /> {theme.label}
            </span>
            <span className="hidden sm:inline text-stone-400">
              Displaying synced copy &amp; Three.js category backdrop
            </span>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="clientSwitcher" className="text-stone-400">
              Preview Client:
            </label>
            <select
              id="clientSwitcher"
              value={selectedClientKey}
              onChange={(e) => setSelectedClientKey(e.target.value)}
              className="rounded-lg bg-stone-800 border border-stone-700 px-2.5 py-1 text-xs text-white"
            >
              <option value="__studio__">Studio Active: {studioBusiness.businessName || "Current Draft"}</option>
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.businessName} ({p.businessCategory})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center gap-1 text-orange-300 hover:text-orange-200 font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Studio
            </button>
          </div>
        </div>
      </div>

      {/* Business Header */}
      <header className="sticky top-0 z-30 bg-[#fdfaf6]/90 backdrop-blur-md border-b border-stone-200">
        <div className="mx-auto max-w-6xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#b8502c] to-[#d67449] text-white font-serif font-bold grid place-items-center shadow-sm">
              {getInitials(activeBiz.businessName)}
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base leading-tight">{activeBiz.businessName}</div>
              <div className="text-xs text-stone-500 truncate max-w-[260px] sm:max-w-md">{activeBiz.businessLocation}</div>
            </div>
          </div>

          <nav className="flex items-center gap-5 text-sm font-semibold text-stone-700">
            <a href="#about-section" className="hover:text-[#b8502c]">
              About
            </a>
            <a href="#services-section" className="hover:text-[#b8502c]">
              Services
            </a>
            <a href="#booking-section" className="hover:text-[#b8502c]">
              Book &amp; Enquire
            </a>
          </nav>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              openStatus.known && !openStatus.isOpen ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {openStatus.label} &bull; {nowClock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-12">
        {/* Category-Themed Three.js Hero Card */}
        <section
          className={`gsap-section relative overflow-hidden rounded-3xl bg-gradient-to-br ${theme.bgGradient} text-white p-6 sm:p-10 lg:p-12 shadow-2xl`}
        >
          <CategoryThreeCanvas category={activeBiz.businessCategory} />

          <div className="relative z-10 grid gap-8 lg:grid-cols-[1.35fr_0.85fr] items-center">
            <div className="backdrop-blur-[2px] bg-black/25 rounded-2xl p-5 sm:p-6 border border-white/10">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider mb-3 ${theme.accentBadge}`}
              >
                {activeBiz.businessCategory}
              </span>
              <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">{hp.headline}</h1>
              <p className="mt-4 text-base sm:text-lg text-stone-100 font-medium">{hp.valueProposition}</p>
              <p className="mt-2 text-sm sm:text-base text-stone-200/90 max-w-xl">{hp.subheadline}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#booking-section"
                  className={`rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition ${theme.buttonClass}`}
                >
                  {hp.primaryCta}
                </a>
                <a
                  href="#services-section"
                  className="rounded-xl border border-white/35 bg-white/10 hover:bg-white/20 px-5 py-3 text-sm font-semibold text-white transition"
                >
                  {hp.secondaryCta}
                </a>
              </div>
              <p className="mt-3 text-xs text-stone-200/85">{hp.ctaHelperText}</p>
            </div>

            <aside className="rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 p-5 space-y-3.5 text-sm">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-200 block">Location</span>
                <span className="text-stone-100">{activeBiz.businessLocation || "Not provided"}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-200 block">
                  Verified Hours
                </span>
                <span className="text-stone-100">{activeBiz.workingHours || "Contact store to confirm hours"}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-200 block">
                  Direct Contact
                </span>
                <span className="text-stone-100">{activeBiz.contactInfo || "Use enquiry form below"}</span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-200 block">
                  Active Tone
                </span>
                <span className="text-stone-100">
                  {activeCopy.appliedTone || TONE_LABELS[normalizeTone(activeBiz.brandTone)]}
                </span>
              </div>
            </aside>
          </div>
        </section>

        {/* About & Why Choose Us */}
        <section id="about-section" className="gsap-section space-y-5">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">Why Neighbours Choose Us</h2>
            <p className="mt-2 text-stone-600 max-w-3xl">{hp.shortIntro}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm space-y-3">
              <h3 className="font-serif text-lg font-bold">What Sets Us Apart</h3>
              <ul className="space-y-2.5">
                {hp.whyChooseUs.map((item, i) => (
                  <li key={i} className="rounded-xl bg-[#faf7f2] border border-stone-200 px-3.5 py-2.5 text-sm">
                    {item}
                  </li>
                ))}
              </ul>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-900">
                {hp.trustStatement}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <h3 className="font-serif text-lg font-bold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#b8502c]" />
                  Verified Location &amp; Promise
                </h3>
                <p className="text-sm text-stone-700">{cta.locationCta}</p>
                <p className="text-sm text-stone-600">{cta.trustMessage}</p>
                <p className="text-sm font-semibold text-[#9b3f20]">{cta.urgencyCta}</p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-3">
                {phoneMatch && (
                  <a
                    href={`tel:${phoneMatch[0].replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call {phoneMatch[0].trim()}
                  </a>
                )}
                {activeBiz.email && activeBiz.email.includes("@") && (
                  <a
                    href={`mailto:${activeBiz.email}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2 text-xs font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5" /> Email Us
                  </a>
                )}
                {waNum && (
                  <a
                    href={`https://wa.me/${waNum}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#246151] hover:bg-[#1b4b3e] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Services & Products */}
        <section id="services-section" className="gsap-section space-y-5">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">Services &amp; Offerings</h2>
            <p className="text-sm text-stone-600">
              Clear descriptions, verified inclusions, and transparent pricing notes—never fabricated.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {svcs.map((svc, idx) => (
              <article
                key={idx}
                className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="font-serif text-xl font-bold text-stone-900">{svc.name}</h3>
                  <p className="mt-2 text-sm text-stone-700">{svc.description}</p>
                  <ul className="mt-3 list-disc pl-5 text-xs sm:text-sm text-stone-600 space-y-1">
                    {svc.included.map((inc, i) => (
                      <li key={i}>{inc}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl bg-[#f4eee6] p-3 text-xs text-stone-700 space-y-1">
                    <div>
                      <strong>Benefit:</strong> {svc.customerBenefit}
                    </div>
                    <div>
                      <strong>Pricing:</strong> {svc.pricingNote}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBkService(svc.name);
                      document.getElementById("booking-section")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="w-full rounded-xl bg-[#b8502c] hover:bg-[#9b3f20] py-2.5 text-sm font-semibold text-white transition"
                  >
                    {svc.ctaLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Booking & Enquiry */}
        <section id="booking-section" className="gsap-section space-y-5 pb-12">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">{cta.bannerHeadline}</h2>
            <p className="text-sm text-stone-600 mt-1">{cta.bannerBody}</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] items-start">
            <form onSubmit={submitBooking} noValidate className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Name *</label>
                  <input
                    type="text"
                    value={bkName}
                    onChange={(e) => setBkName(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder="Full name"
                  />
                  {bkErrors.name && <span className="text-xs text-red-700">{bkErrors.name}</span>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone or Email *</label>
                  <input
                    type="text"
                    value={bkContact}
                    onChange={(e) => setBkContact(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder="+91... or email"
                  />
                  {bkErrors.contact && <span className="text-xs text-red-700">{bkErrors.contact}</span>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Select Service / Offering *</label>
                  <select
                    value={bkService}
                    onChange={(e) => setBkService(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Choose a service...</option>
                    {svcs.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {bkErrors.service && <span className="text-xs text-red-700">{bkErrors.service}</span>}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred Date *</label>
                  <input
                    type="date"
                    min={todayIso}
                    value={bkDate}
                    onChange={(e) => setBkDate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  {bkErrors.date && <span className="text-xs text-red-700">{bkErrors.date}</span>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Available Time Slot *</label>
                  <select
                    value={bkTime}
                    onChange={(e) => setBkTime(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Select slot...</option>
                    {["09:00 AM", "11:00 AM", "01:30 PM", "04:00 PM", "06:30 PM"].map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  {bkErrors.time && <span className="text-xs text-red-700">{bkErrors.time}</span>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Optional Notes</label>
                  <textarea
                    rows={2}
                    value={bkNotes}
                    onChange={(e) => setBkNotes(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    placeholder="Custom grind, print specifications, dietary preference..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Optional Reference Attachment (.txt, .pdf, image)</label>
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setBkFileNote(f ? `Attached: ${f.name} (${Math.ceil(f.size / 1024)} KB)` : "");
                    }}
                    className="text-xs"
                  />
                  {bkFileNote && <span className="block text-xs text-stone-600 mt-1">{bkFileNote}</span>}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="submit"
                  className="rounded-xl bg-[#b8502c] hover:bg-[#9b3f20] px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
                >
                  Submit Request
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!("Notification" in window)) return;
                    const perm = await Notification.requestPermission();
                    setBookingBanner({
                      status: "Requested",
                      message:
                        perm === "granted"
                          ? "Booking browser alerts enabled!"
                          : "Notification permission was not granted.",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  <Bell className="w-3.5 h-3.5" /> Enable Booking Alerts
                </button>
              </div>

              {bookingBanner && (
                <div
                  className={`rounded-xl p-3.5 text-sm border ${
                    bookingBanner.status === "Confirmed"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : bookingBanner.status === "Unavailable"
                      ? "bg-rose-50 border-rose-200 text-rose-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  <strong>Status: {bookingBanner.status}</strong>
                  <p className="mt-0.5 text-xs sm:text-sm">{bookingBanner.message}</p>
                </div>
              )}
            </form>

            <aside className="rounded-2xl bg-white border border-stone-200 p-6 shadow-sm space-y-4">
              <h3 className="font-serif text-lg font-bold">How Booking Works</h3>
              <p className="text-sm text-stone-700">{cta.bookingPrompt}</p>
              <p className="text-sm text-stone-600">{cta.contactPrompt}</p>

              <div className="border-t border-stone-200 pt-3 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Recent Requests on This Device
                </h4>
                {!recentBookings.length ? (
                  <p className="text-xs text-stone-500">No requests submitted yet.</p>
                ) : (
                  recentBookings.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl bg-[#faf7f2] border border-stone-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-stone-900">{b.service}</div>
                        <div className="text-stone-500">
                          {b.date} at {b.timeSlot} &bull; {b.customerName}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 font-bold">
                        {b.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>
        </section>
      </main>

      {/* Responsible AI Assistant Floating Button & Drawer */}
      <button
        type="button"
        onClick={() => setChatOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-stone-950 hover:bg-stone-800 text-white px-5 py-3.5 text-sm font-bold shadow-2xl transition"
      >
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
        AI Customer Assistant
      </button>

      {chatOpen && (
        <aside
          role="dialog"
          aria-label="AI Customer Assistant"
          className="fixed bottom-20 right-5 z-50 w-[min(390px,calc(100vw-2rem))] max-h-[74vh] rounded-2xl bg-white border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-stone-950 text-white px-4 py-3 flex items-start justify-between gap-2">
            <div>
              <div className="font-bold text-sm">AI Customer Assistant</div>
              <div className="text-[11px] text-orange-200">
                AI-powered &bull; Verified business facts only (never invents prices)
              </div>
            </div>
            <button type="button" onClick={() => setChatOpen(false)} aria-label="Close assistant">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2 bg-[#f4eee6] border-b border-stone-200 flex flex-wrap gap-1.5">
            {[
              ["Services & Menu", "What services or items do you offer?"],
              ["Hours", "What are your opening hours?"],
              ["Location", "Where are you located?"],
              ["Pricing", "What is your pricing?"],
              ["Human Contact", "I want to speak to a human representative."],
            ].map(([label, query]) => (
              <button
                key={label}
                type="button"
                onClick={() => askAssistant(query)}
                className="rounded-full bg-white border border-stone-300 px-2.5 py-1 text-[11px] font-semibold hover:border-[#b8502c]"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[210px]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[86%] rounded-xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${
                  m.role === "user" ? "ml-auto bg-[#b8502c] text-white" : "bg-[#f4eee6] text-stone-900"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(chatInput);
            }}
            className="p-2.5 border-t border-stone-200 flex gap-1.5 bg-white"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about services, hours, booking..."
              className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={startVoiceInput}
              title="Voice Input (Web Speech API)"
              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-stone-700 hover:bg-stone-50"
            >
              <Mic className={`w-4 h-4 ${listening ? "text-red-600 animate-pulse" : ""}`} />
            </button>
            <button type="submit" className="rounded-lg bg-[#b8502c] px-3 py-1.5 text-white">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}
