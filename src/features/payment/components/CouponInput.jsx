import { useState } from "react";
import { Tag, X, Check } from "lucide-react";
import toast from "react-hot-toast";
import { validateCoupon } from "../../../services/apiCoupons";

export function CouponInput({ planId, onApplySuccess }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [applied, setApplied] = useState(false);
  const [discount, setDiscount] = useState(null);

  const handleApply = async () => {
    const trimmedCode = code.trim().toUpperCase();

    if (!trimmedCode) {
      toast.error("Please enter a coupon code");
      return;
    }

    if (!planId) {
      toast.error("Please select a plan first");
      return;
    }

    setLoading(true);

    try {
      const couponData = await validateCoupon(trimmedCode, planId);

      setApplied(true);
      setDiscount(couponData);
      setCode(trimmedCode);

      toast.success(`Coupon "${trimmedCode}" applied successfully!`);

      // Call parent callback with pricing details
      if (onApplySuccess) {
        onApplySuccess(couponData);
      }
    } catch (error) {
      toast.error(error.message || "Invalid or expired coupon code");
      setApplied(false);
      setDiscount(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    setCode("");
    setApplied(false);
    setDiscount(null);

    // Notify parent to remove discount
    if (onApplySuccess) {
      onApplySuccess(null);
    }

    toast.success("Coupon removed");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !loading && !applied) {
      handleApply();
    }
  };

  return (
    <div className="space-y-3">
      {/* Input Section */}
      {!applied && (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyPress={handleKeyPress}
              placeholder="Enter coupon code"
              disabled={loading}
              className="w-full pl-10 pr-3.5 py-2.5 bg-background border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-60 disabled:cursor-not-allowed transition-shadow uppercase"
            />
          </div>
          <button
            type="button"
            onClick={handleApply}
            disabled={loading || !code.trim()}
            className="px-4 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Applying..." : "Apply"}
          </button>
        </div>
      )}

      {/* Success State */}
      {applied && discount && (
        <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex-shrink-0 w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
            <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-sm font-semibold text-green-900 dark:text-green-100">
                Coupon Applied: {code}
              </p>
            </div>
            <p className="text-sm text-green-700 dark:text-green-300">
              {discount.coupon?.discount_type === "percent"
                ? `${discount.coupon.discount_value}% discount`
                : `₹${discount.coupon?.discount_value} discount`}
              {discount.pricing && ` - You save ₹${Number(discount.pricing.discount).toFixed(2)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="flex-shrink-0 p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40 rounded-md transition-colors"
            aria-label="Remove coupon"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
