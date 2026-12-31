import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPlans } from "../../../../services/apiPayment";
import { createCoupon } from "../../../../services/apiCoupons";
import { Loader2, Plus, X, Tag, Percent, IndianRupee } from "lucide-react";
import { toast } from "react-hot-toast";

const toLocalDateTimeInput = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const FieldLabel = ({ htmlFor, required, children }) => (
  <label
    htmlFor={htmlFor}
    className="mb-1.5 flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300"
  >
    {children}
    {required && <span className="text-green-500">*</span>}
  </label>
);

const HelperText = ({ children }) =>
  children ? (
    <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
      {children}
    </p>
  ) : null;

const baseInputClasses =
  "w-full px-4 py-2.5 rounded-lg border bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed transition-colors";

const ErrorMessage = ({ message }) => {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
      <svg
        className="w-3 h-3 flex-shrink-0"
        fill="currentColor"
        viewBox="0 0 20 20"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      {message}
    </p>
  );
};

const CreateCouponForm = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discount_type: "flat",
    discount_value: "",
    max_discount_amount: "",
    applicable_plan_ids: [],
    usage_limit_total: "",
    valid_from: toLocalDateTimeInput(new Date()), // Valid datetime-local default in local TZ (F-41)
    valid_until: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch plans for multi-select
  const { data: plans = [], isLoading: isLoadingPlans } = useQuery({
    queryKey: ["plans"],
    queryFn: getPlans,
  });

  const paidPlans = plans.filter((plan) => Number(plan.tier_level) > 0);

  const handleChange = (e) => {
    const { name, value, type } = e.target;

    // Convert uppercase for code field
    const processedValue = name === "code" ? value.toUpperCase() : value;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "number"
          ? value === ""
            ? ""
            : parseFloat(value)
          : processedValue,
      // Clear percent cap when switching to flat discount (F-35)
      ...(name === "discount_type" && processedValue === "flat"
        ? { max_discount_amount: "" }
        : {}),
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handlePlanToggle = (planId) => {
    setFormData((prev) => {
      const isSelected = prev.applicable_plan_ids.includes(planId);
      return {
        ...prev,
        applicable_plan_ids: isSelected
          ? prev.applicable_plan_ids.filter((id) => id !== planId)
          : [...prev.applicable_plan_ids, planId],
      };
    });

    if (errors.applicable_plan_ids) {
      setErrors((prev) => ({ ...prev, applicable_plan_ids: null }));
    }
  };

  const validateForm = async () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Coupon code is required";
    } else if (formData.code.length < 3) {
      newErrors.code = "Code must be at least 3 characters";
    }

    if (!formData.discount_type) {
      newErrors.discount_type = "Discount type is required";
    }

    if (!formData.discount_value || formData.discount_value <= 0) {
      newErrors.discount_value = "Discount value must be greater than 0";
    }

    // Validate percent < 100
    if (formData.discount_type === "percent" && formData.discount_value >= 100) {
      newErrors.discount_value = "Percent discount must be less than 100%";
    }

    // Validate flat leaves at least ₹1.00 on the lowest paid plan (F-35)
    if (formData.discount_type === "flat" && paidPlans.length > 0) {
      const minPrice = Math.min(...paidPlans.map((p) => parseFloat(p.price)));
      if (!Number.isFinite(minPrice) || minPrice <= 1) {
        newErrors.discount_value = "No active paid plans priced above ₹1.00";
      } else if (minPrice - formData.discount_value < 1) {
        newErrors.discount_value = `Flat discount must leave at least ₹1.00 (max ₹${(minPrice - 1).toFixed(2)})`;
      }
    }

    if (!formData.valid_from) {
      newErrors.valid_from = "Start date is required";
    }

    if (formData.valid_from && formData.valid_until) {
      const from = new Date(formData.valid_from);
      const until = new Date(formData.valid_until);
      if (until <= from) {
        newErrors.valid_until = "End date must be after start date";
      }
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = await validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare payload - only send non-empty optional fields
      const payload = {
        code: formData.code.trim(),
        description: formData.description.trim() || null,
        discount_type: formData.discount_type,
        discount_value: formData.discount_value,
        applicable_plan_ids: formData.applicable_plan_ids.length > 0 ? formData.applicable_plan_ids : null,
        valid_from: new Date(formData.valid_from).toISOString(),
      };

      if (
        formData.discount_type === "percent" &&
        formData.max_discount_amount
      ) {
        payload.max_discount_amount = formData.max_discount_amount;
      }

      if (formData.usage_limit_total) {
        payload.usage_limit_total = formData.usage_limit_total;
      }

      if (formData.valid_until) {
        payload.valid_until = new Date(formData.valid_until).toISOString();
      }

      await createCoupon(payload);

      toast.success("Coupon created successfully");
      onSuccess?.();
      onClose?.();
    } catch (error) {
      toast.error(error.message || "Failed to create coupon");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInputClasses = (fieldName) => {
    const hasError = !!errors[fieldName];
    return `${baseInputClasses} ${
      hasError
        ? "border-red-500 dark:border-red-500 focus:ring-red-500"
        : "border-gray-300 dark:border-gray-600 focus:ring-green-500"
    }`;
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 max-h-[80vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between sticky top-0 bg-white dark:bg-gray-800 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-green-600 dark:text-green-400" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Create New Coupon
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Coupon Code */}
      <div>
        <FieldLabel htmlFor="code" required>
          Coupon Code
        </FieldLabel>
        <input
          type="text"
          id="code"
          name="code"
          value={formData.code}
          onChange={handleChange}
          disabled={isSubmitting}
          placeholder="SUMMER2024"
          className={getInputClasses("code")}
        />
        <ErrorMessage message={errors.code} />
        <HelperText>Code will be converted to uppercase</HelperText>
      </div>

      {/* Description */}
      <div>
        <FieldLabel htmlFor="description">Description</FieldLabel>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          disabled={isSubmitting}
          rows="3"
          placeholder="Optional description for internal reference"
          className={`${getInputClasses("description")} resize-y`}
        />
        <ErrorMessage message={errors.description} />
      </div>

      {/* Discount Type & Value */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="discount_type" required>
            Discount Type
          </FieldLabel>
          <select
            id="discount_type"
            name="discount_type"
            value={formData.discount_type}
            onChange={handleChange}
            disabled={isSubmitting}
            className={getInputClasses("discount_type")}
          >
            <option value="flat">Flat Amount</option>
            <option value="percent">Percentage</option>
          </select>
          <ErrorMessage message={errors.discount_type} />
        </div>

        <div>
          <FieldLabel htmlFor="discount_value" required>
            Discount Value
          </FieldLabel>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              {formData.discount_type === "flat" ? (
                <IndianRupee className="h-4 w-4 text-gray-400" />
              ) : (
                <Percent className="h-4 w-4 text-gray-400" />
              )}
            </div>
            <input
              type="number"
              id="discount_value"
              name="discount_value"
              value={formData.discount_value}
              onChange={handleChange}
              disabled={isSubmitting}
              min="0"
              step={formData.discount_type === "flat" ? "0.01" : "1"}
              placeholder={formData.discount_type === "flat" ? "50.00" : "25"}
              className={`${getInputClasses("discount_value")} pl-10`}
            />
          </div>
          <ErrorMessage message={errors.discount_value} />
        </div>
      </div>

      {/* Max Discount Amount - Show only for percentage */}
      {formData.discount_type === "percent" && (
        <div>
          <FieldLabel htmlFor="max_discount_amount">
            Max Discount Amount (Cap)
          </FieldLabel>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <IndianRupee className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="number"
              id="max_discount_amount"
              name="max_discount_amount"
              value={formData.max_discount_amount}
              onChange={handleChange}
              disabled={isSubmitting}
              min="0"
              step="0.01"
              placeholder="100.00"
              className={`${getInputClasses("max_discount_amount")} pl-10`}
            />
          </div>
          <ErrorMessage message={errors.max_discount_amount} />
          <HelperText>
            Optional maximum discount amount for percentage-based coupons
          </HelperText>
        </div>
      )}

      {/* Applicable Plans */}
      <div>
        <FieldLabel>Applicable Plans</FieldLabel>
        {isLoadingPlans ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading plans...
          </div>
        ) : (
          <div className="space-y-2 border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-40 overflow-y-auto">
            {paidPlans.length === 0 ? (
              <p className="text-sm text-gray-500">No paid plans available</p>
            ) : (
              paidPlans.map((plan) => (
                <label
                  key={plan.id}
                  className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 rounded"
                >
                  <input
                    type="checkbox"
                    checked={formData.applicable_plan_ids.includes(plan.id)}
                    onChange={() => handlePlanToggle(plan.id)}
                    disabled={isSubmitting}
                    className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500 dark:border-gray-600 dark:bg-gray-700"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {plan.name} - ₹{plan.price}
                  </span>
                </label>
              ))
            )}
          </div>
        )}
        <ErrorMessage message={errors.applicable_plan_ids} />
        <HelperText>Leave empty to apply to all paid plans</HelperText>
      </div>

      {/* Usage Limits (per-user limit is fixed to 1 via DB UNIQUE constraint — F-41) */}
      <div>
        <FieldLabel htmlFor="usage_limit_total">Total Usage Limit</FieldLabel>
        <input
          type="number"
          id="usage_limit_total"
          name="usage_limit_total"
          value={formData.usage_limit_total}
          onChange={handleChange}
          disabled={isSubmitting}
          min="1"
          placeholder="Unlimited"
          className={getInputClasses("usage_limit_total")}
        />
        <ErrorMessage message={errors.usage_limit_total} />
        <HelperText>Leave blank for unlimited total uses (1 use per user enforced)</HelperText>
      </div>

      {/* Validity Period */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel htmlFor="valid_from">Valid From</FieldLabel>
          <input
            type="datetime-local"
            id="valid_from"
            name="valid_from"
            value={formData.valid_from}
            onChange={handleChange}
            disabled={isSubmitting}
            className={getInputClasses("valid_from")}
          />
          <ErrorMessage message={errors.valid_from} />
        </div>

        <div>
          <FieldLabel htmlFor="valid_until">Valid Until</FieldLabel>
          <input
            type="datetime-local"
            id="valid_until"
            name="valid_until"
            value={formData.valid_until}
            onChange={handleChange}
            disabled={isSubmitting}
            className={getInputClasses("valid_until")}
          />
          <ErrorMessage message={errors.valid_until} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || isLoadingPlans}
          className="inline-flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Create Coupon
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default CreateCouponForm;
