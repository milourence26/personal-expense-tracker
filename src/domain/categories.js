export const WALLETS = ["Cash", "Bank", "E-Wallet", "Credit Card"];

export const CATEGORIES = [
  // Income categories
  { id: "salary", label: "Salary", type: "income", color: "#059669", icon: "Briefcase" },
  { id: "freelance", label: "Freelance", type: "income", color: "#0EA5E9", icon: "Laptop" },
  { id: "investments", label: "Investments", type: "income", color: "#14B8A6", icon: "TrendingUp" },
  { id: "gifts", label: "Gifts", type: "income", color: "#8B5CF6", icon: "Gift" },
  { id: "other-income", label: "Other Income", type: "income", color: "#64748B", icon: "PlusCircle" },

  // Expense categories
  { id: "food", label: "Food & Dining", type: "expense", color: "#F97316", icon: "Utensils" },
  { id: "housing", label: "Housing & Rent", type: "expense", color: "#3B82F6", icon: "Home" },
  { id: "transport", label: "Transportation", type: "expense", color: "#06B6D4", icon: "Car" },
  { id: "utilities", label: "Utilities", type: "expense", color: "#B45309", icon: "Zap" },
  { id: "healthcare", label: "Healthcare", type: "expense", color: "#EC4899", icon: "HeartPulse" },
  { id: "shopping", label: "Shopping", type: "expense", color: "#A855F7", icon: "ShoppingBag" },
  { id: "entertainment", label: "Entertainment", type: "expense", color: "#F43F5E", icon: "Film" },
  { id: "education", label: "Education", type: "expense", color: "#6366F1", icon: "GraduationCap" },
  { id: "other-expense", label: "Other Expense", type: "expense", color: "#94A3B8", icon: "Tag" },
];

const CATEGORY_MAP = new Map(CATEGORIES.map((category) => [category.id, category]));

export function getCategoriesByType(type) {
  return CATEGORIES.filter((category) => category.type === type);
}

export function getCategoryById(id) {
  return CATEGORY_MAP.get(id);
}

export function getDefaultCategoryId(type) {
  const match = CATEGORIES.find((category) => category.type === type);
  return match ? match.id : "";
}
