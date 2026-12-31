import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import {
  createUpgradeOrder,
  verifyUpgrade,
} from "../../../services/apiPayment";
import { pollSubscriptionUpdate } from "../utils/pollSubscription";
import toast from "react-hot-toast";

/**
 * Hook for handling plan upgrade checkout with Razorpay (webhook-only confirmation — F-32)
 * @returns {Object} { initiateUpgrade, loading }
 */
export function useUpgradeCheckout() {
  const { user, subscription, refreshQuota } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadRazorpaySDK = () => {
    return new Promise((resolve, reject) => {
      if (window.Razorpay) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
      document.body.appendChild(script);
    });
  };

  const initiateUpgrade = async (newPlanId) => {
    if (!user) {
      toast.error("Please login to upgrade your plan");
      return;
    }

    setLoading(true);
    let paymentHandled = false;

    const prevSnapshot = {
      id: subscription?.id || null,
      plan_id: subscription?.plan_id || null,
      tier_level: subscription?.tier_level ?? 0,
      current_end: subscription?.current_end || null,
    };

    try {
      // Step 1: Create upgrade order
      const order = await createUpgradeOrder(newPlanId);

      // Step 2: Load Razorpay SDK
      await loadRazorpaySDK();

      // Step 3: Configure Razorpay options
      const options = {
        key: order.razorpay_key_id, // Use key from API response instead of env variable
        amount: Math.round(Number(order.amount) * 100), // Convert rupees to paise
        currency: order.currency,
        name: "QnA Hub",
        description: "Plan Upgrade",
        order_id: order.razorpay_order_id,
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
          contact: user?.phone_number || "",
        },
        theme: {
          color: "#3b82f6",
        },
        notes: {
          order_type: "upgrade",
        },
        handler: async (response) => {
          paymentHandled = true;
          const confirmToastId = toast.loading("Confirming payment...");

          try {
            // Step 4: Verify signature (read-only on backend)
            const verificationResult = await verifyUpgrade({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            let isConfirmed = verificationResult.status === "confirmed";

            // Step 5: Poll subscription endpoint until webhook applies upgrade
            if (!isConfirmed) {
              const pollResult = await pollSubscriptionUpdate({
                isConfirmed: (sub) => {
                  if (!sub) return false;
                  const planChanged =
                    sub.plan_id === newPlanId &&
                    sub.plan_id !== prevSnapshot.plan_id;
                  const tierIncreased = sub.tier_level > prevSnapshot.tier_level;
                  const expiryUpdated =
                    Boolean(prevSnapshot.current_end) &&
                    sub.current_end !== prevSnapshot.current_end;
                  const subReplaced =
                    Boolean(prevSnapshot.id) &&
                    sub.id !== prevSnapshot.id &&
                    sub.tier_level > 0;
                  return planChanged || tierIncreased || expiryUpdated || subReplaced;
                },
                intervalMs: 2000,
                maxAttempts: 15,
                shouldStop: () => !isMountedRef.current,
              });
              isConfirmed = pollResult.confirmed;
            }

            toast.dismiss(confirmToastId);

            // Step 6: Refresh user quota & subscription state
            await refreshQuota();

            if (!isMountedRef.current) return;

            if (isConfirmed) {
              toast.success("Plan upgraded successfully!");
            } else {
              toast(
                "Payment received! Upgrade confirmation is taking longer than expected. Please check your dashboard shortly.",
                { duration: 6000 }
              );
            }

            // Step 7: Redirect to dashboard
            if (user.role === "admin") {
              navigate("/dashboard-admin");
            } else {
              navigate("/dashboard");
            }
          } catch (error) {
            toast.dismiss(confirmToastId);
            console.error("Payment verification failed:", error);
            toast.error(error.message || "Payment verification failed");
          } finally {
            if (isMountedRef.current) {
              setLoading(false);
            }
          }
        },
        modal: {
          ondismiss: () => {
            if (!paymentHandled) {
              toast("Payment cancelled");
              if (isMountedRef.current) {
                setLoading(false);
              }
            }
          },
        },
      };

      // Step 8: Open Razorpay modal
      const razorpay = new window.Razorpay(options);

      // Keep button locked on payment.failed until modal actually closes (F-32)
      razorpay.on("payment.failed", function (response) {
        toast.error(
          "Payment failed: " +
            (response.error?.description || "Please retry or close the window.")
        );
        console.error("Payment failed:", response.error);
      });

      razorpay.open();
    } catch (error) {
      console.error("Upgrade checkout failed:", error);
      toast.error(error.message || "Failed to initiate upgrade");
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return {
    initiateUpgrade,
    loading,
  };
}
