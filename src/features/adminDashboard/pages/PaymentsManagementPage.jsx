import { useState, useEffect, useMemo } from "react";
import {
  CreditCard,
  Search,
  RefreshCw,
  DollarSign,
  CheckCircle,
  XCircle,
  X,
  Eye,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { StatCard } from "../../../components/ui/StatCard";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { cn } from "../../../lib/utils";
import { getPayments } from "../../../services/apiPayment";
import { RefundModal } from "../payments/components/RefundModal";

export function PaymentsManagementPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewPayment, setPreviewPayment] = useState(null);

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
    loadPayments();
  }, [currentPage, debouncedSearch, statusFilter]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const data = await getPayments(
        currentPage,
        ITEMS_PER_PAGE,
        statusFilter === "all" ? null : statusFilter,
      );
      setPayments(data.payments || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load payments");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadPayments();
    toast.success("Payments refreshed");
  };

  const handleIssueRefund = (payment) => {
    setSelectedPayment(payment);
    setShowRefundModal(true);
  };

  const handlePreview = (payment) => {
    setPreviewPayment(payment);
    setShowPreviewModal(true);
  };

  const handleRefundSuccess = () => {
    setShowRefundModal(false);
    setSelectedPayment(null);
    loadPayments();
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // Filter payments based on search (client-side for current page)
  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const matchesSearch =
        searchTerm === "" ||
        payment.user_email?.toLowerCase().includes(searchTerm?.toLowerCase()) ||
        payment.user_name?.toLowerCase().includes(searchTerm?.toLowerCase()) ||
        payment.razorpay_payment_id
          ?.toLowerCase()
          .includes(searchTerm?.toLowerCase()) ||
        payment.id?.toString().includes(searchTerm);

      return matchesSearch;
    });
  }, [payments, searchTerm]);

  const stats = useMemo(() => {
    const totalPayments = payments.length;
    const captured = payments.filter((p) => p.status === "captured").length;
    const refunded = payments.filter((p) => p.status === "refunded").length;
    const totalAmount = payments
      .filter((p) => p.status === "captured")
      .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

    return {
      totalPayments,
      captured,
      refunded,
      totalAmount: totalAmount.toFixed(2),
    };
  }, [payments]);

  const getStatusColor = (status) => {
    switch (status) {
      case "captured":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
      case "authorized":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "refunded":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const canRefund = (payment) => {
    return payment.status === "captured" || payment.status === "authorized";
  };

  const hasActiveFilters = searchTerm || statusFilter !== "all";
  const startItem =
    filteredPayments.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">
            Payments Management
          </h2>
          <p className="text-muted-foreground mt-1">
            View all payments and issue refunds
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
          title="Total Payments"
          value={stats.totalPayments}
          icon={CreditCard}
          variant="primary"
          trend="All transactions"
        />
        <StatCard
          title="Captured"
          value={stats.captured}
          icon={CheckCircle}
          variant="success"
          trend="Successful payments"
        />
        <StatCard
          title="Refunded"
          value={stats.refunded}
          icon={XCircle}
          variant="warning"
          trend="Refund processed"
        />
        <StatCard
          title="Total Amount"
          value={`₹${stats.totalAmount}`}
          icon={DollarSign}
          variant="info"
          trend="Captured payments"
        />
      </div>

      {/* Main Table Card */}
      <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-card flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email, payment ID..."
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
                className="h-10 px-3 rounded-lg border border-border bg-muted/50 text-sm text-foreground"
              >
                <option value="all">Status: All</option>
                <option value="captured">Captured</option>
                <option value="authorized">Authorized</option>
                <option value="refunded">Refunded</option>
                <option value="failed">Failed</option>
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
                  S.No
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Payment ID
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  User Name
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Email
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Plan
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Amount
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Method
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Date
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
                      <div className="h-4 w-12 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-32 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-32 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="h-8 w-24 bg-muted rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <CreditCard className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching payments found"
                          : "No payments found"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your filters"
                          : "Payments will appear here once transactions are made"}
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
                filteredPayments.map((payment, index) => (
                  <tr
                    key={payment.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-muted-foreground">
                      {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm font-medium text-foreground">
                      {payment.razorpay_payment_id || "N/A"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-foreground">
                      {payment.user_name || "N/A"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-foreground">
                      {payment.user_email || "N/A"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-foreground">
                      {payment.plan_name || "N/A"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm font-semibold text-foreground">
                      ₹{parseFloat(payment.amount || 0).toFixed(2)}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-muted-foreground capitalize">
                      {payment.method || "—"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={cn(
                          "px-2 py-1 text-xs font-semibold rounded-full",
                          getStatusColor(payment.status),
                        )}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(payment.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreview(payment)}
                          className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Preview
                        </Button>
                        {canRefund(payment) ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleIssueRefund(payment)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            Issue Refund
                          </Button>
                        ) : (
                          <span className="text-muted-foreground text-xs">
                            {payment.status === "refunded"
                              ? "Refunded"
                              : "Not Available"}
                          </span>
                        )}
                      </div>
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
            onPageChange={(newPage) => {
              setCurrentPage(newPage);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </Card>

      {/* Refund Modal */}
      {showRefundModal && selectedPayment && (
        <RefundModal
          payment={selectedPayment}
          onClose={() => setShowRefundModal(false)}
          onSuccess={handleRefundSuccess}
        />
      )}

      {/* Preview Modal */}
      {showPreviewModal && previewPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-border">
            {/* Modal Header */}
            <div className="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-foreground">
                Payment Details
              </h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Payment Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Payment Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Payment ID
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {previewPayment.razorpay_payment_id || "N/A"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Database ID
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      #{previewPayment.id}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Order ID
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {previewPayment.razorpay_order_id || "N/A"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Status
                    </label>
                    <p className="mt-1">
                      <span
                        className={cn(
                          "px-2 py-1 text-xs font-semibold rounded-full",
                          getStatusColor(previewPayment.status),
                        )}
                      >
                        {previewPayment.status}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Amount
                    </label>
                    <p className="text-sm font-semibold text-foreground mt-1">
                      ₹{parseFloat(previewPayment.amount || 0).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Payment Method
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1 capitalize">
                      {previewPayment.method || "—"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Currency
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1 uppercase">
                      {previewPayment.currency || "INR"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Created At
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {new Date(previewPayment.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* User Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  User Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground">
                      User ID
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      #{previewPayment.user_id || "N/A"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Name
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {previewPayment.user_name || "N/A"}
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-muted-foreground">
                      Email
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {previewPayment.user_email || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Plan Information */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Plan Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Plan ID
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      #{previewPayment.plan_id || "N/A"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">
                      Plan Name
                    </label>
                    <p className="text-sm font-medium text-foreground mt-1">
                      {previewPayment.plan_name || "N/A"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              {previewPayment.refund_id && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Refund Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-muted-foreground">
                        Refund ID
                      </label>
                      <p className="text-sm font-medium text-foreground mt-1">
                        {previewPayment.refund_id}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">
                        Refund Amount
                      </label>
                      <p className="text-sm font-semibold text-foreground mt-1">
                        ₹
                        {parseFloat(previewPayment.refund_amount || 0).toFixed(
                          2,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {previewPayment.notes && (
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Notes
                  </h4>
                  <div className="bg-muted/30 rounded-lg p-4">
                    <p className="text-sm text-foreground">
                      {typeof previewPayment.notes === "object"
                        ? JSON.stringify(previewPayment.notes, null, 2)
                        : previewPayment.notes}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4 flex justify-end">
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
