import { getOrderHistoryPreferences, searchRestaurants } from "./commerce";
import { getCityCoords } from "./geo";
import type { UserRecord } from "./types";

export interface ContextualSuggestionBundle {
  meal_slot: "Breakfast" | "Lunch" | "Evening Snacks" | "Dinner" | "Late Night";
  ist_hour: number;
  greeting: string;
  weather: {
    city: string;
    temperature_c: number;
    condition: string;
    source: "open-meteo" | "fallback";
    emoji: string;
  };
  mood_hint: string;
  suggested_cuisines: string[];
  quick_prompts: { label: string; prompt: string; hinglish?: boolean }[];
  usuals: Awaited<ReturnType<typeof getOrderHistoryPreferences>>;
  featured_dishes: {
    dish_id: string;
    dish_name: string;
    restaurant_id: string;
    restaurant_name: string;
    price: number;
    eta_minutes: number;
    spice_level: number;
  }[];
}

function getISTHour(): number {
  const now = new Date();
  const istStr = now.toLocaleString("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  });
  const parsed = parseInt(istStr, 10);
  return Number.isNaN(parsed) ? 19 : parsed % 24;
}

function getMealSlot(hour: number): ContextualSuggestionBundle["meal_slot"] {
  if (hour >= 6 && hour < 11) return "Breakfast";
  if (hour >= 11 && hour < 16) return "Lunch";
  if (hour >= 16 && hour < 19) return "Evening Snacks";
  if (hour >= 19 && hour < 23) return "Dinner";
  return "Late Night";
}

function weatherCodeToText(code: number): { condition: string; emoji: string } {
  if (code === 0) return { condition: "Clear", emoji: "☀️" };
  if (code <= 3) return { condition: "Partly cloudy", emoji: "⛅" };
  if (code <= 48) return { condition: "Hazy / foggy", emoji: "🌫️" };
  if (code <= 67 || (code >= 80 && code <= 82)) return { condition: "Rainy", emoji: "🌧️" };
  if (code >= 95) return { condition: "Thunderstorm", emoji: "⛈️" };
  return { condition: "Pleasant", emoji: "🌤️" };
}

async function fetchCityWeather(city: string): Promise<ContextualSuggestionBundle["weather"]> {
  const coords = getCityCoords(city);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current=temperature_2m,weather_code`,
      { signal: ctrl.signal, next: { revalidate: 1800 } }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        current?: { temperature_2m?: number; weather_code?: number };
      };
      const temp = Math.round(data.current?.temperature_2m ?? 26);
      const code = data.current?.weather_code ?? 2;
      const mapped = weatherCodeToText(code);
      return {
        city,
        temperature_c: temp,
        condition: mapped.condition,
        emoji: mapped.emoji,
        source: "open-meteo",
      };
    }
  } catch {
    // Graceful fallback if offline / rate-limited
  }
  return {
    city,
    temperature_c: city === "Delhi" ? 18 : city === "Bengaluru" ? 23 : 27,
    condition: city === "Delhi" ? "Cool & crisp" : "Pleasant",
    emoji: city === "Delhi" ? "🌙" : "🌤️",
    source: "fallback",
  };
}

export async function getContextualSuggestions(
  user: UserRecord
): Promise<ContextualSuggestionBundle> {
  const hour = getISTHour();
  const mealSlot = getMealSlot(hour);
  const [weather, usuals] = await Promise.all([
    fetchCityWeather(user.city),
    getOrderHistoryPreferences(user),
  ]);

  let suggestedCuisines: string[];
  let moodHint: string;
  if (weather.condition.toLowerCase().includes("rain") || weather.temperature_c <= 20) {
    suggestedCuisines = ["Street Food", "North Indian", "Biryani"];
    moodHint = `Chilly & ${weather.condition.toLowerCase()} in ${user.city} (${weather.temperature_c}°C) — perfect for warm comfort food.`;
  } else if (mealSlot === "Breakfast") {
    suggestedCuisines = ["South Indian", "Healthy"];
    moodHint = `Good morning! Crisp ${user.city} breakfast picks ready fast.`;
  } else if (mealSlot === "Evening Snacks") {
    suggestedCuisines = ["Street Food", "Desserts", "Chinese"];
    moodHint = `Chai-time cravings in ${user.city} — light bites & sweet treats.`;
  } else if (mealSlot === "Late Night") {
    suggestedCuisines = ["Biryani", "Chinese", "North Indian"];
    moodHint = `Late-night cravings in ${user.city} — quick hot delivery options.`;
  } else {
    suggestedCuisines = ["Biryani", "North Indian", "South Indian"];
    moodHint = `Great ${mealSlot.toLowerCase()} weather in ${user.city} (${weather.temperature_c}°C, ${weather.condition}).`;
  }

  const featuredRes = await searchRestaurants(user, {
    city: user.city,
    open_only: true,
    cuisine: suggestedCuisines[0],
    max_price: user.default_budget,
    sort_by: "rating",
    limit: 3,
  });

  const featuredDishes = featuredRes.restaurants
    .flatMap((r) =>
      r.matching_dishes.slice(0, 1).map((d) => ({
        dish_id: d.id,
        dish_name: d.name,
        restaurant_id: r.id,
        restaurant_name: r.name,
        price: d.price,
        eta_minutes: d.eta_minutes,
        spice_level: d.spice_level,
      }))
    )
    .slice(0, 3);

  const usualPrompt =
    usuals.usuals.length > 0 && usuals.usuals[0].is_open && usuals.usuals[0].safe_for_user
      ? [
          {
            label: `Your usual: ${usuals.usuals[0].dish_name}`,
            prompt: `Order my usual ${usuals.usuals[0].dish_name} from ${usuals.usuals[0].restaurant_name}`,
          },
        ]
      : [];

  const quickPrompts: ContextualSuggestionBundle["quick_prompts"] = [
    ...usualPrompt,
    {
      label: `Spicy under ₹${Math.min(300, user.default_budget)}`,
      prompt: `Find something spicy under ₹${Math.min(300, user.default_budget)} that arrives in 35 minutes`,
    },
    {
      label: "Hinglish: Kuch tasty dikhao",
      prompt: `Kuch tasty ${user.diet === "jain" ? "jain" : user.diet === "veg" ? "veg" : ""} ${mealSlot.toLowerCase()} dikhao under ₹${user.default_budget}`,
      hinglish: true,
    },
    {
      label: `Quick ${suggestedCuisines[0]}`,
      prompt: `Show top-rated ${suggestedCuisines[0]} open right now near me`,
    },
    {
      label: "Sweet treat under ₹150",
      prompt: "Suggest a dessert under ₹150 that fits my diet and allergies",
    },
  ];

  const firstName = user.name.split(" ")[0] || "there";
  const greeting =
    mealSlot === "Breakfast"
      ? `Good morning, ${firstName}!`
      : mealSlot === "Lunch"
      ? `Happy lunch, ${firstName}!`
      : mealSlot === "Evening Snacks"
      ? `Chai time, ${firstName}!`
      : mealSlot === "Dinner"
      ? `Good evening, ${firstName}!`
      : `Still hungry, ${firstName}?`;

  return {
    meal_slot: mealSlot,
    ist_hour: hour,
    greeting,
    weather,
    mood_hint: moodHint,
    suggested_cuisines: suggestedCuisines,
    quick_prompts: quickPrompts,
    usuals,
    featured_dishes: featuredDishes,
  };
}
