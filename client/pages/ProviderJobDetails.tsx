import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  User,
  Wrench,
  FileText,
  MapPin,
  CheckCircle2,
  Clock,
  IndianRupee,
  CreditCard,
  Smartphone,
  Banknote,
  ChevronRight,
  Loader2,
  CircleDot,
  BadgeCheck,
  AlertCircle,
  Phone,
  ArrowLeft,
} from "lucide-react";

// ─── Status config ───────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string; icon: React.ReactNode }
> = {
  pending: {
    label: "Pending",
    color: "text-amber-600",
    bg: "bg-amber-50 border-amber-200",
    icon: <Clock className="h-4 w-4" />,
  },
  confirmed: {
    label: "Confirmed",
    color: "text-blue-600",
    bg: "bg-blue-50 border-blue-200",
    icon: <CircleDot className="h-4 w-4" />,
  },
  completed: {
    label: "Completed",
    color: "text-green-600",
    bg: "bg-green-50 border-green-200",
    icon: <BadgeCheck className="h-4 w-4" />,
  },
  cancelled: {
    label: "Cancelled",
    color: "text-red-500",
    bg: "bg-red-50 border-red-200",
    icon: <AlertCircle className="h-4 w-4" />,
  },
};

// ─── Progress stepper ────────────────────────────────────────────────────────

const STEPS = ["pending", "confirmed", "completed"];

function StatusStepper({ current }: { current: string }) {
  const currentIdx = STEPS.indexOf(current);
  return (
    <div className="flex items-center gap-0 w-full">
      {STEPS.map((step, i) => {
        const done = i <= currentIdx;
        const active = i === currentIdx;
        const cfg = STATUS_CONFIG[step];
        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${active
                    ? "border-blue-500 bg-blue-500 text-white shadow-md shadow-blue-200"
                    : done
                      ? "border-green-500 bg-green-500 text-white"
                      : "border-gray-200 bg-white text-gray-400"
                  }`}
              >
                {done && !active ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  cfg.icon
                )}
              </div>
              <span
                className={`text-[11px] font-semibold capitalize ${active
                    ? "text-blue-600"
                    : done
                      ? "text-green-600"
                      : "text-gray-400"
                  }`}
              >
                {cfg.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-2 mb-5 rounded-full transition-all duration-500 ${i < currentIdx ? "bg-green-400" : "bg-gray-200"
                  }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Info row ─────────────────────────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 py-3 border-b last:border-0 border-gray-100">
      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">
          {label}
        </p>
        <p className="text-sm font-medium text-gray-800 mt-0.5 break-words">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

// ─── Payment method button ────────────────────────────────────────────────────

function PaymentMethodBtn({
  value,
  selected,
  icon,
  label,
  onClick,
}: {
  value: string;
  selected: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all duration-200 ${selected
          ? "border-blue-500 bg-blue-50 text-blue-600 shadow-sm"
          : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
        }`}
    >
      {icon}
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProviderJobDetails() {
  const { id } = useParams();

  const navigate = useNavigate();

  const [job, setJob] = useState<any>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentSaved, setPaymentSaved] = useState(false);

  const [paymentData, setPaymentData] = useState({
    selfCharges: "",
    materialCost: "",
    availablePaymentMethods: [] as string[],
  });

  useEffect(() => {
    fetchJob();
  }, []);

  const fetchJob = async () => {
    try {
      const data = await api.get<any>(`/provider/job/${id}`);
      setJob(data);
    } catch (error) {
      console.log(error);
    }
  };

  // ── Mark as completed ──────────────────────────────────────────────────────

  const handleMarkCompleted = async () => {
    try {
      setStatusLoading(true);
      await api.post(`/provider/job/${id}/status`, { status: "completed" });
      setJob({ ...job, status: "completed" });
    } catch (error) {
      console.log(error);
    } finally {
      setStatusLoading(false);
    }
  };

  // ── Save payment ───────────────────────────────────────────────────────────

  const handlePaymentSubmit = async () => {
    try {
      setPaymentLoading(true);
      const self = Number(paymentData.selfCharges || 0);
      const material = Number(paymentData.materialCost || 0);
      const total = self + material;

      await api.post(`/provider/job/${id}/payment`, {
        selfCharges: self,
        materialCost: material,
        total,
        availablePaymentMethods: paymentData.availablePaymentMethods,
      });

      setPaymentSaved(true);
    } catch (error) {
      console.log(error);
    } finally {
      setPaymentLoading(false);
    }
  };

  const self = Number(paymentData.selfCharges || 0);
  const material = Number(paymentData.materialCost || 0);
  const total = self + material;

  // ── Loading state ──────────────────────────────────────────────────────────

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm font-medium">Loading job details…</p>
        </div>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[job.status] ?? STATUS_CONFIG["pending"];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header ─────────────────────────────────────────────────────────── */}


      <div className="bg-white border-b px-4 py-5 sticky top-0 z-10 relative">

        <div className="max-w-2xl mx-auto flex items-center justify-between relative">

          <Button

            size="icon"

            className="absolute -left-16 h-11 w-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md"

            onClick={() => navigate(-1)}

          >

            <ArrowLeft className="h-5 w-5" />

          </Button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Job Details</h1>
            <p className="text-xs text-gray-400 mt-0.5">#{id?.slice(-8).toUpperCase()}</p>
          </div>
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${statusCfg.bg} ${statusCfg.color}`}
          >
            {statusCfg.icon}
            {statusCfg.label}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* ── Progress stepper ──────────────────────────────────────────────── */}
        <Card className="shadow-sm">
          <CardContent className="pt-6 pb-5 px-6">
            <StatusStepper current={job.status} />
          </CardContent>
        </Card>

        {/* ── Job info ──────────────────────────────────────────────────────── */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-gray-800">
              Job Information
            </CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-5">
            <InfoRow icon={<User className="h-4 w-4" />} label="Customer" value={job.customerName} />
            <InfoRow icon={<Wrench className="h-4 w-4" />} label="Service" value={job.category} />
            <InfoRow icon={<Phone className="h-4 w-4" />} label="Phone" value={job.customerPhone} />
            <InfoRow icon={<MapPin className="h-4 w-4" />} label="Location" value={job.location} />
          </CardContent>
        </Card>

        {/* ── Mark as completed (only when confirmed) ────────────────────────── */}
        {job.status === "confirmed" && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="w-full flex items-center justify-between bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-2xl px-5 py-4 transition-colors duration-200 shadow-md shadow-blue-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold">Mark as Completed</p>
                    <p className="text-xs text-blue-200 mt-0.5">
                      Confirm the job is done
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-blue-300" />
              </button>
            </AlertDialogTrigger>

            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Mark job as completed?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will notify the customer that the service is done. You'll
                  then be able to enter the payment details.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleMarkCompleted}
                  disabled={statusLoading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {statusLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Yes, Mark Completed
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {/* ── Payment section (only when completed) ────────────────────────── */}
        {job.status === "completed" && (
          <Card className="shadow-sm border-green-100">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                  <IndianRupee className="h-4 w-4 text-green-600" />
                </div>
                <CardTitle className="text-base font-bold text-gray-800">
                  Payment Details
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent className="px-6 pb-6 space-y-5">
              {paymentSaved ? (
                // ── Success state ────────────────────────────────────────────
                <div className="flex flex-col items-center py-6 gap-3 text-center">
                  <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="h-7 w-7 text-green-600" />
                  </div>
                  <p className="text-base font-bold text-gray-800">
                    Payment Saved!
                  </p>
                  <p className="text-sm text-gray-400">
                    Total collected:{" "}
                    <span className="font-bold text-gray-700">₹{total}</span>{" "}
                    via{" "}
                    <span className="capitalize font-semibold">
                      {paymentData.availablePaymentMethods.join(", ")}
                    </span>
                  </p>
                </div>
              ) : (
                <>
                  {/* Charges inputs */}
                  <div className="space-y-4">
                    <div>
                      <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Your Service Charges *
                      </Label>
                      <div className="relative mt-1.5">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold text-sm">
                          ₹
                        </span>
                        <Input
                          type="number"
                          min={0}
                          placeholder="0"
                          className="pl-7 text-sm"
                          value={paymentData.selfCharges}
                          onChange={(e) =>
                            setPaymentData({
                              ...paymentData,
                              selfCharges: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Material Cost{" "}
                        <span className="normal-case font-normal text-gray-400">
                          (if applicable)
                        </span>
                      </Label>
                      <div className="relative mt-1.5">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold text-sm">
                          ₹
                        </span>
                        <Input
                          type="number"
                          min={0}
                          placeholder="0"
                          className="pl-7 text-sm"
                          value={paymentData.materialCost}
                          onChange={(e) =>
                            setPaymentData({
                              ...paymentData,
                              materialCost: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Breakup */}
                  <div className="rounded-xl bg-gray-50 border border-gray-100 divide-y divide-gray-100 overflow-hidden">
                    <div className="flex justify-between px-4 py-3 text-sm">
                      <span className="text-gray-500">Service Charges</span>
                      <span className="font-semibold text-gray-700">₹{self || 0}</span>
                    </div>
                    <div className="flex justify-between px-4 py-3 text-sm">
                      <span className="text-gray-500">Material Cost</span>
                      <span className="font-semibold text-gray-700">₹{material || 0}</span>
                    </div>
                    <div className="flex justify-between px-4 py-3 bg-gray-100">
                      <span className="text-sm font-bold text-gray-800">
                        Total Amount
                      </span>
                      <span className="text-base font-bold text-blue-600">
                        ₹{total}
                      </span>
                    </div>
                  </div>

                  {/* Payment method */}
                  <div>
                    <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 block">
                      Payment Method
                    </Label>
                    <div className="flex gap-3">
                      <PaymentMethodBtn
                        value="upi"
                        selected={paymentData.availablePaymentMethods.includes("upi")}
                        icon={<Smartphone className="h-5 w-5" />}
                        label="UPI"
                        onClick={() => {

                          const exists =
                            paymentData.availablePaymentMethods.includes("upi");

                          setPaymentData({
                            ...paymentData,

                            availablePaymentMethods:
                              exists
                                ? paymentData.availablePaymentMethods.filter(
                                  (m) => m !== "upi"
                                )
                                : [
                                  ...paymentData.availablePaymentMethods,
                                  "upi",
                                ],
                          });
                        }}
                      />
                      <PaymentMethodBtn
                        value="cash"
                        selected={paymentData.availablePaymentMethods.includes("cash")}
                        icon={<Banknote className="h-5 w-5" />}
                        label="Cash"
                        onClick={() => {

                          const exists =
                            paymentData.availablePaymentMethods.includes("cash");

                          setPaymentData({
                            ...paymentData,

                            availablePaymentMethods:
                              exists
                                ? paymentData.availablePaymentMethods.filter(
                                  (m) => m !== "cash"
                                )
                                : [
                                  ...paymentData.availablePaymentMethods,
                                  "cash",
                                ],
                          });
                        }}
                      />
                      <PaymentMethodBtn
                        value="card"
                        selected={paymentData.availablePaymentMethods.includes("card")}
                        icon={<CreditCard className="h-5 w-5" />}
                        label="Card"
                        onClick={() => {

                          const exists =
                            paymentData.availablePaymentMethods.includes("card");

                          setPaymentData({
                            ...paymentData,

                            availablePaymentMethods:
                              exists
                                ? paymentData.availablePaymentMethods.filter(
                                  (m) => m !== "card"
                                )
                                : [
                                  ...paymentData.availablePaymentMethods,
                                  "card",
                                ],
                          });
                        }}
                      />
                    </div>
                  </div>

                  {/* Save button */}
                  <Button
                    onClick={handlePaymentSubmit}
                    disabled={paymentLoading || !paymentData.selfCharges || paymentData.availablePaymentMethods.length === 0}
                    className="w-full h-12 text-sm font-semibold bg-blue-600 hover:bg-blue-700 rounded-xl"
                  >
                    {paymentLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <IndianRupee className="h-4 w-4 mr-2" />
                    )}
                    {paymentLoading ? "Saving…" : `Save Payment • ₹${total}`}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {job.paymentDetails
          ?.paymentStatus ===
          "paid" && (

            <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm font-semibold text-center">

              Customer Payment Received ✅

            </div>

          )}
      </div>
    </div>
  );
}