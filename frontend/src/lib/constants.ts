export const CATEGORIES = [
  { id: "All", label: "All stays", icon: "Sparkles" },
  { id: "Beachfront", label: "Beachfront", icon: "Waves" },
  { id: "Cabins", label: "Cabins", icon: "Trees" },
  { id: "Amazing views", label: "Amazing views", icon: "Mountain" },
  { id: "Design", label: "Design", icon: "Compass" },
  { id: "Lakefront", label: "Lakefront", icon: "Sailboat" },
  { id: "Tropical", label: "Tropical", icon: "Palmtree" },
  { id: "Countryside", label: "Countryside", icon: "Home" },
  { id: "City center", label: "City center", icon: "Building2" },
  { id: "Tiny homes", label: "Tiny homes", icon: "Tent" },
  { id: "Ski-in/out", label: "Ski-in/out", icon: "Snowflake" },
  { id: "Mansions", label: "Mansions", icon: "Crown" },
  { id: "Trending", label: "Trending", icon: "Flame" },
] as const;

export const PROPERTY_TYPES = [
  "Entire home",
  "Cabin",
  "Villa",
  "Apartment",
  "Loft",
  "Tiny home",
  "Private room",
] as const;

export const POPULAR_DESTINATIONS = [
  { city: "Aspen", region: "Colorado, United States", tagline: "Mountain cabins & alpine retreats" },
  { city: "Malibu", region: "California, United States", tagline: "Oceanfront decks & coastal light" },
  { city: "Kyoto", region: "Japan", tagline: "Historic machiya & quiet gardens" },
  { city: "Santorini", region: "Greece", tagline: "Cliffside pools & Aegean sunsets" },
  { city: "Paris", region: "France", tagline: "Sunlit Haussmann lofts" },
  { city: "Ubud", region: "Bali, Indonesia", tagline: "Jungle villas & rice terrace views" },
] as const;

export const FALLBACK_LISTING_IMAGE = "/images/listings/interior-living.jpg";

export const SAMPLE_UPLOAD_PRESETS = [
  { label: "Sunlit Living Room", url: "/images/listings/interior-living.jpg" },
  { label: "Organic Linen Suite", url: "/images/listings/interior-bedroom.jpg" },
  { label: "Minimalist Kitchen", url: "/images/listings/interior-kitchen.jpg" },
  { label: "Spa Soaking Bath", url: "/images/listings/interior-bath.jpg" },
  { label: "Sunset Lounge Terrace", url: "/images/listings/interior-terrace.jpg" },
  { label: "Alpine Timber Cabin", url: "/images/listings/aspen-cabin.jpg" },
];
