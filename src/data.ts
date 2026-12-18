import rawPosts from "./posts.json";
import rawSeo from "./seo.json";
import rawServices from "./services.json";

export const SITE_URL = "https://www.soundville.in";
export const PHONE = "+91-9870287980";
export const PHONE_DISPLAY = "+91 98702 87980";
export const PHONE_TEL = "+919870287980";
export const PHONE_ALT = "+91-8700462072";
export const PHONE_ALT_TEL = "+918700462072";
export const EMAIL = "info@soundville.in";
export const EMAIL_ALT = "mailsoundville@gmail.com";
export const ADDRESS_NEW = "F-44, First Floor, Sector 8, Noida 201301";
export const ADDRESS_OLD = "Shop No. 36, B1A, First Floor, Sector 51, Noida 201301";
export const FACEBOOK_URL = "https://www.facebook.com/SoundvilleStudio1";
export const INSTAGRAM_URL = "https://www.instagram.com/soundville_studio/";
export const MAPS =
  "https://www.google.com/maps/search/?api=1&query=F-44+First+Floor+Sector+8+Noida+201301";
export const MAP_EMBED =
  "https://maps.google.com/maps?q=F-44%20First%20Floor%20Sector%208%20Noida%20201301&z=15&output=embed";

export function toTelHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function toWhatsAppNumber(phone: string) {
  return phone.replace(/\D/g, "") || "919870287980";
}

export const img = {
  // Local studio photography (also used as offline fallbacks)
  logo: "/images/logo.png",
  hero: "/images/hero-cinema.jpg",
  listening: "/images/listening.jpg",
  showroom: "/images/showroom.jpg",
  acoustic: "/images/acoustic.jpg",
  commercial: "/images/commercial.jpg",

  // Original live soundville.in page imagery
  homeTheatreInstall: "https://www.soundville.in/wp-content/uploads/2026/06/img-1024x683.jpg",
  homeMultiRoom: "https://www.soundville.in/wp-content/uploads/2026/06/drggg.png",
  homeCommercial: "https://www.soundville.in/wp-content/uploads/2026/06/04_59_11-PM-1024x683.png",

  servicesCinema: "https://www.soundville.in/wp-content/uploads/2024/10/784-1.jpg",
  servicesHifi: "https://www.soundville.in/wp-content/uploads/2024/10/31014.jpg",
  servicesMultiRoom: "https://www.soundville.in/wp-content/uploads/2024/10/32054.jpg",

  cinemaFriends:
    "https://www.soundville.in/wp-content/uploads/2025/08/group-friends-watching-tv-match-championship-sport-games-scaled.webp",
  cinemaGaming:
    "https://www.soundville.in/wp-content/uploads/2025/08/it-team-play-video-games-console-while-relaxing-after-work-scaled.webp",
  cinemaRoom:
    "https://www.soundville.in/wp-content/uploads/2025/08/modern-home-theater-room-with-plush-seating-large-screen-scaled.webp",

  providerVinyl:
    "https://www.soundville.in/wp-content/uploads/2025/08/woman-digital-disconnecting-home-by-listening-music-vinyl-scaled.webp",
  providerCouple:
    "https://www.soundville.in/wp-content/uploads/2025/08/portrait-young-couple-listening-vinyl-records-home-enjoying-music-copy-space-scaled.webp",
  providerSpeaker:
    "https://www.soundville.in/wp-content/uploads/2025/08/young-man-choosing-music-speaker-his-home-electronics-store-scaled.webp",

  frame1: "https://www.soundville.in/wp-content/uploads/2024/12/Frame-1-2-1.png",
  frame2: "https://www.soundville.in/wp-content/uploads/2024/12/Frame-1-3-1.png",
  frame3: "https://www.soundville.in/wp-content/uploads/2024/12/Frame-1-4-1.png",

  // Supporting editorial photography for text-only live pages
  living:
    "https://images.pexels.com/photos/6580378/pexels-photo-6580378.jpeg?auto=compress&cs=tinysrgb&w=1800",
  lounge:
    "https://images.pexels.com/photos/40757502/pexels-photo-40757502.jpeg?auto=compress&cs=tinysrgb&w=1800",
  projection:
    "https://images.pexels.com/photos/13348768/pexels-photo-13348768.jpeg?auto=compress&cs=tinysrgb&w=1800",
  hotel:
    "https://images.pexels.com/photos/19689227/pexels-photo-19689227.jpeg?auto=compress&cs=tinysrgb&w=1800",
  restaurant:
    "https://images.pexels.com/photos/19947936/pexels-photo-19947936.jpeg?auto=compress&cs=tinysrgb&w=1800",
};

export type BuiltinServiceKey =
  | "solutions"
  | "cinema"
  | "sound"
  | "provider"
  | "design"
  | "commercial"
  | "luxury"
  | "system";

export type ServiceSection = {
  id: string;
  kicker: string;
  heading: string;
  body: string;
  bullets: string[];
  variant: "paper" | "cream" | "dark";
};

export type ServiceFaq = { q: string; a: string };

export type ServicePageRecord = {
  id: string;
  builtinKey: string;
  customized: boolean;
  slug: string;
  path: string;
  nav: string;
  order: number;
  showInNav: boolean;
  status: "published" | "draft";
  theme: "light" | "dark";
  eyebrow: string;
  title: string;
  summary: string;
  introText: string;
  heroImage: string;
  galleryImages: string[];
  sections: ServiceSection[];
  contentHtml: string;
  faqs: ServiceFaq[];
  ctaKicker: string;
  ctaTitle: string;
  ctaCopy: string;
  ctaAction: string;
};

export const initialServices = rawServices as ServicePageRecord[];

export type BlogTerm = {
  id?: number;
  name: string;
  slug: string;
  path: string;
};

export type BlogPost = {
  id: string;
  slug: string;
  path: string;
  permalink: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  date: string;
  publishedDate: string;
  publishedAt?: string;
  isoDate: string;
  modifiedDate: string;
  author: string;
  status: "published" | "draft";
  categories: BlogTerm[];
  tags: BlogTerm[];
  image: string;
  imageAlt: string;
  excerpt: string;
  content: string;
};

export const initialPosts = rawPosts as BlogPost[];

export function buildBlogCategories(list: BlogPost[]) {
  const map = new Map<string, BlogTerm & { count: number }>();
  for (const post of list) {
    for (const cat of post.categories) {
      const existing = map.get(cat.path);
      if (existing) existing.count += 1;
      else map.set(cat.path, { ...cat, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function buildBlogTags(list: BlogPost[]) {
  const map = new Map<string, BlogTerm & { count: number }>();
  for (const post of list) {
    for (const tag of post.tags || []) {
      const existing = map.get(tag.slug);
      if (existing) existing.count += 1;
      else map.set(tag.slug, { ...tag, count: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export type SeoPageType =
  | "page"
  | "service"
  | "blog"
  | "product"
  | "product-category"
  | "blog-category"
  | "tag"
  | "archive"
  | "custom";

export type SeoEntry = {
  id: string;
  url: string;
  pageType: SeoPageType;
  label: string;
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  metaKeywords: string;
  liveTags: string[];
  robots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  scrapedFromLive: boolean;
  edited?: boolean;
  updatedAt?: string;
};

export const initialSeo = rawSeo as SeoEntry[];

export type ContactStatus = "new" | "contacted" | "scheduled" | "closed";

export type ContactEnquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  city: string;
  message: string;
  source: string;
  status: ContactStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
};

export type ContactInfo = {
  phone: string;
  phoneAlt: string;
  email: string;
  emailAlt: string;
  addressNew: string;
  addressOld: string;
  oldLandmark: string;
  mapsUrl: string;
  mapEmbedUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  announcement: string;
};

export const defaultContactInfo: ContactInfo = {
  phone: PHONE,
  phoneAlt: PHONE_ALT,
  email: EMAIL,
  emailAlt: EMAIL_ALT,
  addressNew: ADDRESS_NEW,
  addressOld: ADDRESS_OLD,
  oldLandmark: "Near IDBI Bank",
  mapsUrl: MAPS,
  mapEmbedUrl: MAP_EMBED,
  facebookUrl: FACEBOOK_URL,
  instagramUrl: INSTAGRAM_URL,
  announcement: `We’ve moved to a bigger space! New address: ${ADDRESS_NEW}. Same team, same passion.`,
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "superadmin" | "admin" | "editor";
  isTemporary?: boolean;
};

/** Exact "The Soundville Standard" from https://www.soundville.in/ */
export const standards = [
  {
    num: "01",
    title: "Design",
    copy: "We firmly believe that professional expertise is key to developing and delivering exceptional solutions for our clients. Clients can rely on us to handle turnkey projects with confidence.",
  },
  {
    num: "02",
    title: "Experience",
    copy: "Our expertise is built on successfully delivering numerous implementations of integrated audio, video, and control environments.",
  },
  {
    num: "03",
    title: "Reliability",
    copy: "Our team of professionals selects the finest and most respected brands to meet your needs, making us a trusted one-stop destination for exceptional sound solutions.",
  },
  {
    num: "04",
    title: "Consulting",
    copy: "We specialize in offering consultancy services, guiding clients on the solutions best suited for their office and home spaces.",
  },
];

/** Exact "Brands" dropdown entries and URLs from https://www.soundville.in/ */
export const brands = [
  {
    name: "Bowers & Wilkins",
    nav: "B&W",
    shopBrand: "B&W",
    filterSlug: "bw",
    path: "/shop/?filter_brand=bw",
    origin: "Worthing, England",
    role: "600 Series, Mini Theatre & architectural",
    copy: "From the 600 Series Anniversary Edition and MT-50 Mini Theatre to discreet in-ceiling and in-wall Flexible series speakers, Bowers & Wilkins brings reference clarity to cinema and whole-home installations.",
  },
  {
    name: "Denon",
    nav: "DENON",
    shopBrand: "DENON",
    filterSlug: "denon",
    path: "/shop/?filter_brand=denon",
    origin: "Japan",
    role: "AV receivers, amplifiers, CD/SACD, turntables & HEOS",
    copy: "X Series and S Series AV receivers, integrated amplifiers, CD/SACD players, turntables, mini systems and HEOS multi-room components engineered for synchronized home cinema and hi-fi performance.",
  },
  {
    name: "Fyne Audio",
    nav: "FYNE AUDIO",
    shopBrand: "FYNE AUDIO",
    filterSlug: "fyne-audio",
    path: "/shop/?filter_brand=fyne-audio",
    origin: "Scotland, UK",
    role: "F1, F700, F500, F300, Vintage & subwoofers",
    copy: "IsoFlare point-source drivers, BassTrax porting and handcrafted UK cabinets spanning the F1, F700, F500, F500SP, F57SP, F300, F300i, Vintage and Vintage Classic series.",
  },
  {
    name: "MartinLogan",
    nav: "MARTIN LOGAN",
    shopBrand: "MARTIN LOGAN",
    filterSlug: "martin-logan",
    path: "/shop/?filter_brand=martin-logan",
    origin: "Lawrence, USA",
    role: "Electrostatic speakers & subwoofers",
    copy: "Electrostatic loudspeakers, center channels, ElectroMotion series, and Dynamo and BalancedForce subwoofers — from flagship Neolith to compact architectural bass.",
  },
  {
    name: "SVS",
    nav: "SVS",
    shopBrand: "SVS",
    filterSlug: "svs",
    path: "/shop/?filter_brand=svs",
    origin: "Youngstown, USA",
    role: "SoundPath cables, wireless adapters & isolation",
    copy: "SoundPath Ultra speaker cables, balanced XLR, optical, HDMI and stereo RCA interconnects, wireless audio adapters and subwoofer isolation systems.",
  },
  {
    name: "Totem",
    nav: "TOTEM",
    shopBrand: "TOTEM",
    filterSlug: "totem",
    path: "/shop/?filter_brand=totem",
    origin: "Montreal, Canada",
    role: "Compact acoustic loudspeakers",
    copy: "Compact Canadian loudspeakers including Kin Play Mini and KIN Solo, delivering musical scale and clarity without visual weight.",
  },
];

/** Exact client quotes from https://www.soundville.in/about-us/ */
export const testimonials = [
  {
    quote:
      "An experience centre and a level of knowledge you simply don't find elsewhere. Real mental satisfaction for a music lover.",
    by: "Long-standing client, Noida",
  },
  {
    quote:
      "Courteous, deeply knowledgeable, and honest about what actually suits your room. Still enjoying the amp Sid recommended.",
    by: "Home cinema owner",
  },
  {
    quote:
      "Excellent service every time, a great collection, and genuinely competitive. I recommend Soundville without hesitation.",
    by: "Repeat customer",
  },
];

export const ticker = [
  "Home Theatre",
  "Home Theatre System",
  "Luxury Home Cinema",
  "Dolby Atmos",
  "4K Projection",
  "Multi-Room Audio",
  "Commercial Sound",
  "Acoustic Calibration",
  "Home Theatre Design",
  "Noida · Delhi NCR",
];
