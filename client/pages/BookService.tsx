"use client";
import TimePicker from "react-time-picker";

import "react-time-picker/dist/TimePicker.css";
import "react-clock/dist/Clock.css";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Calendar } from "@/components/ui/calendar";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";

import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle,
  MapPin,
  Phone,
  Star,
  User,
  UserCheck,
} from "lucide-react";

import {
  format,
  isBefore,
  startOfToday,
} from "date-fns";


const steps = [
  {
    id: 1,
    title: "Service Overview",
    icon: UserCheck,
  },
  {
    id: 2,
    title: "Schedule",
    icon: CalendarIcon,
  },
  {
    id: 3,
    title: "Confirm Details",
    icon: User,
  },
];

const generateTimeSlots = (
  from: string,
  to: string
) => {

  const slots = [];

  let startHour =
    parseInt(
      from.split(":")[0]
    );

  const endHour =
    parseInt(
      to.split(":")[0]
    );

  const formatHour = (
    hour: number
  ) => {

    const normalized =
      hour % 24;

    const ampm =
      normalized >= 12
        ? "PM"
        : "AM";

    const formatted =
      normalized % 12 || 12;

    return `${formatted}:00 ${ampm}`;
  };


  // ✅ SAME DAY

  if (startHour < endHour) {

    while (
      startHour < endHour
    ) {

      const nextHour =
        (startHour + 1) % 24;

      slots.push({

        label:
          `${formatHour(startHour)} - ${formatHour(nextHour)}`,

        startHour:
          startHour % 24,

      });

      startHour++;
    }
  }

  // ✅ OVERNIGHT

  else {

    while (startHour < 24) {

      const nextHour =
        (startHour + 1) % 24;

      slots.push({

        label:
          `${formatHour(startHour)} - ${formatHour(nextHour)}`,

        startHour,
      });

      startHour++;
    }

    startHour = 0;

    while (
      startHour < endHour
    ) {

      const nextHour =
        startHour + 1;

      slots.push({

        label:
          `${formatHour(startHour)} - ${formatHour(nextHour)}`,

        startHour,
      });

      startHour++;
    }
  }

  return slots;
};



export default function BookService() {

  const navigate = useNavigate();

  const params = new URLSearchParams(window.location.search);
  const serviceId = params.get("serviceId");

  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [profileLoading, setProfileLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [serviceData, setServiceData] = useState<any>(null);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [selectedImage, setSelectedImage] = useState("");

  const timeSlots = generateTimeSlots(serviceData?.availabilityFrom || "08:00",
    serviceData?.availabilityTo || "20:00");


  /**
   * Returns only the time slots that are still in the future.
   * If the selected date is today, slots whose start hour has already passed
   * (or is within the next 30 minutes) are hidden.
   * For any future date all slots are shown.
   */
  // const getAvailableTimeSlots = (date: Date | null) => {
  //   if (!date) return timeSlots;

  //   const today = startOfToday();
  //   const isToday =
  //     date.getFullYear() === today.getFullYear() &&
  //     date.getMonth()    === today.getMonth()    &&
  //     date.getDate()     === today.getDate();

  //   if (!isToday) return timeSlots;

  //   const now = new Date();
  //   // Add a 30-min buffer: if it's 3:31 PM the "3 PM – 4 PM" slot is already gone,
  //   // and "4 PM – 5 PM" is the next valid one.
  //   const currentHour = now.getHours() + (now.getMinutes() >= 30 ? 1 : 0);

  //   return timeSlots.filter((slot) => slot.startHour > currentHour);
  // };

  const getAvailableTimeSlots = (
    date: Date | null
  ) => {

    if (!date) return [];

    const now = new Date();

    const isToday =
      date.toDateString() ===
      now.toDateString();

    return timeSlots.filter(
      (slot) => {

        // HIDE BOOKED SLOTS

        if (
          bookedSlots.includes(
            slot.label
          )
        ) {
          return false;
        }

        // FUTURE DATE:
        // SHOW ALL

        if (!isToday) {
          return true;
        }

        // CURRENT TIME

        const currentHour =
          now.getHours();

        // NORMAL DAY SHIFT
        // 08 → 20

        const isNormalShift =
          (
            serviceData?.availabilityFrom <
            serviceData?.availabilityTo
          );

        if (isNormalShift) {

          return (
            slot.startHour >
            currentHour
          );
        }

        // OVERNIGHT SHIFT
        // 22 → 05

        // CASE 1:
        // before midnight

        if (currentHour >= 22) {

          return (
            slot.startHour >
            currentHour ||

            slot.startHour < 5
          );
        }

        // CASE 2:
        // after midnight

        return (
          slot.startHour >
          currentHour
        );
      }
    );
  };


  const [providerData, setProviderData] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [errors, setErrors] = useState<any>({});
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    pincode: "",
  });

  // ─── Fetch user profile ────────────────────────────────────────────────────

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const profile = await api.get<any>(`/user/profile/${currentUser.id}`);
      setCustomerInfo({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
        pincode: profile.pincode || "",
      });
    } catch (error) {
      console.log("PROFILE ERROR:", error);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {

    if (
      !selectedDate ||
      !serviceData?._id
    ) return;

    api.get(
      `/bookings/booked-slots/${serviceData._id}/${format(selectedDate, "yyyy-MM-dd")}`
    )
      .then((data: string[]) => {
        setBookedSlots(data);
      });

  }, [selectedDate, serviceData]);

  // ─── Fetch service + provider ──────────────────────────────────────────────

  useEffect(() => {
    if (serviceId) fetchService();
  }, [serviceId]);

  const fetchService = async () => {
    try {
      const service = await api.get<any>(`/services/${serviceId}`);
      setServiceData(service);
      if (service.providerId) {
        const provider = await api.get<any>(`/provider/${service.providerId}`);
        setProviderData(provider);

        const gallery = await api.get<any[]>(
          `/provider-gallery/provider/${service.providerId}`
        );

        setGalleryImages(gallery);
      }
    } catch (error) {
      console.log("BOOKING ERROR:", error);
    }
  };

  // ─── When date changes, clear the time slot so stale selections are dropped ─

  const handleDateChange = (date: Date | undefined) => {
    setSelectedDate(date ?? null);
    setSelectedTimeSlot(""); // reset so user must pick a valid slot for new date
  };

  // ─── Validation ────────────────────────────────────────────────────────────

  const validateStep = () => {
    const newErrors: any = {};

    if (currentStep === 2) {
      if (!selectedDate) newErrors.date = "Please select a date";
      if (!selectedTimeSlot) newErrors.time = "Please select a time slot";
    }

    if (currentStep === 3) {
      if (!customerInfo.name.trim()) {
        newErrors.name = "Full name is required";
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!customerInfo.email.trim()) {
        newErrors.email = "Email is required";
      } else if (!emailRegex.test(customerInfo.email)) {
        newErrors.email = "Enter a valid email";
      }

      const phoneRegex = /^[6-9]\d{9}$/;
      if (!customerInfo.phone.trim()) {
        newErrors.phone = "Phone number is required";
      } else if (!phoneRegex.test(customerInfo.phone)) {
        newErrors.phone = "Enter a valid 10-digit mobile number";
      }

      if (!customerInfo.address.trim()) {
        newErrors.address = "Full address is required";
      }

      const pincodeRegex = /^[1-9][0-9]{5}$/;
      if (!customerInfo.pincode.trim()) {
        newErrors.pincode = "Pincode is required";
      } else if (!pincodeRegex.test(customerInfo.pincode)) {
        newErrors.pincode = "Enter a valid 6-digit pincode";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => { if (validateStep()) setCurrentStep(currentStep + 1); };
  const handlePrevious = () => setCurrentStep(currentStep - 1);

  // ─── Submit booking ────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    try {
      setLoading(true);

      const estimatedCost =
        Number(String(serviceData?.price || "0").replace(/[^\d]/g, "")) || 0;

      const bookingData = {
        userId: currentUser.id,
        serviceId: serviceData._id,
        providerId: serviceData.providerId,
        serviceTitle: serviceData.title,
        category: serviceData.category,
        status: "pending",
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        location: customerInfo.address,
        fullAddress: customerInfo.address,
        pincode: customerInfo.pincode,
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone,
        customerEmail: customerInfo.email,
        estimatedCost,
      };

      const response = await api.post<any>("/bookings", bookingData);
      navigate(`/booking-confirmation?booking=${response._id}`);
    } catch (error) {
      console.log("BOOKING ERROR:", error);
    } finally {
      setLoading(false);
    }
  };

  // ─── Progress bar ──────────────────────────────────────────────────────────

  const renderProgressBar = () => (
    <div className="mb-8">
      <div className="flex justify-between items-center">
        {steps.map((step) => {
          const Icon = step.icon;
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <div key={step.id} className="flex flex-col items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${isActive
                    ? "bg-primary border-primary text-white"
                    : isCompleted
                      ? "bg-green-100 border-green-500"
                      : "bg-gray-100 border-gray-300"
                  }`}
              >
                {isCompleted ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>
              <p className="text-xs mt-2">{step.title}</p>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ─── Step 1: Schedule ──────────────────────────────────────────────────────

  const renderSchedule = () => {
    const availableSlots = getAvailableTimeSlots(selectedDate);

    return (
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold">Schedule Service</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-6">

          {/* ── Date picker ── */}
          <div>
            <Label>Select Date *</Label>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start mt-1">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate ?? undefined}
                  onSelect={handleDateChange}
                  // Disable every date strictly before today
                  disabled={(date) => isBefore(date, startOfToday())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {errors.date && (
              <p className="text-xs text-red-500 mt-1">{errors.date}</p>
            )}
          </div>

          {/* ── Time picker ── */}
          <div className="space-y-2">

            <Label>
              Select Time Slot *
            </Label>

            <Select
              value={selectedTimeSlot}
              onValueChange={
                setSelectedTimeSlot
              }
            >

              <SelectTrigger className="h-11">
                <SelectValue placeholder="Choose time slot" />
              </SelectTrigger>

              <SelectContent>

                {availableSlots.map(
                  (slot) => (

                    <SelectItem
                      key={slot.label}
                      value={slot.label}
                    >
                      {slot.label}
                    </SelectItem>

                  )
                )}

              </SelectContent>

            </Select>

            {bookedSlots.length > 0 && (

              <p className="text-xs text-muted-foreground">

                Some slots are unavailable because they are already booked.

              </p>

            )}

            {errors.time && (

              <p className="text-xs text-red-500">
                {errors.time}
              </p>

            )}

          </div>

        </div>

        <div className="flex gap-3">

          <Button
            variant="outline"
            className="flex-1"
            onClick={handlePrevious}
          >
            Back
          </Button>

          <Button
            className="flex-1"
            onClick={handleNext}
          >
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

        </div>
      </div>
    );
  };

  // ─── Step 2: Confirm Details ───────────────────────────────────────────────

  const renderConfirmDetails = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold">Confirm Details</h2>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Name *</Label>
          <Input
            value={customerInfo.name}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, name: e.target.value })
            }
          />
          {errors.name && (
            <p className="text-sm text-red-500 mt-1">{errors.name}</p>
          )}
        </div>

        <div>
          <Label>Email *</Label>
          <Input
            value={customerInfo.email}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, email: e.target.value })
            }
          />
          {errors.email && (
            <p className="text-sm text-red-500 mt-1">{errors.email}</p>
          )}
        </div>

        <div>
          <Label>Phone *</Label>
          <Input
            value={customerInfo.phone}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, phone: e.target.value })
            }
          />
          {errors.phone && (
            <p className="text-sm text-red-500 mt-1">{errors.phone}</p>
          )}
        </div>

        <div>
          <Label>Full Address *</Label>
          <Input
            value={customerInfo.address}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, address: e.target.value })
            }
          />
          {errors.address && (
            <p className="text-sm text-red-500 mt-1">{errors.address}</p>
          )}
        </div>

        <div>
          <Label>Pincode *</Label>
          <Input
            value={customerInfo.pincode}
            onChange={(e) =>
              setCustomerInfo({ ...customerInfo, pincode: e.target.value })
            }
          />
          {errors.pincode && (
            <p className="text-sm text-red-500 mt-1">{errors.pincode}</p>
          )}
        </div>
      </div>

      <div className="flex gap-3">

        <Button
          variant="outline"
          className="flex-1"
          onClick={handlePrevious}
        >
          Back
        </Button>

        <Button
          className="flex-1"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Booking..." : "Book Service"}
        </Button>

      </div>
    </div>
  );

  // ─── Step 3: Provider ──────────────────────────────────────────────────────

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">

        <h2 className="text-3xl font-bold">

          Service Overview

        </h2>

        <p className="text-muted-foreground mt-2">

          Review the service, provider information and completed work before booking.

        </p>

      </div>

      <Card>

        <CardContent className="p-6">

          <div className="flex justify-between items-start">

            <div>

              <h2 className="text-2xl font-bold">

                {serviceData?.title}

              </h2>

              <p className="text-muted-foreground mt-3">

                {serviceData?.description}

              </p>

            </div>

            <Badge className="text-base px-4 py-2">

              ₹ {serviceData?.price}

            </Badge>

          </div>

        </CardContent>

      </Card>

      {providerData && (
        <Card>
          <CardContent className="p-6">
            <div className="flex gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={providerData.image} />
                <AvatarFallback>{providerData.name?.charAt(0)}</AvatarFallback>
              </Avatar>

              <div className="flex-1">
                <h3 className="text-xl font-bold">{providerData.name}</h3>

                <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <Star className="h-4 w-4 mr-1 text-yellow-500" />
                    {providerData.rating || 4.5}
                  </div>
                  {/* <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-1" />
                    {providerData.phone}
                  </div> */}
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    {providerData.location}
                  </div>
                </div>


              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Provider Work Gallery */}

      <div>

        <h3 className="text-xl font-bold mb-4">

          Completed Work

        </h3>

        {galleryImages.length === 0 ? (

          <Card>

            <CardContent className="py-10 text-center text-gray-500">

              No work uploaded yet.

            </CardContent>

          </Card>

        ) : (

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">

            {galleryImages.map((image) => (

              <div
                key={image._id}
                className="relative cursor-pointer group overflow-hidden rounded-xl"
                onClick={() => setSelectedImage(image.imageUrl)}
              >

                <img
                  src={image.imageUrl}
                  alt={image.title}
                  className="h-44 w-full object-cover transition duration-300 group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition duration-300 flex items-end p-3">

                  <Badge className="bg-blue-600">

                    {image.category}

                  </Badge>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      <div className="flex gap-3">

        <Button
          variant="outline"
          className="flex-1"
          onClick={() => navigate("/user-dashboard")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Button
          className="flex-1"
          onClick={handleNext}
        >
          Next
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>

      </div>
    </div>
  );


  // ─── Root render ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/user-dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-bold">Book Services</h1>
          <div className="w-20"></div>
        </div>
      </header>

      <div className="container mx-auto max-w-3xl px-4 py-8">
        {renderProgressBar()}

        <Card>
          <CardContent className="p-8">
            {currentStep === 1 && renderOverview()}
            {currentStep === 2 && renderSchedule()}
            {currentStep === 3 && renderConfirmDetails()}

          </CardContent>
        </Card>
      </div>

      <Dialog
        open={!!selectedImage}
        onOpenChange={() => setSelectedImage("")}
      >

        <DialogContent className="max-w-4xl">

          <img
            src={selectedImage}
            className="w-full rounded-lg"
          />

        </DialogContent>

      </Dialog>

    </div>
  );
}