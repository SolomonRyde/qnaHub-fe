import { useState, useEffect, useRef } from "react";
import { Loader2, ArrowUpCircle, TrendingUp, X } from "lucide-react";
import toast from "react-hot-toast";
import { previewUpgrade } from "../../../services/apiPayment";

const UpgradePreviewModal = ({
  targetPlan,
  onClose,
  onConfirm,
  isProcessing = false,
}) => {
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const isMountedRef = useRef(true);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const loadPreview = async () => {
      try {
        setLoading(true);
        // Extract plan ID from targetPlan object
        const planId = typeof targetPlan === 'object' ? targetPlan.id : targetPlan;
        const data = await previewUpgrade(planId);
        setPreview(data);
      } catch (error) {
        toast.error(error.message || "Failed to load upgrade preview");
        onCloseRef.current();
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [targetPlan]);

  const busy = submitting || isProcessing;

  const handleUpgrade = async () => {
    if (submitLockRef.current || busy) return;
    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await onConfirm(preview);
    } finally {
      if (isMountedRef.current) {
        submitLockRef.current = false;
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <ArrowUpCircle className="w-6 h-6 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">
              Upgrade Preview
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
              <p className="text-gray-600">Loading upgrade details...</p>
            </div>
          ) : preview ? (
            <div className="space-y-6">
              {/* Current vs New Plan */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Current Plan</p>
                  <p className="text-xl font-bold text-gray-900 capitalize">
                    {preview.current_plan}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">New Plan</p>
                  <p className="text-xl font-bold text-blue-600 capitalize">
                    {preview.new_plan}
                  </p>
                </div>
              </div>

              {/* Billing Summary */}
              <div className="bg-gray-50 rounded-lg p-5 space-y-3">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Billing Summary
                </h3>

                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">Bonus grace days</span>
                  <span className="font-medium text-gray-900">
                    {preview.grace_days} days
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">New billing cycle</span>
                  <span className="font-medium text-gray-900">
                    {preview.total_days} days
                  </span>
                </div>

                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">New expiry date</span>
                  <span className="font-medium text-gray-900">
                    {new Date(preview.new_expiry).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div className="flex justify-between items-center py-3 mt-2 bg-white rounded-md px-3">
                  <span className="text-lg font-semibold text-gray-900">
                    Amount Due
                  </span>
                  <span className="text-2xl font-bold text-blue-600">
                    ₹{preview.amount_due}
                  </span>
                </div>
              </div>

              {/* Quota Reset Highlight */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                <TrendingUp className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-900 mb-1">
                    Quota Reset
                  </p>
                  <p className="text-sm text-green-700">
                    You will be charged ₹{preview.amount_due} for the {preview.new_plan} plan.
                    Your subscription will be extended by {preview.total_days} days with full access to new plan benefits.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        {!loading && preview && (
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
            <button
              onClick={onClose}
              disabled={busy}
              className="px-6 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleUpgrade}
              disabled={busy}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <ArrowUpCircle className="w-4 h-4" />
                  Upgrade Now
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpgradePreviewModal;
