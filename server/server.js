const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 5050);
const DB_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const HISTORY_TTL_MS = 90 * 86400000;
const NOTIFICATION_RATE_LIMIT = 5;
const NOTIFICATION_MAX_ATTEMPTS = 5;
const NOTIFICATION_BATCH_SIZE = 50;
const NOTIFICATION_WORKER_MS = Math.max(15000, Number(process.env.NOTIFICATION_WORKER_MS || 60000));
const EXPO_PUSH_ENABLED = process.env.EXPO_PUSH_ENABLED === "true";
const TOKEN_SECRET = process.env.TOKEN_ENCRYPTION_KEY || "development-only-change-before-deploying";
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "aurevia-webhook-development-secret";
const coupons = {
  WELCOME10: { type: "percent", value: 10, minimum: 999, label: "10% off" },
  AUREVIA500: { type: "flat", value: 500, minimum: 4999, label: "₹500 off" },
  LUXE15: { type: "percent", value: 15, minimum: 9999, maximumDiscount: 2500, label: "15% Luxe saving" }
};
const paymentModes = ["UPI", "Card", "Cash on Delivery", "Net Banking"];

const products = [
  {id:"S101",name:"Barrier Rescue Ceramide Cleanser",category:"Skincare",type:"Cleanser",price:649,mrp:799,previousPrice:749,stock:26,popularity:96,image:"/images/products/skincare.webp",skin:["Dry","Sensitive","Combination"],gender:"All",ingredients:["Ceramides","Oat","Panthenol"],why:"Cleans without stripping and supports a damaged moisture barrier.",proof:"Fragrance-free • pH 5.5 • patch-test friendly",warning:"No known routine conflicts"},
  {id:"S102",name:"2% Salicylic Pore Reset",category:"Skincare",type:"Serum",price:549,mrp:699,previousPrice:649,stock:18,popularity:94,image:"/images/products/perfume.webp",skin:["Oily","Combination"],gender:"All",ingredients:["2% Salicylic Acid","Zinc PCA"],why:"Helps unclog pores and reduce excess oil with a focused two-active formula.",proof:"Best for blackheads • use 2–3 nights weekly",warning:"Do not layer with retinol the same night"},
  {id:"S103",name:"5% Niacinamide Balance Serum",category:"Skincare",type:"Serum",price:599,mrp:749,previousPrice:599,stock:32,popularity:98,image:"/images/products/bottle.webp",skin:["Oily","Combination","Sensitive"],gender:"All",ingredients:["5% Niacinamide","Betaine"],why:"A moderate niacinamide strength for oil balance and barrier support.",proof:"Beginner-friendly • non-comedogenic",warning:"Introduce slowly on very reactive skin"},
  {id:"S104",name:"Triple HA Cloud Hydrator",category:"Skincare",type:"Moisturizer",price:799,mrp:999,previousPrice:899,stock:21,popularity:92,image:"/images/products/skincare.webp",skin:["Dry","Combination","Sensitive"],gender:"All",ingredients:["Hyaluronic Acid","Squalane","Glycerin"],why:"Three humectants attract water while squalane helps seal it in.",proof:"72-hour hydration test • fragrance-free",warning:"Apply on damp skin"},
  {id:"S105",name:"Invisible Shield SPF 50 PA++++",category:"Skincare",type:"Sunscreen",price:699,mrp:899,previousPrice:799,stock:38,popularity:99,image:"/images/products/skincare.webp",skin:["Dry","Oily","Combination","Sensitive"],gender:"All",ingredients:["Modern UV filters","Vitamin E"],why:"High UVA protection with no white cast and a lightweight finish.",proof:"Broad spectrum • sweat resistant 80 min",warning:"Reapply every 2–3 hours outdoors"},
  {id:"S106",name:"0.2% Retinal Night Renewal",category:"Skincare",type:"Treatment",price:1199,mrp:1499,previousPrice:1399,stock:12,popularity:91,image:"/images/products/perfume.webp",skin:["Dry","Oily","Combination"],gender:"All",ingredients:["0.2% Retinal","Peptides"],why:"A measured night treatment for texture and early signs of ageing.",proof:"Encapsulated retinal • airless pump",warning:"Avoid during pregnancy; use SPF daily"},
  {id:"S107",name:"Azelaic Calm 10% Concentrate",category:"Skincare",type:"Treatment",price:849,mrp:1099,previousPrice:999,stock:17,popularity:90,image:"/images/products/bottle.webp",skin:["Oily","Sensitive","Combination"],gender:"All",ingredients:["10% Azelaic Acid","Centella"],why:"Targets redness, uneven tone and blemish marks in one sensitive-skin option.",proof:"Dermatologist reviewed • silicone-free",warning:"Mild initial tingling is possible"},
  {id:"S108",name:"Peptide Eye Recovery Gel",category:"Skincare",type:"Eye Care",price:899,mrp:1199,previousPrice:899,stock:15,popularity:86,image:"/images/products/skincare.webp",skin:["Dry","Oily","Combination","Sensitive"],gender:"All",ingredients:["Peptides","Caffeine","Ceramides"],why:"Combines de-puffing caffeine with barrier-supportive peptides.",proof:"Ophthalmologist tested",warning:"Keep away from lash line"},
  {id:"G201",name:"AeroPods Spatial ANC Pro",category:"Gadgets",type:"Audio",price:5999,mrp:7999,previousPrice:6999,stock:11,popularity:98,image:"/images/products/headphones.webp",gender:"All",advance:"Adaptive ANC, spatial audio and multipoint pairing with 38-hour battery.",why:"Worth buying if you switch between laptop and phone and need strong commute noise control.",proof:"Bluetooth 5.4 • low-latency mode • IP54",warning:"Advanced features need companion app"},
  {id:"G202",name:"PulseRing Health Smart Ring",category:"Gadgets",type:"Wearable",price:8499,mrp:9999,previousPrice:9499,stock:8,popularity:95,image:"/images/products/watch.webp",gender:"All",advance:"Seven-day sleep, recovery and temperature trend tracking without a screen.",why:"A lighter alternative to a smartwatch for sleep and recovery insights.",proof:"7-day battery • 5ATM • no subscription",warning:"Wellness data is not a medical diagnosis"},
  {id:"G203",name:"NovaWatch eSIM AMOLED",category:"Gadgets",type:"Wearable",price:12499,mrp:15999,previousPrice:13999,stock:7,popularity:97,image:"/images/products/watch.webp",gender:"All",advance:"Standalone eSIM calls, dual-band GPS and 2000-nit AMOLED display.",why:"Choose it when you want phone-free runs and reliable outdoor visibility.",proof:"eSIM • dual GPS • 48-hour battery",warning:"Carrier support varies"},
  {id:"G204",name:"FoldKeys Tri-Device Keyboard",category:"Gadgets",type:"Productivity",price:3499,mrp:4499,previousPrice:3999,stock:19,popularity:89,image:"/images/products/keyboard.webp",gender:"All",advance:"Folds to tablet size and switches among three devices with a dedicated shortcut row.",why:"Useful for students who type on a phone, tablet and laptop every day.",proof:"USB-C • 3-device memory • 320 g",warning:"Compact layout has a learning curve"},
  {id:"G205",name:"BeamGo Pocket Projector",category:"Gadgets",type:"Entertainment",price:9999,mrp:12999,previousPrice:11999,stock:6,popularity:93,image:"/images/products/headphones.webp",gender:"All",advance:"Auto keystone, native 1080p and built-in streaming in a compact body.",why:"Turns a hostel room or small wall into a portable cinema without extra devices.",proof:"1080p • Wi-Fi 6 • 120-inch projection",warning:"Best viewed in a dim room"},
  {id:"G206",name:"SnapCharge Qi2 Power Bank",category:"Gadgets",type:"Power",price:2499,mrp:3299,previousPrice:2999,stock:27,popularity:92,image:"/images/products/bottle.webp",gender:"All",advance:"Magnetic Qi2 wireless charging plus USB-C fast charging and pass-through power.",why:"A practical all-day backup that can charge two devices and show exact battery level.",proof:"10,000 mAh • 20W USB-C • Qi2",warning:"Magnetic speed depends on device compatibility"},
  {id:"G207",name:"AirTag Mini UWB Tracker",category:"Gadgets",type:"Smart Home",price:1799,mrp:2299,previousPrice:1999,stock:34,popularity:90,image:"/images/products/watch.webp",gender:"All",advance:"Precision UWB direction finding with a replaceable battery and shared finding network.",why:"Reduces the stress of losing keys, luggage or a college bag.",proof:"UWB • IP67 • 12-month battery",warning:"Precision finding requires UWB phone"},
  {id:"G208",name:"NoteBeam AI Voice Recorder",category:"Gadgets",type:"Productivity",brand:"Aurevia Labs",tier:"Luxe",price:6999,mrp:8999,previousPrice:7999,stock:9,popularity:94,image:"/images/products/keyboard.webp",gender:"All",advance:"On-device noise reduction with searchable lecture transcription and chapter summaries.",why:"Designed for students who want revisable lecture notes instead of hours of replay.",proof:"32 GB • 30-hour recording • offline capture",warning:"Always get consent before recording"},
  {id:"B301",name:"Rice Water Bright Cleansing Foam",category:"Skincare",type:"Cleanser",brand:"The Face Shop",tier:"Everyday",price:745,mrp:895,previousPrice:795,stock:24,popularity:97,image:"/images/products/skincare.webp",skin:["Dry","Combination"],gender:"All",ingredients:["Rice extract","Soapwort"],why:"A creamy daily cleanser for customers who prefer a brighter, soft-finish cleanse.",proof:"Popular K-beauty cleanser • rich foam",warning:"Fragrance may not suit highly reactive skin"},
  {id:"B302",name:"Green Tea Seed Hyaluronic Serum",category:"Skincare",type:"Serum",brand:"Innisfree",tier:"Luxe",price:1950,mrp:2350,previousPrice:2199,stock:16,popularity:96,image:"/images/products/perfume.webp",skin:["Dry","Combination"],gender:"All",ingredients:["Green tea","Hyaluronic acid"],why:"Combines antioxidant green tea with layered hydration in a lightweight serum.",proof:"Moisture-barrier focused • refillable bottle",warning:"Patch test if sensitive to fragrance"},
  {id:"B303",name:"2% Hyaluronic Acid + B5",category:"Skincare",type:"Serum",brand:"The Ordinary",tier:"Everyday",price:850,mrp:1000,previousPrice:900,stock:29,popularity:99,image:"/images/products/bottle.webp",skin:["Dry","Oily","Combination","Sensitive"],gender:"All",ingredients:["Hyaluronic acid","Vitamin B5"],why:"A focused hydration formula with transparent active percentages and no unnecessary extras.",proof:"Vegan • alcohol-free • oil-free",warning:"Seal with moisturizer to prevent tightness"},
  {id:"B304",name:"Ultra Facial Cream",category:"Skincare",type:"Moisturizer",brand:"Kiehl's",tier:"Luxe",price:2550,mrp:2900,previousPrice:2750,stock:13,popularity:95,image:"/images/products/skincare.webp",skin:["Dry","Combination","Sensitive"],gender:"All",ingredients:["Squalane","Glacial glycoprotein"],why:"A richer barrier cream for long hydration without a greasy finish.",proof:"24-hour hydration • refill option",warning:"May feel heavy on very oily skin"},
  {id:"F401",name:"Dri-FIT One Training T-Shirt",category:"Clothing",type:"Activewear",brand:"Nike",tier:"Luxe",price:1995,mrp:2495,previousPrice:2195,stock:22,popularity:96,image:"/images/products/tshirt.webp",gender:"Women",why:"Sweat-wicking stretch fabric works for training and everyday athleisure.",proof:"Dri-FIT • recycled polyester blend",warning:"Slim fit; size up for relaxed styling"},
  {id:"F402",name:"Sportswear Club Fleece Hoodie",category:"Clothing",type:"Streetwear",brand:"Nike",tier:"Luxe",price:3495,mrp:4295,previousPrice:3795,stock:15,popularity:97,image:"/images/products/jacket.webp",gender:"Men",why:"A durable mid-weight layer with a clean silhouette and recognizable sports styling.",proof:"Brushed fleece • ribbed cuffs",warning:"Warm for peak summer"},
  {id:"F403",name:"Relaxed Linen Blend Shirt",category:"Clothing",type:"Casual",brand:"H&M",tier:"Everyday",price:1499,mrp:1999,previousPrice:1699,stock:31,popularity:91,image:"/images/products/shirt.webp",gender:"Men",why:"Breathable linen-blend construction makes it versatile for college, work and travel.",proof:"Regular fit • easy-care blend",warning:"Natural creasing is expected"},
  {id:"F404",name:"Satin Wrap Midi Dress",category:"Clothing",type:"Occasion",brand:"Zara",tier:"Luxe",price:4590,mrp:5590,previousPrice:4990,stock:11,popularity:94,image:"/images/products/dress.webp",gender:"Women",why:"A polished one-piece outfit with adjustable wrap shaping for dinners and events.",proof:"Adjustable waist • lined body",warning:"Delicate wash recommended"},
  {id:"F405",name:"Straight High-Waist Jeans",category:"Clothing",type:"Denim",brand:"Levi's",tier:"Everyday",price:2999,mrp:3699,previousPrice:3299,stock:27,popularity:95,image:"/images/products/jeans.webp",gender:"Women",why:"A durable straight cut that pairs easily with both casual and dressier tops.",proof:"High rise • cotton-rich denim",warning:"Rigid denim softens after wear"},
  {id:"H501",name:"Air Max Pulse Sneakers",category:"Shoes",type:"Sneakers",brand:"Nike",tier:"Luxe",price:12995,mrp:14995,previousPrice:13995,stock:9,popularity:99,image:"/images/products/sneakers.webp",gender:"All",why:"Visible Air cushioning and a sculpted upper combine all-day comfort with standout styling.",proof:"Air cushioning • rubber traction",warning:"Premium price; compare if cushioning is your priority"},
  {id:"H502",name:"Revolution 7 Road Running Shoes",category:"Shoes",type:"Running",brand:"Nike",tier:"Everyday",price:3695,mrp:4295,previousPrice:3995,stock:20,popularity:96,image:"/images/products/shoes.webp",gender:"Men",why:"A practical entry running shoe with soft foam and dependable everyday traction.",proof:"Foam midsole • breathable mesh",warning:"Designed for daily runs, not racing"},
  {id:"H503",name:"Suede Classic XXI Sneakers",category:"Shoes",type:"Sneakers",brand:"Puma",tier:"Everyday",price:4999,mrp:5999,previousPrice:5499,stock:14,popularity:93,image:"/images/products/sneakers.webp",gender:"All",why:"A timeless low-profile sneaker that works across casual outfits and seasons.",proof:"Suede upper • rubber sole",warning:"Suede needs weather protection"},
  {id:"H504",name:"Burgundy Block Heel Sandals",category:"Shoes",type:"Heels",brand:"Mochi",tier:"Everyday",price:1890,mrp:2490,previousPrice:2190,stock:18,popularity:88,image:"/images/products/heels.webp",gender:"Women",why:"A stable block heel gives occasion height with more walking comfort than stilettos.",proof:"Cushioned footbed • 2.5-inch heel",warning:"Fit may vary by foot width"},
  {id:"B305",name:"Hydrating Facial Cleanser",category:"Skincare",type:"Cleanser",brand:"CeraVe",tier:"Everyday",price:975,mrp:1150,previousPrice:1050,stock:34,popularity:98,image:"/images/products/skincare.webp",skin:["Dry","Sensitive"],gender:"All",ingredients:["Ceramides","Hyaluronic acid"],why:"A non-foaming cleanser that removes daily residue while supporting the skin barrier.",proof:"Three essential ceramides • fragrance-free",warning:"May feel too mild for heavy makeup"},
  {id:"B306",name:"Gentle Skin Cleanser",category:"Skincare",type:"Cleanser",brand:"Cetaphil",tier:"Everyday",price:620,mrp:725,previousPrice:675,stock:40,popularity:97,image:"/images/products/skincare.webp",skin:["Dry","Sensitive","Combination"],gender:"All",ingredients:["Niacinamide","Panthenol","Glycerin"],why:"A simple low-lather option for reactive skin and everyday cleansing.",proof:"Soap-free • fragrance-free",warning:"Use a separate first cleanse for waterproof makeup"},
  {id:"B307",name:"Vitamin C 10% Face Serum",category:"Skincare",type:"Serum",brand:"Minimalist",tier:"Everyday",price:695,mrp:799,previousPrice:749,stock:25,popularity:96,image:"/images/products/skincare.webp",skin:["Dry","Oily","Combination"],gender:"All",ingredients:["10% Ethyl Ascorbic Acid","Acetyl Glucosamine"],why:"A beginner-strength antioxidant serum for dullness and uneven-looking tone.",proof:"Transparent active percentage • fragrance-free",warning:"Store away from heat and use sunscreen"},
  {id:"B308",name:"Advanced Snail 96 Mucin Essence",category:"Skincare",type:"Essence",brand:"COSRX",tier:"Luxe",price:1450,mrp:1750,previousPrice:1599,stock:19,popularity:99,image:"/images/products/skincare.webp",skin:["Dry","Combination","Sensitive"],gender:"All",ingredients:["96% Snail secretion filtrate","Allantoin"],why:"A cushiony hydrating essence for customers managing dehydration and barrier stress.",proof:"Minimal formula • lightweight layers",warning:"Not suitable for customers avoiding snail-derived ingredients"},
  {id:"G209",name:"Galaxy Watch AMOLED GPS",category:"Gadgets",type:"Wearable",brand:"Samsung",tier:"Luxe",price:18999,mrp:24999,previousPrice:21999,stock:10,popularity:99,image:"/images/products/watch.webp",gender:"All",advance:"Advanced sleep coaching, body-composition trends and precise GPS in a bright AMOLED design.",why:"Best for Android users wanting deeper health trends and strong phone integration.",proof:"AMOLED • GPS • NFC • 5ATM",warning:"Some features require a compatible Samsung phone"},
  {id:"G210",name:"AirPods USB-C with Spatial Audio",category:"Gadgets",type:"Audio",brand:"Apple",tier:"Luxe",price:12900,mrp:14900,previousPrice:13900,stock:13,popularity:99,image:"/images/products/headphones.webp",gender:"All",advance:"Personalized spatial audio, seamless device switching and precise Find My integration.",why:"A convenient choice for people already using iPhone, iPad and Mac.",proof:"USB-C • spatial audio • Find My",warning:"Best features are limited outside the Apple ecosystem"},
  {id:"G211",name:"WH-CH720N Wireless ANC",category:"Gadgets",type:"Audio",brand:"Sony",tier:"Luxe",price:7990,mrp:9990,previousPrice:8990,stock:17,popularity:97,image:"/images/products/headphones.webp",gender:"All",advance:"Lightweight over-ear ANC with multipoint pairing and long battery life.",why:"Good for long study sessions when comfort and voice clarity matter more than compact size.",proof:"35-hour battery • multipoint • app EQ",warning:"Does not fold inward for small bags"},
  {id:"G212",name:"Flip Portable Bluetooth Speaker",category:"Gadgets",type:"Audio",brand:"JBL",tier:"Everyday",price:6999,mrp:8999,previousPrice:7499,stock:18,popularity:96,image:"/images/products/headphones.webp",gender:"All",advance:"Rugged waterproof audio with party pairing and strong output for its compact size.",why:"Easy to recommend for hostel rooms, trips and outdoor gatherings.",proof:"IP67 • 12-hour battery • stereo pairing",warning:"Bass emphasis may not suit neutral listeners"},
  {id:"G213",name:"Nord Buds Pro ANC",category:"Gadgets",type:"Audio",brand:"OnePlus",tier:"Everyday",price:3499,mrp:4999,previousPrice:3999,stock:26,popularity:94,image:"/images/products/headphones.webp",gender:"All",advance:"Affordable adaptive noise control with dual-device connection and fast charging.",why:"Strong value for students who need ANC without flagship pricing.",proof:"ANC • multipoint • fast charge",warning:"Microphone performance drops in heavy wind"},
  {id:"F406",name:"AIRism Cotton Oversized T-Shirt",category:"Clothing",type:"Casual",brand:"Uniqlo",tier:"Everyday",price:1490,mrp:1790,previousPrice:1590,stock:36,popularity:96,image:"/images/products/tshirt.webp",gender:"All",why:"Smooth quick-drying fabric and a structured oversized cut make it a versatile daily basic.",proof:"AIRism blend • unisex fit",warning:"Oversized shape may require sizing down"},
  {id:"F407",name:"Tailored Double-Breasted Blazer",category:"Clothing",type:"Formal",brand:"Mango",tier:"Luxe",price:6990,mrp:7990,previousPrice:7490,stock:12,popularity:92,image:"/images/products/jacket.webp",gender:"Women",why:"A structured layer that upgrades office, presentation and evening outfits.",proof:"Lined • tailored shoulder • welt pockets",warning:"Dry-clean care adds maintenance cost"},
  {id:"H505",name:"Ultraboost Light Running Shoes",category:"Shoes",type:"Running",brand:"Adidas",tier:"Luxe",price:16999,mrp:19999,previousPrice:18499,stock:8,popularity:98,image:"/images/products/shoes.webp",gender:"All",why:"High energy-return cushioning suits runners who also want premium everyday comfort.",proof:"Light BOOST • Continental outsole",warning:"Heavier than minimalist speed shoes"},
  {id:"H506",name:"Fresh Foam 1080 Road Shoes",category:"Shoes",type:"Running",brand:"New Balance",tier:"Luxe",price:15499,mrp:17999,previousPrice:16499,stock:9,popularity:97,image:"/images/products/shoes.webp",gender:"All",why:"Plush high-stack cushioning works well for recovery runs and long walking days.",proof:"Fresh Foam X • rocker geometry",warning:"Soft ride may feel unstable for fast cornering"},
  {id:"A601",name:"Noelle Elite Tote Handbag",category:"Bags",type:"Tote",brand:"Guess",tier:"Luxe",price:8999,mrp:10999,previousPrice:9499,stock:12,popularity:95,image:"/images/products/handbag.webp",gender:"Women",why:"A structured logo tote with enough organization for work, college and travel essentials.",proof:"Three compartments • detachable charm",warning:"Logo-forward styling is less versatile for minimalists"},
  {id:"A602",name:"Faye Structured Shoulder Bag",category:"Bags",type:"Shoulder Bag",brand:"Lavie",tier:"Everyday",price:2199,mrp:3499,previousPrice:2699,stock:28,popularity:93,image:"/images/products/handbag.webp",gender:"Women",why:"A polished everyday bag with useful internal organization at an accessible price.",proof:"Zip closure • adjustable strap • inner pockets",warning:"Synthetic material will age differently from leather"},
  {id:"A603",name:"Jet Set Crossbody Bag",category:"Bags",type:"Crossbody",brand:"Michael Kors",tier:"Luxe",price:18999,mrp:22999,previousPrice:20999,stock:7,popularity:97,image:"/images/products/handbag.webp",gender:"Women",why:"A compact premium crossbody with durable coated canvas and recognizable styling.",proof:"Adjustable strap • secure zip • compact profile",warning:"Premium branding raises the price per litre of storage"},
  {id:"A604",name:"Unisex Utility Sling Bag",category:"Bags",type:"Sling",brand:"Puma",tier:"Everyday",price:1299,mrp:1799,previousPrice:1499,stock:35,popularity:90,image:"/images/products/backpack.webp",gender:"All",why:"A lightweight hands-free carry for a phone, wallet, charger and daily essentials.",proof:"Adjustable strap • multiple pockets",warning:"Not designed for tablets or large bottles"},
  {id:"T701",name:"Handblock Cotton Anarkali Set",category:"Traditional",type:"Kurta Set",brand:"Biba",tier:"Everyday",price:2999,mrp:4499,previousPrice:3499,stock:18,popularity:97,image:"/images/products/kurta.webp",gender:"Women",why:"A complete festive outfit with breathable cotton and handcrafted-looking print detail.",proof:"Three-piece set • cotton blend • inclusive sizing",warning:"Block-print variation makes every piece slightly different"},
  {id:"T702",name:"Banarasi Silk Occasion Saree",category:"Traditional",type:"Saree",brand:"Fabindia",tier:"Luxe",price:8990,mrp:10990,previousPrice:9490,stock:8,popularity:96,image:"/images/products/saree.webp",gender:"Women",why:"A refined heirloom-style saree for weddings and formal celebrations.",proof:"Silk blend • woven border • blouse piece",warning:"Requires specialist dry cleaning"},
  {id:"T703",name:"Embroidered Celebration Kurta",category:"Traditional",type:"Kurta",brand:"Manyavar",tier:"Luxe",price:4999,mrp:6499,previousPrice:5499,stock:14,popularity:98,image:"/images/products/kurta.webp",gender:"Men",why:"A ready-to-style festive kurta with enough detail to work without heavy accessories.",proof:"Embroidered placket • regular fit",warning:"Bottomwear is sold separately"},
  {id:"T704",name:"Contemporary Straight Kurta Set",category:"Traditional",type:"Kurta Set",brand:"W for Woman",tier:"Everyday",price:3499,mrp:4999,previousPrice:3999,stock:20,popularity:94,image:"/images/products/kurta.webp",gender:"Women",why:"Balances Indian detailing with a clean silhouette suitable for college, office and small events.",proof:"Two-piece set • functional pockets",warning:"Minimal styling may feel understated for weddings"},
  {id:"W801",name:"Satin Evening Midi Dress",category:"Western",type:"Dress",brand:"Zara",tier:"Luxe",price:4990,mrp:5990,previousPrice:5490,stock:12,popularity:97,image:"/images/products/dress.webp",gender:"Women",why:"A polished single-piece look that needs minimal styling for dinners and events.",proof:"Bias cut • lined body • adjustable straps",warning:"Delicate satin requires careful washing"},
  {id:"W802",name:"Premium Oxford Overshirt",category:"Western",type:"Shirt",brand:"H&M",tier:"Everyday",price:2299,mrp:2999,previousPrice:2599,stock:28,popularity:92,image:"/images/products/shirt.webp",gender:"Men",why:"Works as both a shirt and light layer, giving more outfits from one purchase.",proof:"Cotton-rich • relaxed fit • chest pocket",warning:"Relaxed cut may require sizing down"},
  {id:"W803",name:"501 Original Straight Jeans",category:"Western",type:"Denim",brand:"Levi's",tier:"Luxe",price:3999,mrp:4999,previousPrice:4499,stock:25,popularity:99,image:"/images/products/jeans.webp",gender:"All",why:"A durable iconic straight cut that stays relevant beyond short fashion cycles.",proof:"Button fly • cotton denim • unisex styling",warning:"Rigid denim needs a short break-in period"},
  {id:"W804",name:"AIRism Oversized Co-ord",category:"Western",type:"Casual",brand:"Uniqlo",tier:"Everyday",price:2990,mrp:3590,previousPrice:3290,stock:30,popularity:95,image:"/images/products/tshirt.webp",gender:"All",why:"A coordinated breathable outfit makes everyday dressing quick without looking basic.",proof:"Quick-dry AIRism • mix-and-match separates",warning:"Oversized proportions may not suit every preference"},
  {id:"E901",name:"Galaxy S Series AI Smartphone",category:"Electronics",type:"Smartphone",brand:"Samsung",tier:"Luxe",price:74999,mrp:84999,previousPrice:79999,stock:10,popularity:99,image:"/images/products/watch.webp",gender:"All",advance:"On-device AI editing, live translation, long software support and a flagship camera system.",why:"Best for customers wanting Android flexibility, strong cameras and long-term software support.",proof:"AMOLED • optical zoom • 7-year updates",warning:"Premium pricing and large size may not suit everyone"},
  {id:"E902",name:"Nord 5G AMOLED Smartphone",category:"Electronics",type:"Smartphone",brand:"OnePlus",tier:"Everyday",price:28999,mrp:32999,previousPrice:30999,stock:17,popularity:97,image:"/images/products/watch.webp",gender:"All",advance:"Fast AMOLED display, rapid charging and smooth performance at a mid-range price.",why:"A value-focused choice for students who prioritise speed and charging over flagship cameras.",proof:"120Hz AMOLED • 80W charging • 5G",warning:"Camera zoom is weaker than flagship phones"},
  {id:"E903",name:"Pavilion AI Ready Laptop",category:"Electronics",type:"Laptop",brand:"HP",tier:"Luxe",price:72990,mrp:82990,previousPrice:77990,stock:9,popularity:96,image:"/images/products/keyboard.webp",gender:"All",advance:"A modern neural processor accelerates video calls, creative tools and local AI workloads.",why:"Suitable for B.Tech students who need coding, presentations and moderate creative work in one machine.",proof:"16GB RAM • 1TB SSD • backlit keyboard",warning:"Integrated graphics are not intended for heavy 3D gaming"},
  {id:"E904",name:"Rockerz Spatial Wireless Headphones",category:"Electronics",type:"Audio",brand:"boAt",tier:"Everyday",price:2499,mrp:4990,previousPrice:2999,stock:34,popularity:94,image:"/images/products/headphones.webp",gender:"All",advance:"Low-latency mode, spatial sound processing and long battery life at an accessible price.",why:"A practical choice for classes, music and casual gaming without premium-brand cost.",proof:"50-hour battery • dual pairing • fast charge",warning:"Sound is bass-heavy rather than studio-neutral"},
  {id:"E905",name:"QuietComfort Ultra ANC Headphones",category:"Electronics",type:"Headphones",brand:"Bose",tier:"Luxe",price:35900,mrp:39900,previousPrice:37900,stock:8,popularity:99,image:"/images/products/headphones.webp",gender:"All",advance:"Class-leading adaptive noise cancellation, immersive spatial audio and pressure-free comfort.",why:"Best for frequent travellers and focused study sessions where maximum noise reduction matters.",proof:"Adaptive ANC • immersive audio • multipoint",warning:"Premium price and 24-hour battery is shorter than some rivals"},
  {id:"E906",name:"Momentum 4 Wireless Headphones",category:"Electronics",type:"Headphones",brand:"Sennheiser",tier:"Luxe",price:24990,mrp:34990,previousPrice:28990,stock:11,popularity:98,image:"/images/products/headphones.webp",gender:"All",advance:"Audiophile-tuned drivers, adaptive ANC and exceptional sixty-hour battery life.",why:"The strongest choice for customers who prioritise detailed music quality and long battery life.",proof:"60-hour battery • aptX Adaptive • app EQ",warning:"ANC is effective but not as strong as Bose"},
  {id:"E907",name:"Major V On-Ear Headphones",category:"Electronics",type:"Headphones",brand:"Marshall",tier:"Luxe",price:14999,mrp:16999,previousPrice:15999,stock:14,popularity:95,image:"/images/products/headphones.webp",gender:"All",advance:"Over one hundred hours of battery life with a compact iconic on-ear design.",why:"Ideal for style-conscious listeners wanting extremely long battery life and energetic sound.",proof:"100+ hour battery • wireless charging • custom button",warning:"On-ear pressure may become uncomfortable during very long sessions"},
  {id:"E908",name:"Tune 770NC Adaptive Headphones",category:"Electronics",type:"Headphones",brand:"JBL",tier:"Everyday",price:5999,mrp:9999,previousPrice:6999,stock:23,popularity:96,image:"/images/products/headphones.webp",gender:"All",advance:"Adaptive noise cancellation, multipoint connection and up to seventy hours of playback.",why:"A balanced value option for college, travel and calls without flagship pricing.",proof:"70-hour battery • adaptive ANC • multipoint",warning:"Plastic construction feels less premium"},
  {id:"E909",name:"Cloud III Wireless Gaming Headset",category:"Electronics",type:"Gaming Headset",brand:"HyperX",tier:"Luxe",price:12990,mrp:15990,previousPrice:13990,stock:12,popularity:97,image:"/images/products/headphones.webp",gender:"All",advance:"Low-latency wireless audio, spatial gaming sound and a broadcast-style detachable microphone.",why:"Best for competitive gaming and online classes that require a reliable microphone.",proof:"120-hour battery • 2.4GHz wireless • DTS spatial audio",warning:"No Bluetooth or active noise cancellation"},
  {id:"E910",name:"Soundcore Q20i Hybrid ANC",category:"Electronics",type:"Headphones",brand:"Anker",tier:"Everyday",price:4499,mrp:6999,previousPrice:5299,stock:29,popularity:95,image:"/images/products/headphones.webp",gender:"All",advance:"Hybrid ANC, app-based sound customisation and dual-device connection at a budget price.",why:"The best-value option for students who want useful ANC and custom EQ below ₹5,000.",proof:"40-hour ANC battery • app EQ • multipoint",warning:"Microphone and transparency mode are average"},
  {id:"E911",name:"OpenRun Air Bone-Conduction Headphones",category:"Electronics",type:"Fitness Headphones",brand:"Shokz",tier:"Luxe",price:11999,mrp:13999,previousPrice:12999,stock:10,popularity:93,image:"/images/products/headphones.webp",gender:"All",advance:"Open-ear bone-conduction design keeps users aware of traffic and surroundings during workouts.",why:"Best for runners and cyclists who value environmental awareness more than deep bass.",proof:"Open-ear • IP67 • lightweight titanium frame",warning:"Bass response and isolation are weaker than conventional headphones"},
  {id:"E912",name:"WH-1000XM5 Flagship ANC Headphones",category:"Electronics",type:"Headphones",brand:"Sony",tier:"Luxe",price:29990,mrp:34990,previousPrice:31990,stock:12,popularity:99,image:"/images/products/headphones.webp",gender:"All",advance:"Eight microphones and adaptive processing deliver excellent noise cancellation and call clarity.",why:"The best all-round flagship for customers balancing ANC, sound quality, calls and smart features.",proof:"30-hour battery • LDAC • multipoint • speak-to-chat",warning:"The earcups do not fold into a compact shape"},
  {id:"E913",name:"AirPods Max USB-C Headphones",category:"Electronics",type:"Headphones",brand:"Apple",tier:"Luxe",price:59900,mrp:59900,previousPrice:59900,stock:7,popularity:98,image:"/images/products/headphones.webp",gender:"All",advance:"Computational audio, dynamic head tracking and seamless automatic switching across Apple devices.",why:"Best for deeply invested Apple users who want premium construction and spatial media playback.",proof:"Spatial audio • transparency mode • Find My",warning:"Very expensive and heavier than most alternatives"},
  {id:"E914",name:"Studio Pro Wireless ANC Headphones",category:"Electronics",type:"Headphones",brand:"Beats",tier:"Luxe",price:24900,mrp:29900,previousPrice:26900,stock:13,popularity:96,image:"/images/products/headphones.webp",gender:"All",advance:"Personalised spatial audio, lossless USB-C listening and native features on both Android and iOS.",why:"A stylish cross-platform choice for listeners wanting punchy sound and strong ecosystem flexibility.",proof:"40-hour battery • USB-C lossless • spatial audio",warning:"Clamping pressure can feel firm during long sessions"},
  {id:"E915",name:"ATH-M50xBT2 Studio Wireless",category:"Electronics",type:"Studio Headphones",brand:"Audio-Technica",tier:"Luxe",price:18999,mrp:21999,previousPrice:19999,stock:10,popularity:95,image:"/images/products/headphones.webp",gender:"All",advance:"Studio-derived tuning, low-latency mode and high-resolution LDAC wireless playback.",why:"Best for creators and listeners who prefer accurate monitoring over exaggerated bass or ANC.",proof:"50-hour battery • LDAC • multipoint • wired mode",warning:"No active noise cancellation"},
  {id:"E916",name:"Crusher Evo Sensory Bass Headphones",category:"Electronics",type:"Bass Headphones",brand:"Skullcandy",tier:"Everyday",price:12999,mrp:15999,previousPrice:13999,stock:16,popularity:94,image:"/images/products/headphones.webp",gender:"All",advance:"Adjustable haptic bass creates a physical low-frequency effect for music, films and games.",why:"Designed for bass enthusiasts who want an energetic and highly customisable listening experience.",proof:"40-hour battery • adjustable sensory bass • Tile tracking",warning:"Heavy bass is unsuitable for neutral or classical listening"},
  {id:"E917",name:"G Pro X 2 Lightspeed Gaming Headset",category:"Electronics",type:"Gaming Headset",brand:"Logitech G",tier:"Luxe",price:24995,mrp:29995,previousPrice:26995,stock:9,popularity:97,image:"/images/products/headphones.webp",gender:"All",advance:"Graphene drivers, low-latency Lightspeed wireless and simultaneous connectivity for competitive gaming.",why:"Best for serious PC gamers needing precise positional sound, comfort and dependable wireless performance.",proof:"50mm graphene drivers • 50-hour battery • detachable mic",warning:"Premium price and limited portability outside gaming"},
  {id:"E918",name:"BlackShark V2 Pro Esports Headset",category:"Electronics",type:"Gaming Headset",brand:"Razer",tier:"Luxe",price:19999,mrp:23999,previousPrice:21999,stock:11,popularity:96,image:"/images/products/headphones.webp",gender:"All",advance:"Esports-tuned profiles, ultra-wideband microphone and lightweight noise-isolating earcups.",why:"Recommended for competitive players who prioritise microphone quality and directional game audio.",proof:"70-hour battery • HyperClear mic • esports EQ profiles",warning:"No active noise cancellation for travel"},
  {id:"E919",name:"Hush 700 Hybrid ANC Headphones",category:"Electronics",type:"Headphones",brand:"Noise",tier:"Everyday",price:3999,mrp:6999,previousPrice:4799,stock:27,popularity:92,image:"/images/products/headphones.webp",gender:"All",advance:"Hybrid ANC, environmental call noise reduction and long playback at an affordable price.",why:"A practical Indian-market value choice for commuting, online classes and everyday entertainment.",proof:"45-hour battery • hybrid ANC • dual pairing",warning:"Sound detail and materials trail premium models"},
  {id:"M1001",name:"Studio Fix Fluid Foundation",category:"Makeup",type:"Foundation",brand:"MAC",tier:"Luxe",price:3950,mrp:4200,previousPrice:4100,stock:24,popularity:98,image:"/images/products/makeup.png",gender:"All",why:"A dependable buildable base for customers wanting long wear and a polished matte finish.",proof:"Buildable coverage • broad shade range • long wear",warning:"Matte finish may need hydrating prep on dry skin"},
  {id:"M1002",name:"Fit Me Matte + Poreless Foundation",category:"Makeup",type:"Foundation",brand:"Maybelline",tier:"Everyday",price:699,mrp:799,previousPrice:749,stock:42,popularity:99,image:"/images/products/makeup.png",gender:"All",why:"A strong affordable foundation choice with accessible shades and shine control.",proof:"Natural matte • pore-blurring • budget friendly",warning:"Choose shade in daylight for the closest match"},
  {id:"M1003",name:"Rouge Signature Velvet Lipstick",category:"Makeup",type:"Lipstick",brand:"L'Oréal Paris",tier:"Everyday",price:999,mrp:1199,previousPrice:1099,stock:31,popularity:96,image:"/images/products/makeup.png",gender:"All",why:"Provides rich colour and a comfortable velvet finish suitable for events and everyday wear.",proof:"High pigment • lightweight finish • precise applicator",warning:"Deep shades may require a lip liner"},
  {id:"M1004",name:"Backstage Glow Face Palette",category:"Makeup",type:"Highlighter",brand:"Dior",tier:"Luxe",price:4950,mrp:5500,previousPrice:5200,stock:10,popularity:97,image:"/images/products/makeup.png",gender:"All",why:"A versatile premium palette for subtle daytime luminosity or layered evening glow.",proof:"Four blendable shades • face and eyes • refillable-style case",warning:"Premium pricing is mainly justified by finish and brand"},
  {id:"M1005",name:"Lash Sensational Sky High Mascara",category:"Makeup",type:"Mascara",brand:"Maybelline",tier:"Everyday",price:849,mrp:999,previousPrice:899,stock:37,popularity:98,image:"/images/products/makeup.png",gender:"All",why:"A reliable everyday mascara for visible length and separation without luxury pricing.",proof:"Flexible brush • lengthening fibres • washable",warning:"Multiple coats can become clumpy"},
  {id:"M1006",name:"Soft Pinch Liquid Blush",category:"Makeup",type:"Blush",brand:"Rare Beauty",tier:"Luxe",price:2600,mrp:2900,previousPrice:2750,stock:18,popularity:99,image:"/images/products/makeup.png",gender:"All",why:"A tiny amount gives adjustable colour, making the bottle last despite its premium price.",proof:"Highly pigmented • blendable • radiant and matte finishes",warning:"Apply one dot first because the pigment is strong"},
  {id:"C1101",name:"Embroidered Nehru Jacket Set",category:"Traditional",type:"Jacket Set",brand:"Manyavar",tier:"Luxe",price:8999,mrp:10999,previousPrice:9499,stock:11,popularity:96,image:"/images/products/kurta.webp",gender:"Men",why:"A complete celebration outfit that removes the need to coordinate separate festive layers.",proof:"Three-piece styling • embroidered jacket • tailored fit",warning:"Dry-cleaning is recommended"},
  {id:"C1102",name:"Chanderi Printed Anarkali",category:"Traditional",type:"Anarkali",brand:"Aurelia",tier:"Everyday",price:2799,mrp:3999,previousPrice:3199,stock:22,popularity:94,image:"/images/products/kurta.webp",gender:"Women",why:"A lightweight festive dress that also works for college functions and family occasions.",proof:"Chanderi blend • flared cut • inclusive sizing",warning:"Sheer fabric requires the included lining"},
  {id:"C1103",name:"Relaxed Utility Cargo Trousers",category:"Western",type:"Trousers",brand:"Zara",tier:"Luxe",price:4590,mrp:5290,previousPrice:4890,stock:20,popularity:95,image:"/images/products/jeans.webp",gender:"All",why:"Combines practical pockets with a modern relaxed silhouette for travel and casual styling.",proof:"Adjustable hem • six pockets • unisex styling",warning:"Loose proportions may require sizing down"},
  {id:"C1104",name:"Premium Merino Crew Sweater",category:"Western",type:"Knitwear",brand:"Uniqlo",tier:"Luxe",price:3990,mrp:4590,previousPrice:4290,stock:17,popularity:93,image:"/images/products/jacket.webp",gender:"All",why:"A fine-gauge natural-fibre layer that looks polished while remaining easy to combine.",proof:"Extra-fine merino • machine washable • lightweight warmth",warning:"Merino needs careful washing and flat drying"},
  {id:"C1105",name:"Oversized Graphic Streetwear Tee",category:"Clothing",type:"Streetwear",brand:"H&M",tier:"Everyday",price:999,mrp:1499,previousPrice:1199,stock:39,popularity:92,image:"/images/products/tshirt.webp",gender:"All",why:"An affordable statement layer for casual outfits without sacrificing comfort.",proof:"Cotton jersey • relaxed fit • unisex sizing",warning:"Graphic print durability depends on cold washing"},
  {id:"C1106",name:"Tailored Wide-Leg Trousers",category:"Western",type:"Formal",brand:"Mango",tier:"Luxe",price:4990,mrp:5990,previousPrice:5490,stock:15,popularity:94,image:"/images/products/jeans.webp",gender:"Women",why:"A polished versatile bottom for presentations, office wear and elevated evening outfits.",proof:"High waist • pressed crease • functional pockets",warning:"Full length may require alteration"}
];
products.forEach(product => {
  product.brand ||= product.category === "Gadgets" ? "Aurevia Labs" : "Aurevia Care";
  product.tier ||= product.price >= 1800 ? "Luxe" : "Everyday";
  if (product.category === "Skincare") {
    if (product.type === "Cleanser") product.image = "/images/products/skincare-cleanser.png";
    else if (["Serum", "Treatment", "Essence"].includes(product.type)) product.image = "/images/products/skincare-serum.png";
    else product.image = "/images/products/skincare-moisturizer.png";
  }
});
const productById = new Map(products.map(product => [product.id, product]));
const productsByCategory = new Map();
products.forEach(product => {
  const bucket = productsByCategory.get(product.category) || [];
  bucket.push(product);
  productsByCategory.set(product.category, bucket);
});

const initialDb = {
  recent: {},
  browsingHistory: {},
  carts: {},
  transactions: [],
  audit: [],
  notificationTokens: {},
  notificationQueue: [],
  priceAlerts: {},
  users: {},
  wishlists: {}
  ,webhookEvents: {}
  ,notificationRate: {}
};

function loadDb() {
  try {
    return { ...initialDb, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
  } catch {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2));
    return structuredClone(initialDb);
  }
}

let db = loadDb();
function saveDb() {
  const temporary = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(db, null, 2));
  fs.renameSync(temporary, DB_FILE);
}

function send(res, status, body, type = "application/json") {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key, X-Webhook-Signature",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS"
  });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error("Request too large"));
    });
    req.on("end", () => {
      try {
        req.rawBody = body;
        resolve(body ? JSON.parse(body) : {});
      }
      catch { reject(new Error("Invalid JSON")); }
    });
  });
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function webhookSignature(rawBody) {
  return crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawBody || "").digest("hex");
}

function encryptToken(token) {
  if (String(token).startsWith("enc:v1:")) return token;
  const key = crypto.createHash("sha256").update(TOKEN_SECRET).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(String(token), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

function decryptToken(record) {
  if (!String(record).startsWith("enc:v1:")) return String(record);
  try {
    const [, , ivText, tagText, encryptedText] = String(record).split(":");
    const key = crypto.createHash("sha256").update(TOKEN_SECRET).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivText, "base64url"));
    decipher.setAuthTag(Buffer.from(tagText, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedText, "base64url")),
      decipher.final()
    ]).toString("utf8");
  } catch {
    return "";
  }
}

function mergeRecent(serverItems = [], incoming = [], limit = 20) {
  const unique = new Map();
  [...serverItems, ...incoming].forEach(item => {
    if (!item?.productId || !item?.viewedAt || !Number.isFinite(Date.parse(item.viewedAt))) return;
    const existing = unique.get(item.productId);
    if (!existing || item.viewedAt > existing.viewedAt) unique.set(item.productId, item);
  });
  return [...unique.values()]
    .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
    .slice(0, limit);
}

const transactionById = new Map();
const transactionsByUser = new Map();

function rebuildTransactionIndexes() {
  transactionById.clear();
  transactionsByUser.clear();
  db.transactions.forEach(transaction => {
    transactionById.set(transaction.id, transaction);
    const rows = transactionsByUser.get(transaction.userId) || [];
    rows.push(transaction);
    transactionsByUser.set(transaction.userId, rows);
  });
  transactionsByUser.forEach(rows => rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
}

function indexTransaction(transaction) {
  transactionById.set(transaction.id, transaction);
  const rows = transactionsByUser.get(transaction.userId) || [];
  rows.unshift(transaction);
  transactionsByUser.set(transaction.userId, rows);
}

function pruneExpiredHistory() {
  const cutoff = Date.now() - HISTORY_TTL_MS;
  let changed = false;
  Object.entries(db.browsingHistory).forEach(([userId, rows]) => {
    const valid = mergeRecent([], rows, 50).filter(item => Date.parse(item.viewedAt) >= cutoff);
    if (valid.length !== rows.length) {
      db.browsingHistory[userId] = valid;
      changed = true;
    }
  });
  if (changed) saveDb();
}

function addTopRecommendation(top, candidate, limit = 8) {
  const index = top.findIndex(item => candidate.score > item.score);
  if (index === -1) {
    if (top.length < limit) top.push(candidate);
  } else {
    top.splice(index, 0, candidate);
    if (top.length > limit) top.pop();
  }
}

rebuildTransactionIndexes();

function getCart(userId) {
  if (!db.carts[userId]) db.carts[userId] = { version: 1, active: [], saved: [] };
  return db.carts[userId];
}

function enrich(items) {
  return items.map(item => ({ ...item, product: productById.get(item.productId) })).filter(item => item.product);
}

function pdfReceipt(transaction) {
  const verification = crypto
    .createHash("sha256")
    .update(`${transaction.id}:${transaction.invoiceId}:${transaction.createdAt}:${transaction.amount}`)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();
  const text = `Invoice ${transaction.invoiceId} | ${transaction.createdAt} | INR ${transaction.amount} | ${transaction.status} | Verify ${verification}`;
  const stream = `BT /F1 12 Tf 50 760 Td (${text.replace(/[()]/g, "")}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach(object => { offsets.push(pdf.length); pdf += object + "\n"; });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10, "0") + " 00000 n ").join("\n")}\n`;
  pdf += `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

async function writeCsv(res, rows) {
  res.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": "attachment; filename=transactions.csv",
    "Access-Control-Allow-Origin": "*"
  });
  res.write("invoice,payment_mode,amount,status,date\n");
  for (const transaction of rows) {
    const line = [
      transaction.invoiceId,
      transaction.paymentMode,
      transaction.amount,
      transaction.status,
      transaction.createdAt
    ].map(csvCell).join(",") + "\n";
    if (!res.write(line)) await new Promise(resolve => res.once("drain", resolve));
  }
  res.end();
}

function isExpoToken(token) {
  return /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token);
}

async function deliverExpoPush(item, tokenRecords) {
  const decoded = tokenRecords
    .map(record => ({ record, token: decryptToken(record) }))
    .filter(entry => entry.token);
  const invalidRecords = decoded
    .filter(entry => entry.token.startsWith("invalid-"))
    .map(entry => entry.record);
  const deliverable = decoded.filter(entry => !entry.token.startsWith("invalid-"));
  const expo = deliverable.filter(entry => isExpoToken(entry.token));
  const localDemo = deliverable.filter(entry => !isExpoToken(entry.token));

  if (!EXPO_PUSH_ENABLED || !expo.length) {
    return {
      delivered: localDemo.length > 0 || (!EXPO_PUSH_ENABLED && expo.length > 0),
      invalidRecords,
      mode: EXPO_PUSH_ENABLED ? "local-platform" : "verified-dry-run"
    };
  }

  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(expo.map(entry => ({
      to: entry.token,
      sound: "default",
      title: item.kind === "cart-abandonment" ? "Still deciding?" : "Aurevia order update",
      body: item.message,
      data: {
        screen: item.kind === "cart-abandonment" ? "bag" : "transactions",
        notificationId: item.id
      }
    })))
  });
  if (!response.ok) throw new Error(`Expo push service returned HTTP ${response.status}`);
  const payload = await response.json();
  const tickets = Array.isArray(payload.data) ? payload.data : [payload.data];
  tickets.forEach((ticket, index) => {
    if (ticket?.status === "error" && ticket?.details?.error === "DeviceNotRegistered") {
      invalidRecords.push(expo[index].record);
    }
  });
  return {
    delivered: localDemo.length > 0 || tickets.some(ticket => ticket?.status === "ok"),
    invalidRecords,
    mode: "expo-push-service"
  };
}

let notificationWorkerRunning = false;
async function processNotificationQueue() {
  if (notificationWorkerRunning) return { processed: 0, items: [], skipped: "worker_busy" };
  notificationWorkerRunning = true;
  const now = Date.now();
  const queued = db.notificationQueue
    .filter(item => item.status === "queued" && (!item.scheduledFor || Date.parse(item.scheduledFor) <= now))
    .slice(0, NOTIFICATION_BATCH_SIZE);

  try {
    for (const item of queued) {
      const window = db.notificationRate[item.userId] || { startedAt: now, count: 0 };
      if (now - window.startedAt >= 3600000) {
        window.startedAt = now;
        window.count = 0;
      }
      if (window.count >= NOTIFICATION_RATE_LIMIT) {
        item.lastError = "rate_limited";
        item.scheduledFor = new Date(window.startedAt + 3600000).toISOString();
        db.notificationRate[item.userId] = window;
        continue;
      }

      item.attempts += 1;
      try {
        const records = db.notificationTokens[item.userId] || [];
        const result = await deliverExpoPush(item, records);
        if (result.invalidRecords.length) {
          const invalid = new Set(result.invalidRecords);
          db.notificationTokens[item.userId] = records.filter(record => !invalid.has(record));
        }
        if (!result.delivered) throw new Error("no_valid_device_token");
        item.status = "delivered";
        item.deliveryMode = result.mode;
        item.deliveredAt = new Date().toISOString();
        delete item.lastError;
        window.count += 1;
        db.notificationRate[item.userId] = window;
      } catch (error) {
        item.lastError = error.message;
        item.status = item.attempts >= NOTIFICATION_MAX_ATTEMPTS ? "failed" : "queued";
        item.scheduledFor = new Date(
          now + Math.min(3600000, (2 ** item.attempts) * 60000)
        ).toISOString();
      }
    }
    saveDb();
    return {
      processed: queued.length,
      items: queued,
      rateLimitPerUserPerHour: NOTIFICATION_RATE_LIMIT,
      workerIntervalMs: NOTIFICATION_WORKER_MS
    };
  } finally {
    notificationWorkerRunning = false;
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "");
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split("/").filter(Boolean);

  try {
    if (req.method === "GET" && url.pathname === "/api/health") {
      return send(res, 200, {
        status: "ok",
        notificationWorker: "automatic",
        expoPushEnabled: EXPO_PUSH_ENABLED,
        storage: "atomic-json-with-indexes"
      });
    }
    if (req.method === "GET" && url.pathname === "/api/products") return send(res, 200, products);

    if (req.method === "POST" && url.pathname === "/api/auth/login") {
      const { name, phone = "", gender = "Prefer not to say", tier = "Everyday", skin = "Combination", interests = [], guestId = "guest" } = await readBody(req);
      if (!String(name || "").trim()) return send(res, 422, { error: "Please enter your name" });
      if (!/^[6-9]\d{9}$/.test(String(phone))) return send(res, 422, { error: "Enter a valid 10-digit mobile number" });
      const userId = `user-${String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      db.users[userId] = { userId, name: String(name).trim(), phone, gender, tier, skin, interests, updatedAt: new Date().toISOString() };
      db.recent[userId] = mergeRecent(db.recent[userId], db.recent[guestId], 20);
      db.browsingHistory[userId] = mergeRecent(db.browsingHistory[userId], db.browsingHistory[guestId], 50);
      saveDb();
      return send(res, 200, { user: db.users[userId], recent: enrich(db.recent[userId]) });
    }

    if (parts[1] === "wishlist") {
      const userId = parts[2] || "guest";
      if (req.method === "GET") return send(res, 200, db.wishlists[userId] || []);
      if (req.method === "PUT") {
        const { productId } = await readBody(req);
        const list = new Set(db.wishlists[userId] || []);
        list.has(productId) ? list.delete(productId) : list.add(productId);
        db.wishlists[userId] = [...list];
        saveDb();
        return send(res, 200, db.wishlists[userId]);
      }
    }

    if (parts[1] === "price-alerts") {
      const userId = parts[2] || "demo-user";
      if (req.method === "GET") return send(res, 200, db.priceAlerts[userId] || []);
      if (req.method === "POST") {
        const { productId, targetPrice } = await readBody(req);
        if (!products.some(p => p.id === productId)) return send(res, 404, { error: "Product not found" });
        const list = db.priceAlerts[userId] || [];
        db.priceAlerts[userId] = [...list.filter(a => a.productId !== productId), { productId, targetPrice: Number(targetPrice), createdAt: new Date().toISOString() }];
        saveDb();
        return send(res, 201, db.priceAlerts[userId]);
      }
      if (req.method === "PUT") {
        const { productId } = await readBody(req);
        db.priceAlerts[userId] = (db.priceAlerts[userId] || []).filter(a => a.productId !== productId);
        saveDb();
        return send(res, 200, db.priceAlerts[userId]);
      }
    }

    if (parts[1] === "recent") {
      const userId = parts[2] || "demo-user";
      if (req.method === "GET") return send(res, 200, enrich(db.recent[userId] || []));
      if (req.method === "POST") {
        const { items = [] } = await readBody(req);
        db.recent[userId] = mergeRecent(db.recent[userId], items, 20);
        db.browsingHistory[userId] = mergeRecent(db.browsingHistory[userId], items, 50)
          .filter(item => Date.now() - Date.parse(item.viewedAt) < HISTORY_TTL_MS);
        saveDb();
        return send(res, 200, enrich(db.recent[userId]));
      }
    }

    if (parts[1] === "cart") {
      const userId = parts[2] || "demo-user";
      if (req.method === "GET") {
        const cart = getCart(userId);
        return send(res, 200, { ...cart, active: enrich(cart.active), saved: enrich(cart.saved) });
      }
      if (req.method === "PUT") {
        const update = await readBody(req);
        const cart = getCart(userId);
        if (update.version !== cart.version) return send(res, 409, { error: "Cart changed in another session", cart });
        const product = productById.get(update.productId);
        if (!product) return send(res, 404, { error: "Product not found" });
        if (update.action === "active" && product.discontinued) return send(res, 409, { error: "Product is discontinued", code: "DISCONTINUED_PRODUCT" });
        if (update.action === "active" && product.stock < update.quantity) return send(res, 422, { error: "Requested quantity is unavailable" });
        cart.active = cart.active.filter(i => i.productId !== product.id);
        cart.saved = cart.saved.filter(i => i.productId !== product.id);
        if (update.action !== "remove") {
          const target = update.action === "saved" ? cart.saved : cart.active;
          target.push({ productId: product.id, quantity: Math.max(1, update.quantity || 1), priceAtAdd: product.price });
        }
        cart.version += 1;
        if (cart.active.length) {
          const existingReminder = db.notificationQueue.find(n => n.userId === userId && n.kind === "cart-abandonment" && n.status === "queued");
          if (!existingReminder) db.notificationQueue.push({ id: crypto.randomUUID(), userId, kind: "cart-abandonment", message: "You left something useful in your Aurevia bag.", attempts: 0, status: "queued", scheduledFor: new Date(Date.now() + 30 * 60 * 1000).toISOString() });
        }
        saveDb();
        return send(res, 200, { ...cart, active: enrich(cart.active), saved: enrich(cart.saved) });
      }
    }

    if (req.method === "POST" && url.pathname === "/api/checkout") {
      const { userId = "demo-user", paymentMode = "UPI", couponCode = "" } = await readBody(req);
      if (!paymentModes.includes(paymentMode)) return send(res, 422, { error: "Unsupported payment method" });
      const key = req.headers["idempotency-key"];
      if (!key || String(key).length < 8) return send(res, 422, { error: "A valid Idempotency-Key header is required" });
      const existing = db.transactions.find(t => t.idempotencyKey === key);
      if (existing && existing.userId !== userId) return send(res, 409, { error: "Idempotency key belongs to another user" });
      if (existing) return send(res, 200, existing);
      const cart = getCart(userId);
      if (!cart.active.length) return send(res, 422, { error: "Active cart is empty" });
      for (const item of cart.active) {
        const product = productById.get(item.productId);
        if (!product || product.discontinued) return send(res, 409, { error: `${product?.name || "A product"} is discontinued`, code: "DISCONTINUED_PRODUCT" });
        if (product.stock < item.quantity) return send(res, 409, { error: `${product.name} has insufficient stock`, code: "STOCK_CHANGED" });
        if (product.price !== item.priceAtAdd) return send(res, 409, { error: `${product.name} price changed from ${item.priceAtAdd} to ${product.price}`, code: "PRICE_CHANGED", productId: product.id, oldPrice: item.priceAtAdd, newPrice: product.price });
      }
      const subtotal = cart.active.reduce((sum, item) => sum + productById.get(item.productId).price * item.quantity, 0);
      const coupon = couponCode ? coupons[String(couponCode).trim().toUpperCase()] : null;
      if (couponCode && !coupon) return send(res, 422, { error: "Invalid coupon code" });
      if (coupon && subtotal < coupon.minimum) return send(res, 422, { error: `Coupon requires a minimum order of ₹${coupon.minimum}` });
      const rawDiscount = coupon ? coupon.type === "percent" ? Math.round(subtotal * coupon.value / 100) : coupon.value : 0;
      const discount = coupon?.maximumDiscount ? Math.min(rawDiscount, coupon.maximumDiscount) : rawDiscount;
      const amount = Math.max(0, subtotal - discount);
      const transaction = {
        id: crypto.randomUUID(), invoiceId: `INV-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`, idempotencyKey: key,
        userId, paymentMode, subtotal, discount, couponCode: coupon ? String(couponCode).trim().toUpperCase() : "", amount,
        status: paymentMode === "Cash on Delivery" ? "Confirmed" : "Paid", createdAt: new Date().toISOString()
      };
      db.transactions.unshift(transaction);
      indexTransaction(transaction);
      db.audit.unshift({ id: crypto.randomUUID(), transactionId: transaction.id, event: "created", at: transaction.createdAt });
      cart.active = []; cart.version += 1;
      db.notificationQueue.push({ id: crypto.randomUUID(), userId, kind: "order-update", message: `Order ${transaction.invoiceId} confirmed`, attempts: 0, status: "queued" });
      saveDb();
      return send(res, 201, transaction);
    }

    if (req.method === "POST" && url.pathname === "/api/coupons/validate") {
      const { code = "", subtotal = 0 } = await readBody(req);
      const normalized = String(code).trim().toUpperCase();
      const coupon = coupons[normalized];
      if (!coupon) return send(res, 404, { valid: false, error: "Invalid coupon code" });
      if (Number(subtotal) < coupon.minimum) return send(res, 422, { valid: false, error: `Minimum order ₹${coupon.minimum}` });
      const raw = coupon.type === "percent" ? Math.round(Number(subtotal) * coupon.value / 100) : coupon.value;
      const discount = coupon.maximumDiscount ? Math.min(raw, coupon.maximumDiscount) : raw;
      return send(res, 200, { valid: true, code: normalized, discount, label: coupon.label });
    }

    if (req.method === "POST" && url.pathname === "/api/payments/webhook") {
      const event = await readBody(req);
      const signature = req.headers["x-webhook-signature"];
      if (!safeEqual(signature, webhookSignature(req.rawBody))) {
        return send(res, 401, { error: "Invalid webhook signature" });
      }
      const eventId = event.eventId || req.headers["idempotency-key"];
      if (!eventId) return send(res, 422, { error: "eventId is required" });
      if (db.webhookEvents[eventId]) return send(res, 200, { duplicate: true, transaction: db.webhookEvents[eventId] });
      const transaction = event.transactionId
        ? transactionById.get(event.transactionId)
        : db.transactions.find(t => t.invoiceId === event.invoiceId);
      if (!transaction) return send(res, 404, { error: "Transaction not found" });
      const nextStatus = { payment_succeeded: "Paid", payment_failed: "Failed", refund_processed: "Refunded" }[event.type];
      if (!nextStatus) return send(res, 422, { error: "Unsupported webhook type" });
      transaction.status = nextStatus;
      transaction.updatedAt = new Date().toISOString();
      const auditEvent = nextStatus === "Refunded" ? "refund" : nextStatus === "Failed" ? "failure" : "payment_confirmed";
      db.audit.unshift({ id: crypto.randomUUID(), transactionId: transaction.id, event: auditEvent, eventId, at: transaction.updatedAt });
      db.webhookEvents[eventId] = transaction;
      saveDb();
      return send(res, 200, { duplicate: false, transaction });
    }

    if (req.method === "GET" && url.pathname === "/api/transactions") {
      const userId = url.searchParams.get("userId") || "demo-user";
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const size = Math.min(50, Number(url.searchParams.get("size") || 10));
      const status = url.searchParams.get("status");
      const paymentMode = url.searchParams.get("paymentMode");
      const sort = url.searchParams.get("sort") || "desc";
      const sortBy = ["createdAt", "amount", "status"].includes(url.searchParams.get("sortBy"))
        ? url.searchParams.get("sortBy")
        : "createdAt";
      const dateFrom = Date.parse(url.searchParams.get("dateFrom") || "");
      const dateTo = Date.parse(url.searchParams.get("dateTo") || "");
      const indexedRows = transactionsByUser.get(userId) || [];
      const rows = indexedRows
        .filter(t =>
          (!status || t.status === status) &&
          (!paymentMode || t.paymentMode === paymentMode) &&
          (!Number.isFinite(dateFrom) || Date.parse(t.createdAt) >= dateFrom) &&
          (!Number.isFinite(dateTo) || Date.parse(t.createdAt) <= dateTo)
        )
        .slice();
      if (sortBy === "createdAt") {
        if (sort === "asc") rows.reverse();
      } else {
        rows.sort((a, b) => {
          const result = sortBy === "amount"
            ? Number(a.amount) - Number(b.amount)
            : String(a.status).localeCompare(String(b.status));
          return sort === "asc" ? result : -result;
        });
      }
      return send(res, 200, { page, size, total: rows.length, items: rows.slice((page - 1) * size, page * size) });
    }

    if (req.method === "GET" && url.pathname === "/api/transactions.csv") {
      const userId = url.searchParams.get("userId") || "demo-user";
      return writeCsv(res, transactionsByUser.get(userId) || []);
    }

    if (req.method === "GET" && parts[1] === "receipt") {
      const transaction = transactionById.get(parts[2]);
      if (!transaction) return send(res, 404, { error: "Receipt not found" });
      return send(res, 200, pdfReceipt(transaction), "application/pdf");
    }

    if (req.method === "GET" && url.pathname === "/api/audit") {
      const transactionId = url.searchParams.get("transactionId");
      return send(res, 200, db.audit.filter(a => !transactionId || a.transactionId === transactionId));
    }

    if (req.method === "GET" && url.pathname === "/api/recommendations") {
      const started = performance.now();
      pruneExpiredHistory();
      const userId = url.searchParams.get("userId") || "demo-user";
      const history = db.browsingHistory[userId] || db.recent[userId] || [];
      const viewedIds = new Set(history.map(i => i.productId));
      const categories = new Set(history.map(i => productById.get(i.productId)?.category).filter(Boolean));
      const wished = new Set(db.wishlists[userId] || []);
      const wishedCategories = new Set([...wished].map(id => productById.get(id)?.category).filter(Boolean));
      const user = db.users[userId] || {};
      const results = [];
      products.forEach(product => {
        if (viewedIds.has(product.id)) return;
        addTopRecommendation(results, {
          ...product,
          score:
            (categories.has(product.category) ? 100 : 0) +
            (wishedCategories.has(product.category) ? 70 : 0) +
            ((user.interests || []).includes(product.category) ? 140 : 0) +
            (user.gender && (product.gender === user.gender || product.gender === "All") ? 25 : 0) +
            (user.tier === product.tier ? 30 : 0) +
            product.popularity
        });
      });
      return send(res, 200, { items: results, strategy: categories.size || wished.size ? "history + wishlist similarity + popularity" : "popularity cold start", responseMs: Number((performance.now() - started).toFixed(2)) });
    }

    if (req.method === "POST" && url.pathname === "/api/notifications/register") {
      const { userId = "demo-user", token } = await readBody(req);
      if (!token || typeof token !== "string") return send(res, 422, { error: "Valid device token required" });
      const existing = db.notificationTokens[userId] || [];
      const alreadyRegistered = existing.some(record => decryptToken(record) === token);
      db.notificationTokens[userId] = alreadyRegistered ? existing : [...existing, encryptToken(token)];
      saveDb();
      return send(res, 201, { registered: true, encryptedAtRest: true });
    }

    if (req.method === "POST" && url.pathname === "/api/notifications/process") {
      return send(res, 200, await processNotificationQueue());
    }

    if (req.method === "GET") {
      const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
      const filePath = path.normalize(path.join(PUBLIC_DIR, requested));
      if (filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const extension = path.extname(filePath).toLowerCase();
        const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp", ".png": "image/png" };
        return send(res, 200, fs.readFileSync(filePath), types[extension] || "application/octet-stream");
      }
    }
    send(res, 404, { error: "Route not found" });
  } catch (error) {
    send(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log("");
  console.log("==============================================");
  console.log(" AUREVIA WEBSITE IS RUNNING");
  console.log(` OPEN: http://localhost:${PORT}`);
  console.log(` PUSH: ${EXPO_PUSH_ENABLED ? "Expo delivery enabled" : "dry-run until EXPO_PUSH_ENABLED=true"}`);
  console.log(` WORKER: every ${Math.round(NOTIFICATION_WORKER_MS / 1000)} seconds`);
  console.log(" Keep this terminal open");
  console.log("==============================================");
});

setInterval(() => {
  processNotificationQueue().catch(error => console.error("Notification worker:", error.message));
}, NOTIFICATION_WORKER_MS).unref();

setInterval(() => {
  try { pruneExpiredHistory(); }
  catch (error) { console.error("History cleanup:", error.message); }
}, 3600000).unref();
