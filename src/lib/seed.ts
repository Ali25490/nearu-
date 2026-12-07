// Local beta seed data for NearU. Everything here is FICTIONAL demo data
// (business names, addresses, people, reviews) set in and around Incheon, South Korea.
// Dates are generated relative to "now" so offers/events always look current.

export type Row = Record<string, any>;
export type DB = { version: number; tables: Record<string, Row[]> };

export const SEED_VERSION = 2;
export const DEMO_EMAIL = "beta@demo.local";
export const DEMO_PASSWORD = "BetaDemo123!";
export const DEMO_USER_ID = "u-beta";

// NOTE: localStorage cannot protect credentials. This is a simple salted hash so passwords are not
// stored as plain text in the local beta. It is NOT meant to be secure.
export function hashPassword(pw: string, salt: string) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const s = salt + ":" + pw;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AREAS: Record<string, { lat: number; lng: number; label: string }> = {
  inha: { lat: 37.4503, lng: 126.6560, label: "Inha University area" },
  yonghyeon: { lat: 37.4489, lng: 126.6590, label: "Yonghyeon-dong" },
  songdo: { lat: 37.3925, lng: 126.6395, label: "Songdo" },
  bupyeong: { lat: 37.4893, lng: 126.7245, label: "Bupyeong" },
  chinatown: { lat: 37.4755, lng: 126.6185, label: "Incheon Chinatown" },
  sinpo: { lat: 37.4690, lng: 126.6255, label: "Sinpo" },
  juan: { lat: 37.4645, lng: 126.6800, label: "Juan" },
  guwol: { lat: 37.4490, lng: 126.7030, label: "Guwol" },
};

// day 0 = Sunday … 6 = Saturday
const H = (sun: [string, string] | null, mon: [string, string] | null, rest: [string, string] | null, sat?: [string, string] | null) =>
  [sun, mon, rest, rest, rest, rest, sat === undefined ? rest : sat] as ([string, string] | null)[];
const HOUR_PROFILES: Record<string, ([string, string] | null)[]> = {
  cafe: H(["09:00", "21:00"], ["08:00", "22:00"], ["08:00", "22:00"], ["09:00", "22:00"]),
  lunch: H(null, ["11:00", "21:00"], ["11:00", "21:30"], ["11:30", "21:30"]),
  kitchen: H(["11:00", "20:00"], ["10:30", "20:30"], ["10:30", "21:00"]),
  late: H(["17:00", "23:00"], ["17:00", "01:00"], ["17:00", "02:00"], ["17:00", "03:00"]),
  h24: H(["00:00", "23:59"], ["00:00", "23:59"], ["00:00", "23:59"]),
  study: H(["09:00", "23:00"], ["08:00", "23:00"], ["08:00", "23:00"]),
  retail: H(["12:00", "20:00"], ["11:00", "20:30"], ["11:00", "21:00"], ["11:00", "21:00"]),
  gym: H(["08:00", "22:00"], ["06:00", "23:00"], ["06:00", "23:00"], ["08:00", "22:00"]),
  culture: H(["10:00", "17:00"], null, ["10:00", "18:00"]),
  beauty: H(["11:00", "18:00"], null, ["10:00", "20:00"], ["10:00", "19:00"]),
  outdoor: H(["09:00", "19:00"], ["10:00", "18:00"], ["10:00", "18:00"], ["09:00", "19:00"]),
  workshop: H(["10:00", "17:00"], null, ["13:00", "21:00"], ["10:00", "18:00"]),
};

type Biz = [
  slug: string, name: string, category: string, area: keyof typeof AREAS, address: string, price: number,
  amenities: string[], description: string, hours: keyof typeof HOUR_PROFILES, status: "published" | "pending", owner: string,
  coords?: [number, number],
];

const BUSINESSES: Biz[] = [
  ["campus-brew-lab", "Campus Brew Lab", "Cafe", "inha", "Inha-ro 100, Michuhol-gu, Incheon", 2, ["Wi-Fi", "Study seating", "Power outlets"], "A relaxed specialty coffee bar with student-friendly seating, reliable Wi-Fi and quiet study corners.", "cafe", "published", "u-beta", [37.4504, 126.6571]],
  ["inha-student-kitchen", "Inha Student Kitchen", "Restaurant", "inha", "Inha-ro 80, Michuhol-gu, Incheon", 1, ["Student menu", "Takeaway"], "Affordable Korean comfort food and quick lunch sets close to campus.", "lunch", "published", "u-beta", [37.4498, 126.6562]],
  ["incheon-makers-studio", "Incheon Makers Studio", "Workshop", "yonghyeon", "Yonghyeon-dong, Michuhol-gu, Incheon", 2, ["Workshops", "Community events"], "A community workshop hosting beginner-friendly creative and startup meetups.", "workshop", "pending", "u-beta", [37.4489, 126.6590]],
  ["quiet-bean-roasters", "Quiet Bean Roasters", "Cafe", "inha", "Inha-ro 67beon-gil 12, Michuhol-gu, Incheon", 2, ["Wi-Fi", "Quiet zone", "Power outlets", "Single-origin beans"], "A hushed, wood-lined roastery where laptops outnumber conversations. Known for pour-over flights and a strict no-calls rule on the upper floor.", "cafe", "published", "u-merchant"],
  ["dalbit-coffee-house", "Dalbit Coffee House", "Cafe", "yonghyeon", "Yonghyeon-ro 45, Michuhol-gu, Incheon", 1, ["Wi-Fi", "Late hours", "Pet friendly"], "Cosy neighborhood café with cheap drip coffee, handwritten menus and a sleepy cat named Mochi. Open late for night owls.", "cafe", "published", "u-merchant"],
  ["songdo-central-roastery", "Songdo Central Roastery", "Cafe", "songdo", "Convensia-daero 165, Yeonsu-gu, Incheon", 3, ["Wi-Fi", "Power outlets", "Park view", "Roastery tours"], "Bright, high-ceilinged roastery beside Central Park with floor-to-ceiling windows and weekend cupping sessions.", "cafe", "published", "u-merchant"],
  ["moonlight-dessert-cafe", "Moonlight Dessert Café", "Cafe", "bupyeong", "Bupyeong-daero 21, Bupyeong-gu, Incheon", 2, ["Desserts", "Late hours", "Group tables"], "Dessert-focused café famous for its seasonal fruit tarts and shaved-milk ice. Perfect for group catch-ups after dinner.", "late", "published", "u-merchant"],
  ["sinpo-harbor-coffee", "Sinpo Harbor Coffee", "Cafe", "sinpo", "Sinpo-ro 38, Jung-gu, Incheon", 2, ["Sea view", "Takeaway", "Wi-Fi"], "A small harbor-side coffee stand with a window counter and a view of the morning fish market.", "cafe", "published", "u-merchant"],
  ["chinatown-dumpling-house", "Chinatown Dumpling House", "Restaurant", "chinatown", "Chinatown-ro 44, Jung-gu, Incheon", 2, ["Dine-in", "Takeaway", "Group tables"], "Hand-folded steamed and pan-fried dumplings, jjajangmyeon and sweet-and-sour pork served in a lantern-lit dining room.", "lunch", "published", "u-merchant"],
  ["bupyeong-night-market-grill", "Bupyeong Night Market Grill", "Restaurant", "bupyeong", "Bupyeong Market-ro 15, Bupyeong-gu, Incheon", 2, ["Late hours", "Group tables", "Outdoor seating"], "Sizzling table-top grill with generous sets for groups, set right beside the lively underground market.", "late", "published", "u-beta"],
  ["gimbap-garage", "Gimbap Garage", "Restaurant", "inha", "Inha-ro 72, Michuhol-gu, Incheon", 1, ["Student menu", "Takeaway", "Quick service"], "Grab-and-go gimbap, tteokbokki and ramyeon in a converted garage space. Ready in five minutes between classes.", "kitchen", "published", "u-beta"],
  ["songdo-ramen-works", "Songdo Ramen Works", "Restaurant", "songdo", "Techno Park-ro 12, Yeonsu-gu, Incheon", 2, ["Counter seating", "Vegetarian option", "Takeaway"], "Twelve-seat ramen counter serving rich tonkotsu and a surprisingly good mushroom shoyu for vegetarians.", "lunch", "published", "u-merchant"],
  ["juan-sundubu-house", "Juan Sundubu House", "Restaurant", "juan", "Juan-daero 120, Michuhol-gu, Incheon", 1, ["Student menu", "Vegetarian option", "Quick service"], "Bubbling tofu stews with unlimited rice and banchan. A neighborhood favorite for a warm, cheap meal.", "kitchen", "published", "u-merchant"],
  ["harbor-seafood-table", "Harbor Seafood Table", "Restaurant", "sinpo", "Sinpo-ro 11, Jung-gu, Incheon", 3, ["Sea view", "Group tables", "Reservations"], "Fresh catch-of-the-day sashimi platters and spicy fish stews with panoramic harbor views. Reserve ahead on weekends.", "lunch", "published", "u-merchant"],
  ["deep-focus-study-cafe", "Deep Focus Study Café", "Study space", "inha", "Inha-ro 59, Michuhol-gu, Incheon", 2, ["24 hours", "Quiet zone", "Power outlets", "Wi-Fi", "Private booths"], "Round-the-clock study café with individual booths, free drip coffee and a strict silence policy. Popular during exam season.", "h24", "published", "u-beta"],
  ["lamp-study-lounge", "Lamp Study Lounge", "Study space", "inha", "Inha-ro 91, Michuhol-gu, Incheon", 1, ["Quiet zone", "Wi-Fi", "Printing", "Power outlets"], "Budget-friendly desk rental with warm lamps, printing service and group discussion rooms by the hour.", "study", "published", "u-merchant"],
  ["songdo-cowork-loft", "Songdo Co-work Loft", "Study space", "songdo", "Songdo Gwahak-ro 32, Yeonsu-gu, Incheon", 3, ["Wi-Fi", "Meeting rooms", "Power outlets", "Coffee included"], "Light-filled co-working loft with hot desks, bookable meeting rooms and a regular schedule of founder meetups.", "study", "published", "u-merchant"],
  ["silent-desk-24", "Silent Desk 24", "Study space", "bupyeong", "Bupyeong-daero 77, Bupyeong-gu, Incheon", 1, ["24 hours", "Quiet zone", "Private booths", "Power outlets"], "No-frills 24-hour reading room with reclining chairs, earplug vending and the quietest floor in Bupyeong.", "h24", "published", "u-merchant"],
  ["bupyeong-underground-vintage", "Bupyeong Underground Vintage", "Shopping", "bupyeong", "Bupyeong Underground Arcade B-22, Bupyeong-gu, Incheon", 2, ["Vintage clothing", "Student discount"], "Curated vintage jackets, denim and accessories in the underground arcade. New stock drops every Friday.", "retail", "published", "u-merchant"],
  ["paper-and-pine-stationery", "Paper & Pine Stationery", "Shopping", "chinatown", "Chinatown-ro 71, Jung-gu, Incheon", 2, ["Gifts", "Custom printing"], "Notebooks, fountain pens, washi tape and custom stamp printing in a tiny shop tucked behind Chinatown's main gate.", "retail", "published", "u-merchant"],
  ["page-turner-books", "Page Turner Books", "Shopping", "songdo", "Central-ro 214, Yeonsu-gu, Incheon", 2, ["Used books", "Reading nook", "English titles"], "Independent bookstore with a big used section, English-language corner and a reading nook with beanbags.", "retail", "published", "u-merchant"],
  ["boulder-nest-climbing-gym", "Boulder Nest Climbing Gym", "Sports", "yonghyeon", "Yonghyeon-ro 88, Michuhol-gu, Incheon", 2, ["Gear rental", "Beginner classes", "Showers"], "Friendly bouldering gym with colour-coded routes for every level, shoe rental and weekly beginner classes.", "gym", "published", "u-merchant"],
  ["yonghyeon-fit-club", "Yonghyeon Fit Club", "Sports", "yonghyeon", "Yonghyeon-ro 102, Michuhol-gu, Incheon", 2, ["Showers", "Student discount", "Group classes"], "Neighborhood gym with free weights, spin and yoga classes, and a student membership rate.", "gym", "published", "u-merchant"],
  ["park-bike-rental", "Park Bike Rental", "Sports", "songdo", "Central Park-ro 160, Yeonsu-gu, Incheon", 1, ["Bike rental", "Outdoor", "Family friendly"], "Bikes, tandems and e-scooters for exploring Songdo Central Park and the waterfront cycling path.", "outdoor", "published", "u-merchant"],
  ["incheon-harbor-gallery", "Incheon Harbor Gallery", "Culture", "chinatown", "Jemulpo-ro 22, Jung-gu, Incheon", 1, ["Exhibitions", "Gift shop", "Free entry days"], "Contemporary art gallery in a restored harbor warehouse, with rotating exhibitions by local artists.", "culture", "published", "u-merchant"],
  ["sinpo-cultural-hall", "Sinpo Cultural Hall", "Culture", "sinpo", "Sinpo-ro 55, Jung-gu, Incheon", 1, ["Live performances", "Accessible entrance"], "A 200-seat hall hosting indie concerts, small theatre productions and community film screenings.", "culture", "published", "u-merchant"],
  ["gaehang-tea-house", "Gaehang Tea House", "Culture", "chinatown", "Gaehang-ro 9, Jung-gu, Incheon", 2, ["Tea ceremony", "Quiet zone", "Traditional interior"], "A restored early-1900s building serving seasonal teas and traditional sweets. Beginner tea ceremonies on weekends.", "culture", "published", "u-merchant"],
  ["neon-arcade-bupyeong", "Neon Arcade Bupyeong", "Entertainment", "bupyeong", "Bupyeong-daero 140, Bupyeong-gu, Incheon", 2, ["Late hours", "Group tables", "Retro games"], "Retro arcade with pinball, rhythm games, claw machines and a coin-op karaoke booth.", "late", "published", "u-merchant"],
  ["locked-in-escape-rooms", "Locked In Escape Rooms", "Entertainment", "bupyeong", "Bupyeong-daero 98, Bupyeong-gu, Incheon", 3, ["Group bookings", "English instructions"], "Four themed escape rooms with English-language instructions. Great for teams of three to six.", "late", "published", "u-merchant"],
  ["haru-hair-studio", "Haru Hair Studio", "Beauty", "inha", "Inha-ro 105, Michuhol-gu, Incheon", 3, ["Reservations", "Student discount"], "Modern salon offering cuts, colour and perms. Student discount on weekdays with a valid ID.", "beauty", "published", "u-merchant"],
  ["calm-nail-atelier", "Calm Nail Atelier", "Beauty", "juan", "Juan-daero 88, Michuhol-gu, Incheon", 2, ["Reservations", "Gift cards"], "Quiet nail studio with minimalist designs and a relaxing tea service while you wait.", "beauty", "published", "u-merchant"],
  ["clay-and-kiln-studio", "Clay & Kiln Studio", "Workshop", "guwol", "Guwol-ro 36, Namdong-gu, Incheon", 2, ["Workshops", "Beginner classes"], "Pottery studio planning wheel-throwing classes and open studio hours. Awaiting verification.", "workshop", "pending", "u-merchant"],
  ["midnight-bakery-collective", "Midnight Bakery Collective", "Cafe", "sinpo", "Sinpo-ro 70, Jung-gu, Incheon", 2, ["Desserts", "Late hours"], "A collective of home bakers opening a shared late-night bakery counter. Awaiting verification.", "late", "pending", "u-merchant"],
];

const slugId = (s: string) => "b-" + s;

type OfferT = [n: number, slug: string, title: string, desc: string, discount: string, startDay: number, endDay: number, status: string];
const OFFERS: OfferT[] = [
  [1, "campus-brew-lab", "Student coffee combo", "Any regular coffee with a bakery item.", "15% off", -1, 90, "active"],
  [2, "inha-student-kitchen", "Campus lunch special", "Discount on selected weekday lunch sets.", "₩1,000 off", -1, 60, "active"],
  [3, "campus-brew-lab", "New seasonal menu preview", "A draft promotion for merchant workflow testing.", "Free size upgrade", 1, 45, "draft"],
  [4, "quiet-bean-roasters", "Study hour refill", "Free refill of drip coffee when you stay more than two hours.", "Free refill", -3, 70, "active"],
  [5, "dalbit-coffee-house", "Night owl latte", "Buy one latte after 9pm and get a second one free.", "1+1", -2, 50, "active"],
  [6, "songdo-central-roastery", "Roastery tour + tasting", "Join a 30-minute roastery tour and tasting flight.", "₩5,000 off", -4, 40, "active"],
  [7, "chinatown-dumpling-house", "Dumpling set for two", "Two dumpling plates plus a shared jjajangmyeon.", "₩3,000 off", -5, 45, "active"],
  [8, "bupyeong-night-market-grill", "Group of four grill set", "Order a four-person grill set and get a round of drinks.", "Free drink round", -1, 30, "active"],
  [9, "gimbap-garage", "Gimbap + ramyeon combo", "Any gimbap roll with a cup of ramyeon.", "₩1,500 off", -2, 80, "active"],
  [10, "songdo-ramen-works", "Student noodle upgrade", "Free extra noodles (kaedama) with a valid student ID.", "Free upgrade", -3, 55, "active"],
  [11, "deep-focus-study-cafe", "10-hour study pass", "Prepaid pass valid for 30 days of any opening hours.", "20% off", -6, 35, "active"],
  [12, "lamp-study-lounge", "Exam week pass", "Discounted day pass during exam season.", "₩2,000 off", -2, 28, "active"],
  [13, "songdo-cowork-loft", "First day free", "Try the co-working loft for a full day at no charge.", "Free day pass", -7, 60, "active"],
  [14, "bupyeong-underground-vintage", "Student Saturday", "Show your student ID on Saturdays.", "10% off", -1, 75, "active"],
  [15, "page-turner-books", "Used book bundle", "Buy two used books and get a third of equal or lower price.", "3 for 2", -3, 65, "active"],
  [16, "boulder-nest-climbing-gym", "Beginner intro class", "Includes shoe rental and chalk for first-time climbers.", "₩8,000 off", -2, 50, "active"],
  [17, "yonghyeon-fit-club", "First month trial", "Half-price first month for new members.", "50% off", -10, 30, "paused"],
  [18, "park-bike-rental", "Weekend ride bonus", "Rent a bike for two hours and get 30 extra minutes.", "Free 30 min", -2, 60, "active"],
  [19, "neon-arcade-bupyeong", "Midweek double tokens", "Double arcade tokens Monday to Thursday.", "Double tokens", -1, 40, "active"],
  [20, "locked-in-escape-rooms", "Team of four deal", "Discount for groups of four booking a weekday slot.", "15% off", 2, 50, "draft"],
  [21, "haru-hair-studio", "Student cut", "Weekday cuts with a valid student ID.", "20% off", -4, 70, "active"],
  [22, "gaehang-tea-house", "Tea tasting for two", "A complimentary traditional sweet with a pair of tea sets.", "Free dessert", -40, -5, "expired"],
  [23, "incheon-harbor-gallery", "Free entry Wednesdays", "Free gallery entry every Wednesday afternoon.", "Free entry", -2, 100, "active"],
  [24, "sinpo-harbor-coffee", "Sunrise coffee", "Discount on coffee before 9am.", "₩1,000 off", -30, -3, "expired"],
];

type EventT = [n: number, title: string, desc: string, category: string, slug: string, day: number, hour: number, durH: number, status: string, organizer: string];
const EVENTS: EventT[] = [
  [1, "Inha Startup Meetup", "A casual evening for students building products and meeting collaborators.", "Networking", "incheon-makers-studio", 5, 19, 2, "published", "u-beta"],
  [2, "Coffee & Study Session", "A guided co-study afternoon with local students.", "Community", "campus-brew-lab", 9, 14, 3, "published", "u-beta"],
  [3, "Language Exchange Night", "Practise Korean, English or Japanese over cheap coffee. Name tags provided.", "Community", "dalbit-coffee-house", 3, 19, 2, "published", "u-merchant"],
  [4, "Songdo Remote Workers Breakfast", "Meet other freelancers and remote workers before the day starts.", "Networking", "songdo-cowork-loft", 6, 8, 2, "published", "u-merchant"],
  [5, "Beginner Bouldering Social", "First time climbing? Join a relaxed evening with coaches on the mats.", "Sports", "boulder-nest-climbing-gym", 4, 18, 2, "published", "u-merchant"],
  [6, "Dumpling Folding Workshop", "Learn to fold three classic dumpling shapes, then eat your work.", "Workshop", "chinatown-dumpling-house", 12, 15, 2, "published", "u-merchant"],
  [7, "Harbor Night Photography Walk", "A guided evening walk around Sinpo's harbor with tips on low-light photography.", "Culture", "sinpo-harbor-coffee", 8, 18, 2, "published", "u-merchant"],
  [8, "Open Mic Night", "Poetry, acoustic sets and stand-up. Sign up at the door.", "Music", "moonlight-dessert-cafe", 10, 20, 3, "published", "u-merchant"],
  [9, "Bupyeong Weekend Night Market", "Street food, handmade goods and live buskers along the market lanes.", "Market", "bupyeong-night-market-grill", 2, 17, 6, "published", "u-merchant"],
  [10, "Tea Ceremony for Beginners", "An hour-long introduction to Korean tea etiquette with tasting.", "Culture", "gaehang-tea-house", 14, 14, 1, "published", "u-merchant"],
  [11, "Songdo Sunday Run", "A friendly 5K loop around Central Park. All paces welcome.", "Sports", "park-bike-rental", 7, 8, 1, "published", "u-merchant"],
  [12, "Ceramics Taster Session", "A hands-on introduction to the pottery wheel (pending venue approval).", "Workshop", "clay-and-kiln-studio", 21, 15, 2, "draft", "u-merchant"],
  [13, "Exam Week Silent Study Marathon", "Eight hours of focused study with scheduled breaks and free tea.", "Study", "deep-focus-study-cafe", 20, 18, 8, "published", "u-beta"],
  [14, "Used Book Swap", "Bring up to five books and swap them for something new to you.", "Community", "page-turner-books", 16, 13, 3, "published", "u-merchant"],
  [15, "Indie Film Night", "Screening of a short-film programme from local student filmmakers followed by Q&A.", "Entertainment", "sinpo-cultural-hall", 18, 19, 3, "published", "u-merchant"],
  [16, "Vintage Pop-up Market", "Twenty local sellers, music and a mini upcycling station.", "Market", "bupyeong-underground-vintage", 11, 12, 6, "published", "u-merchant"],
  [17, "Autumn Photo Exhibition Opening", "Opening night of a local photography exhibition.", "Culture", "incheon-harbor-gallery", -6, 18, 3, "published", "u-merchant"],
  [18, "Freshman Welcome Picnic", "Meet people from your department and find out about clubs.", "Community", "campus-brew-lab", -15, 12, 4, "published", "u-beta"],
  [19, "Resume & Portfolio Clinic", "Bring your CV or portfolio for feedback from working designers and developers.", "Workshop", "songdo-cowork-loft", 25, 16, 2, "published", "u-merchant"],
  [20, "Winter Lights Walk", "A guided evening stroll to see the harbor lights, ending with hot drinks.", "Culture", "incheon-harbor-gallery", 30, 17, 2, "published", "u-merchant"],
];

const USERS: { id: string; email: string; full_name: string; role: string; demo?: boolean; bio: string; interests: string[] }[] = [
  { id: DEMO_USER_ID, email: DEMO_EMAIL, full_name: "Beta Demo Account", role: "admin", demo: true, bio: "Dedicated local demonstration account for NearU.", interests: ["coffee", "study", "events", "community"] },
  { id: "u-merchant", email: "merchant@demo.local", full_name: "Min-ji Park", role: "business_owner", bio: "Runs a few neighborhood spots around Inha-ro.", interests: ["coffee", "small business", "events"] },
  { id: "u-student", email: "student@demo.local", full_name: "Jun-ho Kim", role: "user", bio: "Third-year student at Inha University. Always hunting for good study spots.", interests: ["study", "coffee", "climbing", "music"] },
  { id: "u-seoyeon", email: "seoyeon@demo.local", full_name: "Seo-yeon Lee", role: "user", bio: "Design student and weekend market regular.", interests: ["design", "vintage", "cafes"] },
  { id: "u-daniel", email: "daniel@demo.local", full_name: "Daniel Choi", role: "user", bio: "Exchange student exploring Incheon's food scene.", interests: ["food", "language exchange", "hiking"] },
  { id: "u-hana", email: "hana@demo.local", full_name: "Hana Yoon", role: "user", bio: "Songdo resident and remote worker.", interests: ["coworking", "running", "coffee"] },
  { id: "u-taemin", email: "taemin@demo.local", full_name: "Tae-min Jung", role: "business_manager", bio: "Helps manage a climbing gym and a fitness club.", interests: ["fitness", "climbing", "community"] },
];

const POSTS: [n: number, author: string, daysAgo: number, body: string][] = [
  [1, DEMO_USER_ID, 14, "Welcome to the NearU beta! Share your favorite study spots and student-friendly places around Inha University."],
  [2, DEMO_USER_ID, 13, "What local events or workshops would you like to see in Incheon this month?"],
  [3, "u-student", 12, "Deep Focus Study Café is basically my second home during midterms. Booths fill up by 8pm though, so go early or after midnight."],
  [4, "u-seoyeon", 11, "Found a gorgeous vintage denim jacket at Bupyeong Underground Vintage for ₩28,000. New stock drops on Fridays — get there before noon!"],
  [5, "u-daniel", 10, "Any recommendations for vegetarian food near campus? Juan Sundubu House has a veggie stew but I'd love more options."],
  [6, "u-hana", 9, "Songdo Co-work Loft has a free first day. Quiet, fast Wi-Fi, and the meeting rooms are bookable by the hour. Highly recommend if you work remotely."],
  [7, "u-merchant", 9, "Reminder: Dalbit Coffee House now stays open until midnight on weekdays. Come say hi (and meet Mochi the cat)."],
  [8, "u-student", 8, "Tip: Gimbap Garage + ramyeon combo is the cheapest decent lunch near the main gate. Takes five minutes."],
  [9, "u-taemin", 7, "Boulder Nest is running a beginner social next week. No experience needed — shoes and chalk are included in the intro price."],
  [10, "u-daniel", 6, "Went to the Chinatown dumpling workshop last month and it was brilliant. Messy but delicious. Hope they run it again."],
  [11, "u-seoyeon", 5, "Does anyone know a quiet café that doesn't mind people staying four-plus hours? Need to finish my portfolio."],
  [12, "u-hana", 5, "@seoyeon Quiet Bean Roasters upstairs is strictly quiet and has outlets at almost every table. Worked well for me."],
  [13, "u-student", 4, "The Sinpo harbor at sunrise is worth the early alarm. Sinpo Harbor Coffee opens at 8 and the window counter is perfect."],
  [14, "u-merchant", 3, "We're starting a late-night open mic at Moonlight Dessert Café. Poets, musicians and comedians welcome — sign up at the door."],
  [15, "u-daniel", 2, "Language exchange at Dalbit tomorrow! Bring a friend and don't worry if your Korean is shaky."],
  [16, "u-student", 1, "Selling discount study guides!!! Message me for a link. Cheap cheap cheap."],
  [17, "u-hana", 1, "Weekend plan: Songdo Central Park, then coffee at the Roastery. Anyone want to join the Sunday 5K at 8am?"],
  [18, DEMO_USER_ID, 0, "Beta tip: try the AI discovery page with a question like 'quiet café near Inha with Wi-Fi under ₩8,000'."],
];

const REVIEW_POS: Record<string, string[]> = {
  Cafe: ["Great coffee and a calm atmosphere. I stayed for hours and nobody minded.", "Reliable Wi-Fi and plenty of outlets — perfect for assignments.", "Friendly staff and the pastries are absolutely worth it.", "Lovely interior, and the cold brew is the best I've had in the area.", "A real neighborhood favorite. Prices are fair and the seats are comfy."],
  Restaurant: ["Generous portions and very reasonable prices. Will be back.", "Tasty, filling and fast — a lifesaver between classes.", "The staff were welcoming and the food arrived piping hot.", "Authentic flavours. We came as a group and everyone left happy.", "Great value for money, especially with the student deal."],
  "Study space": ["Silent, clean and well lit. Exactly what I need before exams.", "Fast Wi-Fi, comfy chairs and fair prices. Booths are worth reserving.", "Very focused atmosphere. I get twice as much done here as at home.", "Staff keep the noise level in check, which I really appreciate.", "Good lighting and plenty of outlets. Highly recommended."],
  Shopping: ["Lovely curated selection and friendly owner.", "Found some real gems here. Prices are fair and staff are helpful.", "A great place to browse for gifts. I always find something unique.", "Cosy shop with unusual products you won't find in big stores.", "Good student discount and great quality."],
  Sports: ["Welcoming community and well-maintained equipment.", "Staff are friendly and helpful for beginners.", "Clean facilities and a great atmosphere. Worth the price.", "Great way to meet new people. The classes are well organised.", "Everything is well kept and the coaches are patient."],
  Culture: ["A beautiful and peaceful place. Learned a lot during my visit.", "Thoughtful programming and a lovely building.", "Worth a visit for the atmosphere alone.", "Staff were kind and knowledgeable. Gentle, enjoyable experience.", "A hidden gem in the city. I'd love to return."],
  Entertainment: ["So much fun with friends! Staff were helpful and the vibe is great.", "Great for a night out. Prices are reasonable and there's lots to do.", "We laughed the whole time. Highly recommended for groups.", "Clean, lively and well organised.", "A perfect rainy-day activity."],
  Beauty: ["Careful, friendly work and a relaxing space. Very happy with the result.", "Great attention to detail and reasonable student pricing.", "Booked easily and the stylist listened to what I wanted.", "Clean studio and lovely service from start to finish.", "Calm atmosphere and consistent quality."],
  Workshop: ["Warm community and friendly hosts.", "Fun and creative environment.", "Beginner-friendly and well organised.", "Nice space and helpful instructors.", "Good value and great atmosphere."],
};
const REVIEW_MIX: Record<string, string[]> = {
  default: ["Good overall but it gets crowded at peak times.", "Nice place, though slightly pricier than I expected.", "Decent experience. Service was a little slow when busy.", "Does the job. I'd go again but it isn't my favorite."],
};

export function buildSeed(now: number): DB {
  const rng = mulberry32(20261205);
  const DAY = 864e5;
  const iso = (ms: number) => new Date(ms).toISOString();
  const ago = (d: number, h = 0) => iso(now - d * DAY - h * 3600e3);
  const ahead = (d: number, h = 0) => iso(now + d * DAY + h * 3600e3);
  const at = (days: number, hour: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];

  const users: Row[] = [];
  const profiles: Row[] = [];
  USERS.forEach((u, i) => {
    const salt = "seed" + i;
    users.push({ id: u.id, email: u.email, salt, pw_hash: hashPassword(DEMO_PASSWORD, salt), created_at: ago(60 - i) });
    profiles.push({
      id: u.id, full_name: u.full_name, role: u.role, bio: u.bio, is_demo_account: !!u.demo,
      interests: u.interests, preferred_budget: null, preferred_distance_km: 3, language: "en",
      created_at: ago(60 - i), updated_at: ago(2),
    });
  });

  const businesses: Row[] = [];
  const hours: Row[] = [];
  BUSINESSES.forEach((b, idx) => {
    const [slug, name, category, area, address, price, amenities, description, hprofile, status, owner, coords] = b;
    const base = AREAS[area];
    const jitter = () => (rng() - 0.5) * 0.007;
    const lat = coords ? coords[0] : +(base.lat + jitter()).toFixed(5);
    const lng = coords ? coords[1] : +(base.lng + jitter()).toFixed(5);
    const id = slugId(slug);
    businesses.push({
      id, owner_id: owner, name, slug, category, description, address, area: base.label,
      phone: `+82-32-000-${String(101 + idx).padStart(4, "0")}`, email: `hello@${slug.split("-")[0]}.demo`,
      latitude: lat, longitude: lng, price_level: price, amenities,
      status, verification_status: status === "published" ? "verified" : "pending",
      verified_at: status === "published" ? ago(30 - (idx % 20)) : null,
      created_at: ago(45 - (idx % 30)), is_demo: true,
    });
    HOUR_PROFILES[hprofile].forEach((h, d) => {
      hours.push({ id: `${id}-h${d}`, business_id: id, day_of_week: d, open_time: h ? h[0] : null, close_time: h ? h[1] : null, is_closed: !h });
    });
  });

  const offers: Row[] = OFFERS.map(([n, slug, title, description, discount_text, s, e, status]) => ({
    id: `o-${n}`, business_id: slugId(slug), title, description, discount_text,
    starts_at: ahead(s), ends_at: ahead(e), status, created_at: ago(Math.max(0, -s) + 1), updated_at: ago(0), is_demo: true,
  }));

  const events: Row[] = EVENTS.map(([n, title, description, category, slug, day, hour, dur, status, organizer]) => {
    const biz = businesses.find((b) => b.id === slugId(slug))!;
    const start = at(day, hour);
    return {
      id: `e-${n}`, organizer_id: organizer, title, description, category, venue: biz.name, address: biz.address,
      latitude: biz.latitude, longitude: biz.longitude, starts_at: iso(start), ends_at: iso(start + dur * 3600e3),
      status, created_at: ago(20), is_demo: true,
    };
  });

  const community_posts: Row[] = POSTS.map(([n, author, d, body]) => ({
    id: `p-${n}`, author_id: author, body, status: "published", created_at: ago(d, n % 7), updated_at: ago(d, n % 7), is_demo: true,
  }));

  const reports: Row[] = [
    { id: "r-1", reporter_id: DEMO_USER_ID, target_id: "p-2", target_type: "community_post", reason: "Demo moderation queue item: review this sample community post.", status: "open", created_at: ago(2), is_demo: true },
    { id: "r-2", reporter_id: "u-hana", target_id: "p-16", target_type: "community_post", reason: "Looks like spam / unsolicited selling.", status: "open", created_at: ago(1), is_demo: true },
    { id: "r-3", reporter_id: "u-seoyeon", target_id: "p-16", target_type: "community_post", reason: "Advertising without context. Please review.", status: "open", created_at: ago(0, 6), is_demo: true },
    { id: "r-4", reporter_id: "u-daniel", target_id: "p-5", target_type: "community_post", reason: "Possible duplicate of an earlier question.", status: "open", created_at: ago(4), is_demo: true },
    { id: "r-5", reporter_id: "u-student", target_id: "p-11", target_type: "community_post", reason: "Resolved example: reported by mistake.", status: "resolved", created_at: ago(5), resolved_by: DEMO_USER_ID, resolved_at: ago(4), is_demo: true },
  ];

  const notifications: Row[] = [
    { id: "n-1", user_id: DEMO_USER_ID, title: "Welcome to NearU Beta", body: "Your local demo workspace is ready. Explore the resident, merchant and admin experiences.", read_at: null, created_at: ago(0, 2), is_demo: true },
    { id: "n-2", user_id: DEMO_USER_ID, title: "Merchant listing verified", body: "Campus Brew Lab is published and visible in Explore.", read_at: null, created_at: ago(1), is_demo: true },
    { id: "n-3", user_id: DEMO_USER_ID, title: "3 businesses awaiting review", body: "Incheon Makers Studio, Clay & Kiln Studio and Midnight Bakery Collective need verification.", read_at: null, created_at: ago(1, 4), is_demo: true },
    { id: "n-4", user_id: DEMO_USER_ID, title: "New community report", body: "A community post was flagged as possible spam.", read_at: null, created_at: ago(0, 6), is_demo: true },
    { id: "n-5", user_id: "u-merchant", title: "Offer claimed", body: "A student claimed 'Study hour refill' at Quiet Bean Roasters.", read_at: null, created_at: ago(0, 3), is_demo: true },
    { id: "n-6", user_id: "u-merchant", title: "Profile views are up", body: "Your listings had 40% more views than last week.", read_at: null, created_at: ago(2), is_demo: true },
    { id: "n-7", user_id: "u-student", title: "New offer near you", body: "Deep Focus Study Café published a 10-hour study pass.", read_at: null, created_at: ago(3), is_demo: true },
  ];

  const favorites: Row[] = [
    [DEMO_USER_ID, "b-campus-brew-lab", "business"], [DEMO_USER_ID, "e-1", "event"],
    ["u-student", "b-quiet-bean-roasters", "business"], ["u-student", "b-deep-focus-study-cafe", "business"],
    ["u-student", "b-boulder-nest-climbing-gym", "business"], ["u-student", "e-5", "event"], ["u-student", "e-13", "event"],
    ["u-seoyeon", "b-bupyeong-underground-vintage", "business"], ["u-seoyeon", "b-gaehang-tea-house", "business"], ["u-seoyeon", "e-16", "event"],
    ["u-daniel", "b-chinatown-dumpling-house", "business"], ["u-daniel", "e-3", "event"], ["u-daniel", "e-6", "event"],
    ["u-hana", "b-songdo-central-roastery", "business"], ["u-hana", "b-songdo-cowork-loft", "business"], ["u-hana", "e-11", "event"],
  ].map(([user_id, target_id, target_type], i) => ({ id: `f-${i + 1}`, user_id, target_id, target_type, created_at: ago(i % 12), is_demo: true }));

  const claimDefs: [offer: number, user: string, status: string, code: string, d: number][] = [
    [1, DEMO_USER_ID, "claimed", "NEARUDEMO01", 0],
    [1, "u-student", "redeemed", "STUDENT0001", 6], [1, "u-seoyeon", "claimed", "SEOYEON001", 2],
    [4, "u-student", "claimed", "BEANREFILL", 0], [4, "u-hana", "redeemed", "HANAREFIL1", 8],
    [2, "u-student", "redeemed", "LUNCHSET01", 7], [2, "u-daniel", "redeemed", "LUNCHSET02", 4],
    [5, "u-daniel", "claimed", "NIGHTOWL01", 1], [6, "u-hana", "claimed", "ROASTTOUR1", 3],
    [7, "u-daniel", "redeemed", "DUMPLING01", 5], [7, "u-seoyeon", "claimed", "DUMPLING02", 1],
    [9, "u-student", "redeemed", "GIMBAPCOMB", 9], [11, "u-student", "claimed", "FOCUSPASS1", 2],
    [14, "u-seoyeon", "redeemed", "VINTAGE001", 6], [16, "u-student", "claimed", "BOULDER001", 1],
    [21, "u-seoyeon", "claimed", "HARUCUT001", 3],
  ];
  const offer_claims: Row[] = claimDefs.map(([o, user, status, code, d], i) => {
    const offer = offers.find((x) => x.id === `o-${o}`)!;
    return {
      id: `c-${i + 1}`, offer_id: offer.id, business_id: offer.business_id, user_id: user, redemption_code: code, status,
      claimed_at: ago(d, 2), redeemed_at: status === "redeemed" ? ago(Math.max(0, d - 1)) : null,
      redeemed_by: status === "redeemed" ? "u-merchant" : null, is_demo: true,
    };
  });

  const reviewers = ["u-student", "u-seoyeon", "u-daniel", "u-hana", "u-merchant", "u-taemin"];
  const reviews: Row[] = [];
  businesses.filter((b) => b.status === "published").forEach((b) => {
    const n = 2 + Math.floor(rng() * 4);
    const pool = [...reviewers].sort(() => rng() - 0.5).slice(0, n);
    pool.forEach((uid, i) => {
      if (uid === b.owner_id) return;
      const r = rng();
      const rating = r < 0.55 ? 5 : r < 0.8 ? 4 : r < 0.94 ? 3 : 2;
      const content = rating >= 4 ? pick(REVIEW_POS[b.category] || REVIEW_POS.Cafe) : pick(REVIEW_MIX.default);
      reviews.push({
        id: `rv-${reviews.length + 1}`, user_id: uid, business_id: b.id, rating, content,
        verified_visit: rng() > 0.6, status: "published", created_at: ago(1 + Math.floor(rng() * 40) + i), updated_at: ago(1), is_demo: true,
      });
    });
  });

  // Analytics: ~30 days of views / direction clicks / claims, weighted so some businesses are clearly more popular.
  const business_analytics: Row[] = [];
  let aid = 1;
  businesses.filter((b) => b.status === "published").forEach((b) => {
    const popularity = 0.5 + rng() * 1.6 + (["Cafe", "Study space", "Restaurant"].includes(b.category) ? 0.5 : 0);
    const views = Math.round(8 + popularity * 14);
    for (let i = 0; i < views; i++) {
      business_analytics.push({ id: `a-${aid++}`, business_id: b.id, event_type: "profile_view", user_id: rng() > 0.4 ? pick(USERS).id : null, metadata: { source: "demo_seed" }, created_at: ago(rng() * 30), is_demo: true });
    }
    const clicks = Math.round(views * 0.18);
    for (let i = 0; i < clicks; i++) {
      business_analytics.push({ id: `a-${aid++}`, business_id: b.id, event_type: "direction_click", user_id: rng() > 0.5 ? pick(USERS).id : null, metadata: { source: "demo_seed" }, created_at: ago(rng() * 30), is_demo: true });
    }
  });
  offer_claims.forEach((c) => {
    business_analytics.push({ id: `a-${aid++}`, business_id: c.business_id, event_type: "offer_claim", user_id: c.user_id, metadata: { source: "demo_seed", offer_id: c.offer_id }, created_at: c.claimed_at, is_demo: true });
    if (c.status === "redeemed") business_analytics.push({ id: `a-${aid++}`, business_id: c.business_id, event_type: "redemption", user_id: c.user_id, metadata: { source: "demo_seed" }, created_at: c.redeemed_at, is_demo: true });
  });

  return {
    version: SEED_VERSION,
    tables: {
      users, profiles, businesses, business_hours: hours, business_images: [],
      business_managers: [{ id: "m-1", business_id: "b-boulder-nest-climbing-gym", user_id: "u-taemin", created_at: ago(20) }, { id: "m-2", business_id: "b-yonghyeon-fit-club", user_id: "u-taemin", created_at: ago(20) }],
      offers, offer_claims, events, reviews, favorites, community_posts, reports, business_analytics, notifications, recommendation_logs: [],
    },
  };
}
