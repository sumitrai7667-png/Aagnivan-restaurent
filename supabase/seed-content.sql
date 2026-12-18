-- Agnivaan Grill House — real content seed for Supabase/Postgres
-- Generated from the live local database by scripts/export-supabase-seed.mjs
-- Apply after supabase/migrations/0001..0003 and supabase/seed.sql:
--   psql "$SUPABASE_DB_URL" -f supabase/seed-content.sql
-- Every row below is the restaurant's own published data (see SOURCES.md).

BEGIN;

-- Restaurant settings (single row)
DELETE FROM restaurant_settings;
INSERT INTO restaurant_settings (id, legal_name, brand_name, cuisine_label, tagline_en, tagline_hi, hero_headline_en, hero_headline_hi, hero_sub_en, hero_sub_hi, about_en, about_hi, phone_primary, phone_secondary, whatsapp_number, email, address_line1, address_line2, city, state, pincode, maps_url, maps_embed_url, latitude, longitude, instagram_url, facebook_url, google_review_url, logo_url, hero_image_url, about_image_url, currency, timezone, tax_percent, tax_label, service_charge_percent, packaging_charge_paise, default_delivery_fee_paise, min_order_paise, delivery_enabled, pickup_enabled, dinein_enabled, cod_enabled, online_payment_enabled, is_accepting_orders, reservation_enabled, reservation_slot_minutes, reservation_duration_minutes, reservation_max_guests, reservation_advance_days, reservation_min_lead_minutes, notify_email, notify_whatsapp, alert_on_new_order, demo_mode, setup_complete, seo_title_en, seo_title_hi, seo_description_en, seo_description_hi, ga_measurement_id)
VALUES
  (1, 'Agnivaan Grill House Fine And Dine Restaurant', 'Agnivaan Grill House', 'Live Grill · Kebabs · Soups · Desserts', 'Flames meet flavour.', 'फ्लेम्स मीट फ्लेवर।', 'Flames meet flavour.', 'आग और स्वाद का मिलन।', 'Live grill, fine dining and a family space on Power House Road, Giridih. Kitchen open 11:30 am to 11 pm, every day.', 'पावर हाउस रोड, गिरिडीह में लाइव ग्रिल, फाइन डाइनिंग और फैमिली स्पेस। रसोई रोज़ 11:30 से 11 बजे तक खुली।', 'Agnivaan Grill House is a live-grill and fine-dining restaurant on the second floor of House 336 on Power House Road, near SSVM School, Giridih. The kitchen serves a focused 31-dish menu built around charcoal-grilled vegetarian and non-vegetarian starters and kebabs, hot soups and house desserts. It is a family space, open every day from 11:30 am to 11 pm for lunch, dinner and everything in between.', 'अग्निवान ग्रिल हाउस पावर हाउस रोड, एसएसवीएम स्कूल के पास, हाउस 336 की दूसरी मंज़िल पर लाइव ग्रिल और फाइन डाइनिंग रेस्टोरेंट है। यहाँ 31 व्यंजनों का मेन्यू है — कोयले पर ग्रिल किए गए वेज और नॉन-वेज स्टार्टर और कबाब, गरम सूप और घर की मिठाइयाँ। परिवार के साथ बैठकर खाने की जगह, रोज़ 11:30 से 11 बजे तक खुली।', '+919835079963', '', '+919835079963', '', 'House 336, 2nd Floor, Power House Road', 'Near SSVM School, Madhupur, Barganda', 'Giridih', 'Jharkhand', '815302', 'https://www.google.com/maps/search/?api=1&query=Agnivaan+Grill+House+Giridih', 'https://maps.google.com/maps?q=24.1954921324,86.3095989813&z=16&output=embed', 24.1954921324, 86.3095989813, 'https://www.instagram.com/agnivaan_grill/', 'https://www.facebook.com/61594779805029/', '', '/brand/logo.svg', '/images/restaurant/agnivaan-1.jpg', '/images/gallery/gallery-1.jpg', 'INR', 'Asia/Kolkata', 5, 'GST', 0, 0, 0, 0, 0, 1, 1, 1, 0, 1, 0, 60, 90, 12, 30, 60, '', '+919835079963', 1, 0, 1, 'Agnivaan Grill House — Live Grill & Fine Dining in Giridih', 'अग्निवान ग्रिल हाउस — गिरिडीह में लाइव ग्रिल और फाइन डाइनिंग', 'Live grill, charcoal-grilled starters and kebabs, soups and desserts on Power House Road, Giridih. Order pickup or dine-in online, or call +91 98350 79963. Open daily 11:30 am – 11 pm.', 'पावर हाउस रोड, गिरिडीह में लाइव ग्रिल, ग्रिल्ड स्टार्टर और कबाब, सूप और मिठाइयाँ। ऑनलाइन ऑर्डर करें या +91 98350 79963 पर कॉल करें। रोज़ 11:30 से 11 बजे तक खुला।', '')
;

-- Opening hours
DELETE FROM business_hours;
INSERT INTO business_hours (day_of_week, open_time, close_time, is_closed)
VALUES
  (0, '11:30', '23:00', 0),
  (1, '11:30', '23:00', 0),
  (2, '11:30', '23:00', 0),
  (3, '11:30', '23:00', 0),
  (4, '11:30', '23:00', 0),
  (5, '11:30', '23:00', 0),
  (6, '11:30', '23:00', 0)
;

-- Menu sections
DELETE FROM menu_items;
DELETE FROM menu_categories;
INSERT INTO menu_categories (id, slug, name_en, name_hi, description_en, description_hi, sort_order, is_active, is_demo)
VALUES
  ('e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'agnivaan-grill-and-starter-s', 'Agnivaan Grill & Starter''s', 'अग्निवान ग्रिल एंड स्टार्टर्स', 'Charcoal-grilled starters, kebabs and tandoor plates.', '', 1, 1, 0),
  ('305500ba-be25-4528-a9a2-515197dce5dd', 'soups', 'Soups', 'सूप', 'Hot soups to start the meal.', '', 2, 1, 0),
  ('480cba76-5a20-49b6-87a9-528c17cc052b', 'desserts', 'Desserts', 'मिठाई', 'Indian sweets and ice cream.', '', 3, 1, 0)
;

-- Menu items (real names, descriptions and prices)
INSERT INTO menu_items (id, category_id, slug, name_en, name_hi, description_en, description_hi, price_paise, image_url, food_type, spice_level, prep_time_minutes, is_available, is_featured, is_archived, is_combo, sort_order, is_demo)
VALUES
  ('9256b089-6eaf-4666-911a-fe72962e6680', '305500ba-be25-4528-a9a2-515197dce5dd', 'veg-manchow-soup', 'Veg Manchow Soup', 'वेज मनचाव सूप', 'A delicious Indo-Chinese soup made with fresh vegetables, garlic, ginger, and aromatic spices in a flavourful, savoury broth. Perfectly balanced with a hint of spice, this comforting soup is a delightful start to your meal.', '', 16900, '/images/menu/soups/veg-manchow-soup.webp', 'veg', 1, 12, 1, 0, 0, 0, 1, 0),
  ('8172c21b-aa5e-4cc5-98da-acd67ab49067', '305500ba-be25-4528-a9a2-515197dce5dd', 'chicken-manchow-soup', 'Chicken Manchow Soup', 'चिकन मनचाव सूप', 'Hot and spicy soup with tender chicken, fresh vegetables, garlic and ginger, topped with crispy noodles. Order now on Zomato!', '', 18900, '/images/menu/soups/chicken-manchow-soup.webp', 'non_veg', 1, 12, 1, 0, 0, 0, 2, 0),
  ('ae14affe-3cda-42e1-9800-afa8b9dd10cc', '305500ba-be25-4528-a9a2-515197dce5dd', 'lemon-coriander-soup', 'Lemon Coriander Soup', 'लेमन कोरिएंडर सूप', 'A refreshing and flavourful soup made with fresh coriander, zesty lemon, and finely chopped vegetables in a light, aromatic broth. Tangy, soothing, and full of freshness, this delicious soup is the perfect start to your meal.', '', 17900, '/images/menu/soups/lemon-coriander-soup.webp', 'veg', 1, 12, 1, 0, 0, 0, 3, 0),
  ('552a31eb-febf-4bc4-b7a2-ba010f47556a', '305500ba-be25-4528-a9a2-515197dce5dd', 'sweet-corn-soup', 'Sweet Corn Soup', 'स्वीट कॉर्न सूप', 'A warm and comforting soup made with sweet corn, fresh ingredients, and mild spices. Smooth, flavourful, and delicious, it''s the perfect way to start your meal.', '', 19900, '/images/menu/soups/sweet-corn-soup.webp', 'veg', 1, 12, 1, 0, 0, 0, 4, 0),
  ('aab0e889-cb35-4711-9f74-e50df0e0a7a9', '480cba76-5a20-49b6-87a9-528c17cc052b', 'gulab-jamun', 'Gulab Jamun', '', 'Warm milk dumplings soaked in sugar syrup, finished with pistachio.', '', 7900, '/images/menu/desserts/gulab-jamun.webp', 'veg', 1, 20, 1, 1, 0, 0, 1, 0),
  ('71b6a3bd-5b81-4781-8801-48f17ebb3d58', '480cba76-5a20-49b6-87a9-528c17cc052b', 'gajar-ka-halwa', 'Gajar Ka Halwa', '', 'Carrot halwa cooked down in milk and ghee, topped with almonds, cashew and pistachio.', '', 9900, '/images/menu/desserts/gajar-ka-halwa.webp', 'veg', 1, 20, 1, 0, 0, 0, 2, 0),
  ('21cd6265-846e-4635-8d43-4f0e30909c64', '480cba76-5a20-49b6-87a9-528c17cc052b', 'shahi-tukda', 'Shahi Tukda', '', 'Fried bread soaked in saffron milk cream, topped with nuts.', '', 9900, '/images/menu/desserts/shahi-tukda.webp', 'veg', 1, 20, 1, 0, 0, 0, 3, 0),
  ('cd87d7c7-37f2-4ba3-9bf6-b84e2237f493', '480cba76-5a20-49b6-87a9-528c17cc052b', 'pyasam-kheer', 'Pyasam Kheer', '', 'Rice kheer simmered in milk with cardamom, cashew and raisins.', '', 9900, '/images/menu/desserts/pyasam-kheer.webp', 'veg', 1, 20, 1, 0, 0, 0, 4, 0),
  ('44182967-3fed-450b-94ab-1506570d2b55', '480cba76-5a20-49b6-87a9-528c17cc052b', 'ice-cream-jelly-belly', 'Ice Cream with Jelly Belly', '', 'Vanilla ice cream scoops topped with fruit jelly cubes.', '', 12900, '/images/menu/desserts/ice-cream-jelly-belly.webp', 'veg', 1, 20, 1, 0, 0, 0, 5, 0),
  ('48a76f45-c04b-4179-8121-275bb12e4f56', '480cba76-5a20-49b6-87a9-528c17cc052b', 'ice-cream-gulab-jamun', 'Ice Cream with Gulab Jamun', '', 'Vanilla ice cream with a warm gulab jamun and syrup.', '', 14900, '/images/menu/desserts/ice-cream-gulab-jamun.webp', 'veg', 1, 20, 1, 0, 0, 0, 6, 0),
  ('3782254f-d18a-4a5b-b216-9b594ba7a058', '480cba76-5a20-49b6-87a9-528c17cc052b', 'ice-cream', 'Ice Cream', '', 'Scoops of ice cream served chilled.', '', 7900, '/images/menu/desserts/ice-cream.webp', 'veg', 1, 20, 1, 0, 0, 0, 7, 0),
  ('db3b2cce-fbe0-4c1a-9e2c-afbdcb30f0a7', '480cba76-5a20-49b6-87a9-528c17cc052b', 'ice-cream-twist', 'Ice Cream Twist', '', 'Vanilla and chocolate soft-serve twist.', '', 9900, '/images/menu/desserts/ice-cream-twist.webp', 'veg', 1, 20, 1, 0, 0, 0, 8, 0),
  ('0d43f746-2cdb-4157-8012-0eebbc6034e4', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'paneer-tikka-grilled', 'Paneer Tikka Grilled', 'पनीर टिक्का ग्रिल्ड', 'Juicy paneer cubes marinated in thick curd, ginger, garlic and aromatic spices, grilled to perfection for a smoky, tangy and delicious flavour.', '', 29900, '/images/menu/veg/paneer-tikka-grilled.webp', 'veg', 2, 20, 1, 1, 0, 0, 1, 0),
  ('ed538564-0f1a-488e-94d2-9c5602997c14', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'soya-chap-grilled', 'Soya Chap Grilled', 'सोया चाप ग्रिल्ड', 'Juicy soya chaap marinated in thick curd and aromatic spices, grilled to perfection for a smoky flavour with deliciously charred edges.', '', 25900, '/images/menu/veg/soya-chap-grilled.webp', 'veg', 2, 20, 1, 0, 0, 0, 2, 0),
  ('161e5ad7-1463-4d78-8a44-21f0d893bf25', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'grilled-bhutta', 'Grilled Bhutta', 'ग्रिल्ड भुट्टा', 'Char-grilled corn on the cob, rubbed with butter, lemon and tangy spices for a smoky, zesty and irresistible street-style flavour.', '', 17900, '/images/menu/veg/grilled-bhutta.webp', 'veg', 2, 20, 1, 1, 0, 0, 3, 0),
  ('8b638ccc-bb01-43cd-ad89-403f7e6a47ca', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'paneer-malai-tikka-grilled', 'Paneer Malai Tikka Grilled', 'पनीर मलाई टिक्का ग्रिल्ड', 'Soft paneer cubes marinated in fresh cream, hung curd, cheese and mild spices, grilled to perfection for a smoky, creamy and melt-in-mout', '', 31900, '/images/menu/veg/paneer-malai-tikka-grilled.webp', 'veg', 2, 20, 1, 1, 0, 0, 4, 0),
  ('2fa81d95-3ede-4593-8cb2-b6380327476b', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'mushroom-grilled', 'Mushroom Grilled', 'मशरूम ग्रिल्ड', 'Juicy mushrooms marinated in aromatic spices and grilled to perfection for a smoky, earthy flavour with deliciously charred edges.', '', 23900, '/images/menu/veg/mushroom-grilled.webp', 'veg', 2, 20, 1, 0, 0, 0, 5, 0),
  ('d26dd933-1257-4da8-9f54-9db9e998bc56', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'malai-broccoli', 'Malai Broccoli', '', 'Broccoli florets in a creamy malai and cheese marinade, roasted till golden.', '', 27900, '/images/menu/veg/malai-broccoli.webp', 'veg', 1, 20, 1, 0, 0, 0, 6, 0),
  ('b3288f24-b970-4a27-84db-212f6caa0d25', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'achari-paneer-tikka-grilled', 'Achari Paneer Tikka Grilled', 'अचारी पनीर टिक्का ग्रिल्ड', 'Achari Paneer Tikka Soft paneer cubes marinated in tangy pickle spices, aromatic herbs, and a blend of Indian masalas, grilled to perfection for a smoky, spicy, and chatpata flavour.', '', 29900, '/images/menu/veg/achari-paneer-tikka-grilled.webp', 'veg', 2, 20, 1, 0, 0, 0, 7, 0),
  ('8418a6aa-99d6-42a3-9251-62a39b404b0b', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'fry-veg-kabab', 'Fry Veg Kabab', 'फ्राई वेज कबाब', 'Crispy golden vegetable kebabs made with fresh veggies, herbs and aromatic spices, fried to perfection for a crunchy outside and flavourful bite.', '', 22900, '/images/menu/veg/fry-veg-kabab.webp', 'veg', 2, 20, 1, 0, 0, 0, 8, 0),
  ('c8dddc4e-ad0d-41cb-b16f-68f71aa5aede', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'dahi-kabab', 'Dahi Kabab', 'दही कबाब', 'Melt-in-mouth kebabs made with creamy hung curd, aromatic spices and herbs, pan-fried to golden perfection for a crispy outside and soft, creamy centre.', '', 24900, '/images/menu/veg/dahi-kabab.webp', 'veg', 2, 20, 1, 0, 0, 0, 9, 0),
  ('845d6ec8-9fa9-40ed-acac-d1313e009d60', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'honey-chilli-pineapple', 'Honey Chilli Pineapple', 'हनी चिल्ली पाइनएपल', 'Juicy pineapple tossed in a sweet honey glaze with a kick of chilli, delivering a delicious balance of sweet, tangy and spicy flavours.', '', 16900, '/images/menu/veg/honey-chilli-pineapple.webp', 'veg', 3, 22, 1, 0, 0, 0, 10, 0),
  ('4d9c16f8-317b-46e9-873f-0174c1ae37e4', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'crispy-corn', 'Crispy Corn', 'क्रिस्पी कॉर्न', 'Golden, crunchy corn kernels tossed with spicy masalas and a hint of tangy seasoning for an irresistible crispy bite.', '', 14900, '/images/menu/veg/crispy-corn.webp', 'veg', 1, 20, 1, 0, 0, 0, 11, 0),
  ('51e82837-fc0c-4678-95bb-8731bb36acea', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-tikka-grilled', 'Chicken Tikka Grilled', 'चिकन टिक्का ग्रिल्ड', 'Juicy chicken tikka marinated in curd and aromatic spices, grilled to perfection for a smoky, charred flavour.', '', 31900, '/images/menu/non-veg/chicken-tikka-grilled.webp', 'non_veg', 2, 20, 1, 1, 0, 0, 12, 0),
  ('a5237be5-fa12-4eff-86ed-41ed6e0af51e', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-malai-tikka-grilled', 'Chicken Malai Tikka Grilled', 'चिकन मलाई टिक्का ग्रिल्ड', 'Tender chicken chunks marinated in fresh cream, hung curd, cheese and mild spices, grilled to perfection for a smoky, creamy taste. Order now on Zomato!', '', 31900, '/images/menu/non-veg/chicken-malai-tikka-grilled.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 13, 0),
  ('cc1da468-69c8-48ed-a578-9c49007ed628', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-seekh', 'Chicken Seekh', 'चिकन सीख कबाब', 'Succulent minced chicken infused with aromatic spices and fresh herbs, skewered and grilled to perfection for a smoky, juicy and irresistibly delicious bite. Order now on Zomato!', '', 35000, '/images/menu/non-veg/chicken-seekh.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 14, 0),
  ('d8d70e2e-1a37-4108-9c8f-dc6610bc4bea', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'agnivaan-chicken-wingettes', 'Agnivaan Chicken Wingettes', 'अग्निवान चिकन विंगेट्स', 'Chicken wingettes grilled in the house tandoori sauce. Available full or half. Full ₹350 · Half ₹215.', '', 21500, '/images/menu/non-veg/agnivaan-chicken-wingettes.webp', 'non_veg', 2, 20, 1, 1, 0, 0, 15, 0),
  ('885b06ac-da10-427c-b948-3838654e478d', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'tandoori-tangdi', 'Tandoori Tangdi', 'तंदूरी टांगड़ी', 'Juicy chicken drumsticks marinated in aromatic spices and creamy yoghurt, then roasted in a traditional tandoor for a smoky, chargrilled flavour. Tender on the inside, perfectly roasted on the outside, and bursting with delicious tandoori taste.', '', 26900, '/images/menu/non-veg/tandoori-tangdi.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 16, 0),
  ('5c236492-0959-4536-9ced-b9815a1542e6', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-pahadi-kabab', 'Chicken Pahadi Kabab', '', 'Chicken skewers in a green coriander and mint pahadi marinade, charred on the grill.', '', 34900, '/images/menu/non-veg/chicken-pahadi-kabab.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 17, 0),
  ('6a461d8b-2bce-4eae-a8c2-c6a4cc76fbd0', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-reshmi', 'Chicken Reshmi', 'रेशमी चिकन टिक्का', 'Tender chicken marinated in creamy cashew paste, fresh cream, curd and mild spices, grilled to perfection for a silky, smoky and melt-in-mouth taste.', '', 29900, '/images/menu/non-veg/chicken-reshmi.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 18, 0),
  ('3cd0c419-94fd-4406-ab9a-28d0f5fb994f', 'e7e1e2c2-0af5-4b65-b88a-f525d6869f0c', 'chicken-tender', 'Chicken Tender', 'चिकन टेंडर', 'Crisp fried chicken tenders. Available full or half. Full ₹419 · Half ₹259.', '', 25900, '/images/menu/non-veg/chicken-tender.webp', 'non_veg', 2, 20, 1, 0, 0, 0, 19, 0)
;

-- Gallery
DELETE FROM gallery_images;
INSERT INTO gallery_images (id, url, caption_en, caption_hi, category, sort_order, is_active, is_demo)
VALUES
  ('a919b939-156c-418b-8e90-1624342db33a', '/images/restaurant/agnivaan-1.jpg', 'Agnivaan Grill House, Power House Road, Giridih', 'अग्निवान ग्रिल हाउस, पावर हाउस रोड, गिरिडीह', 'interior', 1, 1, 0),
  ('6eeacf47-7393-4199-b67f-be5a6c949697', '/images/gallery/gallery-1.jpg', 'Tandoor breads', 'तंदूर की रोटियाँ', 'grill', 2, 1, 0),
  ('8909dcab-a9ab-43e1-bc59-e6aae8f4fea8', '/images/gallery/gallery-2.jpg', 'Chicken tikka off the grill', 'ग्रिल से चिकन टिक्का', 'grill', 3, 1, 0),
  ('996731e1-d80c-4267-a26e-ceb6064a35f4', '/images/gallery/gallery-3.jpg', 'Paneer tikka', 'पनीर टिक्का', 'food', 4, 1, 0),
  ('1e977ef6-375e-40ee-a73d-f507d55ba8cd', '/images/gallery/gallery-4.jpg', 'Thali service', 'थाली', 'dining', 5, 1, 0),
  ('7420bf47-1ec3-42f9-afa1-630731e9a4d1', '/images/gallery/gallery-5.jpg', 'Naan from the tandoor', 'तंदूर से नान', 'food', 6, 1, 0)
;

-- Home page highlights
DELETE FROM highlights;
INSERT INTO highlights (id, title_en, title_hi, body_en, body_hi, icon, sort_order, is_active, is_demo)
VALUES
  ('750897a7-5d4d-48a6-9e4c-5f84efd4ee76', 'Live grill', 'लाइव ग्रिल', 'The grill is the centre of the kitchen — tandoori and grilled starters go from the fire to your table.', 'रसोई का केंद्र ग्रिल है — तंदूरी और ग्रिल्ड स्टार्टर सीधे आग से आपकी टेबल तक।', 'flame', 1, 1, 0),
  ('198d7a1f-a517-43a2-8225-3ff48610e87d', 'Fine dining', 'फाइन डाइनिंग', 'A full à la carte dining room on the second floor, open for lunch and dinner every day.', 'दूसरी मंज़िल पर पूरा ए-ला-कार्टे डाइनिंग रूम, रोज़ लंच और डिनर के लिए खुला।', 'utensils', 2, 1, 0),
  ('bdcf2f35-6ed5-4171-889f-234da63d0811', 'Family space', 'फैमिली स्पेस', 'Space for families and groups, with veg and non-veg kitchens on the same menu.', 'परिवार और ग्रुप के लिए जगह, एक ही मेन्यू में वेज और नॉन-वेज दोनों।', 'users', 3, 1, 0),
  ('78fc583e-b8f5-4cd1-859f-17b6d8b1f3db', '31 dishes, all day', '31 डिश, पूरे दिन', 'Grill starters, soups and desserts — our full 31-dish menu, from 11:30 am.', 'ग्रिल स्टार्टर, सूप और मिठाइयाँ — हमारा पूरा 31-डिश मेन्यू, 11:30 बजे से।', 'menu', 4, 1, 0)
;

-- Policies
DELETE FROM policies;
INSERT INTO policies (id, slug, title_en, title_hi, body_en, body_hi)
VALUES
  ('dd7a72a8-8e68-44e8-8e6d-5569ac8d5140', 'privacy', 'Privacy Policy', 'प्राइवेसी पॉलिसी', '## Who we are

Agnivaan Grill House, House 336, 2nd Floor, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302. You can reach us on +91 98350 79963. This policy explains what we do with the information you give us when you order food, book a table or send us an enquiry.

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

Your cart is kept in your own browser''s local storage, so it survives a refresh. We set one cookie for your language choice and one security cookie that protects forms against cross-site request forgery. If the owner enables Google Analytics, it uses cookies to count visits; no personal data is sent to it.

## Your choices

Write to us on +91 98350 79963 to see, correct or delete your data, or to stop receiving messages. We will respond within seven working days. You can also ask us to close your account; past invoices are retained as the law requires.

## Children

The site is not directed at children under 13, and we do not knowingly collect their data.

## Changes

If this policy changes, the new version is published on this page with a new date.

_Last updated: 26 November 2026_', '## हम कौन हैं

Agnivaan Grill House, House 336, 2nd Floor, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302। संपर्क: +91 98350 79963। यह नीति बताती है कि ऑर्डर, टेबल बुकिंग या संपर्क फ़ॉर्म के ज़रिए दी गई जानकारी का हम क्या करते हैं।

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

+91 98350 79963 पर संपर्क करके अपनी जानकारी देख, सुधार या हटवा सकते हैं। हम सात कार्यदिवसों में जवाब देंगे।

_अंतिम अपडेट: 26 November 2026_'),
  ('7c2f995e-9002-4134-a1ab-5c2249dca46e', 'terms', 'Terms and Conditions', 'नियम और शर्तें', '## About these terms

This site is run by Agnivaan Grill House, House 336, 2nd Floor, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302 (+91 98350 79963). By placing an order or booking a table here, you accept these terms.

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

Do not place fake orders, scrape the menu, attempt to reach another customer''s data, or interfere with the site. We may cancel orders that appear fraudulent and report them.

## Liability

We are responsible for preparing and handing over your order with reasonable care. We are not liable for delays caused by weather, traffic, strikes or other events outside our control. Our liability for any order is limited to the amount you paid for it.

## Governing law

These terms are governed by Indian law, and the courts at Giridih, Jharkhand have jurisdiction.

_Last updated: 26 November 2026_', '## इन शर्तों के बारे में

यह वेबसाइट Agnivaan Grill House, House 336, 2nd Floor, Power House Road, near SSVM School, Madhupur, Barganda, Giridih, Jharkhand 815302 (+91 98350 79963) द्वारा संचालित है। यहाँ ऑर्डर या टेबल बुक करने पर आप इन शर्तों से सहमत होते हैं।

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

_अंतिम अपडेट: 26 November 2026_'),
  ('5d2bfa7c-1e90-4af0-bb00-960dfc13e8de', 'refund', 'Cancellation and Refund Policy', 'कैंसिलेशन और रिफंड नीति', '## Before we start cooking

You can cancel free of charge yourself from your order page while it is still **pending** or **confirmed**. Once the kitchen has started preparing, cancellation is at our discretion — call +91 98350 79963.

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

Call or WhatsApp +91 98350 79963 with your order number and what went wrong. Our team will confirm the outcome, and an approved online refund is initiated the same working day.

## What is not refundable

- Food that was prepared correctly and collected or delivered as ordered, but simply not liked.
- Delays caused by weather, traffic or other events outside our control.
- Orders where the address or phone number given was wrong and repeated attempts to reach you failed.

_Last updated: 26 November 2026_', '## खाना बनना शुरू होने से पहले

जब तक ऑर्डर **pending** या **confirmed** है, आप स्वयं ऑर्डर पेज से मुफ़्त रद्द कर सकते हैं। रसोई शुरू होने के बाद रद्द करने के लिए +91 98350 79963 पर कॉल करें।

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

ऑर्डर नंबर के साथ +91 98350 79963 पर कॉल या WhatsApp करें। स्वीकृत ऑनलाइन रिफंड उसी कार्यदिवस में शुरू किया जाता है।

## क्या रिफंड नहीं होता

- सही बना और सौंपा गया खाना, जो सिर्फ़ पसंद न आया।
- मौसम, यातायात या हमारे नियंत्रण से बाहर की देरी।
- गलत पता या फ़ोन नंबर और संपर्क न हो पाना।

_अंतिम अपडेट: 26 November 2026_')
;

-- Notification templates
DELETE FROM notification_templates;
INSERT INTO notification_templates (key, channel, subject, body_en, body_hi, is_active)
VALUES
  ('order_cancelled', 'email', 'Order {{order_number}} cancelled', 'Hi {{name}}, order {{order_number}} has been cancelled. {{reason}} If any amount was paid online it returns to the original payment method within 5 to 7 working days. Agnivaan Grill House, +91 98350 79963.', 'नमस्ते {{name}}, ऑर्डर {{order_number}} रद्द कर दिया गया है। {{reason}} ऑनलाइन भुगतान किया हो तो वह 5 से 7 कार्यदिवसों में उसी माध्यम में वापस आ जाएगा। अग्निवान ग्रिल हाउस, +91 98350 79963।', 1),
  ('order_cancelled', 'whatsapp', '', 'Order {{order_number}} has been cancelled. {{reason}}', 'ऑर्डर {{order_number}} रद्द कर दिया गया है। {{reason}}', 1),
  ('order_completed', 'whatsapp', '', 'Order {{order_number}} is complete. Thank you for dining with Agnivaan Grill House, we would love to see you again.', 'ऑर्डर {{order_number}} पूरा हुआ। अग्निवान ग्रिल हाउस में आने के लिए धन्यवाद, फिर मिलेंगे।', 1),
  ('order_confirmed', 'email', 'Order {{order_number}} confirmed', 'Hi {{name}}, your order {{order_number}} is confirmed. Total {{total}}. Expected {{fulfilment_eta}}. If you need to change anything, call +91 98350 79963 and quote the order number. Agnivaan Grill House.', 'नमस्ते {{name}}, आपका ऑर्डर {{order_number}} कन्फर्म हो गया है। कुल {{total}}। {{fulfilment_eta}}। कुछ बदलना हो तो +91 98350 79963 पर कॉल करें और ऑर्डर नंबर बताएं। अग्निवान ग्रिल हाउस।', 1),
  ('order_confirmed', 'whatsapp', '', 'Order {{order_number}} is confirmed, total {{total}}. Expected {{fulfilment_eta}}.', 'ऑर्डर {{order_number}} कन्फर्म हो गया, कुल {{total}}। {{fulfilment_eta}}।', 1),
  ('order_dispatched', 'whatsapp', '', 'Order {{order_number}} has left the restaurant and is on its way to you.', 'ऑर्डर {{order_number}} रेस्टोरेंट से निकल चुका है और आपकी ओर आ रहा है।', 1),
  ('order_preparing', 'whatsapp', '', 'Good news {{name}}, order {{order_number}} is on the fire now.', '{{name}}, आपका ऑर्डर {{order_number}} अब तैयार हो रहा है।', 1),
  ('order_ready', 'whatsapp', '', 'Order {{order_number}} is ready{{ready_hint}}. Total {{total}}.', 'ऑर्डर {{order_number}} तैयार है{{ready_hint}}। कुल {{total}}।', 1),
  ('order_received', 'email', 'We received your order {{order_number}}', 'Hi {{name}}, thank you for ordering from Agnivaan Grill House. Order {{order_number}}, total {{total}}. We will write again when the kitchen confirms it. Agnivaan Grill House, House 336, 2nd Floor, Power House Road, Giridih 815302, +91 98350 79963.', 'नमस्ते {{name}}, अग्निवान ग्रिल हाउस से ऑर्डर करने के लिए धन्यवाद। ऑर्डर {{order_number}}, कुल {{total}}। रसोई की पुष्टि होते ही हम फिर लिखेंगे। अग्निवान ग्रिल हाउस, हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302, +91 98350 79963।', 1),
  ('order_received', 'whatsapp', '', 'Hi {{name}}, we have your order {{order_number}} at Agnivaan Grill House, total {{total}}. We will message again as soon as the kitchen confirms it.', 'नमस्ते {{name}}, अग्निवान ग्रिल हाउस में आपका ऑर्डर {{order_number}} मिल गया है, कुल {{total}}। रसोई की पुष्टि होते ही हम संदेश भेजेंगे।', 1),
  ('registration_welcome', 'email', 'Welcome to Agnivaan Grill House', 'Hi {{name}}, your account is ready. You can track orders, save addresses and see your table bookings in one place. Agnivaan Grill House, House 336, 2nd Floor, Power House Road, Giridih 815302, +91 98350 79963.', 'नमस्ते {{name}}, आपका अकाउंट तैयार है। अब आप ऑर्डर ट्रैक कर सकते हैं, पते सहेज सकते हैं और टेबल बुकिंग एक जगह देख सकते हैं। अग्निवान ग्रिल हाउस, हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302, +91 98350 79963।', 1),
  ('reservation_confirmed', 'email', 'Your table is confirmed', 'Hi {{name}}, your table for {{guests}} on {{date}} at {{time}} is confirmed. Reference {{reference}}. We hold the table for 15 minutes past the booking time. House 336, 2nd Floor, Power House Road, Giridih 815302. Agnivaan Grill House, +91 98350 79963.', 'नमस्ते {{name}}, {{date}} को {{time}} बजे {{guests}} लोगों के लिए आपकी टेबल कन्फर्म है। रेफरेंस {{reference}}। टेबल बुकिंग समय से 15 मिनट तक रोकी जाती है। हाउस 336, दूसरी मंज़िल, पावर हाउस रोड, गिरिडीह 815302। अग्निवान ग्रिल हाउस, +91 98350 79963।', 1),
  ('reservation_confirmed', 'whatsapp', '', 'Your table at Agnivaan Grill House is confirmed for {{guests}} on {{date}} at {{time}}, reference {{reference}}. We hold the table for 15 minutes.', 'अग्निवान ग्रिल हाउस में आपकी टेबल {{date}} को {{time}} बजे, {{guests}} लोगों के लिए कन्फर्म है, रेफरेंस {{reference}}। टेबल 15 मिनट तक रोकी जाती है।', 1),
  ('reservation_pending', 'email', 'We have your table request', 'Hi {{name}}, we have your table request for {{guests}} on {{date}} at {{time}}, reference {{reference}}. Our team will confirm it shortly, or call you if the timing needs to change. Agnivaan Grill House, +91 98350 79963.', 'नमस्ते {{name}}, {{date}} को {{time}} बजे {{guests}} लोगों के लिए आपका टेबल अनुरोध मिल गया है, रेफरेंस {{reference}}। हमारी टीम जल्द पुष्टि करेगी। अग्निवान ग्रिल हाउस, +91 98350 79963।', 1),
  ('reservation_pending', 'whatsapp', '', 'We have your table request for {{guests}} on {{date}} at {{time}}, reference {{reference}}. Our team will confirm shortly on this number.', '{{date}} को {{time}} बजे {{guests}} लोगों के लिए आपका टेबल अनुरोध मिल गया है, रेफरेंस {{reference}}। हमारी टीम इसी नंबर पर जल्द पुष्टि करेगी।', 1),
  ('reservation_rejected', 'email', 'Table request update', 'Hi {{name}}, we could not confirm your table on {{date}} at {{time}}. {{reason}} Call +91 98350 79963 and we will try to find another slot for you. Agnivaan Grill House.', 'नमस्ते {{name}}, {{date}} को {{time}} बजे आपकी टेबल कन्फर्म नहीं हो सकी। {{reason}} +91 98350 79963 पर कॉल करें, हम दूसरा समय खोजने की कोशिश करेंगे। अग्निवान ग्रिल हाउस।', 1),
  ('reservation_rejected', 'whatsapp', '', 'Sorry {{name}}, we could not hold the table for {{date}} at {{time}}. {{reason}} Reference {{reference}}.', 'क्षमा करें {{name}}, {{date}} को {{time}} बजे टेबल नहीं रोकी जा सकी। {{reason}} रेफरेंस {{reference}}।', 1)
;

-- Launch checklist
DELETE FROM setup_tasks;
INSERT INTO setup_tasks (key, label_en, label_hi, category, is_required, is_done)
VALUES
  ('business_identity', 'Confirm the legal / trading name', 'कानूनी / व्यापारिक नाम की पुष्टि करें', 'identity', 1, 0),
  ('contact_phone', 'Phone number verified', 'फ़ोन नंबर सत्यापित', 'identity', 1, 0),
  ('whatsapp', 'WhatsApp number connected', 'WhatsApp नंबर जोड़ें', 'identity', 0, 0),
  ('email', 'Add a restaurant e-mail address', 'रेस्टोरेंट का ई-मेल जोड़ें', 'identity', 1, 0),
  ('address', 'Address and PIN code confirmed', 'पता और पिन कोड की पुष्टि', 'identity', 1, 0),
  ('opening_hours', 'Opening hours for all seven days', 'सातों दिन का समय', 'operations', 1, 0),
  ('logo', 'Upload the restaurant logo', 'रेस्टोरेंट का लोगो अपलोड करें', 'identity', 0, 0),
  ('menu_items', 'Real menu with prices', 'असली मेन्यू और कीमतें', 'menu', 1, 0),
  ('menu_photos', 'Photographs in the gallery', 'गैलरी में फ़ोटो', 'menu', 0, 0),
  ('taxes', 'GST rate confirmed by your accountant', 'GST दर की पुष्टि', 'operations', 1, 0),
  ('delivery', 'Delivery areas and charges', 'डिलीवरी क्षेत्र और शुल्क', 'operations', 0, 0),
  ('tables', 'Add your tables and seat counts', 'टेबल और सीट संख्या जोड़ें', 'operations', 1, 0),
  ('reservations', 'Reservations switched on', 'टेबल बुकिंग चालू करें', 'operations', 0, 0),
  ('payments', 'Razorpay keys for online payment', 'ऑनलाइन भुगतान के लिए Razorpay', 'integrations', 0, 0),
  ('notifications', 'WhatsApp and e-mail credentials', 'WhatsApp और ई-मेल क्रेडेंशियल', 'integrations', 0, 0),
  ('demo_purge', 'No demo content left', 'कोई डेमो सामग्री नहीं', 'launch', 1, 0),
  ('go_live', 'Mark the site as live', 'साइट लाइव करें', 'launch', 1, 0)
ON CONFLICT (key) DO NOTHING;

COMMIT;
