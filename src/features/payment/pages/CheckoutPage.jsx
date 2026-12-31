import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Navbar } from '../../landingPage/components/Navbar';
import { Footer } from '../../landingPage/components/Footer';
import { Card, CardContent, CardHeader } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { useAuth } from '../../../context/AuthContext';
import { getPlans } from '../../../services/apiPayment';
import { PRICING_PLANS } from '../../../data/pricingPlans';
import { useRazorpayCheckout } from '../hooks/useRazorpayCheckout';
import { CouponInput } from '../components/CouponInput';
import toast from 'react-hot-toast';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const planId = parseInt(searchParams.get('plan'));
  const navigate = useNavigate();
  const { user, subscription } = useAuth();
  const { initiateCheckout, loading: checkoutLoading } = useRazorpayCheckout();

  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [finalPrice, setFinalPrice] = useState(0);

  useEffect(() => {
    document.title = 'Checkout | QnaHub';
    window.scrollTo(0, 0);
  }, []);

  // Check if user already has a paid subscription
  useEffect(() => {
    if (subscription?.tier_level > 0) {
      toast.error('You already have an active subscription. Please use the upgrade option from your dashboard.');
      navigate('/dashboard');
    }
  }, [subscription, navigate]);

  useEffect(() => {
    if (!planId) {
      navigate('/pricing');
      return;
    }
    loadPlan();
  }, [planId]);

  const loadPlan = async () => {
    try {
      const plans = await getPlans();
      const selectedPlan = plans.find((p) => p.id === planId);

      if (!selectedPlan) {
        toast.error('Plan not found');
        navigate('/pricing');
        return;
      }

      if (selectedPlan.tier_level === 0) {
        toast.error('Free plan cannot be purchased');
        navigate('/pricing');
        return;
      }

      setPlan(selectedPlan);
      setFinalPrice(parseFloat(selectedPlan.price));
    } catch (err) {
      toast.error('Failed to load plan details');
      navigate('/pricing');
    } finally {
      setLoading(false);
    }
  };

  const handleCouponApply = (couponData) => {
    if (couponData && couponData.pricing) {
      setAppliedCoupon(couponData);
      setFinalPrice(Number(couponData.pricing.final_price));
    } else {
      setAppliedCoupon(null);
      setFinalPrice(parseFloat(plan.price));
    }
  };

  const handleProceedToPayment = async () => {
    const couponCode = appliedCoupon?.coupon?.code || null;
    await initiateCheckout(planId, couponCode);
  };

  if (loading || !plan) {
    return (
      <>
        <Navbar />
        <main className="pt-20 bg-background min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
            <p className="mt-4 text-muted-foreground">Loading checkout details...</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const planMeta = PRICING_PLANS.find((p) => p.tier_level === plan.tier_level);
  const subtotal = parseFloat(plan.price);
  const discountAmount = Math.max(0, subtotal - finalPrice);

  return (
    <>
      <Navbar />
      <main className="pt-20 min-h-screen bg-background relative overflow-hidden">
        {/* Subtle Background Decoration (matches PricingPage) */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl translate-y-1/2" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-20">
          {/* Back Link */}
          <Link
            to="/pricing"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Plans &amp; Pricing
          </Link>

          {/* Page Header */}
          <div className="mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight">
              Complete Your Checkout
            </h1>
            <p className="mt-2 text-muted-foreground">
              Review your selected plan, apply a coupon if you have one, and proceed to secure payment.
            </p>
          </div>

          {/* Two-Column Checkout Grid */}
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Plan Summary & Coupon */}
            <div className="lg:col-span-7 space-y-6">
              <Card className="border-border shadow-sm">
                <CardHeader className="pb-4 border-b border-border">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-xl font-semibold text-foreground">
                          {plan.name}
                        </h2>
                        {planMeta?.isPopular && (
                          <Badge className="bg-primary text-primary-foreground">
                            Most Popular
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {planMeta?.description || plan.description}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-bold text-foreground">
                        ₹{subtotal.toFixed(0)}
                      </span>
                      <span className="text-sm text-muted-foreground">/month</span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                  {/* Plan Key Info */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-muted/40 border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">Billing Cycle</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        Monthly
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/40 border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">Exam Attempts</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">
                        {plan.monthly_limit} per month
                      </p>
                    </div>
                  </div>

                  {/* Included Features */}
                  {planMeta?.features?.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-3">
                        What's included
                      </h3>
                      <ul className="space-y-2.5">
                        {planMeta.features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-2.5 text-sm">
                            <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <span className="text-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Coupon Section */}
                  <div className="pt-5 border-t border-border">
                    <label className="text-sm font-medium text-foreground mb-2.5 block">
                      Have a coupon code?
                    </label>
                    <CouponInput
                      planId={planId}
                      onApplySuccess={handleCouponApply}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Billing Details & Payment Action */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <Card className="border-primary/20 shadow-lg">
                <CardHeader className="pb-4 border-b border-border">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <h2 className="text-lg font-semibold text-foreground">
                      Order &amp; Billing Summary
                    </h2>
                  </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                  {/* User Details */}
                  <div className="rounded-xl bg-muted/40 border border-border p-4 space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <User className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Name</p>
                        <p className="font-medium text-foreground truncate">
                          {user?.name || '—'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="font-medium text-foreground truncate">
                          {user?.email || '—'}
                        </p>
                      </div>
                    </div>
                    {user?.phone_number && (
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">Phone</p>
                          <p className="font-medium text-foreground truncate">
                            {user.country_code ? `${user.country_code} ` : ''}
                            {user.phone_number}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Price Breakdown */}
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{plan.name} (Monthly)</span>
                      <span className="text-foreground font-medium">
                        ₹{subtotal.toFixed(2)}
                      </span>
                    </div>

                    {appliedCoupon && (
                      <div className="flex justify-between text-green-600 dark:text-green-400">
                        <span>Discount ({appliedCoupon.coupon.code})</span>
                        <span className="font-medium">
                          -₹{discountAmount.toFixed(2)}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-border pt-3 mt-3 flex justify-between items-baseline">
                      <span className="text-base font-semibold text-foreground">
                        Total Due
                      </span>
                      <span className="text-2xl font-bold text-foreground">
                        ₹{finalPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Pay Button */}
                  <Button
                    onClick={handleProceedToPayment}
                    disabled={checkoutLoading}
                    size="lg"
                    className="w-full"
                  >
                    {checkoutLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Opening payment...
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 mr-2" />
                        Pay ₹{finalPrice.toFixed(2)}
                      </>
                    )}
                  </Button>

                  {/* Trust & Policy Links */}
                  <div className="space-y-2 text-center">
                    <p className="inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                      Secured by Razorpay. Your payment information is encrypted.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      By proceeding, you agree to our{' '}
                      <Link
                        to="/subscription-and-pricing-policy"
                        className="text-primary hover:underline"
                      >
                        Subscription Policy
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/refund-and-cancellation-policy"
                        className="text-primary hover:underline"
                      >
                        Refund Policy
                      </Link>
                      .
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}