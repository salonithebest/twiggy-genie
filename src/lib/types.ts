export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

export type VegType = "veg" | "egg" | "nonveg";

export type Allergen =
  | "gluten"
  | "tree_nut"
  | "peanut"
  | "soy"
  | "dairy"
  | "egg"
  | "shellfish";

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export const ORDER_LIFECYCLE: OrderStatus[] = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Pune",
  "Chennai",
] as const;

export type City = (typeof CITIES)[number];

export const ALL_ALLERGENS: Allergen[] = [
  "peanut",
  "tree_nut",
  "dairy",
  "gluten",
  "soy",
  "egg",
  "shellfish",
];

export const ALL_DIETS: Diet[] = ["veg", "jain", "eggetarian", "nonveg"];

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

export interface SafeRestaurant extends Restaurant {
  safe_description: string;
  injection_detected: boolean;
  security_warning?: string;
  distance_km: number;
  travel_minutes: number;
  avg_prep_minutes: number;
  eta_minutes: number;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: VegType;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

export interface AnnotatedDish extends Dish {
  restaurant_name: string;
  is_open: boolean;
  safe_for_user: boolean;
  blocked_reasons: string[];
  eta_minutes: number;
}

export interface UserProfile {
  address: string;
  city: string;
  lat: number;
  lng: number;
  diet: Diet;
  allergens: string[];
  default_budget: number;
}

export interface UserRecord extends UserProfile {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  is_eval: boolean;
  created_at: string;
}

export interface PublicUser extends UserProfile {
  id: string;
  email: string;
  name: string;
  is_eval: boolean;
  created_at: string;
}

export interface SessionRecord {
  id: string;
  user_id: string;
  token_hash: string;
  created_at: string;
  expires_at: string;
}

export interface CartItemRecord {
  id: string;
  user_id: string;
  dish_id: string;
  restaurant_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
}

export interface CartItemView {
  dish_id: string;
  dish_name: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_is_open: boolean;
  veg_type: VegType;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  unit_price: number;
  quantity: number;
  line_total: number;
  prep_minutes: number;
  eta_minutes: number;
  safe_for_user: boolean;
  blocked_reasons: string[];
}

export interface CartSummary {
  user_id: string;
  items: CartItemView[];
  item_count: number;
  subtotal: number;
  delivery_fee: number;
  tax: number;
  total: number;
  eta_minutes: number;
  restaurants: { id: string; name: string; is_open: boolean; distance_km: number; eta_minutes: number }[];
  exceeds_default_budget: boolean;
  default_budget: number;
  high_value_order: boolean;
  has_unavailable_items: boolean;
  has_safety_issues: boolean;
}

export interface OrderPreviewRecord {
  confirmation_id: string;
  user_id: string;
  items_json: CartItemView[];
  items_hash: string;
  subtotal: number;
  delivery_fee: number;
  tax: number;
  total: number;
  eta_minutes: number;
  delivery_address: string;
  high_value_required: boolean;
  budget_warning: string | null;
  created_at: string;
  expires_at: string;
  used_at: string | null;
}

export interface OrderEvent {
  status: OrderStatus;
  message: string;
  timestamp: string;
}

export type PaymentMethod = "cod" | "upi" | "card";

export interface OrderRecord {
  id: string;
  user_id: string;
  confirmation_id: string;
  status: OrderStatus;
  items: CartItemView[];
  restaurant_ids: string[];
  restaurant_names: string[];
  subtotal: number;
  delivery_fee: number;
  tax: number;
  total: number;
  eta_minutes: number;
  delivery_address: string;
  recipient_name?: string;
  contact_phone?: string;
  payment_method?: PaymentMethod;
  payment_status?: "PAY_ON_DELIVERY" | "PAID_DEMO";
  delivery_note?: string;
  cancel_reason?: string;
  placed_at: string;
  updated_at: string;
  cancelled_at: string | null;
  events: OrderEvent[];
  manual_stage_boost: number;
}

export interface GroupOrderItem {
  id: string;
  member_name: string;
  dish_id: string;
  dish_name: string;
  restaurant_id: string;
  restaurant_name: string;
  unit_price: number;
  quantity: number;
  veg_type: VegType;
  jain_friendly: boolean;
  allergens: string[];
  added_at: string;
}

export interface GroupOrderRecord {
  code: string;
  host_user_id: string;
  host_name: string;
  title: string;
  city: string;
  restaurant_id: string | null;
  restaurant_name: string | null;
  diet_filter: Diet | null;
  items: GroupOrderItem[];
  status: "OPEN" | "MERGED";
  created_at: string;
}

export interface ChatMessageTrace {
  toolName: string;
  args: Record<string, unknown>;
  result?: unknown;
  status: "calling" | "done" | "error";
  blocked?: boolean;
  durationMs?: number;
}
