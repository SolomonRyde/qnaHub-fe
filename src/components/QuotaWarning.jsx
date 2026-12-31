import { AlertTriangle, Zap } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * QuotaWarning Component
 * Displays monthly quota usage with warning/critical states
 *
 * @param {Object} props
 * @param {number} props.used - Current attempts used
 * @param {number} props.limit - Monthly attempt limit
 * @param {number} props.percentage - Usage percentage (0-100)
 * @param {string} props.cycleEnd - Cycle end date (ISO string)
 */
export default function QuotaWarning({ used, limit, percentage, cycleEnd }) {
  // Don't show for unlimited users or if no data
  if (!limit || limit === 0) return null;

  const remaining = Math.max(0, limit - used);
  const isWarning = percentage >= 80 && percentage < 100;
  const isCritical = percentage >= 100;

  // Format cycle end date
  const formatDate = (dateStr) => {
    if (!dateStr) return "this month";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "this month";
    }
  };

  // Don't render if under 80% usage
  if (!isWarning && !isCritical) return null;

  return (
    <div
      className={`rounded-lg border p-4 mb-6 ${
        isCritical
          ? "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900"
          : "bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 ${
            isCritical ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>

        <div className="flex-1">
          <h3
            className={`font-semibold text-sm mb-1 ${
              isCritical ? "text-red-900 dark:text-red-100" : "text-amber-900 dark:text-amber-100"
            }`}
          >
            {isCritical ? "Monthly Limit Reached" : "Approaching Monthly Limit"}
          </h3>

          <p
            className={`text-sm mb-2 ${
              isCritical ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"
            }`}
          >
            {isCritical ? (
              <>
                You've used all <strong>{limit} exam attempts</strong> for this month.
              </>
            ) : (
              <>
                You've used <strong>{used} of {limit} exam attempts</strong> ({percentage}%).
                Only <strong>{remaining} attempts</strong> remaining until {formatDate(cycleEnd)}.
              </>
            )}
          </p>

          <Link
            to="/pricing"
            className={`inline-flex items-center gap-2 text-sm font-medium transition-colors ${
              isCritical
                ? "text-red-800 hover:text-red-900 dark:text-red-200 dark:hover:text-red-100"
                : "text-amber-800 hover:text-amber-900 dark:text-amber-200 dark:hover:text-amber-100"
            }`}
          >
            <Zap className="h-4 w-4" />
            Upgrade to get more attempts
          </Link>
        </div>
      </div>
    </div>
  );
}