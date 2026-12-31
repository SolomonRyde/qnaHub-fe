/**
 * Global pricing plan content used by both the landing page Pricing section
 * and the standalone /pricing page.
 *
 * Keep `id`, `tier_level`, `price`, and `monthly_limit` aligned with the
 * `plans` table in the backend database (checkout/orders validate against DB).
 */
export const PRICING_PLANS = [
  {
    id: 1,
    name: "Practice Lite",
    tier_level: 0,
    price: 0,
    currency: "INR",
    billingPeriod: "forever",
    monthly_limit: 10,
    description: "Free tier with 10 exam attempts per month",
    features: [
      "10 exam attempts included",
      "Access to a curated selection of exams",
      "Core coverage in Aptitude, Reasoning & Verbal Ability",
      "Questions modeled on real exam patterns",
      "500+ questions available per exam",
    ],
    isPopular: false,
    ctaLabel: "Start Free",
  },
  {
    id: 2,
    name: "Smart Prep",
    tier_level: 1,
    price: 199,
    currency: "INR",
    billingPeriod: "per month",
    monthly_limit: 25,
    description: "Most Popular for serious learners",
    features: [
      "Up to 25 exam attempts per month",
      "Full access to all available exams",
      "Detailed, step-by-step answer explanations",
      "Basic to intermediate difficulty questions",
      "900+ questions available per exam",
      "Topic-wise practice sets for focused revision",
      "Ongoing performance tracking and insights",
    ],
    isPopular: true,
    ctaLabel: "Start Cracking Exams",
  },
  {
    id: 3,
    name: "Ultimate Success",
    tier_level: 2,
    price: 499,
    currency: "INR",
    billingPeriod: "per month",
    monthly_limit: 100,
    description: "Complete exam mastery",
    features: [
      "Up to 100 exam attempts per month",
      "Full access to all available exams",
      "Coverage across IT, Government & Core categories",
      "Real exam level difficulty",
      "AI-driven adaptive questioning",
      "Advanced analytics for deeper performance insights",
    ],
    isPopular: false,
    ctaLabel: "Unlock Full Power",
  },
];
