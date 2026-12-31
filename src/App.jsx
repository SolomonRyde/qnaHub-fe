// src/App.jsx
import { ThemeProvider } from "../src/context/ThemeContext";
import { Routes, Route, BrowserRouter, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

// Pages
import HomePage from "./features/landingPage/pages/HomePage";
import ExamsPage from "./features/exams/pages/ExamsPage";
import ExamOverviewPage from "./features/exams/pages/ExamOverviewPage";
import { LoginPage } from "./features/authentication/pages/LoginPage";
import { SignupPage } from "./features/authentication/pages/SignupPage";
import { VerifyOtpPage } from "./features/authentication/pages/VerifyOtpPage";
import { ResendOtpPage } from "./features/authentication/pages/ResendOtpPage";
import { ForgotPasswordPage } from "./features/authentication/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./features/authentication/pages/ResetPasswordPage";
import { DashboardPage } from "./features/userDashboard/pages/DashboardPage";
import ProfileSettingsPage from "./features/userDashboard/pages/ProfileSettingsPage";
import { InvoicesPage } from "./features/userDashboard/pages/InvoicesPage";

// Features
import { ProtectedRoute } from "./features/authentication/components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

// Dashboard Layout & Pages
import DashboardLayout from "./features/adminDashboard/layout/DashbaordLayout";
import UserManagementPage from "./features/adminDashboard/pages/UserManagementPage";
import AdminExamsPage from "./features/adminDashboard/pages/ExamManagement";
import IndustryCategorySubCategory from "./features/adminDashboard/pages/IndustryCategorySubCategory";
import ManageQuestionsPage from "./features/adminDashboard/pages/ManageQuestionsPage";
import AIQuestionGeneratorPage from "./features/adminDashboard/pages/LLMQuestionGenerator";
import UserExamAttempsPage from "./features/adminDashboard/pages/UserExamAttemptsPage";
import { RefundsManagementPage } from "./features/adminDashboard/pages/RefundsManagementPage";
import { PaymentsManagementPage } from "./features/adminDashboard/pages/PaymentsManagementPage";
import CouponsManagementPage from "./features/adminDashboard/pages/CouponsManagementPage";
import SubscriptionsManagementPage from "./features/adminDashboard/pages/SubscriptionsManagementPage";
import OrdersManagementPage from "./features/adminDashboard/pages/OrdersManagementPage";
import WebhookEventsPage from "./features/adminDashboard/pages/WebhookEventsPage";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import { AnalyticsPage } from "./features/adminDashboard/exams/components/UI/AnalyticsPage";

import ExamQuizPage from "./features/exams/pages/ExamQuizPage";
import ExamResultPage from "./features/exams/pages/ExamResultPage";
import { CheckoutPage } from "./features/payment/pages/CheckoutPage";

// Legal Pages
import AboutUsPage from "./features/legal/pages/AboutUsPage";
import ContactUsPage from "./features/legal/pages/ContactUsPage";
import TermsAndConditionsPage from "./features/legal/pages/TermsAndConditionsPage";
import PrivacyPolicyPage from "./features/legal/pages/PrivacyPolicyPage";
import RefundPolicyPage from "./features/legal/pages/RefundPolicyPage";
import CookiePolicyPage from "./features/legal/pages/CookiePolicyPage";
import AcademicIntegrityPage from "./features/legal/pages/AcademicIntegrityPage";
import SubscriptionPricingPolicyPage from "./features/legal/pages/SubscriptionPricingPolicyPage";
import HelpCenterPage from "./features/legal/pages/HelpCenterPage";
import CookieConsentBanner from "./features/legal/components/CookieConsentBanner";
import PricingPage from "./features/legal/pages/PricingPage";

// Analytics
import AnalyticsListener from "./components/AnalyticsListener";

function App() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { staleTime: 0, retry: 1, refetchOnWindowFocus: false },
    },
  });

  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <ReactQueryDevtools initialIsOpen={false} />
          <Toaster
            position="top-center"
            gutter={12}
            containerStyle={{ margin: "8px" }}
            toastOptions={{
              success: {
                duration: 3000,
              },
              error: {
                duration: 5000,
              },
              style: {
                fontSize: "16px",
                maxWidth: "500px",
                padding: "16px 24px",
                backgroundColor: "#fff",
                color: "#374151",
              },
            }}
          />
          <BrowserRouter>
            <CookieConsentBanner />
            <AnalyticsListener />
            <div className="min-h-screen bg-background">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/exams" element={<ExamsPage />} />
                <Route path="/exam/:slug" element={<ExamOverviewPage />} />
                <Route path="/exam/:slug/start" element={<ExamQuizPage />} />
                <Route path="/exam/:slug/result" element={<ExamResultPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/verify-otp" element={<VerifyOtpPage />} />
                <Route path="/resend-otp" element={<ResendOtpPage />} />
                <Route
                  path="/forgot-password"
                  element={<ForgotPasswordPage />}
                />
                <Route
                  path="/reset-password/:token"
                  element={<ResetPasswordPage />}
                />

                {/* Legal & Policy Pages */}
                <Route path="/about-us" element={<AboutUsPage />} />
                <Route path="/contact-us" element={<ContactUsPage />} />
                <Route
                  path="/terms-and-conditions"
                  element={<TermsAndConditionsPage />}
                />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route
                  path="/refund-and-cancellation-policy"
                  element={<RefundPolicyPage />}
                />
                <Route path="/cookie-policy" element={<CookiePolicyPage />} />
                <Route
                  path="/academic-integrity-policy"
                  element={<AcademicIntegrityPage />}
                />
                <Route
                  path="/subscription-and-pricing-policy"
                  element={<SubscriptionPricingPolicyPage />}
                />
                <Route path="/help-center" element={<HelpCenterPage />} />
                <Route path="/pricing" element={<PricingPage />} />

                {/* Payment Routes */}
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute allowedRoles={["user", "admin"]}>
                      <CheckoutPage />
                    </ProtectedRoute>
                  }
                />

                {/* Dashboard (User + Admin) */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={["user", "admin"]}>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute allowedRoles={["user", "admin"]}>
                      <ProfileSettingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Phase 5: Invoices Page */}
                <Route
                  path="/invoices"
                  element={
                    <ProtectedRoute allowedRoles={["user", "admin"]}>
                      <InvoicesPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Only */}

                <Route
                  path="/dashboard-admin"
                  element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route
                    index
                    element={<Navigate to="user-management" replace />}
                  />
                  <Route
                    path="user-management"
                    element={<UserManagementPage />}
                  />
                  <Route path="exam-management" element={<AdminExamsPage />} />

                  {/* ✅ Analytics route - standalone sibling (FIXED) */}
                  <Route path="analytics" element={<AnalyticsPage />} />

                  <Route
                    path="hierarchy-management"
                    element={<IndustryCategorySubCategory />}
                  />
                  <Route
                    path="manage-questions"
                    element={<ManageQuestionsPage />}
                  />
                  <Route
                    path="llm-question-generator"
                    element={<AIQuestionGeneratorPage />}
                  />
                  <Route
                    path="user-exam-attempts"
                    element={<UserExamAttempsPage />}
                  />
                  <Route
                    path="payments-management"
                    element={<PaymentsManagementPage />}
                  />
                  <Route
                    path="refunds-management"
                    element={<RefundsManagementPage />}
                  />
                  <Route
                    path="orders-management"
                    element={<OrdersManagementPage />}
                  />
                  <Route
                    path="subscriptions-management"
                    element={<SubscriptionsManagementPage />}
                  />
                  <Route
                    path="coupons-management"
                    element={<CouponsManagementPage />}
                  />
                  <Route
                    path="webhook-events"
                    element={<WebhookEventsPage />}
                  />
                </Route>

                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </BrowserRouter>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
