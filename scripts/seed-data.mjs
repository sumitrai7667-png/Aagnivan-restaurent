/**
 * Real content seed for Agnivaan Grill House.
 *
 * Every fact here was taken from the restaurant's own published listings
 * (Zomato listing 22926378, the Facebook page and the Instagram profile) and is
 * recorded with its source in SOURCES.md. Nothing is invented: where the public
 * record says nothing (delivery charges, table count, e-mail, owner name) the
 * field is left empty for the owner to fill in Admin → Settings.
 *
 * Usage:  node scripts/seed-real.mjs     (on an empty or existing database)
 *         node scripts/db-reset.mjs      (full reset, then this seed)
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const SOURCE = {
  zomato: "https://www.zomato.com/giridih/agnivaan-grill-house-fine-and-dine-restaurent-giridih-locality",
  facebook: "https://www.facebook.com/61594779805029/",
  instagram: "https://www.instagram.com/agnivaan_grill/",
};

export const SETTINGS = {
  legal_name: "Agnivaan Grill House Fine And Dine Restaurant",
  brand_name: "Agnivaan Grill House",
  cuisine_label: "Live Grill · Kebabs · Soups · Desserts",
  tagline_en: "Flames meet flavour.",
  tagline_hi: "फ्लेम्स मीट फ्लेवर।",
  hero_headline_en: "Flames meet flavour.",
  hero_headline_hi: "आग और स्वाद का मिलन।",
  hero_sub_en:
    "Live grill, fine dining and a family space on Power House Road, Giridih. Kitchen open 11:30 am to 11 pm, every day.",
  hero_sub_hi:
    "पावर हाउस रोड, गिरिडीह में लाइव ग्रिल, फाइन डाइनिंग और फैमिली स्पेस। रसोई रोज़ 11:30 से 11 बजे तक खुली।",
  about_en:
    "Agnivaan Grill House is a live-grill and fine-dining restaurant on the second floor of House 336 on Power House Road, near SSVM School, Giridih. The kitchen serves a focused 31-dish menu built around charcoal-grilled vegetarian and non-vegetarian starters and kebabs, hot soups and house desserts. It is a family space, open every day from 11:30 am to 11 pm for lunch, dinner and everything in between.",
  about_hi:
    "अग्निवान ग्रिल हाउस पावर हाउस रोड, एसएसवीएम स्कूल के पास, हाउस 336 की दूसरी मंज़िल पर लाइव ग्रिल और फाइन डाइनिंग रेस्टोरेंट है। यहाँ 31 व्यंजनों का मेन्यू है — कोयले पर ग्रिल किए गए वेज और नॉन-वेज स्टार्टर और कबाब, गरम सूप और घर की मिठाइयाँ। परिवार के साथ बैठकर खाने की जगह, रोज़ 11:30 से 11 बजे तक खुली।",
  phone_primary: "+919835079963",
  phone_secondary: "",
  whatsapp_number: "+919835079963",
  email: "",
  address_line1: "House 336, 2nd Floor, Power House Road",
  address_line2: "Near SSVM School, Madhupur, Barganda",
  city: "Giridih",
  state: "Jharkhand",
  pincode: "815302",
  maps_url: "https://www.google.com/maps/search/?api=1&query=Agnivaan+Grill+House+Giridih",
  maps_embed_url: "https://maps.google.com/maps?q=24.1954921324,86.3095989813&z=16&output=embed",
  latitude: 24.1954921324,
  longitude: 86.3095989813,
  instagram_url: "https://www.instagram.com/agnivaan_grill/",
  facebook_url: SOURCE.facebook,
  google_review_url: "",
  logo_url: "/brand/logo.svg",
  hero_image_url: "/images/restaurant/agnivaan-1.jpg",
  about_image_url: "/images/gallery/gallery-1.jpg",
  currency: "INR",
  timezone: "Asia/Kolkata",
  tax_percent: 5,
  tax_label: "GST",
  service_charge_percent: 0,
  packaging_charge_paise: 0,
  default_delivery_fee_paise: 0,
  min_order_paise: 0,
  delivery_enabled: 0,
  pickup_enabled: 1,
  dinein_enabled: 1,
  cod_enabled: 1,
  online_payment_enabled: 0,
  is_accepting_orders: 1,
  reservation_enabled: 0,
  reservation_slot_minutes: 60,
  reservation_duration_minutes: 90,
  reservation_max_guests: 12,
  reservation_advance_days: 30,
  reservation_min_lead_minutes: 60,
  notify_email: "",
  notify_whatsapp: "+919835079963",
  alert_on_new_order: 1,
  demo_mode: 0,
  setup_complete: 1,
  seo_title_en: "Agnivaan Grill House — Live Grill & Fine Dining in Giridih",
  seo_title_hi: "अग्निवान ग्रिल हाउस — गिरिडीह में लाइव ग्रिल और फाइन डाइनिंग",
  seo_description_en:
    "Live grill, charcoal-grilled starters and kebabs, soups and desserts on Power House Road, Giridih. Order pickup or dine-in online, or call +91 98350 79963. Open daily 11:30 am – 11 pm.",
  seo_description_hi:
    "पावर हाउस रोड, गिरिडीह में लाइव ग्रिल, ग्रिल्ड स्टार्टर और कबाब, सूप और मिठाइयाँ। ऑनलाइन ऑर्डर करें या +91 98350 79963 पर कॉल करें। रोज़ 11:30 से 11 बजे तक खुला।",
  ga_measurement_id: "",
};

/** Published hours: "11:30am – 11pm, Mon-Sun". */
export const HOURS = { open: "11:30", close: "23:00" };

export const CATEGORIES = [
  { name: "Agnivaan Grill & Starter's", hi: "अग्निवान ग्रिल एंड स्टार्टर्स", desc: "Charcoal-grilled starters, kebabs and tandoor plates." },
  { name: "Soups", hi: "सूप", desc: "Hot soups to start the meal." },
  { name: "Desserts", hi: "मिठाई", desc: "Indian sweets and ice cream." },
];

export const HIGHLIGHTS = [
  {
    title: "Live grill",
    hi: "लाइव ग्रिल",
    body: "The grill is the centre of the kitchen — tandoori and grilled starters go from the fire to your table.",
    bodyHi: "रसोई का केंद्र ग्रिल है — तंदूरी और ग्रिल्ड स्टार्टर सीधे आग से आपकी टेबल तक।",
    icon: "flame",
  },
  {
    title: "Fine dining",
    hi: "फाइन डाइनिंग",
    body: "A full à la carte dining room on the second floor, open for lunch and dinner every day.",
    bodyHi: "दूसरी मंज़िल पर पूरा ए-ला-कार्टे डाइनिंग रूम, रोज़ लंच और डिनर के लिए खुला।",
    icon: "utensils",
  },
  {
    title: "Family space",
    hi: "फैमिली स्पेस",
    body: "Space for families and groups, with veg and non-veg kitchens on the same menu.",
    bodyHi: "परिवार और ग्रुप के लिए जगह, एक ही मेन्यू में वेज और नॉन-वेज दोनों।",
    icon: "users",
  },
  {
    title: "31 dishes, all day",
    hi: "31 डिश, पूरे दिन",
    body: "Grill starters, soups and desserts — our full 31-dish menu, from 11:30 am.",
    bodyHi: "ग्रिल स्टार्टर, सूप और मिठाइयाँ — हमारा पूरा 31-डिश मेन्यू, 11:30 बजे से।",
    icon: "menu",
  },
];

/** Hindi names for the dishes whose Hindi form is standard. */
export const HINDI_NAMES = {
  "Soya Chap Grilled": "सोया चाप ग्रिल्ड",
  "Paneer Tikka Grilled": "पनीर टिक्का ग्रिल्ड",
  "Grilled Bhutta": "ग्रिल्ड भुट्टा",
  "Mushroom Grilled": "मशरूम ग्रिल्ड",
  "Achari Paneer Tikka Grilled": "अचारी पनीर टिक्का ग्रिल्ड",
  "Paneer Malai Tikka Grilled": "पनीर मलाई टिक्का ग्रिल्ड",
  "Fry veg kabab": "फ्राई वेज कबाब",
  "Dahi Kabab": "दही कबाब",
  "Honey Chilli Pineapple": "हनी चिल्ली पाइनएपल",
  "Crispy Corn": "क्रिस्पी कॉर्न",
  "Chicken Tikka Grilled": "चिकन टिक्का ग्रिल्ड",
  "Chicken Malai Tikka Grilled": "चिकन मलाई टिक्का ग्रिल्ड",
  "Chicken Seekh Kebab": "चिकन सीख कबाब",
  "Agnivaan Chicken Wingettes": "अग्निवान चिकन विंगेट्स",
  "Tandoori Tangdi": "तंदूरी टांगड़ी",
  "Chicken Pahadi Kebab": "चिकन पहाड़ी कबाब",
  "Reshmi Chicken Tikka": "रेशमी चिकन टिक्का",
  "Chicken Tender": "चिकन टेंडर",
  "Paneer Butter Masala": "पनीर बटर मसाला",
  "Veg Kolhapuri": "वेज कोल्हापुरी",
  "Malai Kofta": "मलाई कोफ्ता",
  "Paneer Masala": "पनीर मसाला",
  "Dal Makhani": "दाल मखनी",
  "Soya Chap Gravy": "सोया चाप ग्रेवी",
  "Mix Veg": "मिक्स वेज",
  "Mutter Paneer": "मटर पनीर",
  "Kadhai Paneer": "कढ़ाई पनीर",
  "Dal Tadka": "दाल तड़का",
  "Dal Fry": "दाल फ्राई",
  "Paneer Tikka Masala": "पनीर टिक्का मसाला",
  "Paneer Lababdar": "पनीर लबाबदार",
  "Agnivaan Veg Diwani ( Agnivaan Special )": "अग्निवान वेज दीवानी (स्पेशल)",
  "Butter Chicken": "बटर चिकन",
  "Dum Ka Murgh": "दम का मुर्ग",
  "Desi Chicken Chakhna": "देसी चिकन चखना",
  "Chicken Lababdar": "चिकन लबाबदार",
  "Chicken Tikka Masala": "चिकन टिक्का मसाला",
  "Chicken Peshawari": "चिकन पेशावरी",
  "Kadhai Chicken Masala": "कढ़ाई चिकन मसाला",
  "Lal Mans": "लाल मांस",
  "Mutton Rogan Gosh": "मटन रोगन जोश",
  "Tawa Fish Curry": "तवा फिश करी",
  "Chicken Hariyali": "चिकन हरियाली",
  "Honey Chilli Potato": "हनी चिल्ली पोटैटो",
  "Chicken Chilli": "चिकन चिल्ली",
  "Paneer Chilli": "पनीर चिल्ली",
  "Mushroom Chilli": "मशरूम चिल्ली",
  "Veg Manchurian": "वेज मंचूरियन",
  "Hot Garlic Wings": "हॉट गार्लिक विंग्स",
  "Chicken Lolipop": "चिकन लॉलीपॉप",
  "Chicken 65": "चिकन 65",
  "Veg Fried Rice": "वेज फ्राइड राइस",
  "Chicken Fried Rice": "चिकन फ्राइड राइस",
  "Chicken Noodles": "चिकन नूडल्स",
  "Chilli Garlic Noodles": "चिल्ली गार्लिक नूडल्स",
  "Hakka Noodles": "हक्का नूडल्स",
  "Veg Manchow Soup": "वेज मनचाव सूप",
  "Chicken Manchow Soup": "चिकन मनचाव सूप",
  "Lemon Coriander Soup": "लेमन कोरिएंडर सूप",
  "Sweet Corn Soup": "स्वीट कॉर्न सूप",
  "Steam Rice": "स्टीम राइस",
  "Jeer Rice": "जीरा राइस",
  "Lemon Rice": "लेमन राइस",
  "Plain Roti": "प्लेन रोटी",
  "Butter Roti": "बटर रोटी",
  "Plain Naan": "प्लेन नान",
  "Butter Naan": "बटर नान",
  "Butter Garlic Naan": "बटर गार्लिक नान",
  "Cheese Garlic Naan": "चीज़ गार्लिक नान",
  "Masala Kulche": "मसाला कुल्चे",
  "Paneer Kulche": "पनीर कुल्चे",
  "Tawa Fry Egg": "तवा फ्राई एग",
  Omelette: "ऑमलेट",
  "Chesse Omelette": "चीज़ ऑमलेट",
  "Achari Egg Masala": "अचारी एग मसाला",
  "Egg Bhurji": "एग भुर्जी",
  "Sunny Side Egg": "सनी साइड एग",
  "Green Salad": "ग्रीन सलाद",
  "Cottage chess salad": "कॉटेज चीज़ सलाद",
  "Kimchi Salad": "किमची सलाद",
  "Russian Salad": "रशियन सलाद",
  "Garlic Butter Mushroom Salad": "गार्लिक बटर मशरूम सलाद",
  "Full Veg Thali": "फुल वेज थाली",
  "Half Veg Thali": "हाफ वेज थाली",
  "Agnivaan Special Veg Thali": "अग्निवान स्पेशल वेज थाली",
  "Agnivaan Premium Veg Thali": "अग्निवान प्रीमियम वेज थाली",
  "Full Non~Veg Thali": "फुल नॉन-वेज थाली",
  "Half Non~Veg Thali": "हाफ नॉन-वेज थाली",
  "Agnivaan Premium Non~Ven Thali": "अग्निवान प्रीमियम नॉन-वेज थाली",
};

/** Dishes we promote on the home page (the restaurant's own signatures). */
export const FEATURED = [
  "Agnivaan Chicken Wingettes",
  "Paneer Tikka Grilled",
  "Chicken Tikka Grilled",
  "Paneer Malai Tikka Grilled",
  "Grilled Bhutta",
  "Gulab Jamun",
];

/** Kept honest: no claim of a speciality we could not verify. */
export const GALLERY = [
  { url: "/images/restaurant/agnivaan-1.jpg", caption: "Agnivaan Grill House, Power House Road, Giridih", hi: "अग्निवान ग्रिल हाउस, पावर हाउस रोड, गिरिडीह", category: "interior" },
  { url: "/images/gallery/gallery-1.jpg", caption: "Tandoor breads", hi: "तंदूर की रोटियाँ", category: "grill" },
  { url: "/images/gallery/gallery-2.jpg", caption: "Chicken tikka off the grill", hi: "ग्रिल से चिकन टिक्का", category: "grill" },
  { url: "/images/gallery/gallery-3.jpg", caption: "Paneer tikka", hi: "पनीर टिक्का", category: "food" },
  { url: "/images/gallery/gallery-4.jpg", caption: "Thali service", hi: "थाली", category: "dining" },
  { url: "/images/gallery/gallery-5.jpg", caption: "Naan from the tandoor", hi: "तंदूर से नान", category: "food" },
];
