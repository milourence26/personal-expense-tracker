const KEYWORD_RULES = {
  expense: [
    { categoryId: "food", keywords: ["grocery", "groceries", "coffee", "starbucks", "lunch", "dinner", "breakfast", "restaurant", "cafe", "café", "food", "snack", "pizza", "burger", "supermarket", "bakery", "jollibee", "mcdo"] },
    { categoryId: "housing", keywords: ["rent", "lease", "mortgage", "condo", "apartment", "dorm", "hoa", "furniture", "desk"] },
    { categoryId: "transport", keywords: ["grab", "uber", "taxi", "jeep", "bus", "train", "mrt", "lrt", "commute", "fuel", "gas", "petrol", "parking", "toll", "fare", "flight", "angkas", "joyride"] },
    { categoryId: "utilities", keywords: ["meralco", "electric", "electricity", "water", "maynilad", "internet", "fiber", "wifi", "pldt", "globe", "smart", "converge", "phone bill", "mobile load", "utility", "utilities"] },
    { categoryId: "healthcare", keywords: ["doctor", "clinic", "hospital", "dental", "dentist", "pharmacy", "medicine", "drugstore", "mercury", "watsons", "checkup", "vitamin", "gym", "health"] },
    { categoryId: "shopping", keywords: ["shopee", "lazada", "amazon", "mall", "clothes", "shoes", "shirt", "jacket", "electronics", "gadget", "shopping", "uniqlo"] },
    { categoryId: "entertainment", keywords: ["netflix", "spotify", "movie", "cinema", "game", "steam", "concert", "youtube", "disney", "hbo", "bar", "karaoke"] },
    { categoryId: "education", keywords: ["tuition", "course", "udemy", "coursera", "book", "books", "school", "seminar", "workshop", "certification", "exam"] },
  ],
  income: [
    { categoryId: "salary", keywords: ["salary", "payroll", "paycheck", "wage", "payday", "bonus", "13th month"] },
    { categoryId: "freelance", keywords: ["freelance", "client", "invoice", "contract", "commission", "gig", "milestone", "consulting"] },
    { categoryId: "investments", keywords: ["dividend", "interest", "stock", "crypto", "etf", "fund", "yield", "mp2", "bond"] },
    { categoryId: "gifts", keywords: ["gift", "birthday", "allowance", "cashback", "rebate", "refund", "prize"] },
  ],
};

export function suggestCategory(description, type = "expense") {
  if (typeof description !== "string") return null;
  const text = description.trim().toLowerCase();
  if (text.length < 2) return null;

  const rules = KEYWORD_RULES[type] ?? [];
  for (const rule of rules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return rule.categoryId;
    }
  }
  return null;
}
