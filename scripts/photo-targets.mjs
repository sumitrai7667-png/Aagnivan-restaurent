/**
 * What each dish photo must actually show.
 *
 * q      search phrases, most specific first
 * need   accepted title/tag shapes: ANY group matches, but ALL words in a group
 *        must be present. A photo is only used if it clears a group here — that
 *        is what stops "Cottage cheese salad" resolving to paneer tikka.
 * family fallback words, used only when nothing clears `need`
 * avoid  extra per-dish exclusions on top of the global REJECT list
 *
 * Slugs match menu_items.slug, so /images/menu/<slug>.jpg is picked up by
 * scripts/seed-real.mjs automatically.
 */
export const DISH_TARGETS = [
  // Salads
  { slug: "cottage-chess-salad", name: "Cottage chess salad", q: ["cottage cheese salad", "paneer salad"], need: [["cottage cheese", "salad"], ["paneer", "salad"], ["cheese", "salad"]], family: ["cottage cheese", "paneer"], avoid: "pizza|sandwich|tikka|wrap|burger" },
  { slug: "garlic-butter-mushroom-salad", name: "Garlic Butter Mushroom Salad", q: ["mushroom salad", "garlic butter mushrooms"], need: [["mushroom", "salad"], ["garlic", "mushroom"]], family: ["mushroom"], avoid: "ramen|soup|burger|banh mi|pizza|sandwich|noodle|pasta" },
  { slug: "green-salad", name: "Green Salad", q: ["green salad", "cucumber onion tomato salad"], need: [["green salad"], ["cucumber", "salad"], ["salad"]], family: ["salad"], avoid: "fruit|potato|pasta|chicken" },
  { slug: "kimchi-salad", name: "Kimchi Salad", q: ["kimchi side dish"], need: [["kimchi"]], family: ["kimchi"], avoid: "burger|pizza|taco|ramen|hot dog|sandwich" },
  { slug: "russian-salad", name: "Russian Salad", q: ["russian salad", "olivier salad"], need: [["russian salad"], ["olivier"]], family: ["salad"], avoid: "chicken|potato chips" },

  // Egg Special
  { slug: "achari-egg-masala", name: "Achari Egg Masala", q: ["egg masala", "egg curry indian"], need: [["egg", "masala"], ["egg", "curry"], ["anda"]], family: ["egg"], avoid: "sandwich|salad|roll|biryani" },
  { slug: "chesse-omelette", name: "Chesse Omelette", q: ["cheese omelette"], need: [["omelette", "cheese"], ["cheese omelette"], ["omelette"]], family: ["omelette"], avoid: "sandwich|pizza" },
  { slug: "egg-bhurji", name: "Egg Bhurji", q: ["egg bhurji", "scrambled eggs indian"], need: [["bhurji"], ["scrambled egg"]], family: ["egg"], avoid: "poha|pav|bread|rice" },
  { slug: "omelette", name: "Omelette", q: ["masala omelette", "omelette plate"], need: [["omelette"]], family: ["omelette"], avoid: "sandwich|pizza|burger" },
  { slug: "sunny-side-egg", name: "Sunny Side Egg", q: ["sunny side up fried egg"], need: [["sunny side"], ["fried egg", "yolk"], ["fried egg"]], family: ["fried egg"], avoid: "sandwich|burger|salad|bacon roll" },
  { slug: "tawa-fry-egg", name: "Tawa Fry Egg", q: ["fried eggs pan", "egg fry"], need: [["egg fry"], ["fried egg", "pan"], ["fried egg"]], family: ["fried egg"], avoid: "sandwich|burger|salad" },

  // Soups
  { slug: "chicken-manchow-soup", name: "Chicken Manchow Soup", q: ["manchow soup", "chicken noodle soup"], need: [["manchow"], ["soup", "chicken", "noodle"]], family: ["soup"], avoid: "canned|campbell|packet|instant" },
  { slug: "lemon-coriander-soup", name: "Lemon Coriander Soup", q: ["lemon coriander soup", "coriander soup"], need: [["coriander", "soup"], ["lemon", "soup"], ["coriander"]], family: ["soup"], avoid: "canned|packet|instant|bowl of cereal" },
  { slug: "sweet-corn-soup", name: "Sweet Corn Soup", q: ["sweet corn soup", "corn soup"], need: [["corn", "soup"]], family: ["soup"], avoid: "canned|packet|campbell" },
  { slug: "veg-manchow-soup", name: "Veg Manchow Soup", q: ["manchow soup", "vegetable noodle soup"], need: [["manchow"], ["soup", "noodle"]], family: ["soup"], avoid: "canned|campbell|packet|chicken" },

  // Chinese
  { slug: "chicken-65", name: "Chicken 65", q: ["chicken 65"], need: [["chicken 65"], ["chicken", "65"]], family: ["chicken"], avoid: "sandwich|curry|gravy" },
  { slug: "chicken-chilli", name: "Chicken Chilli", q: ["chilli chicken", "chili chicken indian"], need: [["chilli chicken"], ["chili chicken"]], family: ["chicken"], avoid: "soup|sandwich|noodle" },
  { slug: "chicken-fried-rice", name: "Chicken Fried Rice", q: ["chicken fried rice"], need: [["fried rice"]], family: ["fried rice"], avoid: "noodle|cake|uncooked" },
  { slug: "chicken-lolipop", name: "Chicken Lolipop", q: ["chicken lollipop"], need: [["lollipop"]], family: ["chicken"], avoid: "sweet|lolly" },
  { slug: "chicken-noodles", name: "Chicken Noodles", q: ["chicken noodles", "chicken chow mein"], need: [["chicken", "noodle"], ["chicken", "chow mein"]], family: ["noodle"], avoid: "soup|cake|pasta" },
  { slug: "chilli-garlic-noodles", name: "Chilli Garlic Noodles", q: ["chilli garlic noodles", "garlic noodles"], need: [["noodle", "garlic"], ["noodle", "chilli"], ["noodle", "chili"]], family: ["noodle"], avoid: "soup|fish|pasta|instant packet" },
  { slug: "hakka-noodles", name: "Hakka Noodles", q: ["hakka noodles", "veg chow mein"], need: [["hakka"], ["chow mein"]], family: ["noodle"], avoid: "soup|pasta" },
  { slug: "honey-chilli-potato", name: "Honey Chilli Potato", q: ["honey chilli potato", "chilli potato"], need: [["chilli potato"], ["chili potato"], ["potato", "chilli"], ["potato", "chili"]], family: ["potato"], avoid: "sour cream|wedges|mashed|soup|chips|crisps|fries" },
  { slug: "hot-garlic-wings", name: "Hot Garlic Wings", q: ["chicken wings fried", "hot wings"], need: [["wing", "chicken"], ["wing", "garlic"], ["wings"]], family: ["wing"], avoid: "raw|plane|aircraft|insect|bird flying" },
  { slug: "mushroom-chilli", name: "Mushroom Chilli", q: ["chilli mushroom", "mushroom chilli fry"], need: [["mushroom", "chilli"], ["mushroom", "chili"]], family: ["mushroom"], avoid: "ramen|soup|burger|banh mi|pizza|sandwich|pasta|risotto" },
  { slug: "paneer-chilli", name: "Paneer Chilli", q: ["chilli paneer", "chili paneer"], need: [["paneer", "chilli"], ["paneer", "chili"]], family: ["paneer"], avoid: "soup|pizza|sandwich|burger" },
  { slug: "veg-fried-rice", name: "Veg Fried Rice", q: ["vegetable fried rice"], need: [["fried rice"]], family: ["fried rice"], avoid: "noodle|cake|uncooked" },
  { slug: "veg-manchurian", name: "Veg Manchurian", q: ["veg manchurian", "manchurian"], need: [["manchurian"]], family: ["manchurian"], avoid: "soup|packet|noodle" },

  // Rice
  { slug: "jeer-rice", name: "Jeer Rice", q: ["jeera rice", "cumin rice"], need: [["jeera"], ["cumin", "rice"]], family: ["rice"], avoid: "cake|pudding|biryani" },
  { slug: "lemon-rice", name: "Lemon Rice", q: ["lemon rice", "chitranna"], need: [["lemon rice"], ["chitranna"], ["rice", "lemon"]], family: ["rice"], avoid: "cake|pudding" },
  { slug: "steam-rice", name: "Steam Rice", q: ["steamed rice", "boiled rice"], need: [["steamed rice"], ["boiled rice"], ["white rice"], ["plain rice"]], family: ["rice"], avoid: "field|paddy|plant|cake|pudding|fried" },

  // Main Course
  { slug: "agnivaan-veg-diwani-agnivaan-special", name: "Agnivaan Veg Diwani", q: ["mixed vegetable curry", "veg curry indian"], need: [["mixed vegetable"], ["veg curry"], ["vegetable curry"], ["diwani"]], family: ["vegetable cur"], avoid: "noodle|soup|salad|raw" },
  { slug: "butter-chicken", name: "Butter Chicken", q: ["butter chicken", "murgh makhani"], need: [["butter chicken"], ["makhani"], ["murgh"]], family: ["chicken curry"], avoid: "raw|sandwich|pizza|burger|pasta" },
  { slug: "chicken-hariyali", name: "Chicken Hariyali", q: ["hariyali chicken", "green chicken curry"], need: [["hariyali"], ["green", "chicken"]], family: ["chicken"], avoid: "raw|sandwich|soup|salad" },
  { slug: "chicken-lababdar", name: "Chicken Lababdar", q: ["chicken lababdar"], need: [["lababdar"]], family: ["chicken curry"], avoid: "raw" },
  { slug: "chicken-peshawari", name: "Chicken Peshawari", q: ["peshawari chicken"], need: [["peshawari"]], family: ["chicken curry"], avoid: "raw|street|building" },
  { slug: "chicken-tikka-masala", name: "Chicken Tikka Masala", q: ["chicken tikka masala"], need: [["tikka masala"]], family: ["chicken curry"], avoid: "raw|spice|powder|paste" },
  { slug: "dal-fry", name: "Dal Fry", q: ["dal fry", "yellow dal"], need: [["dal fry"], ["dal", "fried"], ["daal"]], family: ["dal"], avoid: "kachori|sweet|laddu|vada|papad|raw|uncooked grain" },
  { slug: "dal-makhani", name: "Dal Makhani", q: ["dal makhani", "black lentils curry"], need: [["dal makhani"], ["makhani"], ["black lentil"]], family: ["dal"], avoid: "raw|uncooked grain|sweet" },
  { slug: "dal-tadka", name: "Dal Tadka", q: ["dal tadka", "yellow dal tadka"], need: [["dal tadka"], ["tadka"]], family: ["dal"], avoid: "raw|uncooked grain|sweet|kachori" },
  { slug: "desi-chicken-chakhna", name: "Desi Chicken Chakhna", q: ["chicken sukka", "dry chicken masala"], need: [["chakhna"], ["sukka"], ["chicken", "dry"], ["chicken fry"]], family: ["chicken"], avoid: "raw|curry bowl|soup" },
  { slug: "dum-ka-murgh", name: "Dum Ka Murgh", q: ["dum chicken", "murgh musallam"], need: [["dum", "murgh"], ["dum", "chicken"], ["murgh"]], family: ["chicken curry"], avoid: "raw|biryani rice only" },
  { slug: "kadhai-chicken-masala", name: "Kadhai Chicken Masala", q: ["kadai chicken", "karahi chicken"], need: [["kadai", "chicken"], ["kadhai", "chicken"], ["karahi", "chicken"]], family: ["chicken curry"], avoid: "raw|vegetable only" },
  { slug: "kadhai-paneer", name: "Kadhai Paneer", q: ["kadai paneer", "karahi paneer"], need: [["kadai", "paneer"], ["kadhai", "paneer"], ["karahi", "paneer"]], family: ["paneer curry"], avoid: "raw" },
  { slug: "lal-mans", name: "Lal Mans", q: ["laal maas", "lal maas rajasthani"], need: [["laal maas"], ["lal maas"], ["maas"]], family: ["mutton curry"], avoid: "river|netherlands|route|school|gymnasium" },
  { slug: "malai-kofta", name: "Malai Kofta", q: ["malai kofta", "kofta curry"], need: [["malai kofta"], ["kofta"]], family: ["kofta"], avoid: "raw|soup|kebab" },
  { slug: "mix-veg", name: "Mix Veg", q: ["mixed vegetable curry", "mix veg"], need: [["mixed vegetable"], ["mix veg"], ["vegetable sabzi"]], family: ["vegetable cur"], avoid: "raw|salad|noodle|soup" },
  { slug: "mutter-paneer", name: "Mutter Paneer", q: ["matar paneer", "mutter paneer"], need: [["matar paneer"], ["mutter paneer"], ["peas", "paneer"], ["pea", "paneer"]], family: ["paneer curry"], avoid: "raw|shelling" },
  { slug: "mutton-rogan-gosh", name: "Mutton Rogan Gosh", q: ["rogan josh", "mutton rogan josh"], need: [["rogan josh"], ["roghan josh"]], family: ["mutton curry"], avoid: "raw|chicken|packet|spice mix" },
  { slug: "paneer-butter-masala", name: "Paneer Butter Masala", q: ["paneer butter masala", "shahi paneer"], need: [["paneer butter"], ["shahi paneer"]], family: ["paneer curry"], avoid: "raw|tikka|sandwich" },
  { slug: "paneer-lababdar", name: "Paneer Lababdar", q: ["paneer lababdar"], need: [["lababdar"]], family: ["paneer curry"], avoid: "raw|chicken" },
  { slug: "paneer-masala", name: "Paneer Masala", q: ["paneer masala", "paneer curry"], need: [["paneer masala"], ["paneer curry"]], family: ["paneer curry"], avoid: "raw|tikka|lababdar|shahi|butter|sandwich|pizza" },
  { slug: "paneer-tikka-masala", name: "Paneer Tikka Masala", q: ["paneer tikka masala"], need: [["paneer", "tikka masala"]], family: ["paneer curry"], avoid: "raw|skewer raw" },
  { slug: "soya-chap-gravy", name: "Soya Chap Gravy", q: ["soya chaap curry", "soy chaap masala"], need: [["chaap", "gravy"], ["chaap", "curry"], ["chaap", "masala"]], family: ["chaap"], avoid: "raw" },
  { slug: "tawa-fish-curry", name: "Tawa Fish Curry", q: ["fish curry indian", "fish masala curry"], need: [["fish curry"], ["fish", "masala"], ["fish", "tawa"]], family: ["fish curry"], avoid: "raw fish|aquarium|live fish|fishing" },
  { slug: "veg-kolhapuri", name: "Veg Kolhapuri", q: ["veg kolhapuri", "kolhapuri vegetables"], need: [["kolhapuri"]], family: ["vegetable cur"], avoid: "raw|biryani only" },

  // Thali & Meals
  { slug: "agnivaan-premium-non-ven-thali", name: "Agnivaan Premium Non~Ven Thali", q: ["non veg thali", "mutton thali"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "agnivaan-premium-veg-thali", name: "Agnivaan Premium Veg Thali", q: ["veg thali restaurant", "indian thali"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "agnivaan-special-veg-thali", name: "Agnivaan Special Veg Thali", q: ["special thali", "vegetarian thali"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "full-non-veg-thali", name: "Full Non~Veg Thali", q: ["chicken thali", "non vegetarian thali"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "full-veg-thali", name: "Full Veg Thali", q: ["veg thali", "thali plate indian"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "half-non-veg-thali", name: "Half Non~Veg Thali", q: ["indian thali meal", "thali steel plate"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },
  { slug: "half-veg-thali", name: "Half Veg Thali", q: ["thali lunch plate", "indian thali food"], need: [["thali"]], family: ["thali"], avoid: "raw|menu board|buffet counter" },

  // Grill & Starters
  { slug: "achari-paneer-tikka-grilled", name: "Achari Paneer Tikka Grilled", q: ["achari paneer tikka", "paneer tikka skewer"], need: [["paneer", "tikka"]], family: ["paneer tikka"], avoid: "raw|masala powder|gravy" },
  { slug: "agnivaan-chicken-wingettes", name: "Agnivaan Chicken Wingettes", q: ["grilled chicken wings", "chicken wingettes"], need: [["wing"]], family: ["wing"], avoid: "raw|plane|aircraft|insect|bird flying" },
  { slug: "chicken-malai-tikka-grilled", name: "Chicken Malai Tikka Grilled", q: ["malai tikka", "chicken malai tikka"], need: [["malai", "tikka"], ["malai", "chicken"]], family: ["chicken tikka"], avoid: "raw|vegetarian|paneer" },
  { slug: "chicken-pahadi-kebab", name: "Chicken Pahadi Kebab", q: ["pahadi kebab", "green chicken tikka"], need: [["pahadi"], ["green", "kebab"], ["green", "chicken"]], family: ["chicken kebab"], avoid: "raw|mountain|landscape|hills" },
  { slug: "chicken-seekh-kebab", name: "Chicken Seekh Kebab", q: ["chicken seekh kebab", "seekh kebab"], need: [["seekh"]], family: ["kebab"], avoid: "raw|mutton|vegetarian" },
  { slug: "chicken-tender", name: "Chicken Tender", q: ["chicken tenders", "fried chicken strips"], need: [["tender"], ["chicken", "strips"], ["chicken", "fingers"]], family: ["fried chicken"], avoid: "raw|price|label" },
  { slug: "chicken-tikka-grilled", name: "Chicken Tikka Grilled", q: ["chicken tikka", "tandoori chicken tikka"], need: [["chicken tikka"], ["tikka", "chicken"]], family: ["chicken tikka"], avoid: "raw|masala powder|sauce" },
  { slug: "crispy-corn", name: "Crispy Corn", q: ["crispy corn", "fried sweet corn"], need: [["crispy corn"], ["corn", "fried"], ["corn", "fritter"]], family: ["corn"], avoid: "field|farm|plant|cob on stalk|popcorn bag" },
  { slug: "dahi-kabab", name: "Dahi Kabab", q: ["dahi ke kebab", "dahi kabab"], need: [["dahi", "kebab"], ["dahi", "kabab"], ["dahi"]], family: ["kebab"], avoid: "curd rice|yoghurt tub|raw" },
  { slug: "fry-veg-kabab", name: "Fry veg kabab", q: ["vegetable kebab", "veg shami kebab"], need: [["vegetable kebab"], ["veg", "kebab"], ["shami"]], family: ["kebab"], avoid: "raw|chicken|mutton|doner" },
  { slug: "grilled-bhutta", name: "Grilled Bhutta", q: ["grilled corn on the cob", "bhutta roasted corn"], need: [["bhutta"], ["corn", "cob"], ["roasted corn"], ["grilled corn"]], family: ["corn"], avoid: "field|farm|plant|harvest|popcorn" },
  { slug: "honey-chilli-pineapple", name: "Honey Chilli Pineapple", q: ["pineapple chilli", "grilled pineapple"], need: [["pineapple", "chilli"], ["pineapple", "chili"], ["grilled pineapple"]], family: ["pineapple"], avoid: "plantation|tree|whole fruit|can" },
  { slug: "mushroom-grilled", name: "Mushroom Grilled", q: ["grilled mushrooms", "mushroom skewers"], need: [["grilled mushroom"], ["mushroom", "grill"], ["mushroom", "tandoor"]], family: ["mushroom"], avoid: "basket|raw|forest|foraging|field guide|ramen|soup|burger|banh mi|pizza|pasta|risotto" },
  { slug: "paneer-malai-tikka-grilled", name: "Paneer Malai Tikka Grilled", q: ["paneer malai tikka", "paneer tikka"], need: [["paneer", "tikka"]], family: ["paneer tikka"], avoid: "raw|gravy|curry" },
  { slug: "paneer-tikka-grilled", name: "Paneer Tikka Grilled", q: ["paneer tikka", "paneer tikka tandoori"], need: [["paneer", "tikka"]], family: ["paneer tikka"], avoid: "raw|gravy|curry|masala powder" },
  { slug: "reshmi-chicken-tikka", name: "Reshmi Chicken Tikka", q: ["reshmi kebab", "reshmi chicken tikka"], need: [["reshmi"]], family: ["chicken tikka"], avoid: "raw|saree|fabric|textile" },
  { slug: "soya-chap-grilled", name: "Soya Chap Grilled", q: ["soya chaap tikka", "soya chaap"], need: [["chaap"]], family: ["chaap"], avoid: "raw|gravy" },
  { slug: "tandoori-tangdi", name: "Tandoori Tangdi", q: ["tandoori chicken leg", "tandoori chicken"], need: [["tandoori chicken"], ["tangdi"], ["tandoori"]], family: ["tandoori chicken"], avoid: "raw|dance|festival|chef|clay oven only" },

  // Tandoori Roti & Naan
  { slug: "butter-garlic-naan", name: "Butter Garlic Naan", q: ["garlic naan", "butter naan"], need: [["garlic naan"], ["naan", "garlic"], ["naan", "butter"]], family: ["naan"], avoid: "raw dough|packet|frozen|advert" },
  { slug: "butter-naan", name: "Butter Naan", q: ["butter naan", "naan bread"], need: [["butter naan"], ["naan", "butter"], ["naan"]], family: ["naan"], avoid: "raw dough|packet|frozen|advert" },
  { slug: "butter-roti", name: "Butter Roti", q: ["tandoori roti", "butter roti"], need: [["tandoori roti"], ["butter roti"], ["roti"]], family: ["roti"], avoid: "raw dough|packet|chapati press|phulka raw" },
  { slug: "cheese-garlic-naan", name: "Cheese Garlic Naan", q: ["cheese naan", "cheese garlic naan"], need: [["cheese", "naan"]], family: ["naan"], avoid: "raw dough|packet|frozen|pizza" },
  { slug: "masala-kulche", name: "Masala Kulche", q: ["masala kulcha", "kulcha"], need: [["kulcha"]], family: ["kulcha"], avoid: "raw dough|packet|amritsari only street crowd" },
  { slug: "paneer-kulche", name: "Paneer Kulche", q: ["paneer kulcha", "kulcha bread"], need: [["kulcha"]], family: ["kulcha"], avoid: "raw dough|packet" },
  { slug: "plain-naan", name: "Plain Naan", q: ["naan bread", "plain naan"], need: [["naan"]], family: ["naan"], avoid: "raw dough|packet|frozen|advert|restaurant sign" },
  { slug: "plain-roti", name: "Plain Roti", q: ["chapati roti", "phulka roti"], need: [["chapati"], ["roti"], ["phulka"]], family: ["roti"], avoid: "raw dough|packet|restaurant sign|thali only" },
];

/**
 * Gallery slots, keyed to the caption the database already stores for them.
 * The restaurant's own exterior photo is never replaced.
 */
export const GALLERY_TARGETS = [
  { file: "gallery-1.jpg", name: "Tandoor breads", q: ["tandoor naan bread", "tandoori roti"], need: [["tandoor", "bread"], ["tandoori roti"], ["naan"]], family: ["naan"], avoid: "raw dough|clay oven empty" },
  { file: "gallery-2.jpg", name: "Chicken tikka off the grill", q: ["chicken tikka grill", "chicken skewer tandoor"], need: [["chicken tikka"], ["chicken", "skewer"]], family: ["chicken tikka"], avoid: "raw" },
  { file: "gallery-3.jpg", name: "Paneer tikka", q: ["paneer tikka platter", "paneer skewer"], need: [["paneer", "tikka"]], family: ["paneer tikka"], avoid: "raw" },
  { file: "gallery-4.jpg", name: "Thali service", q: ["indian thali", "thali restaurant"], need: [["thali"]], family: ["thali"], avoid: "menu board|buffet counter|raw" },
  { file: "gallery-5.jpg", name: "Naan from the tandoor", q: ["naan bread", "garlic naan"], need: [["naan"]], family: ["naan"], avoid: "raw dough|packet" },
];
