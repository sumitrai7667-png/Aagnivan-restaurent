/**
 * Policy documents, setup checklist and house copy for Agnivaan Grill House.
 * The policies are written for this restaurant specifically (its real address,
 * phone number, GST handling, payment gateway and delivery model) and should be
 * reviewed by the owner's legal adviser before launch — that review is listed in
 * OWNER_HANDOVER.md.
 */

const CONTACT = "Agnivaan Grill House, House 336, 2nd Floor, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302";
const PHONE = "+91 98350 79963";
const LAST_UPDATED = "26 November 2026";

export const POLICIES = [
  {
    slug: "privacy",
    title_en: "Privacy Policy",
    title_hi: "प्राइवेसी पॉलिसी",
    body_en: `## Who we are

${CONTACT}. You can reach us on ${PHONE}. This policy explains what we do with the information you give us when you order food, book a table or send us an enquiry.

## What we collect

- Your name, mobile number and — for delivery — the delivery address.
- Your order details: dishes, quantities, amounts, order type (dine-in, pickup or delivery).
- Table bookings: name, mobile number, party size, date and time.
- Enquiries you send through the contact form.
- If you create an account: your e-mail address, saved addresses and order history.

We do not ask for or store your card number, UPI PIN or bank credentials. Online payments are processed by Razorpay, and we receive only the payment identifier and status.

## Why we use it

- To prepare your order, hand it over, or deliver it.
- To confirm, change or cancel a booking, and to call you if something is wrong with an order.
- To keep a record of what was sold, for accounts and tax.
- To answer your enquiry.
- To send an order or booking update by WhatsApp, SMS or e-mail — only about a transaction you started.

We do not sell your data, and we do not send marketing messages without your consent.

## Who we share it with

- Our own kitchen and service staff, who need the order to prepare it.
- Our delivery rider, who needs the address and phone number.
- Razorpay, when you pay online.
- Our messaging and e-mail providers, to deliver an update you asked for.
- Government or police authorities, if the law requires it.

## How long we keep it

Order and payment records are kept for as long as tax and accounting rules require. Enquiries are kept until they are resolved. Account data stays until you ask us to delete it.

## Cookies and local storage

Your cart is kept in your own browser's local storage, so it survives a refresh. We set one cookie for your language choice and one security cookie that protects forms against cross-site request forgery. If the owner enables Google Analytics, it uses cookies to count visits; no personal data is sent to it.

## Your choices

Write to us on ${PHONE} to see, correct or delete your data, or to stop receiving messages. We will respond within seven working days. You can also ask us to close your account; past invoices are retained as the law requires.

## Children

The site is not directed at children under 13, and we do not knowingly collect their data.

## Changes

If this policy changes, the new version is published on this page with a new date.

_Last updated: ${LAST_UPDATED}_`,
    body_hi: `## हम कौन हैं

${CONTACT}। संपर्क: ${PHONE}। यह नीति बताती है कि ऑर्डर, टेबल बुकिंग या संपर्क फ़ॉर्म के ज़रिए दी गई जानकारी का हम क्या करते हैं।

## हम क्या जानकारी लेते हैं

- आपका नाम, मोबाइल नंबर और डिलीवरी का पता।
- ऑर्डर का विवरण: व्यंजन, मात्रा, राशि और ऑर्डर का प्रकार।
- टेबल बुकिंग: नाम, मोबाइल नंबर, कितने लोग, तारीख और समय।
- संपर्क फ़ॉर्म से भेजा गया संदेश।
- अकाउंट बनाने पर: ई-मेल, सहेजे गए पते और पुराने ऑर्डर।

हम कार्ड नंबर, UPI पिन या बैंक जानकारी नहीं लेते। ऑनलाइन भुगतान Razorpay द्वारा होता है।

## उपयोग क्यों

- ऑर्डर तैयार करने, देने या डिलीवर करने के लिए।
- बुकिंग की पुष्टि या बदलाव के लिए, और ऑर्डर में कोई दिक्कत होने पर कॉल करने के लिए।
- बिक्री और कर के रिकॉर्ड के लिए।
- आपके संदेश का जवाब देने के लिए।
- ऑर्डर या बुकिंग की सूचना WhatsApp, SMS या ई-मेल पर भेजने के लिए।

हम आपकी जानकारी नहीं बेचते और बिना अनुमति मार्केटिंग संदेश नहीं भेजते।

## किसके साथ साझा

- हमारी रसोई और सर्विस स्टाफ।
- डिलीवरी राइडर (केवल पता और फ़ोन नंबर)।
- ऑनलाइन भुगतान के लिए Razorpay।
- संदेश भेजने वाली सेवा।
- कानूनी रूप से मांगे जाने पर प्रशासन।

## कितने समय तक

ऑर्डर और भुगतान रिकॉर्ड कर कानून के अनुसार रखे जाते हैं। संदेश समाधान तक। अकाउंट आपके कहने तक।

## आपके अधिकार

${PHONE} पर संपर्क करके अपनी जानकारी देख, सुधार या हटवा सकते हैं। हम सात कार्यदिवसों में जवाब देंगे।

_अंतिम अपडेट: ${LAST_UPDATED}_`,
  },
  {
    slug: "terms",
    title_en: "Terms and Conditions",
    title_hi: "नियम और शर्तें",
    body_en: `## About these terms

This site is run by ${CONTACT} (${PHONE}). By placing an order or booking a table here, you accept these terms.

## Ordering

- Prices on the menu are in Indian rupees and include GST at the rate shown at checkout.
- An order is an offer. It becomes a contract when we confirm it — you will see the status change on your order page.
- Photographs are for reference; the dish you receive may look different.
- Dishes are prepared in a kitchen that handles dairy, wheat, nuts, egg and meat. If you have an allergy, call us before ordering; we cannot guarantee an allergen-free preparation.
- Availability can change during service. If a dish runs out we will call you and offer an alternative or a refund of that dish.

## Dine-in and QR ordering

- Scanning a table QR code starts an order for that table. Please order only at the table you are sitting at.
- Table orders are settled at the table or at the counter unless you pay online.

## Pickup

- Pickup orders are prepared for the time shown on your order page. Please collect them within 30 minutes of the ready time.

## Table reservations

- A booking is held for 15 minutes past the reserved time. After that the table may be released.
- Large parties and festival dates may need confirmation by our team; you will be told when you book.
- Please tell us if your party size changes.

## Payments

- We accept cash at the restaurant and, where shown at checkout, online payment through Razorpay (UPI, cards, net banking).
- We never ask for your card number, PIN, OTP or a remote-access app over the phone.
- Online orders are marked paid only after the payment gateway confirms it.

## Cancellation and refunds

See the Cancellation and Refund Policy, which forms part of these terms.

## Acceptable use

Do not place fake orders, scrape the menu, attempt to reach another customer's data, or interfere with the site. We may cancel orders that appear fraudulent and report them.

## Liability

We are responsible for preparing and handing over your order with reasonable care. We are not liable for delays caused by weather, traffic, strikes or other events outside our control. Our liability for any order is limited to the amount you paid for it.

## Governing law

These terms are governed by Indian law, and the courts at Giridih, Jharkhand have jurisdiction.

_Last updated: ${LAST_UPDATED}_`,
    body_hi: `## इन शर्तों के बारे में

यह वेबसाइट ${CONTACT} (${PHONE}) द्वारा संचालित है। यहाँ ऑर्डर या टेबल बुक करने पर आप इन शर्तों से सहमत होते हैं।

## ऑर्डर

- मेन्यू की कीमतें भारतीय रुपये में हैं और चेकआउट पर दिखाए गए दर पर GST सहित हैं।
- ऑर्डर हमारी पुष्टि के बाद मान्य होता है — स्थिति आपके ऑर्डर पेज पर दिखेगी।
- फ़ोटो केवल उदाहरण हैं; परोसा गया व्यंजन अलग दिख सकता है।
- रसोई में दूध, गेहूं, मेवा, अंडा और मांस का उपयोग होता है। एलर्जी हो तो ऑर्डर से पहले कॉल करें।
- व्यंजन उपलब्धता सेवा के दौरान बदल सकती है; विकल्प या उस व्यंजन का रिफंड दिया जाएगा।

## डाइन-इन और QR ऑर्डर

- टेबल का QR स्कैन करके उसी टेबल के लिए ऑर्डर करें।
- भुगतान टेबल पर, काउंटर पर या ऑनलाइन हो सकता है।

## पिकअप

- तैयार होने के 30 मिनट के भीतर ऑर्डर ले लें।

## टेबल बुकिंग

- बुकिंग तय समय से 15 मिनट तक रोकी जाती है।
- बड़े समूह या त्योहार के दिन टीम की पुष्टि लागू हो सकती है।

## भुगतान

- नकद और (जहाँ दिखे) Razorpay से ऑनलाइन भुगतान स्वीकार है।
- हम फ़ोन पर कार्ड नंबर, पिन, OTP या रिमोट ऐप कभी नहीं मांगते।
- गेटवे की पुष्टि के बाद ही ऑर्डर भुगतान-पूर्ण माना जाता है।

## रद्द करना और रिफंड

विस्तार के लिए कैंसिलेशन और रिफंड नीति देखें।

## ज़िम्मेदारी

ऑर्डर ठीक से तैयार और सौंपने की ज़िम्मेदारी हमारी है। मौसम, यातायात या हमारे नियंत्रण से बाहर की घटनाओं से हुई देरी के लिए हम उत्तरदायी नहीं। किसी भी ऑर्डर पर हमारी ज़िम्मेदारी उसकी राशि तक सीमित है।

## कानून

ये शर्तें भारतीय कानून द्वारा नियंत्रित हैं; गिरिडीह, झारखंड के न्यायालयों का क्षेत्राधिकार होगा।

_अंतिम अपडेट: ${LAST_UPDATED}_`,
  },
  {
    slug: "refund",
    title_en: "Cancellation and Refund Policy",
    title_hi: "कैंसिलेशन और रिफंड नीति",
    body_en: `## Before we start cooking

You can cancel free of charge yourself from your order page while it is still **pending** or **confirmed**. Once the kitchen has started preparing, cancellation is at our discretion — call ${PHONE}.

## After preparation has started

- Pickup and dine-in orders cannot be refunded once the food is prepared.
- If a dish is missing, cold, damaged or not what you ordered, tell us within 24 hours of collection or delivery with your order number. We will replace it or refund that dish.

## Payments

- **Cash orders**: nothing to refund unless you have already paid at the counter.
- **Online orders (Razorpay)**: an approved refund goes back to the original payment method — UPI, card or net banking — through Razorpay. Banks usually take 5–7 working days to show it.
- **Duplicate payment**: if a payment is captured twice for the same order, the extra amount is refunded in full.

## Cancelled by us

If we cancel an order — a dish has run out, the kitchen is closed, or we cannot reach you — you get a full refund of any amount paid, or the option to pick something else.

## Refunds for table bookings

Booking a table is free. If the owner ever takes a prepaid deposit for a festival or large party, the terms of that deposit are told to you in writing at the time of booking, including what is refundable if you cancel.

## How to request a refund

Call or WhatsApp ${PHONE} with your order number and what went wrong. Our team will confirm the outcome, and an approved online refund is initiated the same working day.

## What is not refundable

- Food that was prepared correctly and collected or delivered as ordered, but simply not liked.
- Delays caused by weather, traffic or other events outside our control.
- Orders where the address or phone number given was wrong and repeated attempts to reach you failed.

_Last updated: ${LAST_UPDATED}_`,
    body_hi: `## खाना बनना शुरू होने से पहले

जब तक ऑर्डर **pending** या **confirmed** है, आप स्वयं ऑर्डर पेज से मुफ़्त रद्द कर सकते हैं। रसोई शुरू होने के बाद रद्द करने के लिए ${PHONE} पर कॉल करें।

## तैयारी शुरू होने के बाद

- पिकअप और डाइन-इन ऑर्डर खाना बनने के बाद रिफंड नहीं होते।
- व्यंजन कम, ठंडा, खराब या गलत होने पर 24 घंटे के भीतर ऑर्डर नंबर के साथ बताएं — बदला जाएगा या उस व्यंजन का रिफंड मिलेगा।

## भुगतान

- **नकद ऑर्डर**: काउंटर पर भुगतान न हुआ हो तो कुछ नहीं।
- **ऑनलाइन (Razorpay)**: स्वीकृत रिफंड उसी माध्यम (UPI/कार्ड/नेट बैंकिंग) में जाता है; बैंक 5–7 कार्यदिवस लेते हैं।
- **दोहरा भुगतान**: अतिरिक्त राशि पूरी वापस की जाती है।

## हमारी ओर से रद्द

व्यंजन खत्म, रसोई बंद या आपसे संपर्क न हो पाने पर भुगतान की पूरी राशि वापस या दूसरा विकल्प।

## टेबल बुकिंग

टेबल बुकिंग मुफ़्त है। यदि किसी त्योहार या बड़े समूह के लिए एडवांस लिया जाता है, तो उसकी शर्तें लिखित में बताई जाएंगी।

## रिफंड कैसे मांगें

ऑर्डर नंबर के साथ ${PHONE} पर कॉल या WhatsApp करें। स्वीकृत ऑनलाइन रिफंड उसी कार्यदिवस में शुरू किया जाता है।

## क्या रिफंड नहीं होता

- सही बना और सौंपा गया खाना, जो सिर्फ़ पसंद न आया।
- मौसम, यातायात या हमारे नियंत्रण से बाहर की देरी।
- गलत पता या फ़ोन नंबर और संपर्क न हो पाना।

_अंतिम अपडेट: ${LAST_UPDATED}_`,
  },
];

/** The checklist keys must match lib/settings.ts → setupChecklist(). */
export const SETUP_TASKS = [
  { key: "business_identity", label_en: "Confirm the legal / trading name", label_hi: "कानूनी / व्यापारिक नाम की पुष्टि करें", category: "identity", is_required: true },
  { key: "contact_phone", label_en: "Phone number verified", label_hi: "फ़ोन नंबर सत्यापित", category: "identity", is_required: true },
  { key: "whatsapp", label_en: "WhatsApp number connected", label_hi: "WhatsApp नंबर जोड़ें", category: "identity", is_required: false },
  { key: "email", label_en: "Add a restaurant e-mail address", label_hi: "रेस्टोरेंट का ई-मेल जोड़ें", category: "identity", is_required: true },
  { key: "address", label_en: "Address and PIN code confirmed", label_hi: "पता और पिन कोड की पुष्टि", category: "identity", is_required: true },
  { key: "opening_hours", label_en: "Opening hours for all seven days", label_hi: "सातों दिन का समय", category: "operations", is_required: true },
  { key: "logo", label_en: "Upload the restaurant logo", label_hi: "रेस्टोरेंट का लोगो अपलोड करें", category: "identity", is_required: false },
  { key: "menu_items", label_en: "Real menu with prices", label_hi: "असली मेन्यू और कीमतें", category: "menu", is_required: true },
  { key: "menu_photos", label_en: "Photographs in the gallery", label_hi: "गैलरी में फ़ोटो", category: "menu", is_required: false },
  { key: "taxes", label_en: "GST rate confirmed by your accountant", label_hi: "GST दर की पुष्टि", category: "operations", is_required: true },
  { key: "delivery", label_en: "Delivery areas and charges", label_hi: "डिलीवरी क्षेत्र और शुल्क", category: "operations", is_required: false },
  { key: "tables", label_en: "Add your tables and seat counts", label_hi: "टेबल और सीट संख्या जोड़ें", category: "operations", is_required: true },
  { key: "reservations", label_en: "Reservations switched on", label_hi: "टेबल बुकिंग चालू करें", category: "operations", is_required: false },
  { key: "payments", label_en: "Razorpay keys for online payment", label_hi: "ऑनलाइन भुगतान के लिए Razorpay", category: "integrations", is_required: false },
  { key: "notifications", label_en: "WhatsApp and e-mail credentials", label_hi: "WhatsApp और ई-मेल क्रेडेंशियल", category: "integrations", is_required: false },
  { key: "demo_purge", label_en: "No demo content left", label_hi: "कोई डेमो सामग्री नहीं", category: "launch", is_required: true },
  { key: "go_live", label_en: "Mark the site as live", label_hi: "साइट लाइव करें", category: "launch", is_required: true },
];
