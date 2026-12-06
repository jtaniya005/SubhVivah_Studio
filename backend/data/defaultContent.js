export const DEFAULT_VENDORS = [
  {
    vendorId: 1,
    name: "Rang Mahal Palace",
    cat: "Venue",
    city: "Jaipur",
    rating: 4.8,
    base: 450000,
    themes: ["Royal Heritage"],
    pk: [
      ["Day Wedding", 450000, "400 guests, lawn, royal bridal suite, haveli lighting"],
      ["Full Weekend", 800000, "3 days, 2 grand stages, 24 heritage guest rooms"]
    ],
    verified: true,
    tagline: "17th-century palatial courtyards with majestic Aravalli backdrop",
    exp: "15+ yrs",
    verifiedPoints: ["Govt Licensed & Audited", "Dedicated Generator & Rain-backup", "Zero Hidden Service Fees"],
    image: "/images/vendors/rang-mahal.jpg"
  },
  {
    vendorId: 2,
    name: "Lotus Greens",
    cat: "Venue",
    city: "Udaipur",
    rating: 4.5,
    base: 300000,
    themes: ["Boho Garden", "Floral Pastel"],
    pk: [
      ["Garden Evening", 300000, "250 guests, canopy fairy lights, fountain lawn"],
      ["Lakeside Deluxe", 520000, "Lake Pichola deck, 350 guests, sunset mandap"]
    ],
    verified: true,
    tagline: "Lake-view emerald lawns ideal for sunset pheras & twilight cocktails",
    exp: "9+ yrs",
    verifiedPoints: ["Eco-Certified Green Venue", "Sound curfew extension till 1 AM", "Valet & 120 Car Parking"],
    image: "/images/vendors/lotus-greens.jpg"
  },
  {
    vendorId: 3,
    name: "Saffron Table",
    cat: "Catering",
    city: "Jaipur",
    rating: 4.7,
    base: 1200,
    themes: ["Royal Heritage"],
    pk: [
      ["Classic (per plate)", 1200, "18 dishes, 3 royal live counters, silver service"],
      ["Grand (per plate)", 1800, "30 dishes, 6 live counters, midnight halwai bazaar"]
    ],
    verified: true,
    tagline: "Authentic Mewari & Awadhi royal banquets crafted by master khansamas",
    exp: "18+ yrs",
    verifiedPoints: ["FSSAI 5-Star Kitchen Audit", "Tasting Session Included", "Hygienic Bio-Cutlery"],
    image: "/images/vendors/saffron-table.jpg"
  },
  {
    vendorId: 4,
    name: "Green Leaf Kitchen",
    cat: "Catering",
    city: "Delhi",
    rating: 4.3,
    base: 900,
    themes: ["Minimal Modern", "Boho Garden"],
    pk: [
      ["Plant-forward (per plate)", 900, "Curated farm-to-table tasting menu & cold-pressed bar"],
      ["Fusion (per plate)", 1300, "Pan-Asian & Mediterranean live counters with botanical mocktails"]
    ],
    verified: false,
    tagline: "Modern clean culinary experience with zero food wastage commitment",
    exp: "6+ yrs",
    verifiedPoints: ["FSSAI Registered", "Nutritional customisation", "Live Chef station"],
    image: "/images/vendors/green-leaf.jpg"
  },
  {
    vendorId: 5,
    name: "Petal & Thread",
    cat: "Decor",
    city: "Udaipur",
    rating: 4.9,
    base: 220000,
    themes: ["Floral Pastel", "Boho Garden"],
    pk: [
      ["Mandap Only", 120000, "Lotus floral mandap, royal entry walkway, 20 centrepieces"],
      ["Full Venue", 220000, "Mandap, bespoke sangeet stage, lounge tents & ambient warm wash"]
    ],
    verified: true,
    tagline: "Celebrity floral designers creating ethereal pastel mandaps & fairy-lit tunnels",
    exp: "11+ yrs",
    verifiedPoints: ["Fresh Holland/Bangalore Florals", "3D Sketch Approval Prior to Event", "On-site Crew of 25"],
    image: "/images/vendors/petal-thread.jpg"
  },
  {
    vendorId: 6,
    name: "Stone & Linen",
    cat: "Decor",
    city: "Delhi",
    rating: 4.4,
    base: 160000,
    themes: ["Minimal Modern"],
    pk: [
      ["Essential", 90000, "Geometric mandap, warm candlelight aisle, minimalist signage"],
      ["Signature", 160000, "Full bespoke venue styling, ivory silks, organic botanicals"]
    ],
    verified: true,
    tagline: "Contemporary architectural wedding decor with warm organic textures",
    exp: "7+ yrs",
    verifiedPoints: ["Custom 3D CAD Renders", "Sustainable Bamboo & Linen", "Transparent Pricing Sheet"],
    image: "/images/vendors/stone-linen.jpg"
  },
  {
    vendorId: 7,
    name: "Frame Stories",
    cat: "Photography",
    city: "Jaipur",
    rating: 4.8,
    base: 150000,
    themes: ["Royal Heritage", "Floral Pastel"],
    pk: [
      ["Photo + Video", 150000, "2 candid photographers, 1 royal cinematographer, 4K edit"],
      ["Premium Film", 260000, "Drone aerials, same-day 3-min teaser, 3 handcrafted Italian albums"]
    ],
    verified: true,
    tagline: "Vogue-featured visual storytellers capturing raw emotions & timeless grandeur",
    exp: "10+ yrs",
    verifiedPoints: ["Sony FX Cinema Rigs", "Guaranteed 21-Day Final Delivery", "Dual Memory Card Backup"],
    image: "/images/vendors/frame-stories.jpg"
  },
  {
    vendorId: 8,
    name: "Candid Karma",
    cat: "Photography",
    city: "Delhi",
    rating: 4.2,
    base: 80000,
    themes: ["Minimal Modern", "Boho Garden"],
    pk: [
      ["Candid Day", 80000, "1 candid photographer, 300 color-graded edits, high-res drive"],
      ["Candid Plus", 120000, "2 photographers, drone coverage, pre-wedding couple shoot"]
    ],
    verified: false,
    tagline: "Intimate, candid documentary photography focusing on genuine family smiles",
    exp: "5+ yrs",
    verifiedPoints: ["High-Speed Cloud Gallery", "Flexible ceremony hours", "Complimentary reels package"],
    image: "/images/vendors/candid-karma.jpg"
  }
];

export const DEFAULT_PAGE_CONTENT = {
  key: "main",
  hero: {
    eyebrow: "Heritage Wedding Planning Studio",
    titleLine1: "Where Sacred Indian Weddings",
    titleHighlight: "Begin in Grandeur.",
    subtitle:
      "Handpicked heritage palaces, vetted master caterers, Vedic Shubh Muhurats, and clear ceremony planning in one private studio.",
    image: "/images/hero/hero-palace.jpg"
  },
  studioSpotlight: {
    eyebrow: "COUPLE'S COMMAND CENTER",
    title: "The SubhVivah Wedding Studio",
    description:
      "Leave scattered spreadsheets behind. Bring your live wedding countdown, cultural ceremony timelines (Roka, Haldi, Sangeet, Saat Phere), guest seating plan, and real-time budget tracker together in one calm workspace.",
    ctaText: "Enter Wedding Studio & Planner"
  },
  vipBanner: {
    title: "SubhVivah VIP Wedding Director Service",
    description:
      "Need private haveli inspections, Vedic pandit bookings, or bespoke banquet curation? Our Senior Wedding Directors handle every negotiation and on-site detail.",
    ctaText: "Schedule Free 1-on-1 Consultation",
    phoneNumber: "+91 800-SUBH-VIVAH"
  },
  categories: [
    {
      cat: "Venue",
      title: "Palaces & Heritage Venues",
      desc: "17th-century havelis, lake-view lawns, and royal ballrooms across Jaipur & Udaipur.",
      price: "from ₹3L",
      image: "/images/categories/cat-venues.jpg",
      icon: "palace"
    },
    {
      cat: "Catering",
      title: "Royal Khansamas & Catering",
      desc: "Authentic Mewari, Awadhi, and modern farm-to-table culinary banquets.",
      price: "from ₹900/plate",
      image: "/images/categories/cat-catering.jpg",
      icon: "catering"
    },
    {
      cat: "Decor",
      title: "Bespoke Mandaps & Decor",
      desc: "Floral designers crafting pastel lotus mandaps and fairy-lit twilight canopies.",
      price: "from ₹1.2L",
      image: "/images/categories/cat-decor.jpg",
      icon: "flower"
    },
    {
      cat: "Photography",
      title: "Cinema & Candid Photography",
      desc: "Editorial cinematographers, 4K aerial wedding films, and handcrafted albums.",
      price: "from ₹80,000",
      image: "/images/categories/cat-photography.jpg",
      icon: "camera"
    }
  ],
  stories: [
    {
      id: 1,
      couple: "Tanvi & Siddharth",
      city: "Jaipur",
      venue: "Rang Mahal Palace",
      theme: "Royal Heritage",
      date: "November 2025",
      guests: 380,
      spendTier: "₹38L",
      accent: "#7a1d36",
      quote: "SubhVivah's verified partners gave our families complete peace of mind. Every ritual unfolded like poetry.",
      ceremonies: ["Royal Welcome", "Mehendi Bazaar", "Haveli Sangeet", "Sunset Saat Phere"],
      vendorsUsed: ["Rang Mahal Palace", "Saffron Table", "Frame Stories"],
      image: "/images/stories/tanvi-siddharth.jpg"
    },
    {
      id: 2,
      couple: "Ananya & Rohan",
      city: "Udaipur",
      venue: "Lotus Greens",
      theme: "Floral Pastel",
      date: "February 2026",
      guests: 260,
      spendTier: "₹24L",
      accent: "#166050",
      quote: "From Shubh Muhurat selection to seating arrangements, we planned the entire 3-day wedding without a single spreadsheet.",
      ceremonies: ["Haldi by the Lake", "Cocktails & Qawwali", "Pastel Mandap Phere"],
      vendorsUsed: ["Lotus Greens", "Petal & Thread", "Frame Stories"],
      image: "/images/stories/ananya-rohan.jpg"
    },
    {
      id: 3,
      couple: "Meera & Dev",
      city: "Delhi",
      venue: "Stone & Linen Pavilion",
      theme: "Minimal Modern",
      date: "March 2026",
      guests: 180,
      spendTier: "₹18L",
      accent: "#d49228",
      quote: "The VIP Concierge connected us directly to top caterers with fixed rates. Transparent and stress-free!",
      ceremonies: ["Intimate Roka", "Sangeet Soiree", "Ivory Mandap Ceremony"],
      vendorsUsed: ["Stone & Linen", "Green Leaf Kitchen", "Candid Karma"],
      image: "/images/stories/meera-dev.jpg"
    }
  ],
  muhurats: [
    {
      id: "m1",
      date: "2027-01-22",
      day: "Friday",
      nakshatra: "Rohini Nakshatra",
      tithi: "Purnima",
      muhuratTime: "05:40 PM - 11:25 PM",
      season: "Winter Auspicious",
      tag: "High Guna Alignment",
      highlight: "Ideal for Royal Heritage & Courtyard Weddings"
    },
    {
      id: "m2",
      date: "2027-02-14",
      day: "Sunday",
      nakshatra: "Uttara Phalguni",
      tithi: "Shukla Saptami",
      muhuratTime: "07:15 AM - 01:30 PM (Amrit Siddhi)",
      season: "Spring Auspicious",
      tag: "Most Popular Muhurat",
      highlight: "Perfect for Day Pheras & Lakeside Sunsets"
    },
    {
      id: "m3",
      date: "2027-02-21",
      day: "Sunday",
      nakshatra: "Hasta Nakshatra",
      tithi: "Magha Purnima",
      muhuratTime: "02:20 PM - 07:45 PM (Vijaya Lagna)",
      season: "Spring Auspicious",
      tag: "Royal Lagna",
      highlight: "Best for Evening Sangeet & Saat Phere"
    },
    {
      id: "m4",
      date: "2027-03-08",
      day: "Monday",
      nakshatra: "Swati Nakshatra",
      tithi: "Shukla Navami",
      muhuratTime: "06:15 PM - 10:45 PM (Godhuli)",
      season: "Summer Dawn",
      tag: "Auspicious Twilight",
      highlight: "Great for Open-air Garden Mandaps"
    },
    {
      id: "m5",
      date: "2027-04-18",
      day: "Sunday",
      nakshatra: "Anuradha Nakshatra",
      tithi: "Kamada Ekadashi",
      muhuratTime: "08:10 PM - 02:00 AM (Ratri Lagna)",
      season: "Royal Summer",
      tag: "Sacred Siddhi",
      highlight: "Ideal for Grand Palatial Celebrations"
    }
  ],
  popularPackages: [
    { id: 1, name: "Full Weekend Heritage Suite", category: "Venue", vendor: "Rang Mahal Palace", price: 800000, priceFormatted: "₹8,00,000", selections: 142, tag: "Most Popular", desc: "3 days, 2 grand stages, 24 heritage guest rooms" },
    { id: 2, name: "Mandap & Bespoke Stage Styling", category: "Decor", vendor: "Petal & Thread", price: 220000, priceFormatted: "₹2,20,000", selections: 128, tag: "Trending", desc: "Lotus floral mandap, royal entry walkway, lounge tents" },
    { id: 3, name: "Photo + 4K Royal Cinematography", category: "Photography", vendor: "Frame Stories", price: 150000, priceFormatted: "₹1,50,000", selections: 114, tag: "Top Rated", desc: "2 candid photographers, 1 cinematographer, 4K teaser" },
    { id: 4, name: "Grand Mewari Royal Banquet", category: "Catering", vendor: "Saffron Table", price: 1800, priceFormatted: "₹1,800/plate", selections: 96, tag: "Chef Curated", desc: "30 dishes, 6 live counters, midnight halwai bazaar" },
    { id: 5, name: "Lakeside Sunset Deck Pheras", category: "Venue", vendor: "Lotus Greens", price: 520000, priceFormatted: "₹5,20,000", selections: 82, tag: "Scenic Pick", desc: "Lake Pichola deck, 350 guests, sunset fairy-lit mandap" },
    { id: 6, name: "Signature Silk & Minimal Styling", category: "Decor", vendor: "Stone & Linen", price: 160000, priceFormatted: "₹1,60,000", selections: 75, tag: "Modern Minimal", desc: "Full bespoke venue styling, ivory silks, organic botanicals" }
  ]
};

export const createStarterPlan = (userId, details = {}) => {
  const rawBudget = details.budget !== undefined && details.budget !== "" ? Number(details.budget) : 1500000;
  const safeBudget = Number.isFinite(rawBudget) && rawBudget >= 0 ? rawBudget : 1500000;
  return {
    userId,
    couple: details.coupleName || "Royal Wedding Celebration",
    date: details.date || "2027-02-14",
    budget: safeBudget,
    theme: details.theme || "Floral Pastel",
    tradition: "North Indian / Punjabi",
    city: details.city || "Jaipur",
    saved: [5, 1],
    views: { Decor: 3, Venue: 2 },
    quotes: [],
    conciergeRequested: false,
    conciergeDetails: null,
    events: [
      {
        id: 1,
        name: "Mehendi & Sangeet",
        date: "2027-02-12",
        tasks: [
          { id: 1, t: "Book mehendi artists", who: "Bride", done: true },
          { id: 2, t: "Finalise chaat & dessert menu", who: "Family", done: false },
          { id: 5, t: "DJ & Dhol playlist rehearsal", who: "Groom", done: false }
        ]
      },
      {
        id: 2,
        name: "Wedding Ceremony (Saat Phere)",
        date: details.date || "2027-02-14",
        tasks: [
          { id: 3, t: "Confirm Vedic Pandit ji for Amrit Siddhi Muhurat", who: "Groom's Side", done: true },
          { id: 4, t: "Mandap 3D sketch approval with Petal & Thread", who: "Bride's Side", done: false },
          { id: 6, t: "Arrange Jaimala garlands & rose petal baskets", who: "Sister", done: false }
        ]
      }
    ],
    guests: [
      { id: 1, name: "Nani Ji", side: "Bride", rsvp: "Yes", table: 1 },
      { id: 2, name: "Rohan Mehta", side: "Groom", rsvp: "Yes", table: 2 },
      { id: 3, name: "Simran Kaur", side: "Bride", rsvp: "Pending", table: 1 }
    ],
    expenses: [
      { id: 1, item: "Venue advance (Rang Mahal)", cat: "Venue", amt: 150000, paid: true },
      { id: 2, item: "Floral mandap booking (Petal & Thread)", cat: "Decor", amt: 60000, paid: true }
    ]
  };
};
