import { useState, useCallback } from "react";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { listCoupons, getCouponStats, updateCoupon } from "../../../services/apiCoupons";
import CreateCouponForm from "../coupons/components/CreateCouponForm";
import { EditCouponModal } from "../coupons/components/EditCouponModal";
import {
  Plus,
  Search,
  Tag,
  Calendar,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  Ticket,
  Edit,
} from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { StatCard } from "../../../components/ui/StatCard";

const CouponsPage = () => {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, coupon: null });
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // Fetch coupon stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["couponStats"],
    queryFn: getCouponStats,
  });

  // Fetch coupons (search is a client-side filter on the current page,
  // so it is intentionally NOT part of the query key)
  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["coupons", currentPage, pageSize],
    queryFn: () => listCoupons(currentPage, pageSize),
    keepPreviousData: true,
  });

  const coupons = data?.coupons || [];
  const pagination = data?.pagination || { total: 0, total_pages: 1 };
  const totalPages = pagination.total_pages || 1;

  const filteredCoupons = search
    ? coupons.filter((coupon) =>
        coupon.code.toLowerCase().includes(search.toLowerCase()),
      )
    : coupons;

  // Mutation for updating coupons
  const updateMutation = useMutation({
    mutationFn: ({ id, updates }) => updateCoupon(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coupons"] });
      queryClient.invalidateQueries({ queryKey: ["couponStats"] });
      toast.success("Coupon updated successfully");
      setEditModal({ open: false, coupon: null });
    },
    onError: (error) => {
      console.error("Failed to update coupon:", error);
      toast.error(error.message || "Failed to update coupon");
    },
  });

  const handleCreateSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["coupons"] });
    queryClient.invalidateQueries({ queryKey: ["couponStats"] });
    setShowCreateModal(false);
  }, [queryClient]);

  const handleEditCoupon = (coupon) => {
    setEditModal({ open: true, coupon });
  };

  const handleSaveCoupon = (id, updates) => {
    updateMutation.mutate({ id, updates });
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setCurrentPage(1);
  };

  const formatDiscount = (type, value) => {
    if (type === "flat") {
      return `₹${parseFloat(value).toFixed(2)}`;
    }
    return `${value}%`;
  };

  const formatUsage = (timesUsed, limit) => {
    if (!limit) return `${timesUsed} / ∞`;
    return `${timesUsed} / ${limit}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusBadge = (coupon) => {
    const now = new Date();
    const validUntil = coupon.valid_until ? new Date(coupon.valid_until) : null;

    if (!coupon.is_active) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
          <XCircle className="w-3 h-3" />
          Inactive
        </span>
      );
    }

    if (validUntil && now > validUntil) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
          <XCircle className="w-3 h-3" />
          Expired
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
        <CheckCircle2 className="w-3 h-3" />
        Active
      </span>
    );
  };

  const hasActiveFilters = !!search;

  // Footer counts: use server total normally, filtered length while searching
  const totalResults = search ? filteredCoupons.length : pagination.total || 0;
  const startItem =
    totalResults === 0 ? 0 : search ? 1 : (currentPage - 1) * pageSize + 1;
  const endItem = search
    ? filteredCoupons.length
    : Math.min(currentPage * pageSize, totalResults);

  const thClass =
    "text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">
            Coupon Management
          </h2>
          <p className="text-muted-foreground mt-1">
            Create and manage discount coupons for your plans
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setShowCreateModal(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6 shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Coupon
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Coupons"
          value={
            statsLoading ? "..." : stats?.total_coupons?.toLocaleString() || "0"
          }
          icon={Tag}
          variant="primary"
          trend="All coupons"
        />
        <StatCard
          title="Active Coupons"
          value={
            statsLoading
              ? "..."
              : stats?.active_coupons?.toLocaleString() || "0"
          }
          icon={CheckCircle2}
          variant="success"
          trend="Currently valid"
        />
        <StatCard
          title="Expired Coupons"
          value={
            statsLoading
              ? "..."
              : stats?.expired_coupons?.toLocaleString() || "0"
          }
          icon={XCircle}
          variant="danger"
          trend="Past validity"
        />
        <StatCard
          title="Total Redemptions"
          value={
            statsLoading
              ? "..."
              : stats?.total_redemptions?.toLocaleString() || "0"
          }
          icon={Ticket}
          variant="info"
          trend={
            statsLoading
              ? "..."
              : `₹${stats?.total_discount_given?.toLocaleString() || "0"} saved`
          }
        />
      </div>

      {/* Main Card */}
      <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-card flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search coupon code..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-9 w-full bg-muted/50 border-border focus-visible:ring-primary"
                />
                {search && (
                  <button
                    onClick={() => handleSearchChange("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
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
                <th className={thClass}>Code</th>
                <th className={thClass}>Type</th>
                <th className={thClass}>Value</th>
                <th className={thClass}>Used</th>
                <th className={thClass}>Limit</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Expiry</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {isLoading ? (
                [...Array(5)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-4 px-6">
                      <div className="space-y-2">
                        <div className="h-4 w-24 bg-muted rounded" />
                        <div className="h-3 w-32 bg-muted rounded" />
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-20 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-12 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-20 bg-muted rounded-full" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-24 bg-muted rounded" />
                    </td>
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-red-500/10">
                        <XCircle className="h-8 w-8 text-red-600" />
                      </div>
                      <p className="text-lg font-medium text-destructive">
                        Failed to load coupons
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {error.message}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          queryClient.invalidateQueries({
                            queryKey: ["coupons"],
                          })
                        }
                      >
                        <RefreshCw className="h-4 w-4 mr-2" /> Retry
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <Tag className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching coupons found"
                          : "No coupons yet"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your search"
                          : "Create your first coupon to get started"}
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
                filteredCoupons.map((coupon) => (
                  <tr
                    key={coupon.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground font-mono">
                          {coupon.code}
                        </span>
                        {coupon.description && (
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {coupon.description}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-foreground capitalize">
                        {coupon.discount_type}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm font-medium text-foreground">
                        {formatDiscount(
                          coupon.discount_type,
                          coupon.discount_value,
                        )}
                      </span>
                      {coupon.discount_type === "percent" &&
                        coupon.max_discount_amount && (
                          <span className="text-xs text-muted-foreground ml-1">
                            (max ₹{coupon.max_discount_amount})
                          </span>
                        )}
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-foreground">
                        {coupon.times_used || 0}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-muted-foreground">
                        {formatUsage(
                          coupon.times_used || 0,
                          coupon.usage_limit_total,
                        )}
                      </span>
                    </td>
                    <td className="py-4 px-6">{getStatusBadge(coupon)}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground whitespace-nowrap">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDate(coupon.valid_until)}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => handleEditCoupon(coupon)}
                        className="p-2 text-blue-600 hover:bg-blue-500/10 rounded-lg transition-colors"
                        title="Edit coupon"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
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
              {totalResults.toLocaleString()}
            </span>{" "}
            results
          </p>
          <div className="flex items-center gap-4">
            {isFetching && !isLoading && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <RefreshCw className="h-3 w-3 animate-spin" /> Updating...
              </span>
            )}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </Card>

      {/* Create Coupon Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CreateCouponForm
              onClose={() => setShowCreateModal(false)}
              onSuccess={handleCreateSuccess}
            />
          </div>
        </div>
      )}

      {/* Edit Coupon Modal */}
      {editModal.open && (
        <EditCouponModal
          isOpen={editModal.open}
          coupon={editModal.coupon}
          onClose={() => setEditModal({ open: false, coupon: null })}
          onSave={handleSaveCoupon}
        />
      )}
    </div>
  );
};

export default CouponsPage;
