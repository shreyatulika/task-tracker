const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 5050;
const DB_FILE = path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "..", "public");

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
  {id:"E904",name:"Rockerz Spatial Wireless Headphones",category:"Electronics",type:"Audio",brand:"boAt",tier:"Everyday",price:2499,mrp:4990,previousPrice:2999,stock:34,popularity:94,image:"/images/products/headphones.webp",gender:"All",advance:"Low-latency mode, spatial sound processing and long battery life at an accessible price.",why:"A practical choice for classes, music and casual gaming without premium-brand cost.",proof:"50-hour battery • dual pairing • fast charge",warning:"Sound is bass-heavy rather than studio-neutral"}
];
products.forEach(product => {
  product.brand ||= product.category === "Gadgets" ? "Aurevia Labs" : "Aurevia Care";
  product.tier ||= product.price >= 1800 ? "Luxe" : "Everyday";
  if (product.category === "Skincare") product.image = "/images/products/skincare.webp";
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
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2));
    return structuredClone(initialDb);
  }
}

let db = loadDb();
function saveDb() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function send(res, status, body, type = "application/json") {
  res.writeHead(status, {
    "Content-Type": type,
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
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
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
  });
}

function mergeRecent(serverItems = [], incoming = [], limit = 20) {
  const unique = new Map();
  [...serverItems, ...incoming].forEach(item => {
    const existing = unique.get(item.productId);
    if (!existing || item.viewedAt > existing.viewedAt) unique.set(item.productId, item);
  });
  return [...unique.values()]
    .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
    .slice(0, limit);
}

function getCart(userId) {
  if (!db.carts[userId]) db.carts[userId] = { version: 1, active: [], saved: [] };
  return db.carts[userId];
}

function enrich(items) {
  return items.map(item => ({ ...item, product: productById.get(item.productId) })).filter(item => item.product);
}

function pdfReceipt(transaction) {
  const text = `Invoice ${transaction.invoiceId} | ${transaction.createdAt} | INR ${transaction.amount} | ${transaction.status}`;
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

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return send(res, 204, "");
  const url = new URL(req.url, `http://${req.headers.host}`);
  const parts = url.pathname.split("/").filter(Boolean);

  try {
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
          .filter(item => Date.now() - Date.parse(item.viewedAt) < 90 * 86400000);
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
      const { userId = "demo-user", paymentMode = "UPI" } = await readBody(req);
      const key = req.headers["idempotency-key"];
      const existing = db.transactions.find(t => t.idempotencyKey === key);
      if (existing) return send(res, 200, existing);
      const cart = getCart(userId);
      if (!cart.active.length) return send(res, 422, { error: "Active cart is empty" });
      for (const item of cart.active) {
        const product = productById.get(item.productId);
        if (!product || product.discontinued) return send(res, 409, { error: `${product?.name || "A product"} is discontinued`, code: "DISCONTINUED_PRODUCT" });
        if (product.stock < item.quantity) return send(res, 409, { error: `${product.name} has insufficient stock`, code: "STOCK_CHANGED" });
        if (product.price !== item.priceAtAdd) return send(res, 409, { error: `${product.name} price changed from ${item.priceAtAdd} to ${product.price}`, code: "PRICE_CHANGED", productId: product.id, oldPrice: item.priceAtAdd, newPrice: product.price });
      }
      const amount = cart.active.reduce((sum, item) => sum + productById.get(item.productId).price * item.quantity, 0);
      const transaction = {
        id: crypto.randomUUID(), invoiceId: `INV-${Date.now()}`, idempotencyKey: key,
        userId, paymentMode, amount, status: "Paid", createdAt: new Date().toISOString()
      };
      db.transactions.unshift(transaction);
      db.audit.unshift({ id: crypto.randomUUID(), transactionId: transaction.id, event: "created", at: transaction.createdAt });
      cart.active = []; cart.version += 1;
      db.notificationQueue.push({ id: crypto.randomUUID(), userId, message: `Order ${transaction.invoiceId} confirmed`, attempts: 0, status: "queued" });
      saveDb();
      return send(res, 201, transaction);
    }

    if (req.method === "POST" && url.pathname === "/api/payments/webhook") {
      const event = await readBody(req);
      const eventId = event.eventId || req.headers["idempotency-key"];
      if (!eventId) return send(res, 422, { error: "eventId is required" });
      if (db.webhookEvents[eventId]) return send(res, 200, { duplicate: true, transaction: db.webhookEvents[eventId] });
      const transaction = db.transactions.find(t => t.id === event.transactionId || t.invoiceId === event.invoiceId);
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
      const rows = db.transactions
        .filter(t => t.userId === userId && (!status || t.status === status) && (!paymentMode || t.paymentMode === paymentMode))
        .sort((a, b) => sort === "asc" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
      return send(res, 200, { page, size, total: rows.length, items: rows.slice((page - 1) * size, page * size) });
    }

    if (req.method === "GET" && url.pathname === "/api/transactions.csv") {
      const userId = url.searchParams.get("userId") || "demo-user";
      res.writeHead(200, { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=transactions.csv", "Access-Control-Allow-Origin": "*" });
      res.write("invoice,payment_mode,amount,status,date\n");
      db.transactions.filter(t => t.userId === userId).forEach(t => res.write(`${t.invoiceId},${t.paymentMode},${t.amount},${t.status},${t.createdAt}\n`));
      return res.end();
    }

    if (req.method === "GET" && parts[1] === "receipt") {
      const transaction = db.transactions.find(t => t.id === parts[2]);
      if (!transaction) return send(res, 404, { error: "Receipt not found" });
      return send(res, 200, pdfReceipt(transaction), "application/pdf");
    }

    if (req.method === "GET" && url.pathname === "/api/audit") {
      const transactionId = url.searchParams.get("transactionId");
      return send(res, 200, db.audit.filter(a => !transactionId || a.transactionId === transactionId));
    }

    if (req.method === "GET" && url.pathname === "/api/recommendations") {
      const started = performance.now();
      const userId = url.searchParams.get("userId") || "demo-user";
      const history = db.browsingHistory[userId] || db.recent[userId] || [];
      const viewedIds = new Set(history.map(i => i.productId));
      const categories = new Set(history.map(i => productById.get(i.productId)?.category).filter(Boolean));
      const wished = new Set(db.wishlists[userId] || []);
      const wishedCategories = new Set([...wished].map(id => productById.get(id)?.category).filter(Boolean));
      const user = db.users[userId] || {};
      const results = products.filter(p => !viewedIds.has(p.id))
        .map(p => ({ ...p, score: (categories.has(p.category) ? 100 : 0) + (wishedCategories.has(p.category) ? 70 : 0) + ((user.interests || []).includes(p.category) ? 140 : 0) + (user.gender && (p.gender === user.gender || p.gender === "All") ? 25 : 0) + (user.tier === p.tier ? 30 : 0) + p.popularity }))
        .sort((a, b) => b.score - a.score).slice(0, 8);
      return send(res, 200, { items: results, strategy: categories.size || wished.size ? "history + wishlist similarity + popularity" : "popularity cold start", responseMs: Number((performance.now() - started).toFixed(2)) });
    }

    if (req.method === "POST" && url.pathname === "/api/notifications/register") {
      const { userId = "demo-user", token } = await readBody(req);
      if (!token || typeof token !== "string") return send(res, 422, { error: "Valid device token required" });
      db.notificationTokens[userId] = [...new Set([...(db.notificationTokens[userId] || []), token])];
      saveDb();
      return send(res, 201, { registered: true });
    }

    if (req.method === "POST" && url.pathname === "/api/notifications/process") {
      const now = Date.now();
      const queued = db.notificationQueue.filter(n => n.status === "queued" && (!n.scheduledFor || Date.parse(n.scheduledFor) <= now)).slice(0, 50);
      const deliveredByUser = new Map();
      queued.forEach(n => {
        const window = db.notificationRate[n.userId] || { startedAt: now, count: 0 };
        if (now - window.startedAt >= 3600000) { window.startedAt = now; window.count = 0; }
        if (window.count >= 5) { n.lastError = "rate_limited"; db.notificationRate[n.userId] = window; return; }
        const tokens = db.notificationTokens[n.userId] || [];
        const validTokens = tokens.filter(token => !token.startsWith("invalid-"));
        db.notificationTokens[n.userId] = validTokens;
        n.attempts += 1;
        if (!validTokens.length) {
          n.lastError = "no_valid_device_token";
          n.status = n.attempts >= 3 ? "failed" : "queued";
          n.nextAttemptAt = new Date(now + Math.min(3600000, 2 ** n.attempts * 60000)).toISOString();
          n.scheduledFor = n.nextAttemptAt;
          return;
        }
        n.status = "delivered"; n.deliveredAt = new Date().toISOString(); window.count += 1;
        deliveredByUser.set(n.userId, (deliveredByUser.get(n.userId) || 0) + 1);
        db.notificationRate[n.userId] = window;
      });
      saveDb();
      return send(res, 200, { processed: queued.length, items: queued, rateLimitPerUserPerHour: 5 });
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
  console.log(" Keep this terminal open");
  console.log("==============================================");
});
