import type { AppState, GeoPoint, PhotoItem, PublicCafe, UserProfile } from "@/types/coffee";
import { offsetPoint } from "./geo";

const SEED_TIME = 1766760000000;

/** Default center: Gulshan 2 / Banani, Dhaka (replaced automatically when real GPS locks) */
export const DEFAULT_CENTER: GeoPoint = {
  lat: 23.7937,
  lng: 90.4066,
  accuracyMeters: 25,
  updatedAt: SEED_TIME,
};

const PHOTO_POOL = {
  rafi: "/images/peer-rafi.jpg",
  farhana: "/images/peer-farhana.jpg",
  tanvir: "/images/peer-tanvir.jpg",
  nabila: "/images/peer-nabila.jpg",
  table: "/images/coffee-table.jpg",
  cafe: "/images/cafe-interior.jpg",
};

/**
 * Clean minimalist editorial SVG lifestyle cards so every demo profile
 * carries 10–12 distinct gallery frames with zero 404s.
 */
function makeVibeCard(
  title: string,
  subtitle: string,
  bgFrom: string,
  bgTo: string,
  accent: string,
  symbol: string
): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgFrom}"/>
        <stop offset="100%" stop-color="${bgTo}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="38%" r="52%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="600" height="800" fill="url(#g)"/>
    <rect width="600" height="800" fill="url(#glow)"/>
    <rect x="44" y="44" width="512" height="712" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.18" stroke-width="2"/>
    <circle cx="300" cy="340" r="140" fill="${accent}" fill-opacity="0.12"/>
    <text x="300" y="378" text-anchor="middle" font-size="108" font-family="Segoe UI Emoji, Apple Color Emoji, sans-serif">${symbol}</text>
    <text x="300" y="592" text-anchor="middle" fill="#F8FAFC" font-size="38" font-weight="700" font-family="system-ui, -apple-system, sans-serif">${esc(title)}</text>
    <text x="300" y="642" text-anchor="middle" fill="#CBD5E1" font-size="22" font-family="system-ui, sans-serif">${esc(subtitle)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function buildDemoGallery(
  id: string,
  heroUrl: string,
  captions: Array<{ label: string; sub: string; emoji: string; from: string; to: string; accent: string }>
): PhotoItem[] {
  const base: PhotoItem[] = [
    { id: `${id}_p1`, url: heroUrl, caption: "Café Portrait", exifStripped: true },
    { id: `${id}_p2`, url: PHOTO_POOL.table, caption: "Morning table & latte art", exifStripped: true },
    { id: `${id}_p3`, url: PHOTO_POOL.cafe, caption: "Favorite quiet corner", exifStripped: true },
  ];
  captions.forEach((c, idx) => {
    base.push({
      id: `${id}_v${idx + 1}`,
      url: makeVibeCard(c.label, c.sub, c.from, c.to, c.accent, c.emoji),
      caption: c.label,
      exifStripped: true,
    });
  });
  return base.slice(0, 12);
}

export function buildSampleGalleryForUser(): PhotoItem[] {
  return buildDemoGallery("me", PHOTO_POOL.table, [
    { label: "Specialty Roast", sub: "Weekend coffee ritual", emoji: "☕", from: "#0F172A", to: "#1E293B", accent: "#F06A3F" },
    { label: "Golden Hour Walk", sub: "Camera always in bag", emoji: "📸", from: "#111827", to: "#334155", accent: "#38BDF8" },
    { label: "Bookshop Corner", sub: "Fiction & warm espresso", emoji: "📚", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
    { label: "Rainy Afternoon", sub: "Best time for cappuccino", emoji: "🌧️", from: "#1E293B", to: "#0F172A", accent: "#818CF8" },
    { label: "City Cycling", sub: "Morning rides before 7 AM", emoji: "🚲", from: "#18181B", to: "#27272A", accent: "#FBBF24" },
    { label: "Vinyl & Jazz", sub: "Slow Sunday playlists", emoji: "🎵", from: "#31102F", to: "#111827", accent: "#F472B6" },
    { label: "Street Food Hunt", sub: "Finding hidden local spots", emoji: "🍜", from: "#431407", to: "#1C1917", accent: "#FB923C" },
    { label: "Travel Sketchbook", sub: "Mountains over malls", emoji: "🧭", from: "#083344", to: "#0F172A", accent: "#22D3EE" },
    { label: "Cold Brew Season", sub: "Ice, citrus & sunshine", emoji: "🧊", from: "#0F172A", to: "#1E3A5F", accent: "#60A5FA" },
  ]);
}

export function buildCafesAround(center: GeoPoint): PublicCafe[] {
  const t = center.updatedAt || SEED_TIME;
  return [
    {
      id: "cafe_1",
      name: "Roastery Table Café",
      area: "Gulshan Avenue",
      rating: 4.8,
      openUntil: "11:00 PM",
      tag: "Public • Well-lit",
      location: offsetPoint(center, 0.9, 0.5, t),
    },
    {
      id: "cafe_2",
      name: "North End Espresso Bar",
      area: "Banani Road 11",
      rating: 4.7,
      openUntil: "10:30 PM",
      tag: "Public • Cozy seating",
      location: offsetPoint(center, 1.8, -0.7, t),
    },
    {
      id: "cafe_3",
      name: "Bean & Banyan Lounge",
      area: "Baridhara Park Edge",
      rating: 4.9,
      openUntil: "11:30 PM",
      tag: "Public • Outdoor deck",
      location: offsetPoint(center, 2.6, 1.65, t),
    },
    {
      id: "cafe_4",
      name: "Canvas Pour Over",
      area: "Dhanmondi Lake Side",
      rating: 4.8,
      openUntil: "10:00 PM",
      tag: "Public • Quiet corner",
      location: offsetPoint(center, 4.9, 2.6, t),
    },
  ];
}

export function buildPeersAround(center: GeoPoint): UserProfile[] {
  const now = center.updatedAt || SEED_TIME;
  const specs: Array<{
    id: string;
    name: string;
    nameBn: string;
    age: number;
    area: string;
    areaBn: string;
    bio: string;
    bioBn: string;
    coffeePreference: UserProfile["coffeePreference"];
    hobbies: string[];
    hobbiesBn: string[];
    hero: string;
    distKm: number;
    bearing: number;
    mood: UserProfile["mood"];
    minutes: number;
    vibes: Array<{ label: string; sub: string; emoji: string; from: string; to: string; accent: string }>;
  }> = [
    {
      id: "peer_rafi",
      name: "Rafi Ahmed",
      nameBn: "রাফি আহমেদ",
      age: 26,
      area: "Banani Road 11",
      areaBn: "বনানী ১১",
      bio: "Product designer & coffee enthusiast. Hate drinking coffee alone — skip the texting and let's share a quick latte in person.",
      bioBn: "প্রোডাক্ট ডিজাইনার ও কফি লাভার। একা কফি খেতে ভালো লাগে না—কোনো চ্যাট ছাড়া সরাসরি এক কাপ লাটে খেতে চাই।",
      coffeePreference: "latte",
      hobbies: ["Photography", "Café Hopping", "Cycling", "Startups", "Traveling"],
      hobbiesBn: ["ফটোগ্রাফি", "কফি এক্সপ্লোর", "সাইক্লিং", "স্টার্টআপ", "ভ্রমণ"],
      hero: PHOTO_POOL.rafi,
      distKm: 1.8,
      bearing: 0.72,
      mood: "casual",
      minutes: 45,
      vibes: [
        { label: "Camera Walk", sub: "35mm street frames", emoji: "📷", from: "#0F172A", to: "#1E293B", accent: "#F06A3F" },
        { label: "Morning Ride", sub: "Sunrise cycling loop", emoji: "🚴", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Design Desk", sub: "Minimal UI & notebooks", emoji: "✏️", from: "#18181B", to: "#27272A", accent: "#94A3B8" },
        { label: "Rainy Brew", sub: "Evenings off screen", emoji: "☕", from: "#1E293B", to: "#334155", accent: "#FB923C" },
        { label: "Hill Tracks", sub: "Weekend mountain trails", emoji: "⛰️", from: "#083344", to: "#0F172A", accent: "#22D3EE" },
        { label: "Acoustic Nights", sub: "Indie playlists", emoji: "🎸", from: "#31102F", to: "#111827", accent: "#F472B6" },
        { label: "Bakery Stops", sub: "Almond croissants", emoji: "🥐", from: "#431407", to: "#1C1917", accent: "#FBBF24" },
        { label: "City Skyline", sub: "Rooftop golden hour", emoji: "🌆", from: "#1E1B4B", to: "#0F172A", accent: "#818CF8" },
        { label: "Weekend Chess", sub: "Always down for a game", emoji: "♟️", from: "#111827", to: "#1F2937", accent: "#E2E8F0" },
      ],
    },
    {
      id: "peer_farhana",
      name: "Farhana Rahman",
      nameBn: "ফারহানা রহমান",
      age: 24,
      area: "Gulshan 2",
      areaBn: "গুলশান ২",
      bio: "Books, classic cinema, and window-seat cappuccinos. Looking to meet someone new for a calm afternoon coffee today.",
      bioBn: "বই পড়া, পুরানো সিনেমা আর জানালার পাশে বসে ক্যাপুচিনো। আজ বিকেলে নতুন কারো সাথে কফি খেতে ইচ্ছে করছে।",
      coffeePreference: "cappuccino",
      hobbies: ["Reading", "Movies", "Art & Design", "Music", "Cooking"],
      hobbiesBn: ["বই পড়া", "সিনেমা", "আর্ট ও ডিজাইন", "গান শোনা", "রান্না"],
      hero: PHOTO_POOL.farhana,
      distKm: 3.1,
      bearing: -0.95,
      mood: "deep_talks",
      minutes: 55,
      vibes: [
        { label: "Paperback Club", sub: "Fiction & memoirs", emoji: "📖", from: "#18181B", to: "#334155", accent: "#FBBF24" },
        { label: "Art Gallery", sub: "Watercolors & sketching", emoji: "🎨", from: "#31102F", to: "#111827", accent: "#F472B6" },
        { label: "Film Classics", sub: "Slow Sunday cinema", emoji: "🎬", from: "#0F172A", to: "#1E293B", accent: "#60A5FA" },
        { label: "Home Baking", sub: "Cinnamon rolls & cocoa", emoji: "🧁", from: "#431407", to: "#1C1917", accent: "#FB923C" },
        { label: "Plant Corner", sub: "Balcony garden calm", emoji: "🌿", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Cafe Journals", sub: "Fountain pen notes", emoji: "🖋️", from: "#1E293B", to: "#0F172A", accent: "#CBD5E1" },
        { label: "Ocean Trips", sub: "Coastal mornings", emoji: "🌊", from: "#083344", to: "#0F172A", accent: "#38BDF8" },
        { label: "Vinyl Classics", sub: "Lofi & acoustics", emoji: "🎧", from: "#1E1B4B", to: "#111827", accent: "#A78BFA" },
        { label: "Sunset Tea", sub: "Warm terrace breeze", emoji: "🌇", from: "#451A03", to: "#0F172A", accent: "#F06A3F" },
      ],
    },
    {
      id: "peer_tanvir",
      name: "Tanvir Hasan",
      nameBn: "তানভীর হাসান",
      age: 28,
      area: "Baridhara",
      areaBn: "বারিধারা",
      bio: "Photographer & remote developer taking a cold brew break. Free for the next 40 minutes around Baridhara or Gulshan.",
      bioBn: "ফটোগ্রাফার ও রিমোট ডেভেলপার। কাজের ফাঁকে কোল্ড ব্রু নিতে বের হয়েছি—৪০ মিনিট ফ্রি আছি!",
      coffeePreference: "cold_brew",
      hobbies: ["Tech & Code", "Photography", "Podcasts", "Street Food", "Hiking"],
      hobbiesBn: ["কোডিং ও টেক", "ফটোগ্রাফি", "পডকাস্ট", "স্ট্রিট ফুড", "হাইকিং"],
      hero: PHOTO_POOL.tanvir,
      distKm: 4.8,
      bearing: 2.05,
      mood: "work_break",
      minutes: 40,
      vibes: [
        { label: "Cold Brew Lab", sub: "18-hour slow steep", emoji: "🧊", from: "#0F172A", to: "#1E3A5F", accent: "#60A5FA" },
        { label: "Night Frames", sub: "City rain reflections", emoji: "🌃", from: "#111827", to: "#1E1B4B", accent: "#818CF8" },
        { label: "Trail Days", sub: "Sunrise above clouds", emoji: "🥾", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Builder Mode", sub: "Side projects & espresso", emoji: "💻", from: "#18181B", to: "#27272A", accent: "#94A3B8" },
        { label: "Podcast Walk", sub: "History & science", emoji: "🎙️", from: "#31102F", to: "#0F172A", accent: "#E879F9" },
        { label: "Food Map", sub: "Hidden local spots", emoji: "🍲", from: "#431407", to: "#18181B", accent: "#FB923C" },
        { label: "Analog Film", sub: "Golden grain frames", emoji: "🎞️", from: "#1C1917", to: "#334155", accent: "#FBBF24" },
      ],
    },
    {
      id: "peer_nabila",
      name: "Nabila Islam",
      nameBn: "নাবিলা ইসলাম",
      age: 27,
      area: "Dhanmondi",
      areaBn: "ধানমন্ডি",
      bio: "New to this neighborhood! Love pour-over coffee, ceramics, and hearing fresh stories over a quiet table.",
      bioBn: "সম্প্রতি এই এলাকায় এসেছি। পোর-ওভার কফি, আর্ট আর নতুন মানুষের গল্প শুনতে ভালোবাসি।",
      coffeePreference: "pour_over",
      hobbies: ["Traveling", "Café Hopping", "Art & Design", "Reading", "Football"],
      hobbiesBn: ["ভ্রমণ", "কফি এক্সপ্লোর", "আর্ট ও ডিজাইন", "বই পড়া", "ফুটবল"],
      hero: PHOTO_POOL.nabila,
      distKm: 7.4,
      bearing: -2.42,
      mood: "new_in_town",
      minutes: 60,
      vibes: [
        { label: "Single Origin", sub: "Chemex morning ritual", emoji: "🫗", from: "#431407", to: "#0F172A", accent: "#F06A3F" },
        { label: "New City Notes", sub: "Exploring local cafés", emoji: "🗺️", from: "#083344", to: "#0F172A", accent: "#22D3EE" },
        { label: "Gallery Days", sub: "Ceramics & pottery", emoji: "🏺", from: "#1E293B", to: "#334155", accent: "#FBBF24" },
        { label: "Match Nights", sub: "Football fan", emoji: "⚽", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Notebook Stack", sub: "Trip sketches", emoji: "📓", from: "#18181B", to: "#27272A", accent: "#CBD5E1" },
        { label: "Warm Bakery", sub: "Fresh sourdough & jam", emoji: "🥖", from: "#451A03", to: "#1C1917", accent: "#FB923C" },
        { label: "Garden Walk", sub: "Lakeside mornings", emoji: "🌸", from: "#31102F", to: "#111827", accent: "#F472B6" },
      ],
    },
    {
      id: "peer_sadman",
      name: "Sadman Sakib",
      nameBn: "সাদমান সাকিব",
      age: 25,
      area: "Uttara Sector 7",
      areaBn: "উত্তরা সেক্টর ৭",
      bio: "Looking for a fast double espresso break. Into blitz chess, indie guitar, and building cool side projects.",
      bioBn: "দ্রুত এক কাপ এসপ্রেসো নিয়ে ব্রেক নিতে চাই। মিউজিক, দাবা আর ভালো এনার্জি পছন্দ।",
      coffeePreference: "espresso",
      hobbies: ["Chess", "Music", "Tech & Code", "Football", "Cycling"],
      hobbiesBn: ["দাবা", "গান শোনা", "কোডিং ও টেক", "ফুটবল", "সাইক্লিং"],
      hero: PHOTO_POOL.rafi,
      distKm: 9.2,
      bearing: 0.12,
      mood: "quick_cup",
      minutes: 35,
      vibes: [
        { label: "Double Shot", sub: "Pure espresso energy", emoji: "⚡", from: "#18181B", to: "#0F172A", accent: "#FBBF24" },
        { label: "Rapid Chess", sub: "5+3 blitz matches", emoji: "♛", from: "#111827", to: "#334155", accent: "#E2E8F0" },
        { label: "Studio Beats", sub: "Lo-fi guitar loops", emoji: "🎹", from: "#1E1B4B", to: "#0F172A", accent: "#A78BFA" },
        { label: "Evening Turf", sub: "Friday football", emoji: "🏟️", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Open Road", sub: "Weekend drives", emoji: "🛣️", from: "#0F172A", to: "#1E3A5F", accent: "#60A5FA" },
        { label: "Tech Talks", sub: "AI & product ideas", emoji: "🚀", from: "#1E293B", to: "#0F172A", accent: "#38BDF8" },
        { label: "Street Tea", sub: "Late night hangouts", emoji: "🍵", from: "#064E3B", to: "#18181B", accent: "#6EE7B7" },
      ],
    },
    {
      id: "peer_tasmia",
      name: "Tasmia Noor",
      nameBn: "তাসমিয়া নূর",
      age: 26,
      area: "Mirpur DOHS",
      areaBn: "মিরপুর ডিওএইচএস",
      bio: "Startup founder stepping away from screens for an iced mocha. Always happy to meet curious, kind people.",
      bioBn: "স্টার্টআপ ফাউন্ডার, এখন একটু স্ক্রিন থেকে দূরে গিয়ে মোকা খেতে চাই।",
      coffeePreference: "mocha",
      hobbies: ["Startups", "Traveling", "Cooking", "Podcasts", "Café Hopping"],
      hobbiesBn: ["স্টার্টআপ", "ভ্রমণ", "রান্না", "পডকাস্ট", "কফি এক্সপ্লোর"],
      hero: PHOTO_POOL.nabila,
      distKm: 13.6,
      bearing: -1.6,
      mood: "work_break",
      minutes: 50,
      vibes: [
        { label: "Mocha Mood", sub: "Dark cocoa + espresso", emoji: "🍫", from: "#431407", to: "#18181B", accent: "#F06A3F" },
        { label: "Founder Walk", sub: "Offline thinking hour", emoji: "🌅", from: "#451A03", to: "#0F172A", accent: "#FB923C" },
        { label: "Spices & Tea", sub: "Trying new recipes", emoji: "🫚", from: "#1C1917", to: "#334155", accent: "#FBBF24" },
        { label: "Window Seat", sub: "Frequent flyer views", emoji: "✈️", from: "#083344", to: "#0F172A", accent: "#38BDF8" },
        { label: "Weekend Reads", sub: "Biographies & craft", emoji: "📚", from: "#0F172A", to: "#1E293B", accent: "#CBD5E1" },
        { label: "Quiet Patio", sub: "Breeze & green leaves", emoji: "🪴", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
        { label: "Night Market", sub: "Colors & local snacks", emoji: "🏮", from: "#450A0A", to: "#111827", accent: "#F87171" },
      ],
    },
    {
      id: "peer_arafat",
      name: "Arafat Karim",
      nameBn: "আরাফাত করিম",
      age: 29,
      area: "Bashundhara R/A",
      areaBn: "বসুন্ধরা আবাসিক",
      bio: "Free for masala chai or espresso this evening. Zero chat, just real conversation across a café table.",
      bioBn: "সন্ধ্যায় স্পাইস চা বা কফি নিয়ে নতুন কোনো বন্ধুর সাথে দেখা করতে চাই—নো চ্যাট, ডাইরেক্ট কফি!",
      coffeePreference: "chai",
      hobbies: ["Hiking", "Movies", "Street Food", "Traveling", "Photography"],
      hobbiesBn: ["হাইকিং", "সিনেমা", "স্ট্রিট ফুড", "ভ্রমণ", "ফটোগ্রাফি"],
      hero: PHOTO_POOL.tanvir,
      distKm: 18.4,
      bearing: 1.25,
      mood: "casual",
      minutes: 60,
      vibes: [
        { label: "Masala Chai", sub: "Cardamom & ginger", emoji: "🍵", from: "#451A03", to: "#18181B", accent: "#FBBF24" },
        { label: "Hill Roads", sub: "Misty mornings", emoji: "🌄", from: "#0F172A", to: "#1E293B", accent: "#38BDF8" },
        { label: "Street Portrait", sub: "Everyday stories", emoji: "📸", from: "#18181B", to: "#27272A", accent: "#F06A3F" },
        { label: "Night Diner", sub: "Warm food & laughs", emoji: "🍜", from: "#431407", to: "#111827", accent: "#FB923C" },
        { label: "Indie Cinema", sub: "Festival favorites", emoji: "📽️", from: "#1E1B4B", to: "#0F172A", accent: "#A78BFA" },
        { label: "Campfire", sub: "Stars over city lights", emoji: "🔥", from: "#450A0A", to: "#1C1917", accent: "#F87171" },
        { label: "Road Map", sub: "Next weekend escape", emoji: "🧭", from: "#064E3B", to: "#0F172A", accent: "#34D399" },
      ],
    },
  ];

  return specs.map((s) => ({
    id: s.id,
    name: s.name,
    nameBn: s.nameBn,
    age: s.age,
    area: s.area,
    areaBn: s.areaBn,
    bio: s.bio,
    bioBn: s.bioBn,
    coffeePreference: s.coffeePreference,
    hobbies: s.hobbies,
    hobbiesBn: s.hobbiesBn,
    photos: buildDemoGallery(s.id, s.hero, s.vibes),
    verified: true,
    isDemo: true,
    availableMinutesLeft: s.minutes,
    location: offsetPoint(center, s.distKm, s.bearing, now),
    demoBearing: s.bearing,
    demoDistanceKm: s.distKm,
    mood: s.mood,
    lastActiveAt: now,
  }));
}

export function createInitialState(): AppState {
  const center = DEFAULT_CENTER;
  const peers = buildPeersAround(center);
  const now = SEED_TIME;
  return {
    locale: "en",
    theme: "light",
    isOnline: true,
    sessionSecondsLeft: 60 * 60,
    radiusKm: 10,
    gpsMode: "demo",
    myProfile: {
      id: "me",
      name: "Alex Rahman",
      nameBn: "অ্যালেক্স রহমান",
      age: 25,
      area: "Gulshan, Dhaka",
      areaBn: "গুলশান, ঢাকা",
      bio: "Into specialty coffee, street photography, and discovering new spots around the city. No endless chatting — let's just grab coffee.",
      bioBn: "কফির আড্ডা, ফটোগ্রাফি আর নতুন জায়গা ঘুরে দেখতে ভালোবাসি। কোনো চ্যাট না করে সরাসরি কফিতে দেখা!",
      coffeePreference: "latte",
      hobbies: ["Café Hopping", "Photography", "Traveling", "Reading"],
      hobbiesBn: ["কফি এক্সপ্লোর", "ফটোগ্রাফি", "ভ্রমণ", "বই পড়া"],
      photos: buildSampleGalleryForUser(),
      verified: true,
      availableMinutesLeft: 60,
      location: center,
      mood: "casual",
      lastActiveAt: now,
    },
    peers,
    requests: [
      {
        id: "req_seed_in_1",
        peerId: "peer_farhana",
        direction: "incoming",
        status: "pending",
        createdAt: now - 4 * 60 * 1000,
        updatedAt: now - 4 * 60 * 1000,
        presetSlot: "in_30m",
      },
    ],
    blockedIds: [],
    reports: [],
    cafes: buildCafesAround(center),
    activeMatchPeerId: null,
    simulatePeerMove: true,
    updatedAt: now,
  };
}
