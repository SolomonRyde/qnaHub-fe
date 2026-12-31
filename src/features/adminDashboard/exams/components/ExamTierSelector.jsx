import { Label } from "../../../../components/ui/Label";

/**
 * ExamTierSelector Component
 * Admin component for selecting minimum tier level required for an exam
 *
 * @param {Object} props
 * @param {number} props.value - Current tier level (0, 1, or 2)
 * @param {Function} props.onChange - Callback when tier changes
 * @param {string} props.label - Optional label text
 */
export default function ExamTierSelector({ value = 0, onChange, label = "Minimum Tier Required" }) {
  const tiers = [
    { value: 0, name: "Free", description: "Available to all users" },
    { value: 1, name: "Smart Prep", description: "Requires Smart Prep subscription" },
    { value: 2, name: "Ultimate Success", description: "Requires Ultimate Success subscription" }
  ];

  return (
    <div className="space-y-2">
      <Label htmlFor="tier-selector">{label}</Label>
      <select
        id="tier-selector"
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
      >
        {tiers.map((tier) => (
          <option key={tier.value} value={tier.value}>
            {tier.name} - {tier.description}
          </option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">
        Users with lower tier subscriptions will not be able to start this exam.
      </p>
    </div>
  );
}
