import { useState, useEffect } from "react";
import {
  Webhook,
  Search,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  X,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Card } from "../../../components/ui/Card";
import { StatCard } from "../../../components/ui/StatCard";
import { PaginationControls } from "../../../components/ui/PaginationControls";
import { cn } from "../../../lib/utils";
import {
  getWebhookEvents,
  getWebhookEventById,
} from "../../../services/apiPayment";

export default function WebhookEventsPage() {
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    processed: 0,
    received: 0,
    failed: 0,
  });
  const [eventTypes, setEventTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [eventTypeFilter, setEventTypeFilter] = useState("all");

  // Detail modal state
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const ITEMS_PER_PAGE = 10;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, statusFilter, eventTypeFilter]);

  useEffect(() => {
    loadEvents();
  }, [currentPage, debouncedSearch, statusFilter, eventTypeFilter]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await getWebhookEvents(
        currentPage,
        ITEMS_PER_PAGE,
        statusFilter === "all" ? null : statusFilter,
        eventTypeFilter === "all" ? null : eventTypeFilter,
        debouncedSearch || null
      );
      setEvents(data.events || []);
      setStats(
        data.stats || { total: 0, processed: 0, received: 0, failed: 0 }
      );
      setEventTypes(data.eventTypes || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load webhook events");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadEvents();
    toast.success("Webhook events refreshed");
  };

  const handleResetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setEventTypeFilter("all");
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleOpenDetails = async (eventRow) => {
    setShowDetailModal(true);
    setSelectedEvent(eventRow);
    setDetailLoading(true);
    try {
      const fullEvent = await getWebhookEventById(eventRow.id);
      setSelectedEvent(fullEvent);
    } catch (err) {
      toast.error(err.message || "Failed to load event details");
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`${fieldName} copied!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "processed":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
      case "received":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getEventTypeBadgeColor = (eventType = "") => {
    if (eventType.includes("failed") || eventType.includes("dispute")) {
      return "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800";
    }
    if (eventType.includes("refund")) {
      return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800";
    }
    if (eventType.includes("subscription")) {
      return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800";
    }
    return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const renderRelatedEntity = (event) => {
    const items = [];
    if (event.payment_id) items.push({ label: "Pay", value: event.payment_id });
    if (event.order_id) items.push({ label: "Ord", value: event.order_id });
    if (event.subscription_id)
      items.push({ label: "Sub", value: event.subscription_id });

    if (items.length === 0) {
      return <span className="text-xs text-muted-foreground">—</span>;
    }

    return (
      <div className="flex flex-col gap-1">
        {items.map((item) => (
          <div key={`${item.label}-${item.value}`} className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              {item.label}
            </span>
            <span className="font-mono text-xs text-foreground truncate max-w-[160px]">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const formattedPayload = selectedEvent?.payload
    ? typeof selectedEvent.payload === "string"
      ? selectedEvent.payload
      : JSON.stringify(selectedEvent.payload, null, 2)
    : "";

  const hasActiveFilters =
    searchTerm || statusFilter !== "all" || eventTypeFilter !== "all";
  const startItem =
    events.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, total);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Webhook Events</h2>
          <p className="text-muted-foreground mt-1">
            Monitor Razorpay webhook deliveries and processing status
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
          title="Total Events"
          value={stats.total}
          icon={Webhook}
          iconColor="primary"
          badge={{
            text: "All Verified",
            variant: "default",
          }}
          trend="Signature-verified webhooks"
        />
        <StatCard
          title="Processed"
          value={stats.processed}
          icon={CheckCircle}
          iconColor="success"
          badge={{
            text: "Completed",
            variant: "success",
          }}
          trend="Handled successfully"
        />
        <StatCard
          title="Received"
          value={stats.received}
          icon={Clock}
          iconColor="warning"
          badge={{
            text: "In Progress",
            variant: "warning",
          }}
          trend="Pending completion"
        />
        <StatCard
          title="Failed"
          value={stats.failed}
          icon={XCircle}
          iconColor="danger"
          badge={{
            text: "Needs Review",
            variant: "danger",
          }}
          trend="Handler or validation failed"
        />
      </div>

      {/* Main Card */}
      <Card className="border border-border shadow-sm rounded-2xl overflow-hidden bg-card">
        {/* Filters */}
        <div className="p-4 border-b border-border bg-card">
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center justify-between">
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:flex-none sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search event, payment, order ID..."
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
                <option value="received">Received</option>
                <option value="failed">Failed</option>
              </select>

              {/* Event Type Filter */}
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-border bg-muted/50 text-sm text-foreground"
              >
                <option value="all">Event Type: All</option>
                {eventTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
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
                  Event ID
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Event Type
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Related Entity
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Received At
                </th>
                <th className="text-left py-4 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Processed At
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
                      <div className="h-4 w-36 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-28 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-28 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-5 w-16 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-28 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-4 w-28 bg-muted rounded" />
                    </td>
                    <td className="py-4 px-6">
                      <div className="h-8 w-8 bg-muted rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 rounded-full bg-muted/50">
                        <Webhook className="h-8 w-8 text-muted-foreground opacity-50" />
                      </div>
                      <p className="text-lg font-medium text-foreground">
                        {hasActiveFilters
                          ? "No matching webhook events found"
                          : "No webhook events recorded yet"}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {hasActiveFilters
                          ? "Try adjusting your search or filter criteria"
                          : "Verified webhook events from Razorpay will appear here automatically"}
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
                events.map((event) => (
                  <tr
                    key={event.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-medium text-foreground truncate max-w-[180px]">
                          {event.razorpay_event_id}
                        </span>
                        <button
                          onClick={() =>
                            handleCopy(
                              event.razorpay_event_id,
                              "Event ID"
                            )
                          }
                          className="p-1 hover:bg-muted rounded transition-colors flex-shrink-0"
                          title="Copy Event ID"
                        >
                          {copiedField === "Event ID" ? (
                            <Check className="h-3 w-3 text-green-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-muted-foreground" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border",
                          getEventTypeBadgeColor(event.event_type)
                        )}
                      >
                        {event.event_type}
                      </span>
                    </td>

                    <td className="py-4 px-6">
                      {renderRelatedEntity(event)}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                          getStatusColor(event.status)
                        )}
                      >
                        {event.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(event.created_at)}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(event.processed_at)}
                    </td>

                    <td className="py-4 px-6 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDetails(event)}
                        className="text-primary hover:bg-primary/10"
                        title="View Details"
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

      {/* Detail Modal */}
      {showDetailModal && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card border border-border rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card z-10">
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  Webhook Event Details
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                  #{selectedEvent.id} • {selectedEvent.event_type}
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Metadata */}
              <div>
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Event Metadata
                </h4>
                <div className="bg-muted/30 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">
                      Razorpay Event ID
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-medium text-foreground break-all">
                        {selectedEvent.razorpay_event_id}
                      </span>
                      <button
                        onClick={() =>
                          handleCopy(
                            selectedEvent.razorpay_event_id,
                            "Razorpay Event ID"
                          )
                        }
                        className="p-1 hover:bg-muted rounded transition-colors flex-shrink-0"
                        title="Copy Razorpay Event ID"
                      >
                        {copiedField === "Razorpay Event ID" ? (
                          <Check className="h-3.5 w-3.5 text-green-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      Event Type
                    </p>
                    <span
                      className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border",
                        getEventTypeBadgeColor(selectedEvent.event_type)
                      )}
                    >
                      {selectedEvent.event_type}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Status</p>
                    <span
                      className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                        getStatusColor(selectedEvent.status)
                      )}
                    >
                      {selectedEvent.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Received At</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">
                      {formatDate(selectedEvent.created_at)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Processed At</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">
                      {formatDate(selectedEvent.processed_at)}
                    </p>
                  </div>
                </div>
              </div>

              {detailLoading ? (
                <div className="flex items-center justify-center py-10 gap-2 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">Loading signature &amp; payload...</span>
                </div>
              ) : (
                <>
                  {/* Signature Verification */}
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      Signature Verification
                    </h4>
                    <div className="bg-muted/30 rounded-lg p-4 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                          HMAC-SHA256 verified before storing in database
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-2 pt-1">
                        <p className="font-mono text-xs text-foreground break-all">
                          {selectedEvent.signature || "Not recorded"}
                        </p>
                        {selectedEvent.signature && (
                          <button
                            onClick={() =>
                              handleCopy(selectedEvent.signature, "Signature")
                            }
                            className="p-1.5 hover:bg-muted rounded transition-colors flex-shrink-0"
                            title="Copy Signature"
                          >
                            {copiedField === "Signature" ? (
                              <Check className="h-3.5 w-3.5 text-green-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* JSON Payload */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                        Webhook Payload (JSON)
                      </h4>
                      {formattedPayload && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleCopy(formattedPayload, "Payload JSON")
                          }
                          className="gap-1.5 h-8 text-xs"
                        >
                          {copiedField === "Payload JSON" ? (
                            <Check className="h-3.5 w-3.5 text-green-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy JSON
                        </Button>
                      )}
                    </div>
                    <div className="bg-slate-950 text-slate-100 rounded-lg p-4 overflow-x-auto max-h-96 border border-border">
                      <pre className="text-xs font-mono whitespace-pre-wrap break-words">
                        <code>{formattedPayload || "No payload recorded"}</code>
                      </pre>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-6 border-t border-border sticky bottom-0 bg-card">
              <Button
                variant="outline"
                onClick={() => setShowDetailModal(false)}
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
