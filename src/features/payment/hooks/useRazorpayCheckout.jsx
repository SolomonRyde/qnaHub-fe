import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { createOrder, verifyPayment } from '../../../services/apiPayment';
import { pollSubscriptionUpdate } from '../utils/pollSubscription';
import toast from 'react-hot-toast';

/**
 * Custom hook for Razorpay checkout integration (webhook-only confirmation — F-32)
 */
export function useRazorpayCheckout() {
  const [loading, setLoading] = useState(false);
  const { user, refreshQuota } = useAuth();
  const navigate = useNavigate();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  /**
   * Load Razorpay SDK script
   */
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      // Check if already loaded
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  /**
   * Initiate checkout for given plan
   * @param {number} planId - Plan ID to purchase
   * @param {string} couponCode - Optional coupon code to apply
   */
  const initiateCheckout = async (planId, couponCode = null) => {
    setLoading(true);
    let orderToastId = null;
    let paymentHandled = false;

    try {
      // Step 1: Create order
      orderToastId = toast.loading('Creating order...');
      const order = await createOrder(planId, couponCode);
      toast.dismiss(orderToastId);
      orderToastId = null;

      // Step 2: Load Razorpay SDK
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error('Failed to load Razorpay SDK');
      }

      // Step 3: Configure Razorpay options
      const options = {
        key: order.razorpay_key_id, // Use key from backend response (more secure)
        amount: Math.round(Number(order.amount) * 100), // Convert to paise safely
        currency: order.currency,
        name: 'QnA Hub',
        description: `${order.plan_name} Subscription`,
        order_id: order.razorpay_order_id,

        // Success handler: verify signature, then wait for verified webhook confirmation
        handler: async function (response) {
          paymentHandled = true;
          const confirmToastId = toast.loading('Confirming payment...');

          try {
            const verificationResult = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            let isConfirmed = verificationResult.status === 'confirmed';

            if (!isConfirmed) {
              const pollResult = await pollSubscriptionUpdate({
                isConfirmed: (sub) =>
                  Boolean(
                    sub &&
                      sub.tier_level > 0 &&
                      ['active', 'pending'].includes(sub.status)
                  ),
                intervalMs: 2000,
                maxAttempts: 15,
                shouldStop: () => !isMountedRef.current,
              });
              isConfirmed = pollResult.confirmed;
            }

            toast.dismiss(confirmToastId);
            await refreshQuota();

            if (!isMountedRef.current) return;

            if (isConfirmed) {
              toast.success('Payment confirmed! Your subscription is now active.');
              setTimeout(() => {
                navigate('/dashboard');
              }, 800);
            } else {
              toast(
                'Payment received! Confirmation is taking longer than expected. Please check your dashboard shortly.',
                { duration: 6000 }
              );
              setTimeout(() => {
                navigate('/dashboard');
              }, 1200);
            }
          } catch (err) {
            toast.dismiss(confirmToastId);
            toast.error(err.message || 'Payment verification failed');
          } finally {
            if (isMountedRef.current) {
              setLoading(false);
            }
          }
        },

        // Pre-fill user details
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone_number || '',
        },

        // Payment method preferences
        config: {
          display: {
            blocks: {
              banks: {
                name: 'All payment methods',
                instruments: [
                  {
                    method: 'card'
                  },
                  {
                    method: 'netbanking'
                  },
                  {
                    method: 'upi'
                  },
                  {
                    method: 'wallet'
                  }
                ]
              }
            },
            sequence: ['block.banks'],
            preferences: {
              show_default_blocks: true
            }
          }
        },

        // Theme customization
        theme: {
          color: '#3B82F6', // Blue-600
        },

        // Modal events: unlock button only when the modal actually closes
        modal: {
          ondismiss: function() {
            if (!paymentHandled) {
              toast('Payment cancelled');
              if (isMountedRef.current) {
                setLoading(false);
              }
            }
          }
        }
      };

      // Step 4: Open Razorpay modal
      const rzp = new window.Razorpay(options);

      // Keep button locked on payment.failed while Razorpay modal stays open (F-32)
      rzp.on('payment.failed', function (response) {
        toast.error(response.error?.description || 'Payment failed. Please retry or close the window.');
      });

      rzp.open();

    } catch (err) {
      if (orderToastId) {
        toast.dismiss(orderToastId);
      }
      toast.error(err.message || 'Failed to initiate checkout');
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return {
    initiateCheckout,
    loading,
  };
}