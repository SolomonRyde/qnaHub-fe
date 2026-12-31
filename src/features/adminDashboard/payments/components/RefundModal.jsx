import React, { useState } from "react";
import { X, AlertTriangle, DollarSign } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Input";
import { Label } from "../../../../components/ui/Label";
import { cn } from "../../../../lib/utils";
import { toast } from "react-hot-toast";

export function RefundModal({ payment, onClose, onSuccess }) {
  const paymentAmount = Number(payment?.amount) || 0;
  const totalRefunded = Number(payment?.total_refunded) || 0;
  const maxRefundable = Math.max(
    0,
    Math.round((paymentAmount - totalRefunded) * 100) / 100,
  );
  const displayPaymentId = payment?.razorpay_payment_id || payment?.id || "N/A";

  const [amount, setAmount] = useState(
    payment ? maxRefundable.toFixed(2) : "",
  );
  const [reason, setReason] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errors, setErrors] = useState({});

  const validateAmount = (value) => {
    const numValue = parseFloat(value);
    if (maxRefundable <= 0) {
      return "No refundable balance remaining";
    }
    if (isNaN(numValue) || numValue <= 0) {
      return "Amount must be greater than 0";
    }
    if (numValue > maxRefundable) {
      return `Amount cannot exceed ₹${maxRefundable.toFixed(2)}`;
    }
    return null;
  };

  const handleAmountChange = (e) => {
    const value = e.target.value;
    setAmount(value);
    if (errors.amount) {
      const error = validateAmount(value);
      setErrors((prev) => ({ ...prev, amount: error }));
    }
  };

  const handleReasonChange = (e) => {
    setReason(e.target.value);
    if (errors.reason) {
      setErrors((prev) => ({ ...prev, reason: null }));
    }
  };

  const handleInitiateRefund = () => {
    const amountError = validateAmount(amount);
    const reasonError = !reason.trim() ? "Reason is required" : null;

    if (amountError || reasonError) {
      setErrors({
        amount: amountError,
        reason: reasonError,
      });
      return;
    }

    setShowConfirmation(true);
  };

  const handleConfirmRefund = async () => {
    setIsProcessing(true);
    setErrors({});

    try {
      // Dynamic import to handle missing apiRefund service
      const { createRefund } =
        await import("../../../../services/apiRefund.js");

      await createRefund({
        payment_id: payment.razorpay_payment_id,
        amount: parseFloat(amount),
        reason: reason.trim(),
      });

      toast.success("Refund initiated — awaiting Razorpay confirmation");
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Refund error:", error);
      toast.error(error.message || "Failed to process refund");
      setShowConfirmation(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelConfirmation = () => {
    setShowConfirmation(false);
  };

  if (!payment) return null;

  // Confirmation Dialog
  if (showConfirmation) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-md rounded-2xl bg-background shadow-2xl animate-in fade-in zoom-in duration-200">
          {/* Header */}
          <div className="flex items-start justify-between border-b border-border p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full p-2 bg-orange-100 text-orange-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Confirm Refund</h3>
              </div>
            </div>
            <button
              onClick={handleCancelConfirmation}
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              disabled={isProcessing}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-5 space-y-4">
            <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
                    This action cannot be undone
                  </p>
                  <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                    The refund will be processed immediately and cannot be
                    reversed.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment ID:</span>
                <span className="font-mono font-medium">
                  {displayPaymentId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Refund Amount:</span>
                <span className="font-bold text-orange-600">
                  ₹{parseFloat(amount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">User Email:</span>
                <span className="font-medium">{payment.user_email}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-border p-5">
            <Button
              variant="outline"
              onClick={handleCancelConfirmation}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmRefund}
              disabled={isProcessing}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isProcessing ? (
                <>
                  <DollarSign className="mr-2 h-4 w-4 animate-pulse" />
                  Processing...
                </>
              ) : (
                <>
                  <DollarSign className="mr-2 h-4 w-4" />
                  Confirm Refund
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Main Refund Form
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-background shadow-2xl animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-full p-2 bg-blue-100 text-blue-600">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Process Refund</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Issue a refund for this payment
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            disabled={isProcessing}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5">
          {/* Warning Message */}
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                  Warning: Irreversible Action
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  Refunds cannot be cancelled once processed. Please verify all
                  details carefully.
                </p>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
            <h4 className="font-semibold text-foreground mb-3">
              Payment Details
            </h4>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment ID:</span>
              <span className="font-mono font-medium">{displayPaymentId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">User Email:</span>
              <span className="font-medium">{payment.user_email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Original Amount:</span>
              <span className="font-bold text-green-600">
                ₹{paymentAmount.toFixed(2)}
              </span>
            </div>
            {totalRefunded > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Already Refunded:</span>
                <span className="font-medium text-orange-600">
                  ₹{totalRefunded.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status:</span>
              <span className="font-medium capitalize">{payment.status}</span>
            </div>
          </div>

          {/* Refund Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="refund-amount">
              Refund Amount <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                ₹
              </span>
              <Input
                id="refund-amount"
                type="number"
                step="0.01"
                min="0"
                max={maxRefundable}
                value={amount}
                onChange={handleAmountChange}
                disabled={isProcessing || maxRefundable <= 0}
                className={cn(
                  "pl-7",
                  errors.amount && "border-red-500 focus-visible:ring-red-500",
                )}
                placeholder="Enter refund amount"
              />
            </div>
            {errors.amount && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {errors.amount}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Maximum refundable: ₹{maxRefundable.toFixed(2)}
            </p>
          </div>

          {/* Reason Textarea */}
          <div className="space-y-2">
            <Label htmlFor="refund-reason">
              Refund Reason <span className="text-red-500">*</span>
            </Label>
            <textarea
              id="refund-reason"
              value={reason}
              onChange={handleReasonChange}
              disabled={isProcessing}
              rows={4}
              className={cn(
                "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none",
                errors.reason && "border-red-500 focus-visible:ring-red-500",
              )}
              placeholder="Provide a detailed reason for this refund..."
            />
            {errors.reason && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {errors.reason}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-border p-5">
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            Cancel
          </Button>
          <Button
            onClick={handleInitiateRefund}
            disabled={isProcessing || maxRefundable <= 0}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            <DollarSign className="mr-2 h-4 w-4" />
            Process Refund
          </Button>
        </div>
      </div>
    </div>
  );
}
