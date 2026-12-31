import { useState, useEffect, useMemo } from "react";
import {
  ShoppingCart,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  X,
  Copy,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { StatCard } from "../../../components/ui/StatCard";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { cn } from "../../../lib/utils";
import { getOrders } from "../../../services/apiPayment";

export default function OrdersManagementPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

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
    loadOrders();
  }, [currentPage, debouncedSearch, statusFilter]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await getOrders(
        currentPage,
        ITEMS_PER_PAGE,
        statusFilter === "all" ? null : statusFilter,
        debouncedSearch || null
      );
      setOrders(data.orders || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load orders");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadOrders();
    toast.success("Orders refreshed");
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

  const handlePreview = (order) => {
    setSelectedOrder(order);
    setShowPreviewModal(true);
  };

  const handleCopy = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Calculate stats
  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending").length;
    const paid = orders.filter((o) => o.status === "paid").length;
    const failed = orders.filter((o) => o.status === "failed").length;
    const cancelled = orders.filter((o) => o.status === "cancelled").length;

    return {
      total: total,
      pending,
      paid,
      failed: failed + cancelled,
    };
  }, [orders, total]);

  const getStatusColor = (status) => {
    switch (status) {
      case "paid":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
      case "pending":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getOrderTypeBadge = (orderNumber) => {
    if (orderNumber?.startsWith("UPG-")) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300">
          Upgrade
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
        New
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const hasActiveFilters = searchTerm || statusFilter !== "all";
  const startItem = orders.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">
            Orders Management
          </h2>
          <p className="text-muted-foreground mt-1">
            View and manage all customer orders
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
          title="Total Orders"
          value={stats.total}
          icon={ShoppingCart}
          iconColor="primary"
          badge={{
            text: "All Orders",
            variant: "default",
          }}
          trend="All order records"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          icon={Clock}
          iconColor="warning"
          badge={{
            text: "Awaiting Payment",
            variant: "warning",
          }}
          trend="Pending orders"
        />
        <StatCard
          title="Paid"
          value={stats.paid}
          icon={CheckCircle}
          iconColor="success"
          badge={{
            text: "Completed",
            variant: "success",
          }}
          trend="Successfully paid"
        />
        <StatCard
          title="Failed/Cancelled"
          value={stats.failed}
          icon={XCircle}
          iconColor="danger"
          badge={{
            text: "Unsuccessful",
            variant: "danger",
          }}
          trend="Failed or cancelled"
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
                  placeholder="Search user, email, order..."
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
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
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
                  Order
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  User
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Plan
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Discount
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Final Amount
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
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
                      <div className="space-y-2">
                        <div className="h-4 w-32 bg-muted rounded" />
                        <div className="h-3 w-24 bg-muted rounded" />
                      </div>
                    </td>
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
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-8 w-8 bg-muted rounded" />
                    </td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <ShoppingCart className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching orders found"
                          : "No orders found"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your filters"
                          : "Orders will appear here once users make purchases"}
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
                orders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium text-foreground">
                            {order.order_number}
                          </span>
                          {getOrderTypeBadge(order.order_number)}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(order.created_at)}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                          {order.user_name
                            ?.split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2) || "??"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate text-foreground">
                            {order.user_name}
                          </p>
                          <p className="text-muted-foreground text-xs truncate">
                            {order.user_email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex flex-col">
                        <span className="font-medium text-sm text-foreground">
                          {order.plan_name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ₹{order.amount?.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      {order.discount_amount > 0 ? (
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-orange-600 dark:text-orange-400">
                            -₹{order.discount_amount?.toFixed(2)}
                          </span>
                          {order.coupon_code && (
                            <span className="text-xs text-muted-foreground">
                              {order.coupon_code}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </td>

                    <td className="py-4 px-6">
                      <span className="text-sm font-semibold text-foreground">
                        ₹{order.final_amount?.toFixed(2)}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                          getStatusColor(order.status)
                        )}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePreview(order)}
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
      {showPreviewModal && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
              <h3 className="text-xl font-bold text-foreground">
                Order Details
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
              {/* Order Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Order Information
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Order ID</p>
                      <p className="text-sm font-medium text-foreground">
                        #{selectedOrder.id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Status</p>
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1",
                          getStatusColor(selectedOrder.status)
                        )}
                      >
                        {selectedOrder.status}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-muted-foreground mb-1">
                        Order Number
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono font-medium text-foreground">
                          {selectedOrder.order_number}
                        </span>
                        {getOrderTypeBadge(selectedOrder.order_number)}
                        <button
                          onClick={() =>
                            handleCopy(
                              selectedOrder.order_number,
                              "Order Number"
                            )
                          }
                          className="p-1 hover:bg-muted rounded transition-colors"
                          title="Copy Order Number"
                        >
                          {copiedField === "Order Number" ? (
                            <Check className="h-3 w-3 text-green-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* User Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  User Information
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-base font-semibold text-primary">
                      {selectedOrder.user_name
                        ?.split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2) || "??"}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">
                        {selectedOrder.user_name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {selectedOrder.user_email}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground">User ID</p>
                      <p className="text-sm font-medium text-foreground">
                        #{selectedOrder.user_id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Role</p>
                      <p className="text-sm font-medium text-foreground capitalize">
                        {selectedOrder.user_role}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Plan Details */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Plan Details
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Plan Name</p>
                      <p className="text-sm font-medium text-foreground">
                        {selectedOrder.plan_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Plan ID</p>
                      <p className="text-sm font-medium text-foreground">
                        #{selectedOrder.plan_id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Base Amount
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        ₹{selectedOrder.amount?.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Currency</p>
                      <p className="text-sm font-medium text-foreground">
                        {selectedOrder.currency}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Pricing Breakdown
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Base Amount
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      ₹{selectedOrder.amount?.toFixed(2)}
                    </span>
                  </div>
                  {selectedOrder.discount_amount > 0 && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Discount Applied
                          {selectedOrder.coupon_code && (
                            <span className="ml-2 text-xs">
                              ({selectedOrder.coupon_code})
                            </span>
                          )}
                        </span>
                        <span className="text-sm font-medium text-orange-600 dark:text-orange-400">
                          -₹{selectedOrder.discount_amount?.toFixed(2)}
                        </span>
                      </div>
                      <div className="border-t border-border pt-2"></div>
                    </>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-base font-semibold text-foreground">
                      Final Amount
                    </span>
                    <span className="text-lg font-bold text-primary">
                      ₹{selectedOrder.final_amount?.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Gateway Details */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Payment Gateway Details
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      Razorpay Order ID
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground font-mono break-all">
                        {selectedOrder.razorpay_order_id || "N/A"}
                      </p>
                      {selectedOrder.razorpay_order_id && (
                        <button
                          onClick={() =>
                            handleCopy(
                              selectedOrder.razorpay_order_id,
                              "Razorpay Order ID"
                            )
                          }
                          className="p-1 hover:bg-muted rounded transition-colors flex-shrink-0"
                          title="Copy Razorpay Order ID"
                        >
                          {copiedField === "Razorpay Order ID" ? (
                            <Check className="h-3 w-3 text-green-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-muted-foreground" />
                          )}
                        </button>
                      )}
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
                        {formatDate(selectedOrder.created_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Updated At</p>
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(selectedOrder.updated_at)}
                      </p>
                    </div>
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
