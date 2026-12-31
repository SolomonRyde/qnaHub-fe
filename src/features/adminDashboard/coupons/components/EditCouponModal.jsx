import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import toast from "react-hot-toast";

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function EditCouponModal({ coupon, isOpen, onClose, onSave }) {
  const [formData, setFormData] = useState({
    description: "",
    discount_value: "",
    max_discount_amount: "",
    usage_limit_total: "",
    valid_from: "",
    valid_until: "",
    is_active: true,
  });

  useEffect(() => {
    if (coupon) {
      setFormData({
        description: coupon.description || "",
        discount_value: coupon.discount_value || "",
        max_discount_amount: coupon.max_discount_amount || "",
        usage_limit_total: coupon.usage_limit_total || "",
        valid_from: toDateTimeLocal(coupon.valid_from),
        valid_until: toDateTimeLocal(coupon.valid_until),
        is_active: coupon.is_active === 1,
      });
    }
  }, [coupon]);

  // const handleSubmit = (e) => {
  //   e.preventDefault();
  //   onSave(coupon.id, formData);
  // };

  const handleSubmit = (e) => {
    e.preventDefault();

    const toNum = (v) => (v === "" || v === null ? null : Number(v));

    // Validate before merging (F-41)
    const updatedValue = Number(formData.discount_value);
    if (!Number.isFinite(updatedValue) || updatedValue <= 0) {
      toast.error("Discount value must be greater than 0");
      return;
    }

    // Percent must be < 100
    if (coupon.discount_type === "percent" && updatedValue >= 100) {
      toast.error("Percent discount must be less than 100%");
      return;
    }

    const totalLimit = toNum(formData.usage_limit_total);
    if (totalLimit !== null && (!Number.isInteger(totalLimit) || totalLimit <= 0)) {
      toast.error("Total usage limit must be a positive whole number");
      return;
    }

    // Date range validation
    if (formData.valid_from && formData.valid_until) {
      const from = new Date(formData.valid_from);
      const until = new Date(formData.valid_until);
      if (until <= from) {
        toast.error("End date must be after start date");
        return;
      }
    }

    const payload = {
      description: formData.description || null,
      discount_value: updatedValue,
      usage_limit_total: totalLimit,
      valid_from: formData.valid_from
        ? new Date(formData.valid_from).toISOString()
        : undefined,
      valid_until: formData.valid_until
        ? new Date(formData.valid_until).toISOString()
        : null,
      is_active: formData.is_active,
    };

    // only percent coupons have a cap
    if (coupon.discount_type === "percent") {
      payload.max_discount_amount = toNum(formData.max_discount_amount);
    }

    onSave(coupon.id, payload);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Edit Coupon</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Code:{" "}
              <span className="font-mono font-semibold">{coupon?.code}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={2}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Optional description"
            />
          </div>

          {/* Discount Value */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Discount Value{" "}
              <span className="text-muted-foreground">
                ({coupon?.discount_type === "flat" ? "₹" : "%"})
              </span>
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.discount_value}
              onChange={(e) =>
                setFormData({ ...formData, discount_value: e.target.value })
              }
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          {/* Max Discount (only for percentage) */}
          {coupon?.discount_type === "percent" && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Max Discount Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.max_discount_amount}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    max_discount_amount: e.target.value,
                  })
                }
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Optional cap"
              />
            </div>
          )}

          {/* Usage Limit (per-user limit is fixed to 1 via DB UNIQUE constraint — F-41) */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Total Usage Limit
            </label>
            <input
              type="number"
              min="1"
              value={formData.usage_limit_total}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  usage_limit_total: e.target.value,
                })
              }
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Unlimited"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Leave blank for unlimited total uses (1 use per user enforced)
            </p>
          </div>

          {/* Validity Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Valid From
              </label>
              <input
                type="datetime-local"
                value={formData.valid_from}
                onChange={(e) =>
                  setFormData({ ...formData, valid_from: e.target.value })
                }
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Valid Until
              </label>
              <input
                type="datetime-local"
                value={formData.valid_until}
                onChange={(e) =>
                  setFormData({ ...formData, valid_until: e.target.value })
                }
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {/* Active Status */}
          <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) =>
                setFormData({ ...formData, is_active: e.target.checked })
              }
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
            />
            <label
              htmlFor="is_active"
              className="text-sm font-medium text-foreground cursor-pointer"
            >
              Coupon is active
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
