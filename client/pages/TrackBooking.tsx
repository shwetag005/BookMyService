import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import {
  Clock,
  CheckCircle2,
  Wrench,
  BadgeCheck,
  MapPin,
  CalendarDays,
  Phone,
  User,
  Loader2,
  RefreshCw,
  ChevronRight,
  Hourglass,
} from "lucide-react";

// ─── Status definitions ───────────────────────────────────────────────────────

const STEPS = [
  {
    key: "pending",
    label: "Booking Requested",
    sub: "We've received your booking",
    icon: Hourglass,
  },
  {
    key: "confirmed",
    label: "Provider Assigned",
    sub: "A provider has accepted your booking",
    icon: CheckCircle2,
  },
  {
    key: "inprogress",
    label: "Work In Progress",
    sub: "Your provider is on the job",
    icon: Wrench,
  },
  {
    key: "completed",
    label: "Service Completed",
    sub: "All done — enjoy the results!",
    icon: BadgeCheck,
  },
];

const STATUS_ORDER = ["pending", "confirmed", "inprogress", "completed"];

const STATUS_META: Record<
  string,
  { label: string; dot: string; badge: string }
> = {
  pending: {
    label: "Pending",
    dot: "bg-amber-400",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    dot: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
  },
  inprogress: {
    label: "In Progress",
    dot: "bg-violet-500",
    badge: "bg-violet-50 text-violet-700 border-violet-200",
  },
  completed: {
    label: "Completed",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

// ─── Helper: format date ──────────────────────────────────────────────────────

function formatDate(dateStr?: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ─── Animated connector line ──────────────────────────────────────────────────

function StepConnector({ filled }: { filled: boolean }) {
  return (
    <div className="w-px mx-auto my-1 h-10 relative overflow-hidden rounded-full bg-gray-200">
      <div
        className="absolute inset-0 bg-emerald-400 transition-all duration-700 ease-out origin-top"
        style={{ transform: filled ? "scaleY(1)" : "scaleY(0)" }}
      />
    </div>
  );
}

// ─── Single step row ──────────────────────────────────────────────────────────

function StepRow({
  step,
  state,
  delay,
}: {
  step: (typeof STEPS)[0];
  state: "done" | "active" | "upcoming";
  delay: number;
}) {
  const Icon = step.icon;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div
      className="flex gap-4 items-start transition-all duration-500"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateX(0)" : "translateX(-16px)",
      }}
    >
      {/* Icon bubble */}
      <div className="relative flex flex-col items-center shrink-0 w-10">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
            state === "done"
              ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100"
              : state === "active"
              ? "bg-white border-blue-500 text-blue-600 shadow-lg shadow-blue-100 ring-4 ring-blue-50"
              : "bg-gray-50 border-gray-200 text-gray-300"
          }`}
        >
          <Icon className="h-4 w-4" />
          {/* Pulse for active */}
          {state === "active" && (
            <span className="absolute inset-0 rounded-full animate-ping bg-blue-400 opacity-20" />
          )}
        </div>
      </div>

      {/* Text */}
      <div className="pb-2 flex-1 min-w-0">
        <p
          className={`text-sm font-semibold leading-tight ${
            state === "upcoming" ? "text-gray-300" : "text-gray-800"
          }`}
        >
          {step.label}
        </p>
        <p
          className={`text-xs mt-0.5 ${
            state === "upcoming" ? "text-gray-300" : "text-gray-500"
          }`}
        >
          {step.sub}
        </p>
      </div>

      {/* Checkmark badge for done */}
      {state === "done" && (
        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-1" />
      )}
      {state === "active" && (
        <span className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 rounded-full px-2 py-0.5 mt-0.5 shrink-0">
          Now
        </span>
      )}
    </div>
  );
}

// ─── Info chip ────────────────────────────────────────────────────────────────

function InfoChip({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 py-3 border-b border-gray-100 last:border-0">
      <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
          {label}
        </p>
        <p className="text-sm font-semibold text-gray-700 truncate">{value || "—"}</p>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function TrackBooking() {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("booking");

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBooking = async (silent = false) => {
    if (!bookingId) return;
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const data = await api.get(`/bookings/${bookingId}`);
      setBooking(data);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBooking();
    // Poll every 30 seconds for live updates
    const interval = setInterval(() => fetchBooking(true), 30_000);
    return () => clearInterval(interval);
  }, [bookingId]);

  const currentIdx = STATUS_ORDER.indexOf(booking?.status ?? "pending");
  const meta = STATUS_META[booking?.status] ?? STATUS_META["pending"];

  // ── Skeleton ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="text-sm font-medium">Fetching your booking…</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <p className="text-base font-semibold">Booking not found</p>
          <p className="text-sm mt-1">Check the link and try again</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Top hero strip ─────────────────────────────────────────────────── */}
      <div className="bg-white border-b">
        <div className="max-w-lg mx-auto px-5 pt-8 pb-6">
          {/* Booking ID + refresh */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Booking ID
              </p>
              <p className="text-sm font-mono font-bold text-gray-600 mt-0.5">
                #{bookingId?.slice(-10).toUpperCase()}
              </p>
            </div>
            <button
              onClick={() => fetchBooking(true)}
              disabled={refreshing}
              className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 bg-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {/* Service title + badge */}
          <h1 className="text-2xl font-black text-gray-900 leading-tight">
            {booking.serviceTitle || "Service Booking"}
          </h1>

          <div className="flex items-center gap-3 mt-3">
            {/* Live status pill */}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} animate-pulse`} />
              {meta.label}
            </span>

            {/* Category */}
            {booking.category && (
              <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full capitalize">
                {booking.category}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 py-6 space-y-4">
        {/* ── Timeline card ─────────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-5">
            Live Tracking
          </p>

          <div>
            {STEPS.map((step, i) => {
              const state =
                i < currentIdx
                  ? "done"
                  : i === currentIdx
                  ? "active"
                  : "upcoming";
              return (
                <div key={step.key}>
                  <StepRow step={step} state={state} delay={i * 120} />
                  {i < STEPS.length - 1 && (
                    <StepConnector filled={i < currentIdx} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Booking info card ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">
            Booking Details
          </p>

          <InfoChip
            icon={<User className="h-3.5 w-3.5" />}
            label="Customer"
            value={booking.customerName}
          />
          <InfoChip
            icon={<Phone className="h-3.5 w-3.5" />}
            label="Phone"
            value={booking.customerPhone}
          />
          <InfoChip
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Date & Time"
            value={`${formatDate(booking.date)}${booking.timeSlot ? " · " + booking.timeSlot : ""}`}
          />
          <InfoChip
            icon={<MapPin className="h-3.5 w-3.5" />}
            label="Address"
            value={booking.fullAddress || booking.location}
          />
        </div>

        {/* ── Cost card (show when cost present) ───────────────────────────── */}
       {(

  booking.estimatedCost > 0 ||

  booking.paymentDetails?.total > 0

) && (

  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">

    <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4">

      {

        booking.status ===
        "completed"

          ? "Final Amount"

          : "Estimate"

      }

    </p>

    <div className="flex items-center justify-between">

      <p className="text-sm text-gray-500 font-medium">

        {

          booking.status ===
          "completed"

            ? "Actual Cost"

            : "Estimated Cost"

        }

      </p>

      <p className="text-xl font-black text-gray-900">

        ₹{

          booking.status ===
          "completed"

            ? booking.paymentDetails?.total ||

              booking.estimatedCost

            : booking.estimatedCost

        }

      </p>

    </div>

    {

      booking.status !==
      "completed" && (

        <p className="text-[11px] text-gray-400 mt-2">

          * Final amount may vary based on materials used

        </p>

      )

    }

  </div>

)}

        {/* ── Completed CTA ─────────────────────────────────────────────────── */}
        {booking.status === "completed" && (
          <div className="bg-emerald-500 rounded-2xl p-5 flex items-center justify-between shadow-md shadow-emerald-100">
            <div>
              <p className="text-white font-black text-base">
                Service Complete! 🎉
              </p>
              <p className="text-emerald-100 text-xs mt-0.5">
                We hope you loved the service
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-emerald-200 shrink-0" />
          </div>
        )}

        {/* ── Auto-refresh note ─────────────────────────────────────────────── */}
        <p className="text-center text-[11px] text-gray-400 pb-4">
          Status refreshes automatically every 30 seconds
        </p>
      </div>
    </div>
  );
}