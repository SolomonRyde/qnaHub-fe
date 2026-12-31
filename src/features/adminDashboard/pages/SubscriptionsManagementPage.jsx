import { useState, useEffect, useMemo } from "react";
import {
  CreditCard,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Users,
  Eye,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { StatCard } from "../../../components/ui/StatCard";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { cn } from "../../../lib/utils";
import { getSubscriptions } from "../../../services/apiPayment";

export default function SubscriptionsManagementPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);

  const ITEMS_PER_PAGE = 10;

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    loadSubscriptions();
  }, [currentPage, debouncedSearch, statusFilter]);

  const loadSubscriptions = async () => {
    try {
      setLoading(true);
      const data = await getSubscriptions(
        currentPage,
        ITEMS_PER_PAGE,
        statusFilter === "all" ? null : statusFilter,
        debouncedSearch || null
      );
      setSubscriptions(data.subscriptions || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load subscriptions");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadSubscriptions();
    toast.success("Subscriptions refreshed");
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePreview = (subscription) => {
    setSelectedSubscription(subscription);
    setShowPreviewModal(true);
  };

  // Calculate stats
  const stats = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === "active").length;
    const cancelled = subscriptions.filter((s) => s.status === "cancelled").length;
    const expired = subscriptions.filter((s) => s.status === "expired").length;

    return {
      total: total, // Use total from API pagination, not current page length
      active,
      cancelled,
      expired,
    };
  }, [subscriptions, total]);

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
      case "cancelled":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "pending":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "halted":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "refunded":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const hasActiveFilters = searchTerm || statusFilter !== "all";
  const startItem = subscriptions.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">
            Subscriptions Management
          </h2>
          <p className="text-muted-foreground mt-1">
            View and manage all user subscriptions
          </p>
        </div>
        <Button variant="outline" onClick={handleRefresh} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Subscriptions"
          value={stats.total}
          icon={CreditCard}
          iconColor="primary"
          badge={{
            text: "All Plans",
            variant: "default",
          }}
          trend="All subscription records"
        />
        <StatCard
          title="Active"
          value={stats.active}
          icon={CheckCircle}
          iconColor="success"
          badge={{
            text: "Live",
            variant: "success",
          }}
          trend="Currently active"
        />
        <StatCard
          title="Cancelled"
          value={stats.cancelled}
          icon={XCircle}
          iconColor="warning"
          badge={{
            text: "Terminated",
            variant: "warning",
          }}
          trend="User cancelled"
        />
        <StatCard
          title="Expired"
          value={stats.expired}
          icon={Clock}
          iconColor="danger"
          badge={{
            text: "Ended",
            variant: "danger",
          }}
          trend="Past billing cycle"
        />
      </div>

      {/* Main Card */}
      <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-card">
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search user name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-full bg-muted/50 border-border focus-visible:ring-primary"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-border bg-muted/50 text-sm"
              >
                <option value="all">Status: All</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
                <option value="halted">Halted</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="text-muted-foreground hover:text-foreground"
              >
                <RefreshCw className="h-4 w-4 mr-1" /> Reset
              </Button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/30">
              <tr>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  User
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Plan
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Tier / Limit
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Billing Period
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Auto Renew
                </th>
                <th className="text-right py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {loading ? (
                [...Array(5)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-muted" />
                        <div className="space-y-2">
                          <div className="h-4 w-32 bg-muted rounded" />
                          <div className="h-3 w-24 bg-muted rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-32 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-8 w-8 bg-muted rounded" />
                    </td>
                  </tr>
                ))
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <Users className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching subscriptions found"
                          : "No subscriptions found"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your filters"
                          : "Subscriptions will appear here once users sign up"}
                      </p>
                      {hasActiveFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                        >
                          <RefreshCw className="h-4 w-4 mr-2" /> Reset
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                subscriptions.map((subscription) => (
                  <tr
                    key={subscription.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                          {subscription.user_name
                            ?.split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2) || "??"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate text-foreground">
                            {subscription.user_name}
                          </p>
                          <p className="text-muted-foreground text-xs truncate">
                            {subscription.user_email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex flex-col">
                        <span className="font-medium text-sm text-foreground">
                          {subscription.plan_name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ₹{subscription.plan_price?.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                          getStatusColor(subscription.status)
                        )}
                      >
                        {subscription.status}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex flex-col text-sm">
                        <span className="text-foreground">
                          Tier {subscription.tier_level}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {subscription.monthly_limit} exams/month
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex flex-col text-sm text-muted-foreground">
                        <span>{formatDate(subscription.current_start)}</span>
                        <span className="text-xs">
                          to {formatDate(subscription.current_end)}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-1 rounded text-xs font-medium",
                          subscription.auto_renew
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                        )}
                      >
                        {subscription.auto_renew ? "Yes" : "No"}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePreview(subscription)}
                        className="text-primary hover:bg-primary/10"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">{startItem}</span> to{" "}
            <span className="font-medium text-foreground">{endItem}</span> of{" "}
            <span className="font-medium text-foreground">
              {total?.toLocaleString()}
            </span>{" "}
            results
          </p>
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages || 1}
            onPageChange={handlePageChange}
          />
        </div>
      </Card>

      {/* Preview Modal */}
      {showPreviewModal && selectedSubscription && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
              <h3 className="text-xl font-bold text-foreground">
                Subscription Details
              </h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* User Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  User Information
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-base font-semibold text-primary">
                      {selectedSubscription.user_name
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2) || "??"}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">
                        {selectedSubscription.user_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {selectedSubscription.user_email}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground">User ID</p>
                      <p className="text-sm font-medium text-foreground">
                        #{selectedSubscription.user_id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Role</p>
                      <p className="text-sm font-medium text-foreground capitalize">
                        {selectedSubscription.user_role}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subscription Details */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Subscription Details
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Subscription ID
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        #{selectedSubscription.id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1",
                          getStatusColor(selectedSubscription.status)
                        )}
                      >
                        {selectedSubscription.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Plan Name</p>
                      <p className="text-sm font-medium text-foreground">
                        {selectedSubscription.plan_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Plan Price</p>
                      <p className="text-sm font-medium text-foreground">
                        ₹{selectedSubscription.plan_price?.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Tier Level</p>
                      <p className="text-sm font-medium text-foreground">
                        Tier {selectedSubscription.tier_level}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Monthly Limit
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        {selectedSubscription.monthly_limit} exams/month
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Billing Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Billing Information
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Current Start
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedSubscription.current_start)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Current End</p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedSubscription.current_end)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Next Billing Date
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedSubscription.next_billing_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Auto Renew</p>
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-1 rounded text-xs font-medium mt-1",
                          selectedSubscription.auto_renew
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                        )}
                      >
                        {selectedSubscription.auto_renew ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Gateway Details */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Payment Gateway Details
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Razorpay Subscription ID
                      </p>
                      <p className="text-sm font-medium text-foreground font-mono break-all">
                        {selectedSubscription.razorpay_subscription_id || "N/A"}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Discount Amount
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          ₹{selectedSubscription.discount_amount?.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Payment at Risk
                        </p>
                        <span
                          className={cn(
                            "inline-flex items-center px-2 py-1 rounded text-xs font-medium mt-1",
                            selectedSubscription.payment_at_risk
                              ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                              : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                          )}
                        >
                          {selectedSubscription.payment_at_risk ? "Yes" : "No"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Timestamps
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Created At</p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedSubscription.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Updated At</p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedSubscription.updated_at)}
                      </p>
                    </div>
                    {selectedSubscription.cancelled_at && (
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Cancelled At
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {formatDate(selectedSubscription.cancelled_at)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-border sticky bottom-0 bg-card">
              <Button
                variant="outline"
                onClick={() => setShowPreviewModal(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}