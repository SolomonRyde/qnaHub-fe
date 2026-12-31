import { useState, useEffect, useMemo } from "react";
import {
  DollarSign,
  Search,
  RefreshCw,
  CheckCircle,
  Clock,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { StatCard } from "../../../components/ui/StatCard";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { cn } from "../../../lib/utils";
import { listRefunds } from "../../../services/apiRefund";

export function RefundsManagementPage() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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
    loadRefunds();
  }, [currentPage, statusFilter]);

  const loadRefunds = async () => {
    try {
      setLoading(true);
      const data = await listRefunds(currentPage, ITEMS_PER_PAGE, statusFilter === "all" ? null : statusFilter);
      setRefunds(data.data?.refunds || []);
      setTotalPages(data.data?.pagination?.total_pages || 1);
      setTotal(data.data?.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load refunds");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadRefunds();
    toast.success("Refunds refreshed");
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // Filter refunds based on search (client-side for current page)
  const filteredRefunds = useMemo(() => {
    return refunds.filter((refund) => {
      const matchesSearch =
        searchTerm === "" ||
        refund.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        refund.razorpay_refund_id
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        refund.id?.toString().includes(searchTerm);

      return matchesSearch;
    });
  }, [refunds, searchTerm]);

  const stats = useMemo(() => {
    const totalRefunds = refunds.length;
    const processed = refunds.filter((r) => r.status === "processed").length;
    const pending = refunds.filter((r) => r.status === "pending").length;
    const totalAmount = refunds
      .filter((r) => r.status === "processed")
      .reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);

    return {
      totalRefunds,
      processed,
      pending,
      totalAmount: totalAmount.toFixed(2),
    };
  }, [refunds]);

  const getStatusColor = (status) => {
    switch (status) {
      case "processed":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const hasActiveFilters = searchTerm || statusFilter !== "all";
  const startItem = filteredRefunds.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">
            Refunds Management
          </h2>
          <p className="text-muted-foreground mt-1">
            View and manage all payment refunds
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
          title="Total Refunds"
          value={stats.totalRefunds}
          icon={DollarSign}
          variant="primary"
          trend="All refund requests"
        />
        <StatCard
          title="Processed"
          value={stats.processed}
          icon={CheckCircle}
          variant="success"
          trend="Successfully refunded"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          icon={Clock}
          variant="warning"
          trend="Awaiting processing"
        />
        <StatCard
          title="Total Amount"
          value={`₹${stats.totalAmount}`}
          icon={DollarSign}
          variant="info"
          trend="Processed refunds"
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
                  placeholder="Search by email, refund ID..."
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
                <option value="processed">Processed</option>
                <option value="pending">Pending</option>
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
                  Refund ID
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  User
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Amount
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Reason
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {loading ? (
                [...Array(5)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-6">
                      <div className="h-4 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-32 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-32 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                  </tr>
                ))
              ) : filteredRefunds.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <DollarSign className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching refunds found"
                          : "No refunds found"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your filters"
                          : "Refunds will appear here once processed"}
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
                filteredRefunds.map((refund) => (
                  <tr
                    key={refund.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6 whitespace-nowrap text-sm font-medium text-foreground">
                      #{refund.id}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-foreground">
                      {refund.user_email || "N/A"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm font-semibold text-foreground">
                      ₹{parseFloat(refund.amount || 0).toFixed(2)}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={cn(
                          "px-2 py-1 text-xs font-semibold rounded-full",
                          getStatusColor(refund.status)
                        )}
                      >
                        {refund.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-foreground max-w-xs truncate">
                      {refund.reason || "-"}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap text-sm text-muted-foreground">
                      {new Date(refund.created_at).toLocaleDateString()}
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
    </div>
  );
}