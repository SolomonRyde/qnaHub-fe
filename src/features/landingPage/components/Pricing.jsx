import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { Check } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { PRICING_PLANS } from "../../../data/pricingPlans";
import toast from 'react-hot-toast';

export function Pricing() {
  const { isAuthenticated, subscription } = useAuth();
  const navigate = useNavigate();

  const handleSelectPlan = (planId, tierLevel) => {
    if (tierLevel === 0) {
      navigate('/signup');
      return;
    }
    if (!isAuthenticated) {
      toast('Please log in to purchase');
      navigate('/login', { state: { returnTo: `/checkout?plan=${planId}` } });
      return;
    }
    // Block if user already has a paid subscription (redirect to dashboard for upgrades)
    if (subscription?.tier_level > 0) {
      toast('To upgrade your plan, please use the upgrade button on your dashboard');
      navigate('/dashboard');
      return;
    }
    navigate(`/checkout?plan=${planId}`);
  };

  return (
    <section id="pricing" className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Choose the plan that fits your learning goals. Upgrade anytime.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {PRICING_PLANS.map((plan) => (
            <Card
              key={plan.id}
              className={`relative ${
                plan.isPopular
                  ? "border-primary shadow-lg scale-105"
                  : "hover:shadow-md"
              } transition-all duration-300`}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">
                    Most Popular
                  </Badge>
                </div>
              )}
              <CardHeader className="text-center pb-2">
                <h3 className="text-xl font-semibold text-foreground">
                  {plan.name}
                </h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-foreground">
                    ₹{plan.price}
                  </span>
                  <span className="text-muted-foreground">
                    /{plan.billingPeriod}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {plan.description}
                </p>
              </CardHeader>
              <CardContent className="pt-6">
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-primary shrink-0" />
                      <span className="text-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.isPopular ? "default" : "outline"}
                  className="w-full"
                  onClick={() => handleSelectPlan(plan.id, plan.tier_level)}
                >
                  {plan.ctaLabel}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
