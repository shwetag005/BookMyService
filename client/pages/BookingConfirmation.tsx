import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle,
  Calendar,
  MapPin,
  Phone,
  User,
  Clock,
  Star,
  MessageSquare,
  Shield,
  CreditCard,
  Bell,
  Share2,
  Home,
  Navigation2,
  Info,
  AlertCircle,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

type BookingResponse = {
  _id?: string;
  id?: string;
  serviceTitle?: string;
  date?: string;
  timeSlot?: string;
  estimatedCost?: number;
  fullAddress?: string;
  location?: string;
  status?: string;
  serviceId?: {
    _id?: string;

  title?: string;

  description?: string;

  availabilityFrom?: string;

  availabilityTo?: string;

  };
  providerId?: {
    name?: string;
    phone?: string;
    address?: string;
    providerProfile?: {
      companyName?: string;
      rating?: number;
    };
  };

  paymentDetails?: {

  selfCharges?: string;

  materialCost?: string;

  total?: number;

  availablePaymentMethods?: string[];

  selectedPaymentMethod?: string;

  paymentStatus?: string;
};
};

const getProgressValue = (status?: string) => {
  switch (status) {
    case "completed":
      return 100;
    case "confirmed":
      return 50;
    case "cancelled":
      return 0;
    default:
      return 25;
  }
};



export default function BookingConfirmation() {
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("booking") || "";
  const [bookingData, setBookingData] = useState<BookingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }

    api.get<BookingResponse>(`/bookings/${bookingId}`)
      .then((data) => setBookingData(data))
      .catch((error) => {
        console.error("Failed to load booking confirmation", error);
      })
      .finally(() => setLoading(false));
  }, [bookingId]);

  const progressValue = getProgressValue(bookingData?.status);
  const statusSteps = [
    { id: "confirmed", label: "Booking Confirmed", progress: 25 },
    { id: "assigned", label: "Provider Assigned", progress: 50 },
    { id: "inprogress", label: "Service in Progress", progress: 75 },
    { id: "completed", label: "Service Completed", progress: 100 },
  ];

  const serviceName = bookingData?.serviceTitle || bookingData?.serviceId?.title || "Service";
  const serviceDescription = bookingData?.serviceId?.description || "Service request";
  const providerName = bookingData?.providerId?.name || "Provider not available";
  const providerCompany = bookingData?.providerId?.providerProfile?.companyName || "";
  const providerRating = Number(bookingData?.providerId?.providerProfile?.rating || 0);
  const bookingAddress = bookingData?.fullAddress || bookingData?.location || "Address not available";

  const isPaymentDone = bookingData?.paymentDetails ?.paymentStatus === "paid";

  const handleTrackBooking = () => {
    window.location.href = `/track-booking?booking=${bookingId}`;
  };

  const handleContactProvider = () => {
    if (bookingData?.providerId?.phone) {
      window.location.href = `tel:${bookingData.providerId.phone}`;
    }
  };

  const handleReschedule = async () => {

  if (!bookingData) return;

  setRescheduleForm({

   date: bookingData.date

  ? new Date(
      new Date(
        bookingData.date
      ).getTime() -

      new Date()
        .getTimezoneOffset() *
        60000
    )
      .toISOString()
      .split("T")[0]

  : "",


    timeSlot:
      bookingData.timeSlot || "",

    fullAddress:
      bookingData.fullAddress || "",

    notes: "",
  });

  try {

    const slots =
      await api.get<string[]>(

        `/bookings/booked-slots/${bookingData.serviceId?._id}/${new Date(
          bookingData.date || ""
        )
          .toISOString()
          .slice(0, 10)}`

      );

    // REMOVE CURRENT USER SLOT
    // so current slot stays available

    const filteredSlots =
      slots.filter(
        (slot) =>
          slot !==
          bookingData.timeSlot
      );

    setBookedSlots(
      filteredSlots
    );

  } catch (error) {

    console.log(error);
  }

  setRescheduleOpen(true);
};

  const handleShareBooking = () => {
    const text = `My ServiceFlow booking\nBooking ID: ${bookingId}\nService: ${serviceName}\nDate: ${bookingData?.date || "TBD"}\nTime: ${bookingData?.timeSlot || "TBD"}`;
    if (navigator.share) {
      navigator.share({ title: "ServiceFlow Booking", text });
    } else {
      navigator.clipboard.writeText(text);
      alert("Booking details copied to clipboard.");
    }
  };

  const handlePayNow = async () => {

  try {

    await api.post(
  `/bookings/${bookingId}/pay`,
  {
    paymentMethod:
      selectedPaymentMethod,
  }
);

    const updatedBooking =
      await api.get<BookingResponse>(
        `/bookings/${bookingId}`
      );

    setBookingData(updatedBooking);

    alert("Payment completed");

  } catch (error) {

    console.log(error);

    alert("Payment failed");
  }
};

  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const [ratingOpen, setRatingOpen] =
  useState(false);

const [rating, setRating] =
  useState(5);

const [review, setReview] =
  useState("");

  const [rescheduleForm, setRescheduleForm] = useState({
    date: "",
    timeSlot: "",
    fullAddress: "",
    notes: "",
  });

  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  const getTimeSlots = (
  from: string,
  to: string
) => {

  const slots = [];

  let current =
    Number(from.split(":")[0]);

  const end =
    Number(to.split(":")[0]);

  const formatHour = (
    hour: number
  ) => {

    const normalized =
      hour % 24;

    const suffix =
      normalized >= 12
        ? "PM"
        : "AM";

    const formatted =
      normalized % 12 || 12;

    return `${formatted}:00 ${suffix}`;
  };

  // SAME DAY
  // Example:
  // 08 → 20

  if (current < end) {

    while (current < end) {

      const next =
        current + 1;

      slots.push({

        label:
          `${formatHour(current)} - ${formatHour(next)}`,

        startHour:
          current % 24,

      });

      current++;
    }
  }

  // OVERNIGHT
  // Example:
  // 22 → 05

  else {

    while (current < 24) {

      const next =
        (current + 1) % 24;

      slots.push({

        label:
          `${formatHour(current)} - ${formatHour(next)}`,

        startHour:
          current % 24,

      });

      current++;
    }

    current = 0;

    while (current < end) {

      const next =
        current + 1;

      slots.push({

        label:
          `${formatHour(current)} - ${formatHour(next)}`,

        startHour:
          current,

      });

      current++;
    }
  }

  return slots;
};


const timeSlots =
  getTimeSlots(

    bookingData?.serviceId
      ?.availabilityFrom ||
      "08:00",

    bookingData?.serviceId
      ?.availabilityTo ||
      "20:00"

  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-green-50 to-background">
      <header className="bg-white/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-primary rounded-lg">
              <Zap className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ServiceFlow</h1>
          </div>
          <Button variant="outline" asChild>
            <a href="/user-dashboard?tab=services">
              <Home className="h-4 w-4 mr-2" />
              Back to Services
            </a>
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Booking Confirmed</h1>
            <p className="text-muted-foreground text-lg">
              {loading
                ? "Loading your booking details..."
                : "Your service has been booked with a nearby provider."}
            </p>
            <div className="mt-4">
              <Badge variant="outline" className="text-lg px-4 py-2">
                Booking ID: {bookingId || "Unavailable"}
              </Badge>
            </div>
          </div>

          <Card className="mb-6 border-green-200">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Navigation2 className="h-5 w-5 mr-2" />
                Booking Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progressValue} className="w-full" />
              <div className="flex justify-between text-sm">
                {statusSteps.map((step) => (
                  <div
                    key={step.id}
                    className={`text-center ${progressValue >= step.progress ? "text-green-600" : "text-muted-foreground"}`}
                  >
                    <div className="font-medium">{step.label}</div>
                  </div>
                ))}
              </div>
              <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                <div className="flex items-center">
                  <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                  <span className="text-green-800 font-medium">
                    {loading
                      ? "Fetching live booking information"
                      : "Your booking is saved with your selected provider"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Booking Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service:</span>
                    <span className="font-medium">{serviceName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Task:</span>
                    <span className="font-medium">{serviceDescription}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date:</span>
                    <span className="font-medium">
                      {bookingData?.date ? new Date(bookingData.date).toLocaleDateString("en-IN") : "TBD"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time:</span>
                    <span className="font-medium">{bookingData?.timeSlot || "TBD"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Cost:</span>
                    <span className="font-medium text-primary">
                      Rs {Number(bookingData?.estimatedCost || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Service Location</span>
                  </div>
                  <p className="text-sm text-muted-foreground pl-6">{bookingAddress}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Provider Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-6 text-muted-foreground">Loading provider information...</div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback>{providerName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium">
                          {providerName}
                          {providerCompany ? ` • ${providerCompany}` : ""}
                        </h3>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Star className="h-3 w-3 mr-1 text-yellow-500" />
                          {providerRating.toFixed(1)} rated provider
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{bookingData?.providerId?.phone || "Phone not available"}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{bookingData?.providerId?.address || "Address not available"}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
    

          {bookingData?.paymentDetails?.total && (

          <Card className="mt-6">

            <CardHeader>
              <CardTitle>
                Payment Summary
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">

              <div className="flex justify-between">
                <span>
                  Service Charges
                </span>

                <span>
                  ₹
                  {
                    bookingData.paymentDetails
                      ?.selfCharges
                  }
                </span>
              </div>

              <div className="flex justify-between">
                <span>
                  Material Cost
                </span>

                <span>
                  ₹
                  {
                    bookingData.paymentDetails
                      ?.materialCost
                  }
                </span>
              </div>

              <div className="flex justify-between font-bold text-lg border-t pt-3">

                <span>Total</span>

                <span>
                  ₹
                  {
                    bookingData.paymentDetails
                      ?.total
                  }
                </span>

              </div>

                 <Select
  value={selectedPaymentMethod}
  onValueChange={
    setSelectedPaymentMethod
  }
>

  <SelectTrigger>
    <SelectValue placeholder="Select payment method" />
  </SelectTrigger>

  <SelectContent>

    {bookingData.paymentDetails
      ?.availablePaymentMethods
      ?.map((method) => (

        <SelectItem
          key={method}
          value={method}
        >
          {method.toUpperCase()}
        </SelectItem>

      ))}

  </SelectContent>

</Select>

              {bookingData.paymentDetails
                ?.paymentStatus ===
              "paid" ? (

                <div className="bg-green-50 text-green-600 rounded-xl px-4 py-3 text-sm font-semibold text-center">

                  Payment Completed ✅

                </div>

              ) : (
             
                <Button
                  className="w-full"
                  onClick={handlePayNow}
                >
                  Pay Now
                </Button>

              )}

            </CardContent>

          </Card>

        )}

          <Card className="mt-6 border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="h-5 w-5 mr-2" />
                Payment Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-800">Payment After Completion</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      No advance payment required. You will receive a payment request after the service is completed.
                    </p>
                  </div>
                </div>
                <div className="bg-white/60 p-3 rounded-lg">
                  <h5 className="font-medium text-blue-800 mb-2">Payment Process:</h5>
                  <ol className="text-sm text-blue-700 space-y-1">
                    <li>1. Provider completes the work</li>
                    <li>2. You review the service quality</li>
                    <li>3. Final payment request is raised</li>
                    <li>4. Pay securely through the app</li>
                  </ol>
                </div>
                <div className="flex items-center space-x-2">
                  <Shield className="h-4 w-4 text-blue-600" />
                  <span className="text-sm text-blue-700">Secure payment with service verification</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {isPaymentDone && (

                  <Button
                    variant="outline"
                    className="h-auto py-4 flex-col"

                    onClick={() =>
                      setRatingOpen(true)
                    }
                  >

                    <Star className="h-6 w-6 mb-2" />

                    <span className="text-sm">
                      Give Rating
                    </span>

                  </Button>

                  )}
                <Button variant="outline" onClick={handleTrackBooking} className="h-auto py-4 flex-col">
                  <Navigation2 className="h-6 w-6 mb-2" />
                  <span className="text-sm">Track Booking</span>
                </Button>
                <Button variant="outline" onClick={handleContactProvider} className="h-auto py-4 flex-col" disabled={!bookingData?.providerId?.phone}>
                  <MessageSquare className="h-6 w-6 mb-2" />
                  <span className="text-sm">Contact Provider</span>
                </Button>
                {!isPaymentDone && (

                  <Button
                    variant="outline"
                    onClick={handleReschedule}
                    className="h-auto py-4 flex-col"
                  >

                    <Calendar className="h-6 w-6 mb-2" />

                    <span className="text-sm">
                      Reschedule
                    </span>

                  </Button>

                  )}
                {!isPaymentDone && (

                <Button
                  variant="outline"
                  onClick={handleShareBooking}
                  className="h-auto py-4 flex-col"
                >

                  <Share2 className="h-6 w-6 mb-2" />

                  <span className="text-sm">
                    Share Booking
                  </span>

                </Button>

                )}
              </div>
            </CardContent>
          </Card>

          <Card className="mt-6 border-orange-200 bg-orange-50">
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertCircle className="h-5 w-5 mr-2" />
                Important Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                  <p>Keep your phone handy. Your provider may call before arriving.</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                  <p>Please ensure someone is available at the service location during the scheduled time.</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                  <p>For changes or cancellations, contact support at least 2 hours in advance.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Dialog
  open={ratingOpen}
  onOpenChange={
    setRatingOpen
  }
>

  <DialogContent>

    <DialogHeader>

      <DialogTitle>
        Rate Service
      </DialogTitle>

      <DialogDescription>
        Share your experience
      </DialogDescription>

    </DialogHeader>

    <div className="space-y-4">

      {/* Rating */}

      <div>

        <Label>
          Rating
        </Label>

        <Select
          value={String(rating)}
          onValueChange={(v) =>
            setRating(Number(v))
          }
        >

          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>

          <SelectContent>

            <SelectItem value="1">
              ⭐ 1
            </SelectItem>

            <SelectItem value="2">
              ⭐⭐ 2
            </SelectItem>

            <SelectItem value="3">
              ⭐⭐⭐ 3
            </SelectItem>

            <SelectItem value="4">
              ⭐⭐⭐⭐ 4
            </SelectItem>

            <SelectItem value="5">
              ⭐⭐⭐⭐⭐ 5
            </SelectItem>

          </SelectContent>

        </Select>

      </div>

      {/* Review */}

      <div>

        <Label>
          Review
        </Label>

        <Input
          value={review}
          onChange={(e) =>
            setReview(
              e.target.value
            )
          }
          placeholder="Write review"
        />

      </div>

      {/* Submit */}

      <Button

        className="w-full"

        onClick={async () => {

          try {

            await api.post(

              `/bookings/${bookingId}/rating`,

              {
                rating,
                review,
              }

            );

            alert(
              "Rating submitted"
            );

            setRatingOpen(
              false
            );

          } catch (error) {

            console.log(
              error
            );

            alert(
              "Failed to submit rating"
            );
          }
        }}
      >

        Submit Rating

      </Button>

    </div>

  </DialogContent>

</Dialog>

         <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
  <DialogContent className="max-w-md">
    <DialogHeader>
      <DialogTitle>Reschedule Booking</DialogTitle>
      <DialogDescription>
        Update your date, time, and location
      </DialogDescription>
    </DialogHeader>

    <div className="space-y-3">

      {/* Date */}
      <div>
        <Label>Date</Label>
        <Input
          type="date"
          min={new Date().toISOString().split("T")[0]} // ❌ no past date
          value={rescheduleForm.date}
          onChange={async (e) => {

  const newDate =
    e.target.value;

  setRescheduleForm({

    ...rescheduleForm,

    date: newDate,

    timeSlot: "",

  });

  try {

    const slots =
      await api.get<string[]>((

        `/bookings/booked-slots/${bookingData?.serviceId?._id}/${newDate}`

      ));

    const filteredSlots =
      slots.filter(

        (slot) =>

          slot !==
          bookingData?.timeSlot

      );

    setBookedSlots(
      filteredSlots
    );

  } catch (error) {

    console.log(error);
  }
}}
        />
      </div>

      {/* Time Slot */}

<div>

  <Label>
    Time Slot
  </Label>

  <Select

    value={
      rescheduleForm.timeSlot
    }

    onValueChange={(
      value
    ) => {

      if (
        bookedSlots.includes(
          value
        )
      ) {

        alert(
          "This slot is already booked"
        );

        return;
      }

      setRescheduleForm({

        ...rescheduleForm,

        timeSlot: value,

      });
    }}
  >

    <SelectTrigger>

      <SelectValue placeholder="Select time slot" />

    </SelectTrigger>

    <SelectContent>

      {timeSlots.map(
        (slot) => {

          const isBooked =
            bookedSlots.includes(
              slot.label
            );

          const selectedDate =
            new Date(
              rescheduleForm.date
            );

          const today =
            new Date();

          const isToday =
            selectedDate
              .toDateString() ===
            today.toDateString();

          const currentHour =
            today.getHours();

         let isPastSlot =
  false;

const fromHour =
  Number(

    bookingData?.serviceId
      ?.availabilityFrom
      ?.split(":")[0]

  );

const toHour =
  Number(

    bookingData?.serviceId
      ?.availabilityTo
      ?.split(":")[0]

  );

const isOvernight =
  fromHour > toHour;

// NORMAL SHIFT

if (!isOvernight) {

  isPastSlot =

    isToday &&

    slot.startHour <=
      currentHour;
}

// OVERNIGHT SHIFT

else {

  if (currentHour >= fromHour) {

    isPastSlot =

      isToday &&

      slot.startHour <=
        currentHour &&

      slot.startHour >=
        fromHour;
  }

  else {

    isPastSlot =

      isToday &&

      slot.startHour <=
        currentHour;
  }
}

          const disabled =
            isBooked ||
            isPastSlot;

          return (

            <SelectItem

              key={slot.label}

              value={slot.label}

              disabled={
                disabled
              }

            >

              {slot.label}

              {isBooked
                ? " (Booked)"
                : isPastSlot
                ? " (Past Time)"
                : ""}

            </SelectItem>

          );
        }
      )}

    </SelectContent>

  </Select>

</div>

      {/* Address */}
      <div>
        <Label>Address</Label>
        <Input
          value={rescheduleForm.fullAddress}
          onChange={(e) =>
            setRescheduleForm({
              ...rescheduleForm,
              fullAddress: e.target.value,
            })
          }
        />
      </div>

      {/* Notes */}
      <div>
        <Label>Notes</Label>
        <Input
          value={rescheduleForm.notes}
          onChange={(e) =>
            setRescheduleForm({
              ...rescheduleForm,
              notes: e.target.value,
            })
          }
        />
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={() => setRescheduleOpen(false)}>
          Cancel
        </Button>

        <Button
          onClick={async () => {
            try {
                if (
                  bookedSlots.includes(
                    rescheduleForm.timeSlot
                  )
                ) {

                  alert(
                    "Selected slot already booked"
                  );

                  return;
                }
              await api.put(`/bookings/${bookingId}`, {
                date: rescheduleForm.date,
                timeSlot: rescheduleForm.timeSlot,
                fullAddress: rescheduleForm.fullAddress,
                notes: rescheduleForm.notes,
              });

              alert("Booking rescheduled successfully");
              setRescheduleOpen(false);

              // refresh data
              setBookingData((prev) => ({
              ...prev,
              ...rescheduleForm,
            }));

            } catch (err) {
              console.error(err);
              alert("Failed to reschedule booking");
            }
          }}
        >
          Save Changes
        </Button>
      </div>

      </div>
        </DialogContent>
        </Dialog>
    </div>
    </div>
  );
}
