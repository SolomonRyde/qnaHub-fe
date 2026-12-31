import { useState, useEffect } from "react";
import {
  FileText,
  Download,
  Calendar,
  CreditCard,
  CheckCircle,
  Clock,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { getInvoices, downloadInvoice } from "../../../services/apiPayment";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { DashboardNavbar } from "../components/DashboardNavbar";

// Helper to format date
const formatDate = (dateString) => {
  if (!dateString) return "—";
  try {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

// Helper to format currency
const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};

// Status badge component
function StatusBadge({ status }) {
  const statusConfig = {
    paid: {
      icon: CheckCircle,
      className: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
      label: "Paid",
    },
    pending: {
      icon: Clock,
      className: "bg-amber-500/15 text-amber-600 border-amber-500/30",
      label: "Pending",
    },
    failed: {
      icon: XCircle,
      className: "bg-red-500/15 text-red-600 border-red-500/30",
      label: "Failed",
    },
    refunded: {
      icon: XCircle,
      className: "bg-purple-500/15 text-purple-600 border-purple-500/30",
      label: "Refunded",
    },
  };

  const config = statusConfig[status?.toLowerCase()] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.className}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
}

// Loading skeleton for table rows
function InvoiceRowSkeleton() {
  return (
    <tr className="border-b border-border/60">
      <td className="px-4 py-4">
        <div className="h-4 w-24 bg-muted rounded animate-pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="h-4 w-32 bg-muted rounded animate-pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="h-4 w-20 bg-muted rounded animate-pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="h-6 w-16 bg-muted rounded-full animate-pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="h-4 w-24 bg-muted rounded animate-pulse" />
      </td>
      <td className="px-4 py-4">
        <div className="h-8 w-20 bg-muted rounded animate-pulse" />
      </td>
    </tr>
  );
}

// Main InvoicesPage component
export function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch invoices:", error);
      toast.error(error.message || "Failed to load invoices");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (invoiceId, invoiceNumber) => {
    setDownloadingId(invoiceId);
    try {
      const blob = await downloadInvoice(invoiceId);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoice-${invoiceNumber || invoiceId}.pdf`;
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Invoice downloaded successfully");
    } catch (error) {
      console.error("Failed to download invoice:", error);
      toast.error(error.message || "Failed to download invoice");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-hidden">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl opacity-60" />
        <div className="absolute top-1/3 -right-32 h-[28rem] w-[28rem] rounded-full bg-violet-500/15 blur-3xl opacity-50" />
        <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl opacity-40" />
      </div>

      <DashboardNavbar />

      <main className="relative max-w-7xl mx-auto px-4 py-8">
        {/* Page header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold">Invoices</h1>
          </div>
          <p className="text-muted-foreground">
            View and download your payment invoices
          </p>
        </div>

        {/* Invoices table card */}
        <Card className="border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Payment History
            </CardTitle>
            <CardDescription>
              All your subscription and payment invoices
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/60">
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Invoice #
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Plan
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Amount
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Date
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground">
                        Download
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 3 }).map((_, i) => (
                      <InvoiceRowSkeleton key={i} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : invoices.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No invoices yet
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Your payment invoices will appear here once you subscribe to a
                  plan.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/60">
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Invoice #
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Plan
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Amount
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Date
                      </th>
                      <th className="text-left px-4 py-3 text-sm font-semibold text-muted-foreground whitespace-nowrap">
                        Download
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="border-b border-border/60 hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-4 py-4">
                          <span className="text-sm font-mono font-medium text-foreground">
                            {invoice.invoice_number || `#${invoice.id}`}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-sm text-foreground">
                            {invoice.plan_name || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-sm font-semibold text-foreground tabular-nums">
                            {formatCurrency(invoice.amount)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={invoice.status} />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(invoice.created_at)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleDownload(invoice.id, invoice.invoice_number)
                            }
                            disabled={
                              downloadingId === invoice.id ||
                              invoice.status?.toLowerCase() !== "paid"
                            }
                            className="gap-2"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {downloadingId === invoice.id
                              ? "Downloading..."
                              : "Download"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-8">
          © {new Date().getFullYear()} • Keep learning 🚀
        </p>
      </main>
    </div>
  );
}
