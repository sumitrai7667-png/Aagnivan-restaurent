/**
 * Agnivaan Grill House — owner-supplied dish catalogue (31 dishes).
 *
 * This file is the single source of truth for the dishes the owner pinned down
 * with their own photograph and price. Every entry here is used verbatim:
 *
 *   · name_en     — printed exactly as the owner wrote it
 *   · priceRupees — the owner's price. Never rounded, discounted or recomputed.
 *   · image       — one dedicated photograph per dish in
 *                   public/images/menu/<folder>/<slug>.webp
 *
 * Nothing here is invented: the owner supplied the names, prices and the
 * photography brief. `hair` prices ({ full, half }) are the owner's two-tier
 * prices and are modelled as a required "Portion" option so both amounts stay
 * on the dish instead of one being dropped.
 *
 * Seeds: scripts/seed-real.mjs (npm run db:seed) · images: scripts/build-menu-images.mjs
 */
import fs from "node:fs";
import path from "node:path";

export const DISH_GROUPS = [
  {
    folder: "veg",
    foodType: "veg",
    category: "Agnivaan Grill & Starter's",
    dishes: [
      {
        slug: "paneer-tikka-grilled",
        name: "Paneer Tikka Grilled",
        priceRupees: 299,
        description: "Charcoal-grilled paneer cubes in a spiced yoghurt marinade, with onion, capsicum and mint chutney.",
      },
      {
        slug: "soya-chap-grilled",
        name: "Soya Chap Grilled",
        priceRupees: 259,
        description: "Soya chaap sticks marinated in tandoori masala and grilled on the skewer, served with mint chutney.",
      },
      {
        slug: "grilled-bhutta",
        name: "Grilled Bhutta",
        priceRupees: 179,
        description: "Corn on the cob roasted on the flame, finished with butter, lemon and red chilli masala.",
      },
      {
        slug: "paneer-malai-tikka-grilled",
        name: "Paneer Malai Tikka Grilled",
        priceRupees: 319,
        description: "Paneer cubes in a cream and cheese malai marinade, grilled lightly so the centre stays soft.",
      },
      {
        slug: "mushroom-grilled",
        name: "Mushroom Grilled",
        priceRupees: 239,
        description: "Button mushrooms tossed in tandoori spices and grilled until the edges char.",
      },
      {
        slug: "malai-broccoli",
        name: "Malai Broccoli",
        priceRupees: 279,
        description: "Broccoli florets in a creamy malai and cheese marinade, roasted till golden.",
      },
      {
        slug: "achari-paneer-tikka-grilled",
        name: "Achari Paneer Tikka Grilled",
        priceRupees: 299,
        description: "Paneer in a tangy pickling-spice achari marinade, grilled with onion and capsicum.",
      },
      {
        slug: "fry-veg-kabab",
        name: "Fry Veg Kabab",
        formerNames: ["Fry veg kabab"],
        priceRupees: 229,
        description: "Golden fried mixed-vegetable kababs with a crisp crust, served with mint chutney.",
      },
      {
        slug: "dahi-kabab",
        name: "Dahi Kabab",
        priceRupees: 249,
        description: "Hung-curd kababs, crisp outside and creamy inside, served with mint chutney.",
      },
      {
        slug: "honey-chilli-pineapple",
        name: "Honey Chilli Pineapple",
        priceRupees: 169,
        description: "Pineapple chunks tossed in a honey and red chilli glaze with sesame.",
      },
      {
        slug: "crispy-corn",
        name: "Crispy Corn",
        priceRupees: 149,
        description: "Sweet corn kernels fried crisp and tossed with chaat masala and coriander.",
      },
    ],
  },
  {
    folder: "non-veg",
    foodType: "non_veg",
    category: "Agnivaan Grill & Starter's",
    dishes: [
      {
        slug: "chicken-tikka-grilled",
        name: "Chicken Tikka Grilled",
        priceRupees: 319,
        description: "Boneless chicken in a red tandoori marinade, charred on the skewer with onion and capsicum.",
      },
      {
        slug: "chicken-malai-tikka-grilled",
        name: "Chicken Malai Tikka Grilled",
        priceRupees: 319,
        description: "Chicken in a cream and cheese malai marinade, grilled light and buttery.",
      },
      {
        slug: "chicken-seekh",
        name: "Chicken Seekh",
        formerNames: ["Chicken Seekh Kebab"],
        priceRupees: 350,
        description: "Minced chicken seekh kebabs rolled on skewers and charred over the flame.",
      },
      {
        slug: "agnivaan-chicken-wingettes",
        name: "Agnivaan Chicken Wingettes",
        priceRupees: 350,
        halfPriceRupees: 215,
        description: "Chicken wingettes grilled in the house tandoori sauce. Available full or half.",
      },
      {
        slug: "tandoori-tangdi",
        name: "Tandoori Tangdi",
        priceRupees: 269,
        description: "Chicken drumsticks in red tandoori masala, grilled until smoky.",
      },
      {
        slug: "chicken-pahadi-kabab",
        name: "Chicken Pahadi Kabab",
        priceRupees: 349,
        description: "Chicken skewers in a green coriander and mint pahadi marinade, charred on the grill.",
      },
      {
        slug: "chicken-reshmi",
        name: "Chicken Reshmi",
        formerNames: ["Reshmi Chicken Tikka"],
        priceRupees: 299,
        description: "Silky cream-marinated chicken tikka, grilled lightly and served glossy.",
      },
      {
        slug: "chicken-tender",
        name: "Chicken Tender",
        priceRupees: 419,
        halfPriceRupees: 259,
        description: "Crisp fried chicken tenders. Available full or half.",
      },
    ],
  },
  {
    folder: "desserts",
    foodType: "veg",
    category: "Desserts",
    dishes: [
      {
        slug: "gulab-jamun",
        name: "Gulab Jamun",
        priceRupees: 79,
        description: "Warm milk dumplings soaked in sugar syrup, finished with pistachio.",
      },
      {
        slug: "gajar-ka-halwa",
        name: "Gajar Ka Halwa",
        priceRupees: 99,
        description: "Carrot halwa cooked down in milk and ghee, topped with almonds, cashew and pistachio.",
      },
      {
        slug: "shahi-tukda",
        name: "Shahi Tukda",
        priceRupees: 99,
        description: "Fried bread soaked in saffron milk cream, topped with nuts.",
      },
      {
        slug: "pyasam-kheer",
        name: "Pyasam Kheer",
        priceRupees: 99,
        description: "Rice kheer simmered in milk with cardamom, cashew and raisins.",
      },
      {
        slug: "ice-cream-jelly-belly",
        name: "Ice Cream with Jelly Belly",
        priceRupees: 129,
        description: "Vanilla ice cream scoops topped with fruit jelly cubes.",
      },
      {
        slug: "ice-cream-gulab-jamun",
        name: "Ice Cream with Gulab Jamun",
        priceRupees: 149,
        description: "Vanilla ice cream with a warm gulab jamun and syrup.",
      },
      {
        slug: "ice-cream",
        name: "Ice Cream",
        priceRupees: 79,
        description: "Scoops of ice cream served chilled.",
      },
      {
        slug: "ice-cream-twist",
        name: "Ice Cream Twist",
        priceRupees: 99,
        description: "Vanilla and chocolate soft-serve twist.",
      },
    ],
  },
  {
    folder: "soups",
    foodType: "veg",
    category: "Soups",
    dishes: [
      {
        slug: "veg-manchow-soup",
        name: "Veg Manchow Soup",
        priceRupees: 169,
        description: "Spicy Indo-Chinese vegetable soup topped with crisp fried noodles.",
      },
      {
        slug: "chicken-manchow-soup",
        name: "Chicken Manchow Soup",
        priceRupees: 189,
        description: "Spicy Indo-Chinese chicken soup topped with crisp fried noodles.",
        foodType: "non_veg",
      },
      {
        slug: "lemon-coriander-soup",
        name: "Lemon Coriander Soup",
        priceRupees: 179,
        description: "Clear lemon-scented broth finished with fresh coriander.",
      },
      {
        slug: "sweet-corn-soup",
        name: "Sweet Corn Soup",
        priceRupees: 199,
        description: "Creamy sweet corn soup finished with a swirl of cream.",
      },
    ],
  },
];

/** Flat list of every owner-pinned dish, with the image path the site serves. */
export const DISHES = DISH_GROUPS.flatMap((group) =>
  group.dishes.map((dish) => {
    const image = `/images/menu/${group.folder}/${dish.slug}.webp`;
    return {
      ...dish,
      folder: group.folder,
      category: group.category,
      foodType: dish.foodType ?? group.foodType,
      image,
      // Serve the dedicated webp when it exists, otherwise the dish's older photo.
      serveImage: fs.existsSync(path.join("public", image)) ? image : (dish.fallbackImage ?? ""),
    };
  }),
);

export const DISH_BY_NAME = new Map(DISHES.map((dish) => [dish.name.toLowerCase(), dish]));
