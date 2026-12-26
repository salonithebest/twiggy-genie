export const ALL_FOOD_GALLERY = [
  {
    src: "/images/north-indian.jpg",
    title: "Creamy Butter Paneer & Naan",
    tag: "North Indian · Rich",
    prompt: "Find creamy veg North Indian paneer under ₹350",
    priceHint: "₹279",
  },
  {
    src: "/images/south-indian.jpg",
    title: "Crispy Mysore Masala Dosa",
    tag: "South Indian · Golden",
    prompt: "Show top-rated South Indian dosa under ₹300 arriving fast",
    priceHint: "₹189",
  },
  {
    src: "/images/street-food.jpg",
    title: "Royal Pani Puri & Chaat Platter",
    tag: "Street Food · Tangy",
    prompt: "Show tasty street food chaat open right now",
    priceHint: "₹159",
  },
  {
    src: "/images/chinese.jpg",
    title: "Sizzling Chili Hakka Noodles",
    tag: "Chinese · Smoky",
    prompt: "Order spicy Chinese noodles that fits my diet and allergies",
    priceHint: "₹229",
  },
  {
    src: "/images/desserts.jpg",
    title: "Warm Saffron Gulab Jamun",
    tag: "Desserts · Decadent",
    prompt: "Suggest a sweet dessert that fits my diet and allergies",
    priceHint: "₹149",
  },
  {
    src: "/images/healthy.jpg",
    title: "Roasted Chickpea Buddha Bowl",
    tag: "Healthy · Fresh",
    prompt: "Find a light healthy bowl under ₹350",
    priceHint: "₹269",
  },
];

export function getCuisineImage(cuisine?: string | null): string {
  if (!cuisine) return "/images/north-indian.jpg";
  const lower = cuisine.toLowerCase();
  if (lower.includes("north")) return "/images/north-indian.jpg";
  if (lower.includes("biryani")) return "/images/north-indian.jpg";
  if (lower.includes("south")) return "/images/south-indian.jpg";
  if (lower.includes("chinese") || lower.includes("asian")) return "/images/chinese.jpg";
  if (lower.includes("street") || lower.includes("chaat")) return "/images/street-food.jpg";
  if (lower.includes("dessert") || lower.includes("sweet")) return "/images/desserts.jpg";
  if (lower.includes("healthy") || lower.includes("salad")) return "/images/healthy.jpg";
  if (lower.includes("sea") || lower.includes("prawn") || lower.includes("fish")) return "/images/chinese.jpg";
  return "/images/north-indian.jpg";
}

export function getDishImage(dishName: string, cuisine?: string | null): string {
  const lower = dishName.toLowerCase();
  if (/dosa|idli|uttapam|vada|pongal|sambar|rasam/.test(lower)) return "/images/south-indian.jpg";
  if (/noodle|manchurian|hakka|fried rice|momos|chilli|chili|schezwan|spring roll|prawn|crab|fish|shrimp/.test(lower)) {
    return "/images/chinese.jpg";
  }
  if (/jamun|kheer|halwa|brownie|cake|ice cream|kulfi|payasam|laddu|sweet|rasmalai|pastry|waffle|dessert|falooda|cookie/.test(lower)) {
    return "/images/desserts.jpg";
  }
  if (/salad|bowl|quinoa|sprout|smoothie|khichdi|soup|oats|healthy|grilled|avocado/.test(lower)) {
    return "/images/healthy.jpg";
  }
  if (/chaat|puri|samosa|kachori|pav|bhaji|tikki|bhel|frankie|roll|vada pav|pakora/.test(lower)) {
    return "/images/street-food.jpg";
  }
  if (/paneer|biryani|pulao|dal|naan|tikka|butter|masala|curry|roti|paratha|chole|rajma|kofta|korma/.test(lower)) {
    return "/images/north-indian.jpg";
  }
  return getCuisineImage(cuisine);
}
