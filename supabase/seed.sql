-- ============================================================================
-- Agnivaan Grill House — minimal production seed for Supabase
-- ----------------------------------------------------------------------------
-- Contains only what the application needs to boot:
--   * the single restaurant_settings row (empty, owner fills it in)
--   * seven "closed / not configured" business-hour rows
--   * the three policy documents
--   * notification templates
--   * the onboarding checklist
--
-- NO dishes, prices, gallery images or reviews are inserted. Those must come
-- from the restaurant. (Demo content for local development is created by
-- scripts/db-seed.mjs, flagged is_demo = true.)
-- ============================================================================

insert into public.restaurant_settings (id, brand_name)
values (1, 'Agnivaan Grill House')
on conflict (id) do nothing;

insert into public.business_hours (day_of_week, is_closed)
select generate_series(0, 6), true
on conflict (day_of_week) do nothing;

insert into public.setup_tasks (key, label_en, label_hi, category, is_required) values
  ('business_identity', 'Confirm the legal / trading name', 'कानूनी / व्यापारिक नाम की पुष्टि करें', 'identity', true),
  ('contact_phone', 'Add the verified phone number', 'सत्यापित फोन नंबर जोड़ें', 'identity', true),
  ('whatsapp', 'Add the verified WhatsApp number', 'सत्यापित व्हाट्सएप नंबर जोड़ें', 'identity', true),
  ('email', 'Add the restaurant e-mail address', 'रेस्तरां ई-मेल पता जोड़ें', 'identity', true),
  ('address', 'Verify the full address and Google Maps link', 'पूरा पता और गूगल मैप्स लिंक सत्यापित करें', 'identity', true),
  ('opening_hours', 'Enter opening hours for all 7 days', 'सातों दिनों के खुलने का समय दर्ज करें', 'operations', true),
  ('logo', 'Upload the official logo', 'आधिकारिक लोगो अपलोड करें', 'identity', true),
  ('menu_items', 'Add at least 8 real menu items with prices', 'कम से कम 8 वास्तविक व्यंजन और मूल्य जोड़ें', 'menu', true),
  ('menu_photos', 'Upload at least 3 food photographs', 'कम से कम 3 खाने की तस्वीरें अपलोड करें', 'menu', true),
  ('taxes', 'Confirm the applicable GST rate', 'लागू जीएसटी दर की पुष्टि करें', 'commerce', true),
  ('delivery', 'Configure delivery areas, charges and minimum order', 'डिलीवरी क्षेत्र, शुल्क और न्यूनतम ऑर्डर सेट करें', 'commerce', true),
  ('tables', 'Add tables and seating capacity', 'टेबल और बैठने की क्षमता जोड़ें', 'operations', true),
  ('reservations', 'Enable reservations and set slots', 'आरक्षण सक्षम करें और स्लॉट सेट करें', 'operations', true),
  ('payments', 'Add Razorpay keys and run a test payment', 'रेज़रपे कुंजियाँ जोड़ें और परीक्षण भुगतान करें', 'integrations', true),
  ('notifications', 'Connect WhatsApp and e-mail providers', 'व्हाट्सएप और ई-मेल सेवा जोड़ें', 'integrations', true),
  ('demo_purge', 'Remove all demo data', 'सभी डेमो डेटा हटाएँ', 'launch', true),
  ('go_live', 'Mark the site as live', 'साइट को लाइव करें', 'launch', true)
on conflict (key) do nothing;

insert into public.policies (slug, title_en, title_hi, body_en, body_hi) values
  ('privacy', 'Privacy Policy', 'गोपनीयता नीति',
   'Placeholder policy. Replace with the restaurant approved text before launch (see the local seed for a full draft).',
   'प्लेसहोल्डर नीति।'),
  ('terms', 'Terms and Conditions', 'नियम और शर्तें',
   'Placeholder policy. Replace with the restaurant approved text before launch.',
   'प्लेसहोल्डर नीति।'),
  ('refund', 'Cancellation and Refund Policy', 'रद्दीकरण और वापसी नीति',
   'Placeholder policy. Replace with the restaurant approved text before launch.',
   'प्लेसहोल्डर नीति।')
on conflict (slug) do nothing;

insert into public.notification_templates (key, channel, subject, body_en) values
  ('order_received', 'whatsapp', '', 'Hi {{name}}, we received your order {{order_number}}. Total {{total}}. We will confirm shortly.'),
  ('order_confirmed', 'whatsapp', '', 'Your order {{order_number}} is confirmed.'),
  ('order_preparing', 'whatsapp', '', 'Order {{order_number}} is being prepared.'),
  ('order_ready', 'whatsapp', '', 'Order {{order_number}} is ready.'),
  ('order_dispatched', 'whatsapp', '', 'Order {{order_number}} is out for delivery.'),
  ('order_completed', 'whatsapp', '', 'Order {{order_number}} is complete. Thank you.'),
  ('order_cancelled', 'whatsapp', '', 'Order {{order_number}} has been cancelled. {{reason}}'),
  ('reservation_confirmed', 'whatsapp', '', 'Your table is confirmed for {{guests}} guests on {{date}} at {{time}}. Reference {{reference}}.'),
  ('reservation_pending', 'whatsapp', '', 'We received your table request for {{date}} at {{time}}. Reference {{reference}}.'),
  ('reservation_rejected', 'whatsapp', '', 'Sorry, we could not hold your table on {{date}}. {{reason}}'),
  ('order_received', 'email', 'We received your order {{order_number}}', 'Hi {{name}},\n\nOrder {{order_number}} received. Total {{total}}.'),
  ('order_confirmed', 'email', 'Order {{order_number}} confirmed', 'Hi {{name}},\n\nYour order is confirmed.'),
  ('payment_confirmed', 'email', 'Payment received for {{order_number}}', 'Hi {{name}},\n\nWe received {{total}} for order {{order_number}}.'),
  ('registration_welcome', 'email', 'Welcome', 'Hi {{name}},\n\nYour account is ready.'),
  ('reservation_confirmed', 'email', 'Your table is confirmed', 'Hi {{name}},\n\nTable confirmed for {{guests}} on {{date}} at {{time}}. Reference {{reference}}.'),
  ('reservation_rejected', 'email', 'Table request update', 'Hi {{name}},\n\nWe could not confirm {{date}} at {{time}}. {{reason}}'),
  ('order_cancelled', 'email', 'Order {{order_number}} cancelled', 'Hi {{name}},\n\nOrder cancelled. {{reason}}')
on conflict (key, channel) do nothing;
