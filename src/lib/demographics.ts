/**
 * Single source of truth for self-reported member demographic options.
 * Shared across /api/profile validation and the /profile form.
 */
export const DEMOGRAPHIC_OPTIONS: Record<string, string[]> = {
  gender: ["", "Female", "Male", "Non-binary", "Prefer not to say"],
  ageGroup: ["", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"],
  ethnicity: [
    "",
    "White",
    "Black or African American",
    "Hispanic or Latino",
    "Asian",
    "Native American",
    "Middle Eastern",
    "Multiracial",
    "Other",
    "Prefer not to say",
  ],
  education: [
    "",
    "High school or below",
    "Some college",
    "Bachelor's degree",
    "Graduate degree",
    "Prefer not to say",
  ],
  householdIncome: [
    "",
    "Under $25k",
    "$25k-$50k",
    "$50k-$75k",
    "$75k-$100k",
    "$100k-$150k",
    "$150k+",
    "Prefer not to say",
  ],
  employment: [
    "",
    "Employed full-time",
    "Employed part-time",
    "Self-employed",
    "Student",
    "Homemaker",
    "Retired",
    "Unemployed",
  ],
};

export const DEMOGRAPHIC_FIELDS: { key: keyof typeof DEMOGRAPHIC_OPTIONS; label: string; hint: string }[] = [
  { key: "gender", label: "Gender", hint: "Used to match eligible studies" },
  { key: "ageGroup", label: "Age group", hint: "Pick the bracket you belong to" },
  { key: "ethnicity", label: "Ethnicity", hint: "Requested by select demographic panels" },
  { key: "education", label: "Education", hint: "Your highest completed level" },
  { key: "householdIncome", label: "Household income", hint: "Combined annual household range" },
  { key: "employment", label: "Employment status", hint: "Your current primary activity" },
];
