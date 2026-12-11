export type ToneKey = "friendly" | "professional" | "confident";

export interface BusinessData {
  businessName: string;
  businessCategory: string;
  brandTone: ToneKey;
  businessLocation: string;
  businessDescription: string;
  servicesOffered: string;
  targetAudience: string;
  usp: string;
  customerBenefits: string;
  contactInfo: string;
  workingHours: string;
  businessExperience: string;
  pricingInfo: string;
  specialOffers: string;
  email: string;
  whatsapp: string;
  customerPreferences: string;
  brandPersonality: string;
}

export interface PresetClient extends Omit<BusinessData, "servicesOffered"> {
  id: string;
  isRealSampleClient: boolean;
  badge: string;
  servicesOffered: string[] | string;
}

export interface HomepageCopy {
  headline: string;
  valueProposition: string;
  subheadline: string;
  shortIntro: string;
  whyChooseUs: string[];
  trustStatement: string;
  primaryCta: string;
  secondaryCta: string;
  ctaHelperText: string;
}

export interface ServiceItem {
  name: string;
  description: string;
  included: string[];
  customerBenefit: string;
  pricingNote: string;
  ctaLabel: string;
}

export interface ServicesSectionCopy {
  services: ServiceItem[];
  reasonsToChoose: string[];
}

export interface CtaSectionCopy {
  bannerHeadline: string;
  bannerBody: string;
  primaryButton: string;
  secondaryButton: string;
  contactPrompt: string;
  bookingPrompt: string;
  locationCta: string;
  trustMessage: string;
  urgencyCta: string;
}

export interface GeneratedCopy {
  homepage: HomepageCopy;
  servicesSection: ServicesSectionCopy;
  ctaSection: CtaSectionCopy;
  appliedTone: string;
  appliedToneKey: ToneKey;
  variationIndex?: number;
  missingInfoChecklist: string[];
}

export interface SavedDraft {
  businessData: BusinessData;
  generatedCopy: GeneratedCopy;
  savedAt: string;
}

export interface BookingRecord {
  id: string;
  businessName: string;
  customerName: string;
  customerContact: string;
  service: string;
  date: string;
  timeSlot: string;
  notes?: string;
  status: "Confirmed" | "Requested" | "Unavailable";
  createdAt?: string;
}

export interface PromptTemplatesJson {
  templates: Record<
    string,
    {
      id: string;
      title: string;
      description: string;
      template: string;
    }
  >;
}
