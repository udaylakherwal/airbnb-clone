from datetime import date, timedelta
from typing import Dict, List

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.booking import Booking
from app.models.listing import Amenity, Listing, ListingImage
from app.models.review import Review
from app.models.user import User
from app.models.wishlist import Wishlist
from app.services.pricing import calculate_price_breakdown
from app.services.reviews import recalculate_listing_rating

AMENITY_CATALOG = [
    {"slug": "wifi", "name": "Fast Wi-Fi", "icon": "Wifi", "category": "Essentials"},
    {"slug": "kitchen", "name": "Chef's kitchen", "icon": "UtensilsCrossed", "category": "Essentials"},
    {"slug": "washer", "name": "Washer & dryer", "icon": "WashingMachine", "category": "Essentials"},
    {"slug": "ac", "name": "Air conditioning", "icon": "Snowflake", "category": "Essentials"},
    {"slug": "workspace", "name": "Dedicated workspace", "icon": "Laptop", "category": "Essentials"},
    {"slug": "pet_friendly", "name": "Pets allowed", "icon": "PawPrint", "category": "Essentials"},
    {"slug": "parking", "name": "Free parking on premises", "icon": "Car", "category": "Location"},
    {"slug": "ocean_view", "name": "Waterfront / ocean view", "icon": "Waves", "category": "Location"},
    {"slug": "mountain_view", "name": "Mountain panorama", "icon": "Mountain", "category": "Location"},
    {"slug": "pool", "name": "Private pool", "icon": "Droplets", "category": "Features"},
    {"slug": "hot_tub", "name": "Private hot tub", "icon": "Bath", "category": "Features"},
    {"slug": "fireplace", "name": "Indoor fireplace", "icon": "Flame", "category": "Features"},
    {"slug": "patio", "name": "Private patio or terrace", "icon": "Sun", "category": "Features"},
    {"slug": "ev_charger", "name": "EV charger", "icon": "Zap", "category": "Features"},
    {"slug": "self_checkin", "name": "Self check-in (smart lock)", "icon": "KeyRound", "category": "Safety"},
    {"slug": "smoke_alarm", "name": "Smoke & carbon monoxide alarm", "icon": "ShieldCheck", "category": "Safety"},
]

INTERIOR_GALLERY = [
    ("/images/listings/interior-living.jpg", "Sunlit open-concept living room"),
    ("/images/listings/interior-bedroom.jpg", "Primary suite with organic linens"),
    ("/images/listings/interior-kitchen.jpg", "Fully equipped designer kitchen"),
    ("/images/listings/interior-bath.jpg", "Spa-style soaking bath"),
    ("/images/listings/interior-terrace.jpg", "Evening outdoor dining & lounge"),
]

SEED_LISTINGS = [
    {
        "host_email": "host@airbnb.demo",
        "title": "Timberline A-Frame with Hot Tub & Pine Views",
        "description": "Perched among quiet aspen groves ten minutes from downtown Aspen, this architectural A-frame pairs warm Douglas fir beams with radiant heated floors, a cedar soaking hot tub on the deck, and effortless access to alpine trails.",
        "property_type": "Cabin",
        "category": "Cabins",
        "address": "418 Red Mountain Rd",
        "city": "Aspen",
        "state": "Colorado",
        "country": "United States",
        "latitude": 39.1911,
        "longitude": -106.8175,
        "price_per_night": 385,
        "cleaning_fee": 75,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 4,
        "bathrooms": 2.5,
        "house_rules": "No smoking indoors. Quiet hours after 10:00 PM. Remove ski boots in the mudroom.",
        "hero": "/images/listings/aspen-cabin.jpg",
        "amenities": ["wifi", "kitchen", "hot_tub", "fireplace", "mountain_view", "parking", "self_checkin", "smoke_alarm", "workspace"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Glass Pacific Pavilion on Carbon Beach",
        "description": "Wake up directly above the surf in this sunlit Malibu glass residence. Sliding walls open onto a private teak oceanfront deck, complete with outdoor rain shower, espresso bar, and uninterrupted sunset panoramas.",
        "property_type": "Entire home",
        "category": "Beachfront",
        "address": "22140 Pacific Coast Hwy",
        "city": "Malibu",
        "state": "California",
        "country": "United States",
        "latitude": 34.0365,
        "longitude": -118.6784,
        "price_per_night": 640,
        "cleaning_fee": 120,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 3,
        "bathrooms": 3.0,
        "house_rules": "No parties or events. Please rinse sand at the outdoor shower before entering.",
        "hero": "/images/listings/malibu-beach.jpg",
        "amenities": ["wifi", "kitchen", "ac", "ocean_view", "patio", "parking", "ev_charger", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "host@airbnb.demo",
        "title": "Restored Cedar Machiya with Zen Moss Courtyard",
        "description": "Tucked down a lantern-lit lane in historic Higashiyama, this century-old Kyoto townhouse was restored by local artisans with hinoki soaking tub, shoji screens, and a private moss garden.",
        "property_type": "Entire home",
        "category": "Design",
        "address": "74 Shimokawara-cho, Higashiyama",
        "city": "Kyoto",
        "state": "Kyoto Prefecture",
        "country": "Japan",
        "latitude": 35.0037,
        "longitude": 135.7785,
        "price_per_night": 265,
        "cleaning_fee": 45,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 1.5,
        "house_rules": "Please remove shoes at the genkan entrance. Respect quiet neighborhood hours.",
        "hero": "/images/listings/kyoto-machiya.jpg",
        "amenities": ["wifi", "kitchen", "ac", "washer", "workspace", "patio", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Caldera Cliffside Villa with Heated Plunge Pool",
        "description": "Carved into the volcanic cliffs of Oia, this whitewashed Cycladic sanctuary frames endless Aegean views from a private heated infinity plunge pool and shaded pergola dining terrace.",
        "property_type": "Villa",
        "category": "Amazing views",
        "address": "Nikolaou Nomikou Path 18",
        "city": "Santorini",
        "state": "South Aegean",
        "country": "Greece",
        "latitude": 36.4618,
        "longitude": 25.3753,
        "price_per_night": 520,
        "cleaning_fee": 85,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "house_rules": "Check-in includes complimentary luggage porterage from Oia main square.",
        "hero": "/images/listings/santorini-villa.jpg",
        "amenities": ["wifi", "kitchen", "ac", "pool", "ocean_view", "patio", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Villa Riva Stone Estate on Lake Como",
        "description": "Set along the tranquil western shore near Bellagio, this historic stone villa features manicured cypress terraces, private lakeside boat dock, and sunlit frescoed salons.",
        "property_type": "Villa",
        "category": "Lakefront",
        "address": "Via Regina 42, Tremezzo",
        "city": "Lake Como",
        "state": "Lombardy",
        "country": "Italy",
        "latitude": 45.9845,
        "longitude": 9.2226,
        "price_per_night": 740,
        "cleaning_fee": 140,
        "max_guests": 8,
        "bedrooms": 4,
        "beds": 5,
        "bathrooms": 4.0,
        "house_rules": "Private boat mooring available upon request. No smoking inside historic rooms.",
        "hero": "/images/listings/como-lakefront.jpg",
        "amenities": ["wifi", "kitchen", "ac", "washer", "ocean_view", "patio", "parking", "fireplace", "smoke_alarm"],
    },
    {
        "host_email": "host@airbnb.demo",
        "title": "Canopy Bamboo Sanctuary in Ubud Rice Terraces",
        "description": "Designed with sustainable local bamboo and reclaimed teak, this airy tropical villa hovers above emerald jungle palms and terraced paddies with an infinity salt pool.",
        "property_type": "Villa",
        "category": "Tropical",
        "address": "Jalan Raya Sayan 88",
        "city": "Ubud",
        "state": "Bali",
        "country": "Indonesia",
        "latitude": -8.5069,
        "longitude": 115.2425,
        "price_per_night": 195,
        "cleaning_fee": 35,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "house_rules": "Daily tropical breakfast available on request. Eco-friendly toiletries provided.",
        "hero": "/images/listings/bali-tropical.jpg",
        "amenities": ["wifi", "kitchen", "ac", "pool", "patio", "workspace", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Honey-Stone Rose Cottage in Bibury Meadows",
        "description": "A storybook 17th-century Cotswolds limestone cottage framed by climbing roses, flagstone floors, an Aga range kitchen, and wood-burning hearth steps from country footpaths.",
        "property_type": "Entire home",
        "category": "Countryside",
        "address": "14 Arlington Row",
        "city": "Cotswolds",
        "state": "Gloucestershire",
        "country": "United Kingdom",
        "latitude": 51.7586,
        "longitude": -1.8325,
        "price_per_night": 235,
        "cleaning_fee": 50,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 1.5,
        "house_rules": "Well-behaved dogs welcome. Keep garden gate latched.",
        "hero": "/images/listings/cotswolds-cottage.jpg",
        "amenities": ["wifi", "kitchen", "washer", "fireplace", "patio", "parking", "pet_friendly", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Haussmann Sunlit Loft in Historic Le Marais",
        "description": "High ceilings, chevron oak parquet, marble fireplace, and tall French casements overlooking Paris rooftops. Steps from Place des Vosges galleries, bakeries, and metro.",
        "property_type": "Apartment",
        "category": "City center",
        "address": "26 Rue des Francs-Bourgeois",
        "city": "Paris",
        "state": "Ile-de-France",
        "country": "France",
        "latitude": 48.8575,
        "longitude": 2.3612,
        "price_per_night": 295,
        "cleaning_fee": 55,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 1.5,
        "house_rules": "Elevator access to 4th floor. No parties or loud music after 10:00 PM.",
        "hero": "/images/listings/paris-loft.jpg",
        "amenities": ["wifi", "kitchen", "ac", "washer", "workspace", "fireplace", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "host@airbnb.demo",
        "title": "Monolith Glass Tiny Home in Joshua Tree Boulders",
        "description": "A striking corten-steel and glass architectural desert cabin set on 5 private acres of Mojave boulders, featuring stargazing skylights, cowboy soaking tub, and firepit deck.",
        "property_type": "Tiny home",
        "category": "Tiny homes",
        "address": "6190 Boulder View Trail",
        "city": "Joshua Tree",
        "state": "California",
        "country": "United States",
        "latitude": 34.1347,
        "longitude": -116.3131,
        "price_per_night": 245,
        "cleaning_fee": 45,
        "max_guests": 2,
        "bedrooms": 1,
        "beds": 1,
        "bathrooms": 1.0,
        "house_rules": "Respect desert wildlife and dark-sky exterior lighting rules.",
        "hero": "/images/listings/joshua-desert.jpg",
        "amenities": ["wifi", "kitchen", "ac", "hot_tub", "patio", "parking", "ev_charger", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Casa Cenote Eco-Villa with Private Jungle Pool",
        "description": "Artisanal chukum plaster walls, rooftop hammock lounge, and private courtyard pool tucked minutes from Tulum's white-sand beaches and tranquil boutique cafes.",
        "property_type": "Villa",
        "category": "Tropical",
        "address": "Calle 12 Sur, La Veleta",
        "city": "Tulum",
        "state": "Quintana Roo",
        "country": "Mexico",
        "latitude": 20.2007,
        "longitude": -87.4664,
        "price_per_night": 225,
        "cleaning_fee": 40,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 3,
        "bathrooms": 2.5,
        "house_rules": "Complimentary beach bicycles included. Biodegradable sunscreen appreciated.",
        "hero": "/images/listings/tulum-jungle.jpg",
        "amenities": ["wifi", "kitchen", "ac", "pool", "patio", "parking", "workspace", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Emerald Peak Timber Lodge overlooking Glacial Lake",
        "description": "Floor-to-ceiling timber windows frame turquoise mountain water and jagged Rockies peaks. Features wrap-around cedar deck, wood stove, and heated gear room.",
        "property_type": "Cabin",
        "category": "Lakefront",
        "address": "312 Bow Valley Parkway",
        "city": "Banff",
        "state": "Alberta",
        "country": "Canada",
        "latitude": 51.1784,
        "longitude": -115.5708,
        "price_per_night": 410,
        "cleaning_fee": 80,
        "max_guests": 8,
        "bedrooms": 4,
        "beds": 5,
        "bathrooms": 3.0,
        "house_rules": "Store food indoors due to local wildlife guidelines.",
        "hero": "/images/listings/banff-chalet.jpg",
        "amenities": ["wifi", "kitchen", "washer", "fireplace", "mountain_view", "ocean_view", "parking", "pet_friendly", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Terrazza Limoni Cliff House above Positano",
        "description": "Scented lemon trees shade a hand-painted Vietri ceramic terrace overlooking Positano's pastel cascade and the Tyrrhenian Sea. Includes chef kitchen and outdoor pizza oven.",
        "property_type": "Entire home",
        "category": "Amazing views",
        "address": "Via Laurito 54",
        "city": "Positano",
        "state": "Campania",
        "country": "Italy",
        "latitude": 40.6281,
        "longitude": 14.4850,
        "price_per_night": 475,
        "cleaning_fee": 90,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "house_rules": "120 scenic stone steps from coastal road. Luggage assistance arranged.",
        "hero": "/images/listings/amalfi-terrace.jpg",
        "amenities": ["wifi", "kitchen", "ac", "ocean_view", "patio", "washer", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "host@airbnb.demo",
        "title": "Aurora Glass Pod with Geothermal Soak Tub",
        "description": "Heated triple-pane glass walls offer 270-degree views of moss lava fields and northern skies just 35 minutes outside Reykjavik, paired with a private geothermal soaking tub.",
        "property_type": "Tiny home",
        "category": "Trending",
        "address": "Hveragerdi Lava Road 9",
        "city": "Reykjavik",
        "state": "South Iceland",
        "country": "Iceland",
        "latitude": 64.0003,
        "longitude": -21.1890,
        "price_per_night": 315,
        "cleaning_fee": 55,
        "max_guests": 2,
        "bedrooms": 1,
        "beds": 1,
        "bathrooms": 1.0,
        "house_rules": "Blackout blinds available for midnight sun season.",
        "hero": "/images/listings/iceland-glass.jpg",
        "amenities": ["wifi", "kitchen", "hot_tub", "mountain_view", "parking", "ev_charger", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Riad Zellige Courtyard Sanctuary in Medina",
        "description": "Behind cedar doors in Marrakech's peaceful Mouassine quarter lies an oasis of emerald zellige tilework, tranquil plunge pool, orange trees, and rooftop Atlas Mountain views.",
        "property_type": "Villa",
        "category": "Design",
        "address": "Derb El Ferrane 11",
        "city": "Marrakech",
        "state": "Marrakech-Safi",
        "country": "Morocco",
        "latitude": 31.6295,
        "longitude": -7.9811,
        "price_per_night": 280,
        "cleaning_fee": 50,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 3,
        "bathrooms": 3.0,
        "house_rules": "Mint tea welcome service included upon arrival.",
        "hero": "/images/listings/marrakech-riad.jpg",
        "amenities": ["wifi", "kitchen", "ac", "pool", "patio", "workspace", "smoke_alarm"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Matterhorn Ski-In Chalet with Sauna & Hearth",
        "description": "Step directly onto Zermatt pistes from this timber-and-slate alpine chalet. Unwind beside the central stone hearth or on the south balcony facing the Matterhorn peak.",
        "property_type": "Cabin",
        "category": "Ski-in/out",
        "address": "Schluhmattstrasse 92",
        "city": "Zermatt",
        "state": "Valais",
        "country": "Switzerland",
        "latitude": 46.0207,
        "longitude": 7.7491,
        "price_per_night": 590,
        "cleaning_fee": 110,
        "max_guests": 6,
        "bedrooms": 3,
        "beds": 4,
        "bathrooms": 2.5,
        "house_rules": "Zermatt is car-free; electric taxi transfer from station can be arranged.",
        "hero": "/images/listings/zermatt-ski.jpg",
        "amenities": ["wifi", "kitchen", "washer", "fireplace", "hot_tub", "mountain_view", "patio", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "host@airbnb.demo",
        "title": "Redwood Cantilever House above Big Sur Coast",
        "description": "Suspended between ancient coastal redwoods and dramatic Pacific cliffs, this architectural hideaway offers wrap-around decks, soaking tub, and curated vinyl collection.",
        "property_type": "Entire home",
        "category": "Trending",
        "address": "48200 Coast Ridge Rd",
        "city": "Big Sur",
        "state": "California",
        "country": "United States",
        "latitude": 36.2704,
        "longitude": -121.8081,
        "price_per_night": 495,
        "cleaning_fee": 95,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "house_rules": "No open flames outdoors due to coastal redwood fire safety.",
        "hero": "/images/listings/bigsur-ocean.jpg",
        "amenities": ["wifi", "kitchen", "fireplace", "ocean_view", "patio", "parking", "ev_charger", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "liam@airbnb.demo",
        "title": "Cast-Iron SoHo Penthouse Loft with Skyline Terrace",
        "description": "Occupying the top floor of an 1890 cast-iron landmark in SoHo, this expansive loft boasts 14-foot ceilings, arched factory windows, private keyed elevator, and landscaped roof deck.",
        "property_type": "Loft",
        "category": "City center",
        "address": "118 Mercer St, Penthouse",
        "city": "New York",
        "state": "New York",
        "country": "United States",
        "latitude": 40.7243,
        "longitude": -73.9986,
        "price_per_night": 540,
        "cleaning_fee": 100,
        "max_guests": 4,
        "bedrooms": 2,
        "beds": 2,
        "bathrooms": 2.0,
        "house_rules": "No commercial shoots without prior approval. Quiet hours after 10:30 PM.",
        "hero": "/images/listings/nyc-penthouse.jpg",
        "amenities": ["wifi", "kitchen", "ac", "washer", "workspace", "patio", "self_checkin", "smoke_alarm"],
    },
    {
        "host_email": "elena@airbnb.demo",
        "title": "Limestone Cliff Estate overlooking Atlantic Cove",
        "description": "Sweeping Mediterranean limestone arches, heated saltwater infinity pool, shaded dining pergola, and private cliff path down to golden Algarve sands.",
        "property_type": "Villa",
        "category": "Mansions",
        "address": "Estrada da Marinha 7",
        "city": "Lagos",
        "state": "Algarve",
        "country": "Portugal",
        "latitude": 37.0902,
        "longitude": -8.6744,
        "price_per_night": 690,
        "cleaning_fee": 130,
        "max_guests": 10,
        "bedrooms": 5,
        "beds": 6,
        "bathrooms": 4.5,
        "house_rules": "Pool fence available upon request for families with young children.",
        "hero": "/images/listings/algarve-cliff.jpg",
        "amenities": ["wifi", "kitchen", "ac", "washer", "pool", "ocean_view", "patio", "parking", "ev_charger", "smoke_alarm"],
    },
]

SAMPLE_REVIEWS = [
    ("Absolutely unforgettable stay. Every detail in the architecture and linens felt intentional and calm.", 5),
    ("Spotless home, seamless check-in, and views even better than the photos. Would rebook in a heartbeat.", 5),
    ("Wonderful host communication and an incredible neighborhood base. Kitchen had everything we needed.", 5),
    ("Peaceful, stylish, and thoughtfully stocked. Great Wi-Fi for remote work and relaxing evenings.", 4),
]


def seed_database(db: Session) -> None:
    existing_users = db.scalars(select(User.id).limit(1)).first()
    if existing_users is not None:
        return

    # 1. Seed amenities
    amenities_by_slug: Dict[str, Amenity] = {}
    for item in AMENITY_CATALOG:
        amenity = Amenity(**item)
        db.add(amenity)
        amenities_by_slug[item["slug"]] = amenity
    db.flush()

    # 2. Seed users (Hosts + Guests)
    pw_hash = hash_password("password123")
    users_data = [
        {
            "name": "Maya Lin",
            "email": "host@airbnb.demo",
            "password_hash": pw_hash,
            "avatar_url": "https://api.dicebear.com/9.x/avataaars/svg?seed=MayaLin",
            "bio": "Architect & hospitality curator hosting design-forward cabins, coastal homes, and townhouses worldwide.",
            "is_host": True,
            "is_superhost": True,
            "is_verified": True,
        },
        {
            "name": "Liam O'Connor",
            "email": "liam@airbnb.demo",
            "password_hash": pw_hash,
            "avatar_url": "https://api.dicebear.com/9.x/avataaars/svg?seed=LiamOConnor",
            "bio": "Mountain & coastal host sharing thoughtfully restored properties with attentive local recommendations.",
            "is_host": True,
            "is_superhost": True,
            "is_verified": True,
        },
        {
            "name": "Elena Rossi",
            "email": "elena@airbnb.demo",
            "password_hash": pw_hash,
            "avatar_url": "https://api.dicebear.com/9.x/avataaars/svg?seed=ElenaRossi",
            "bio": "Mediterranean villa owner & interior stylist focused on warm hospitality and slow travel.",
            "is_host": True,
            "is_superhost": False,
            "is_verified": True,
        },
        {
            "name": "Alex Rivera",
            "email": "guest@airbnb.demo",
            "password_hash": pw_hash,
            "avatar_url": "https://api.dicebear.com/9.x/avataaars/svg?seed=AlexRivera",
            "bio": "Product designer and curious traveler seeking quiet, inspiring stays.",
            "is_host": False,
            "is_superhost": False,
            "is_verified": True,
        },
        {
            "name": "Sarah Kim",
            "email": "sarah@airbnb.demo",
            "password_hash": pw_hash,
            "avatar_url": "https://api.dicebear.com/9.x/avataaars/svg?seed=SarahKim",
            "bio": "Food writer and weekend hiker exploring unique architecture.",
            "is_host": False,
            "is_superhost": False,
            "is_verified": True,
        },
    ]

    users_by_email: Dict[str, User] = {}
    for udata in users_data:
        user = User(**udata)
        db.add(user)
        users_by_email[udata["email"]] = user
    db.flush()

    # 3. Seed listings + images + amenities
    created_listings: List[Listing] = []
    for idx, item in enumerate(SEED_LISTINGS):
        host = users_by_email[item["host_email"]]
        listing = Listing(
            host_id=host.id,
            title=item["title"],
            description=item["description"],
            property_type=item["property_type"],
            category=item["category"],
            address=item["address"],
            city=item["city"],
            state=item["state"],
            country=item["country"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            price_per_night=item["price_per_night"],
            cleaning_fee=item["cleaning_fee"],
            max_guests=item["max_guests"],
            bedrooms=item["bedrooms"],
            beds=item["beds"],
            bathrooms=item["bathrooms"],
            house_rules=item["house_rules"],
            check_in_time="15:00",
            check_out_time="11:00",
            is_active=True,
        )
        listing.amenities = [amenities_by_slug[s] for s in item["amenities"] if s in amenities_by_slug]

        # Hero + 4 rotating interior photos for rich 5-image bento galleries
        listing.images.append(ListingImage(url=item["hero"], caption=item["title"], display_order=0))
        for offset in range(4):
            img_url, caption = INTERIOR_GALLERY[(idx + offset) % len(INTERIOR_GALLERY)]
            listing.images.append(ListingImage(url=img_url, caption=caption, display_order=offset + 1))

        db.add(listing)
        created_listings.append(listing)
    db.flush()

    # 4. Seed bookings (past completed, upcoming confirmed, and one cancelled)
    guest_alex = users_by_email["guest@airbnb.demo"]
    guest_sarah = users_by_email["sarah@airbnb.demo"]
    today = date.today()

    seed_bookings = [
        # Upcoming trip for Demo Guest (blocks Kyoto Machiya)
        (created_listings[2], guest_alex, today + timedelta(days=10), today + timedelta(days=14), 2, 0, "confirmed", "HMSEED1001"),
        # Upcoming trip for Sarah on Aspen Cabin (gives Demo Host Maya an active reservation & blocked dates!)
        (created_listings[0], guest_sarah, today + timedelta(days=6), today + timedelta(days=9), 4, 0, "confirmed", "HMSEED1002"),
        # Upcoming trip for Alex on Malibu Beachfront
        (created_listings[1], guest_alex, today + timedelta(days=21), today + timedelta(days=25), 2, 1, "confirmed", "HMSEED1003"),
        # Past completed trip for Alex on Aspen Cabin
        (created_listings[0], guest_alex, today - timedelta(days=28), today - timedelta(days=24), 2, 0, "completed", "HMSEED1004"),
        # Cancelled trip for Alex on Paris Loft
        (created_listings[7], guest_alex, today + timedelta(days=35), today + timedelta(days=38), 2, 0, "cancelled", "HMSEED1005"),
        # Past completed trip for Sarah on Bali Villa
        (created_listings[5], guest_sarah, today - timedelta(days=18), today - timedelta(days=13), 2, 0, "completed", "HMSEED1006"),
    ]

    for listing, guest, check_in, check_out, adults, children, status, code in seed_bookings:
        nights = (check_out - check_in).days
        breakdown = calculate_price_breakdown(listing.price_per_night, listing.cleaning_fee, nights)
        db.add(
            Booking(
                confirmation_code=code,
                listing_id=listing.id,
                guest_id=guest.id,
                check_in=check_in,
                check_out=check_out,
                adults=adults,
                children=children,
                infants=0,
                guests_total=adults + children,
                nights=breakdown.nights,
                nightly_rate=breakdown.nightly_rate,
                subtotal=breakdown.subtotal,
                cleaning_fee=breakdown.cleaning_fee,
                service_fee=breakdown.service_fee,
                taxes=breakdown.taxes,
                total_price=breakdown.total_price,
                status=status,
                payment_method_last4="4242",
            )
        )
    db.flush()

    # 5. Seed reviews across listings & compute accurate averages
    # Leave most listings unreviewed by guest_alex so evaluators using Demo Guest can test submitting reviews
    for idx, listing in enumerate(created_listings):
        reviewer_pool = [
            u
            for u in [guest_sarah, users_by_email["liam@airbnb.demo"], users_by_email["elena@airbnb.demo"]]
            if u.id != listing.host_id
        ]
        if idx in (0, 2, 5):
            reviewer_pool.insert(0, guest_alex)
        for r_idx in range(min(3, len(reviewer_pool))):
            comment, base_score = SAMPLE_REVIEWS[(idx + r_idx) % len(SAMPLE_REVIEWS)]
            score = 5 if (idx % 3 != 2 or r_idx == 0) else base_score
            db.add(
                Review(
                    listing_id=listing.id,
                    author_id=reviewer_pool[r_idx].id,
                    rating=score,
                    cleanliness=5 if score == 5 else 4,
                    accuracy=5,
                    communication=5,
                    location=5,
                    checkin=5,
                    value=score,
                    comment=comment,
                )
            )
        db.flush()
        recalculate_listing_rating(db, listing)

    # 6. Seed wishlists for Demo Guest
    for listing in [created_listings[0], created_listings[3], created_listings[5], created_listings[8]]:
        db.add(Wishlist(user_id=guest_alex.id, listing_id=listing.id))

    db.commit()
