/**
 * Transactional notification templates.
 * Keys and channels match lib/notifications/index.ts exactly.
 * Wording is plain and transactional: an update about something the customer
 * started. No marketing.
 */
export const NOTIFICATION_TEMPLATES = [
  {
    key: "order_received",
    channel: "whatsapp",
    subject: "",
    body_en:
      "Hi {{name}}, we have your order {{order_number}} at Agnivaan Grill House, total {{total}}. We will message again as soon as the kitchen confirms it.",
    body_hi:
      "नमस्ते {{name}}, अग्निवान ग्रिल हाउस में आपका ऑर्डर {{order_number}} मिल गया है, कुल {{total}}। रसोई की पुष्टि होते ही हम संदेश भेजेंगे।",
  },
  {
    key: "order_received",
    channel: "email",
    subject: "We received your order {{order_number}}",
    body_en:
      "Hi {{name}}, thank you for ordering from Agnivaan Grill House. Order {{order_number}}, total {{total}}. We will write again when the kitchen confirms it. Agnivaan Grill House, House 336, 2nd Floor, Power House Road, Giridih 815302, +91 98350 79963.",
    body_hi:
      "नमस्ते {{name}}, अग्निवान ग्रिल हाउस से ऑर्डर करने के लिए धन्यवाद। ऑर्डर {{order_number}}, कुल {{total}}। रसोई की पुष्टि होते ही हम फिर लिखेंगे। अग्निवान ग्रिल हाउस, हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302, +91 98350 79963।",
  },
  {
    key: "order_confirmed",
    channel: "whatsapp",
    subject: "",
    body_en: "Order {{order_number}} is confirmed, total {{total}}. Expected {{fulfilment_eta}}.",
    body_hi: "ऑर्डर {{order_number}} कन्फर्म हो गया, कुल {{total}}। {{fulfilment_eta}}।",
  },
  {
    key: "order_confirmed",
    channel: "email",
    subject: "Order {{order_number}} confirmed",
    body_en:
      "Hi {{name}}, your order {{order_number}} is confirmed. Total {{total}}. Expected {{fulfilment_eta}}. If you need to change anything, call +91 98350 79963 and quote the order number. Agnivaan Grill House.",
    body_hi:
      "नमस्ते {{name}}, आपका ऑर्डर {{order_number}} कन्फर्म हो गया है। कुल {{total}}। {{fulfilment_eta}}। कुछ बदलना हो तो +91 98350 79963 पर कॉल करें और ऑर्डर नंबर बताएं। अग्निवान ग्रिल हाउस।",
  },
  {
    key: "order_preparing",
    channel: "whatsapp",
    subject: "",
    body_en: "Good news {{name}}, order {{order_number}} is on the fire now.",
    body_hi: "{{name}}, आपका ऑर्डर {{order_number}} अब तैयार हो रहा है।",
  },
  {
    key: "order_ready",
    channel: "whatsapp",
    subject: "",
    body_en: "Order {{order_number}} is ready{{ready_hint}}. Total {{total}}.",
    body_hi: "ऑर्डर {{order_number}} तैयार है{{ready_hint}}। कुल {{total}}।",
  },
  {
    key: "order_dispatched",
    channel: "whatsapp",
    subject: "",
    body_en: "Order {{order_number}} has left the restaurant and is on its way to you.",
    body_hi: "ऑर्डर {{order_number}} रेस्टोरेंट से निकल चुका है और आपकी ओर आ रहा है।",
  },
  {
    key: "order_completed",
    channel: "whatsapp",
    subject: "",
    body_en:
      "Order {{order_number}} is complete. Thank you for dining with Agnivaan Grill House, we would love to see you again.",
    body_hi: "ऑर्डर {{order_number}} पूरा हुआ। अग्निवान ग्रिल हाउस में आने के लिए धन्यवाद, फिर मिलेंगे।",
  },
  {
    key: "order_cancelled",
    channel: "whatsapp",
    subject: "",
    body_en: "Order {{order_number}} has been cancelled. {{reason}}",
    body_hi: "ऑर्डर {{order_number}} रद्द कर दिया गया है। {{reason}}",
  },
  {
    key: "order_cancelled",
    channel: "email",
    subject: "Order {{order_number}} cancelled",
    body_en:
      "Hi {{name}}, order {{order_number}} has been cancelled. {{reason}} If any amount was paid online it returns to the original payment method within 5 to 7 working days. Agnivaan Grill House, +91 98350 79963.",
    body_hi:
      "नमस्ते {{name}}, ऑर्डर {{order_number}} रद्द कर दिया गया है। {{reason}} ऑनलाइन भुगतान किया हो तो वह 5 से 7 कार्यदिवसों में उसी माध्यम में वापस आ जाएगा। अग्निवान ग्रिल हाउस, +91 98350 79963।",
  },
  {
    key: "reservation_confirmed",
    channel: "whatsapp",
    subject: "",
    body_en:
      "Your table at Agnivaan Grill House is confirmed for {{guests}} on {{date}} at {{time}}, reference {{reference}}. We hold the table for 15 minutes.",
    body_hi:
      "अग्निवान ग्रिल हाउस में आपकी टेबल {{date}} को {{time}} बजे, {{guests}} लोगों के लिए कन्फर्म है, रेफरेंस {{reference}}। टेबल 15 मिनट तक रोकी जाती है।",
  },
  {
    key: "reservation_confirmed",
    channel: "email",
    subject: "Your table is confirmed",
    body_en:
      "Hi {{name}}, your table for {{guests}} on {{date}} at {{time}} is confirmed. Reference {{reference}}. We hold the table for 15 minutes past the booking time. House 336, 2nd Floor, Power House Road, Giridih 815302. Agnivaan Grill House, +91 98350 79963.",
    body_hi:
      "नमस्ते {{name}}, {{date}} को {{time}} बजे {{guests}} लोगों के लिए आपकी टेबल कन्फर्म है। रेफरेंस {{reference}}। टेबल बुकिंग समय से 15 मिनट तक रोकी जाती है। हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302। अग्निवान ग्रिल हाउस, +91 98350 79963।",
  },
  {
    key: "reservation_pending",
    channel: "whatsapp",
    subject: "",
    body_en:
      "We have your table request for {{guests}} on {{date}} at {{time}}, reference {{reference}}. Our team will confirm shortly on this number.",
    body_hi:
      "{{date}} को {{time}} बजे {{guests}} लोगों के लिए आपका टेबल अनुरोध मिल गया है, रेफरेंस {{reference}}। हमारी टीम इसी नंबर पर जल्द पुष्टि करेगी।",
  },
  {
    key: "reservation_pending",
    channel: "email",
    subject: "We have your table request",
    body_en:
      "Hi {{name}}, we have your table request for {{guests}} on {{date}} at {{time}}, reference {{reference}}. Our team will confirm it shortly, or call you if the timing needs to change. Agnivaan Grill House, +91 98350 79963.",
    body_hi:
      "नमस्ते {{name}}, {{date}} को {{time}} बजे {{guests}} लोगों के लिए आपका टेबल अनुरोध मिल गया है, रेफरेंस {{reference}}। हमारी टीम जल्द पुष्टि करेगी। अग्निवान ग्रिल हाउस, +91 98350 79963।",
  },
  {
    key: "reservation_rejected",
    channel: "whatsapp",
    subject: "",
    body_en:
      "Sorry {{name}}, we could not hold the table for {{date}} at {{time}}. {{reason}} Reference {{reference}}.",
    body_hi:
      "क्षमा करें {{name}}, {{date}} को {{time}} बजे टेबल नहीं रोकी जा सकी। {{reason}} रेफरेंस {{reference}}।",
  },
  {
    key: "reservation_rejected",
    channel: "email",
    subject: "Table request update",
    body_en:
      "Hi {{name}}, we could not confirm your table on {{date}} at {{time}}. {{reason}} Call +91 98350 79963 and we will try to find another slot for you. Agnivaan Grill House.",
    body_hi:
      "नमस्ते {{name}}, {{date}} को {{time}} बजे आपकी टेबल कन्फर्म नहीं हो सकी। {{reason}} +91 98350 79963 पर कॉल करें, हम दूसरा समय खोजने की कोशिश करेंगे। अग्निवान ग्रिल हाउस।",
  },
  {
    key: "registration_welcome",
    channel: "email",
    subject: "Welcome to Agnivaan Grill House",
    body_en:
      "Hi {{name}}, your account is ready. You can track orders, save addresses and see your table bookings in one place. Agnivaan Grill House, House 336, 2nd Floor, Power House Road, Giridih 815302, +91 98350 79963.",
    body_hi:
      "नमस्ते {{name}}, आपका अकाउंट तैयार है। अब आप ऑर्डर ट्रैक कर सकते हैं, पते सहेज सकते हैं और टेबल बुकिंग एक जगह देख सकते हैं। अग्निवान ग्रिल हाउस, हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302, +91 98350 79963।",
  },
];
