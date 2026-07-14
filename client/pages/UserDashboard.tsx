import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Home,
  User,
  Calendar,
  Receipt,
  Heart,
  Settings,
  LogOut,
  MapPin,
  Clock,
  Star,
  ArrowRight,
  Palette,
  Home as HomeIcon,
  CheckCircle,
  Eye,
  Car,
  Menu,
  X,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { requireAuth, getUserId, logout } from "../lib/auth";
import {
  userBookingsApi,
  userDashboardStats,
  userFavoritesApi,
  userProfileApi,
  userTransactionsApi,
} from "@/lib";

import { RefreshCcw } from "lucide-react";


const SERVICE_CARDS = [

  {

    title: "Home Services",

    description:

      "Professional home maintenance and cleaning services.",

    services: [

      "Cleaning",

      "Plumbing",

      "Electrical",

      "Painting",

      "Carpentry",

      "Pest Control",

      "Salon at Home",

      "Sofa Cleaning",

    ],

    path: "/home-services",

    icon: Home,

    color: "blue",

  },

  {

    title: "Machine Services",

    description:

      "Repair and maintenance for appliances and electronics.",

    services: [

      "AC Repair",

      "Washing Machine",

      "Refrigerator",

      "Microwave",

      "TV Repair",

      "Laptop Repair",

      "RO Service",

      "CCTV Installation",

    ],

    path: "/machine-services",

    icon: Settings,

    color: "green",

  },

  {

    title: "Vehicle Services",

    description:

      "Complete vehicle servicing and emergency support.",

    services: [

      "Car Wash",

      "Bike Service",

      "Car Service",

      "Tyre Repair",

      "Battery Replacement",

      "Oil Change",

      "Puncture Repair",

      "Car Detailing",

    ],

    path: "/vehicle-services",

    icon: Car,

    color: "amber",

  },

] as const;

const COLOR_STYLES = {
  blue: { icon: "text-blue-600", panel: "bg-blue-100 group-hover:bg-blue-200" },
  green: {
    icon: "text-green-600",
    panel: "bg-green-100 group-hover:bg-green-200",
  },
  purple: {
    icon: "text-violet-600",
    panel: "bg-violet-100 group-hover:bg-violet-200",
  },
  red: { icon: "text-red-600", panel: "bg-red-100 group-hover:bg-red-200" },
  amber: {
    icon: "text-amber-600",
    panel: "bg-amber-100 group-hover:bg-amber-200",
  },
} as const;

type UserProfile = {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  createdAt?: string;
};

type MeResponse = {
  user: {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    createdAt?: string;
  };
};

type DashboardStats = {
  totalBookings: number;
  amountSpent: number;
  completedServices: number;
  favorites: number;
};

type ServiceItem = {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  price?: string | number;
};

type BookingRecord = {
  _id: string;
  id?: string;
  service: string;
  provider: string;
  date: string;
  price: string;
  status: string;
  raw: Record<string, any>;
};

type TransactionRecord = {
  id: string;
  amount: number;
  date: string;
  status: string;
  description: string;
  method: string;
};

type FavoriteService = {
  id: string;
  name: string;
  category?: string;
  frequency?: string;
  rating?: number;
};

const formatCurrency = (
  amount?: number | string
) => {

  if (!amount) return "₹0";

  if (typeof amount === "string") {

    if (amount.includes("minimum")) {
      return `₹${amount}`;
    }

    const numeric =
      Number(amount);

    return `₹${numeric}`;
  }

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }
  ).format(amount);
};

const formatDisplayDate = (value?: string) => {
  if (!value) return "Date to be confirmed";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};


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
  if (current < end) {

    while (current < end) {

      const next =
        current + 1;

      slots.push({

        id: `${current}`,

        label:
          `${formatHour(current)} - ${formatHour(next)}`,

        startHour:
          current % 24,

      });

      current++;
    }
  }

  // OVERNIGHT
  else {

    while (current < 24) {

      const next =
        (current + 1) % 24;

      slots.push({

        id: `${current}`,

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

        id: `${current}`,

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

const normalizeBooking = (booking: any): BookingRecord => {
  const serviceDoc = booking?.serviceId;
  const providerDoc = booking?.providerId;
  const serviceTitle =
    serviceDoc?.title ||
    booking?.serviceName ||
    booking?.category ||
    "Service Request";
  const providerName =
    providerDoc?.providerProfile?.companyName ||
    providerDoc?.name ||
    booking?.providerName ||
    "Provider assigned after confirmation";

  return {
    _id: booking._id,
    id: booking._id,
    service: serviceTitle,
    provider: providerName,
    date: formatDisplayDate(booking?.date),
    price: formatCurrency(

      booking?.status === "completed"

        ? booking?.paymentDetails?.total ||

        serviceDoc?.price ||

        booking?.amount ||

        0

        : serviceDoc?.price ||

        booking?.amount ||

        0

    ), status: String(booking?.status ?? "pending").toLowerCase(),
    raw: booking,
  };
};

const normalizeTransaction = (tx: any): TransactionRecord => ({
  id: String(tx?.id ?? tx?._id ?? "transaction"),
  amount: Number(tx?.amount ?? 0),
  date: formatDisplayDate(tx?.date),
  status: String(tx?.status ?? "success"),
  description: tx?.description || "Service payment",
  method: tx?.method || "Online",
});

const normalizeFavorite = (favorite: any): FavoriteService => ({
  id: String(favorite?.id ?? favorite?._id ?? favorite?.name ?? "favorite"),
  name: favorite?.name || favorite?.service || "Favorite service",
  category: favorite?.service || favorite?.category || "General",
  frequency: favorite?.frequency || "Saved for quick access",
  rating: Number(favorite?.rating ?? 0),
});

const personNameRegex = /^[A-Za-z\s.'-]+$/;

export default function UserDashboard() {
  const [searchParams] = useSearchParams();

  // Auth & User State
  const [userId, setUserId] = useState("");

  const [nearbyProviders, setNearbyProviders] = useState<any[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");

  // UI State
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") ?? "overview",
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Data State
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  // const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    totalBookings: 0,
    amountSpent: 0,
    completedServices: 0,
    favorites: 0,
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [originalProfile, setOriginalProfile] = useState<UserProfile | null>(
    null,
  );
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [profileErrors, setProfileErrors] = useState({
    name: "",
  });
  const [recentBookings, setRecentBookings] = useState<BookingRecord[]>([]);
  const [userTransactions, setUserTransactions] = useState<TransactionRecord[]>(
    [],
  );
  const [favoriteServices, setFavoriteServices] = useState<FavoriteService[]>(
    [],
  );

  // Dialog State
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(
    null,
  );
  const [isEditingBooking, setIsEditingBooking] = useState(false);
  const [editForm, setEditForm] = useState({
    date: "",
    notes: "",
    fullAddress: "",
    timeSlot: "",
    isUrgent: false,
  });
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [schedule, setSchedule] = useState({ date: "", time: "" });
  const [addPayOpen, setAddPayOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [kycOpen, setKycOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [showForgotOption, setShowForgotOption] = useState(false);

  // Preferences
  const [defaultMethod, setDefaultMethod] = useState("upi");
  const [currency, setCurrency] = useState("INR");
  const [notifSMS, setNotifSMS] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifApp, setNotifApp] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Authentication
  useEffect(() => {
    requireAuth("/login-user");
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setUserId(user.id || getUserId());
    } else {
      const storedUserId = getUserId();
      if (storedUserId) setUserId(storedUserId);
    }
  }, []);

  // const fetchServices = useCallback(async () => {
  //   try {
  //     const data = await api.get<ServiceItem[]>("/services");
  //     setServices(Array.isArray(data) ? data : []);
  //   } catch (err) {
  //     console.error("Failed to fetch services", err);
  //   }
  // }, []);

  const fetchServices = useCallback(async () => {

    try {

      navigator.geolocation.getCurrentPosition(

        async (position) => {

          try {

            const latitude =
              position.coords.latitude;

            const longitude =
              position.coords.longitude;

            console.log(
              "USER LOCATION:",
              latitude,
              longitude
            );

            const data =
              await api.get<ServiceItem[]>(

                `/services/nearby?lat=${latitude}&lng=${longitude}`

              );

            console.log(
              "NEARBY SERVICES:",
              data
            );

            setServices(
              Array.isArray(data)
                ? data
                : []
            );

          } catch (error) {

            console.error(
              "Nearby API Error:",
              error
            );

            // FALLBACK

            const fallbackData =
              await api.get<ServiceItem[]>(
                "/services"
              );

            setServices(
              Array.isArray(fallbackData)
                ? fallbackData
                : []
            );
          }
        },

        async (geoError) => {

          console.error(
            "Geolocation Error:",
            geoError
          );

          // FALLBACK IF GPS FAILS

          const fallbackData =
            await api.get<ServiceItem[]>(
              "/services"
            );

          setServices(
            Array.isArray(fallbackData)
              ? fallbackData
              : []
          );
        },

        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );

    } catch (err) {

      console.error(
        "Failed to fetch services",
        err
      );
    }

  }, []);

  const fetchCategories =
    useCallback(async () => {

      try {

        const data =
          await api.get<any[]>(
            "/admin/public/categories"
          );

        setCategories(
          Array.isArray(data)
            ? data.filter(
              (c) => c.isActive
            )
            : []
        );

      } catch (error) {

        console.log(
          "Failed to fetch categories",
          error
        );
      }

    }, []);

  // Sync active tab with URL
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && tab !== activeTab) setActiveTab(tab);
  }, [searchParams]);

  // Fetch services on tab change
  useEffect(() => {
    if (activeTab === "services") {
      // setSearchTerm("");
      setFilterCategory("all");
      fetchServices();
      fetchCategories();
    }
  }, [activeTab, fetchServices]);

  // Fetch user data when userId is available
  useEffect(() => {
    if (!userId) return;
    fetchDashboardData();
  }, [userId]);

  useEffect(() => {
    const handleServicesUpdated = () => {
      fetchServices();
    };

    window.addEventListener("services-updated", handleServicesUpdated);
    window.addEventListener("focus", handleServicesUpdated);

    return () => {
      window.removeEventListener("services-updated", handleServicesUpdated);
      window.removeEventListener("focus", handleServicesUpdated);
    };
  }, [fetchServices]);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [stats, profile, bookings, transactions, favorites] =
        await Promise.all([
          userDashboardStats(userId),
          userProfileApi(userId),
          userBookingsApi(userId),
          userTransactionsApi(userId),
          userFavoritesApi(userId),
        ]);

      setUserProfile(profile);
      setOriginalProfile(profile);
      setProfileForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        address: profile.address || "",
      });
      const normalizedBookings = Array.isArray(bookings)
        ? bookings.map(normalizeBooking)
        : [];
      const normalizedTransactions = Array.isArray(transactions)
        ? transactions.map(normalizeTransaction)
        : [];
      const normalizedFavorites = Array.isArray(favorites)
        ? favorites.map(normalizeFavorite)
        : [];

      setRecentBookings(
        normalizedBookings.sort(
          (a: any, b: any) =>
            new Date(
              b.raw?.createdAt || 0
            ).getTime() -
            new Date(
              a.raw?.createdAt || 0
            ).getTime()
        )
      );
      setUserTransactions(normalizedTransactions);
      setFavoriteServices(normalizedFavorites);
      setFavoriteIds(

        normalizedFavorites.map(
          (fav) => fav.id
        )

      );
      setDashboardStats({
        ...stats,
        favorites: normalizedFavorites.length,
      });
    } catch (error) {
      console.error("Failed to fetch dashboard data", error);
    }
  }, [userId]);

  const handleEditBooking = async (booking) => {

    setSelectedBooking(booking);

    setEditForm({
      date: booking.raw?.date

        ? new Date(
          new Date(
            booking.raw.date
          ).getTime() -

          new Date()
            .getTimezoneOffset() *
          60000
        )
          .toISOString()
          .split("T")[0]

        : "",

      notes: booking.raw?.notes || "",
      fullAddress:
        booking.raw?.fullAddress || "",
      timeSlot:
        booking.raw?.timeSlot || "",
      isUrgent:
        booking.raw?.isUrgent || false,
    });

    console.log("BOOKING RAW", booking.raw);

    try {
      console.log("BOOKING RAW", booking.raw);

      const data =
        await api.get<any[]>(
          `/provider/nearby?category=${booking.raw?.category}&location=${booking.raw?.location}`);

      setNearbyProviders(data);

      setSelectedProvider(
        booking.raw?.providerId?._id ||
        booking.raw?.providerId ||
        ""
      );

    } catch (error) {

      console.log(
        "Failed to fetch providers",
        error
      );
    }

    setIsEditingBooking(true);

    setBookingDialogOpen(true);
  };

  const handleDeleteBooking = async (booking) => {
    if (!window.confirm("Are you sure you want to cancel this booking?"))
      return;
    try {
      await api.delete(`/bookings/${booking._id}`);
      alert("Booking cancelled");
      await fetchDashboardData();
    } catch (err) {
      console.error("Failed to delete booking", err);
      alert("Cancellation failed");
    }
  };

  const handleProfileInputChange = (field, value) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }));
    if (field === "name") {
      setProfileErrors((prev) => ({ ...prev, name: "" }));
    }
  };

  const handleProfileSave = async () => {
    if (!userId) return;
    const trimmedName = profileForm.name.trim();

    if (!trimmedName) {
      setProfileErrors({ name: "Name is required" });
      return;
    }

    if (!personNameRegex.test(trimmedName)) {
      setProfileErrors({
        name: "Name should contain letters only, not numbers",
      });
      return;
    }

    try {
      setIsSavingProfile(true);
      setProfileErrors({ name: "" });
      const updated = await api.put<UserProfile>(
        `/user/profile/${userId}`,
        { ...profileForm, name: trimmedName },
      );
      setUserProfile(updated);
      setOriginalProfile(updated);
      alert("Profile updated successfully");
      setIsEditingProfile(false);
    } catch (error) {
      console.error("Failed to update profile", error);
      alert("Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!userId) return;
    setPasswordError("");
    setShowForgotOption(false);

    if (newPassword !== confirmPassword) {
      alert("New passwords don't match");
      return;
    }
    if (!currentPassword || !newPassword) {
      alert("Please fill out all fields");
      return;
    }

    try {
      setIsChangingPassword(true);
      await api.post(`/user/change-password/${userId}`, {
        currentPassword,
        newPassword,
      });
      alert("Password changed successfully");
      setChangePasswordOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Failed to change password", err);
      const message =
        err instanceof Error ? err.message : "Failed to change password";
      if (message.includes("Current password incorrect")) {
        setPasswordError("Current password is incorrect.");
        setShowForgotOption(true);
      } else {
        alert("Failed to change password");
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  const resetProfileForm = () => {
    if (!originalProfile) return;
    setProfileForm({
      name: originalProfile.name || "",
      email: originalProfile.email || "",
      phone: originalProfile.phone || "",
      address: originalProfile.address || "",
    });
    setProfileErrors({ name: "" });
  };

  const hasProfileChanges = () => {
    if (!originalProfile) return false;
    return (
      profileForm.name !== (originalProfile.name || "") ||
      profileForm.email !== (originalProfile.email || "") ||
      profileForm.phone !== (originalProfile.phone || "") ||
      profileForm.address !== (originalProfile.address || "")
    );
  };

  const navigateTo = (path) => {
    window.location.href = path;
  };

  const handleFavoriteRebook = (serviceName) => {
    navigateTo(`/book-service?service=${encodeURIComponent(serviceName)}`);
  };

  const uniqueCategories = [
    ...new Set(services.map((s) => s.category).filter(Boolean)),
  ];
  const displayedCategories = uniqueCategories.filter(
    (c) => filterCategory === "all" || c === filterCategory,
  );

  const profileChecklist = [
    { key: "name", label: "Full name", value: userProfile?.name },
    { key: "email", label: "Email", value: userProfile?.email },
    { key: "phone", label: "Phone number", value: userProfile?.phone },
    { key: "address", label: "Address", value: userProfile?.address },
  ];
  const completedProfileFields = profileChecklist.filter((item) =>
    item.value?.trim(),
  ).length;
  const profileCompletion = Math.round(
    (completedProfileFields / profileChecklist.length) * 100,
  );
  const missingProfileFields = profileChecklist.filter(
    (item) => !item.value?.trim(),
  );

  // Tab Components
  const TabTriggerItem = ({ value, icon: Icon, label }) => (
    <TabsTrigger
      value={value}
      className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2"
    >
      <Icon className="h-5 w-5" />
      <span className="text-xs sm:text-sm hidden sm:inline">{label}</span>
    </TabsTrigger>
  );

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <Icon
            className={`h-8 w-8 ${COLOR_STYLES[color]?.icon ?? COLOR_STYLES.blue.icon}`}
          />
        </div>
      </CardContent>
    </Card>
  );

  const QuickActionCard = ({ title, description, services, path, icon: Icon, color }) => (
    <Card className="hover:shadow-lg transition-shadow group">
      <CardContent className="p-6 text-center">
        <div
          className={`p-3 rounded-lg inline-block mb-4 transition-colors ${COLOR_STYLES[color]?.panel ?? COLOR_STYLES.blue.panel}`}
        >
          <Icon
            className={`h-8 w-8 ${COLOR_STYLES[color]?.icon ?? COLOR_STYLES.blue.icon}`}
          />
        </div>
        <h3 className="font-semibold mb-2 text-lg">{title}</h3>
        <p className="text-sm text-muted-foreground mb-4">

          {description}

        </p>

        <div className="flex flex-wrap gap-2 justify-center mb-4">

          {services
            .slice(0, 8)
            .map((service) => (

              <span

                key={service}

                className={`text-xs px-2 py-1 rounded-full font-medium

              ${color === "blue"

                    ? "bg-blue-100 text-blue-700"

                    : color === "green"

                      ? "bg-green-100 text-green-700"

                      : "bg-amber-100 text-amber-700"

                  }`}

              >

                {service}

              </span>

            ))}

        </div>

      </CardContent>
    </Card>
  );

  const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return { label: "Completed", className: "bg-green-500 text-white" };

      case "accepted":
        return { label: "Accepted", className: "bg-blue-500 text-white" };

      case "pending":
        return { label: "Pending", className: "bg-yellow-500 text-black" };

      case "cancelled":
      case "rejected":
        return { label: "Rejected", className: "bg-red-500 text-white" };

      default:
        return { label: status, className: "bg-gray-400 text-white" };
    }
  };

  const BookingItem = ({ booking, onEdit, onDelete, onView }) => {

    const statusInfo = getStatusStyle(booking.status); // ✅ FIXED

    const isUrgent = booking.raw?.isUrgent;



    return (
      <div
        className={`flex items-center justify-between p-4 border rounded-lg 
        ${booking.raw?.isUrgent ? "border-red-500 bg-red-50" : ""}
      `}
      >      <div className="flex-1">
          <h4 className="font-medium">{booking.service}
            {isUrgent && (
              <Badge className="bg-red-600 text-white text-xs">
                Urgent
              </Badge>
            )}

          </h4>
          <div className="flex items-center text-sm text-muted-foreground mt-1">
            <MapPin className="h-3 w-3 mr-1" />
            {booking.provider}
            <Clock className="h-3 w-3 ml-3 mr-1" />
            {booking.date}
          </div>
        </div>



        <div className="flex items-center space-x-3">
          <div className="text-right">
            <div className="font-medium">{booking.price}</div>

            <Badge className={statusInfo.className}>
              {statusInfo.label}
            </Badge>
          </div>

          {booking.status === "pending" ? (
            <>
              <Button size="sm" variant="outline" onClick={() => onEdit(booking)}>
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDelete(booking)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => onView(booking)}>
              View Details
            </Button>
          )}
        </div>
      </div>
    );
  };

  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("user") || "{}"
  );

  console.log(user);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-blue-50 to-background">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-primary rounded-lg">
              <Home className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-foreground">
              ServiceFlow
            </h1>
          </div>


          <Badge
            variant="outline"
            className="text-blue-600 border-blue-200 md:hidden"
          >
            <User className="h-3 w-3 mr-1" />
            User Account
          </Badge>

          <div className="hidden md:flex items-center space-x-4">
            <Badge variant="outline" className="text-blue-600 border-blue-200">
              <User className="h-3 w-3 mr-1" />
              User Account
            </Badge>
            {user?.role === "admin" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigateTo("/admin-dashboard")}
              >
                Admin Panel
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => navigateTo("/")}>
              Home
            </Button>
            <Button variant="outline" size="sm" onClick={() => logout()}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>

          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-border bg-white px-4 pb-4 space-y-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => navigateTo("/")}
            >
              Home
            </Button>

            {user?.role === "admin" && (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => navigateTo("/admin-dashboard")}
              >
                Admin Panel
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => logout()}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        )}
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">

          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {userProfile?.name || 'User'}!
          </h1>

          <p className="text-muted-foreground">Manage your bookings and stay on top of every service request</p>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-5 gap-1">
            <TabTriggerItem value="overview" icon={HomeIcon} label="Overview" />
            <TabTriggerItem value="services" icon={Settings} label="Services" />
            <TabTriggerItem value="bookings" icon={Calendar} label="Bookings" />
            <TabTriggerItem value="payments" icon={Receipt} label="Payments" />
            <TabTriggerItem value="profile" icon={User} label="Profile" />
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                title="Total Bookings"
                value={dashboardStats.totalBookings}
                icon={Calendar}
                color="blue"
              />
              <StatCard
                title="Amount Spent"
                value={formatCurrency(dashboardStats.amountSpent)}
                icon={Receipt}
                color="green"
              />
              <StatCard
                title="Completed Services"
                value={dashboardStats.completedServices}
                icon={CheckCircle}
                color="purple"
              />
              <StatCard
                title="Favorites"
                value={favoriteServices.length}
                icon={Heart}
                color="red"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {SERVICE_CARDS.map((card, idx) => (
                <QuickActionCard key={idx} {...card} />
              ))}
            </div>

            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>
                  Manage your schedule, bookings, and payments instantly
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* <Button variant="outline" onClick={() => setScheduleOpen(true)}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Update Schedule
                </Button> */}
                <Button
                  variant="outline"
                  onClick={() => setActiveTab("bookings")}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Manage Bookings
                </Button>
                <Button
                  variant="outline"

                  disabled={
                    recentBookings.length === 0
                  }

                  onClick={() => {

                    const latestBooking =
                      recentBookings[0];

                    if (!latestBooking?._id) {

                      alert(
                        "No booking available"
                      );

                      return;
                    }

                    navigateTo(

                      `/track-booking?booking=${latestBooking._id}`

                    );
                  }}
                >

                  <MapPin className="h-4 w-4 mr-2" />

                  Track Booking

                </Button>
                <Button
                  variant="outline"

                  disabled={
                    recentBookings.length === 0
                  }

                  onClick={() => {

                    const latestBooking =
                      recentBookings[0];

                    if (!latestBooking?._id) {

                      alert(
                        "No payments available"
                      );

                      return;
                    }

                    navigateTo(

                      `/booking-confirmation?booking=${latestBooking._id}`

                    );
                  }}
                >

                  <Receipt className="h-4 w-4 mr-2" />

                  View Payments

                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Bookings</CardTitle>
                <CardDescription>Your latest service requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentBookings.slice(0, 3).map((booking) => (
                    <BookingItem
                      key={booking._id}
                      booking={booking}
                      onEdit={handleEditBooking}
                      onDelete={handleDeleteBooking}
                      onView={(b) => {
                        setSelectedBooking(b);
                        setIsEditingBooking(false);
                        setBookingDialogOpen(true);
                      }}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Services Tab */}
          <TabsContent value="services">
            {services.length > 0 ? (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">
                      All Services
                    </h2>
                    <p className="text-muted-foreground">
                      Explore all available services with detailed information
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    {/* <Input
                      placeholder="Search services..."
                      className="sm:w-64"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    /> */}
                    <Select
                      value={filterCategory}
                      onValueChange={setFilterCategory}
                    >
                      <SelectTrigger className="sm:w-48">
                        <SelectValue placeholder="Filter by category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat._id} value={cat.name}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {displayedCategories.map((cat) => (
                  <Card key={cat}>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <HomeIcon className="h-5 w-5 mr-2 text-green-600" />
                        {cat}
                      </CardTitle>
                      <CardDescription>Services in {cat}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {services
                          // .filter(
                          //   (s) =>
                          //     s.category === cat &&
                          //     ((s.title || "")
                          //       .toLowerCase()
                          //       .includes(searchTerm.toLowerCase()) ||
                          //       (s.description || "")
                          //         .toLowerCase()
                          //         .includes(searchTerm.toLowerCase())),)
                          .filter(
                            (s) => s.category === cat
                          )


                          .map((s) => (
                            <Card
                              key={s._id}
                              className="hover:shadow-lg transition-shadow"
                            >
                              <CardContent className="p-4">
                                <div className="flex justify-between items-start mb-2">

                                  <div className="font-semibold">

                                    {s.title}

                                  </div>

                                  <div className="flex items-center gap-2">

                                    <Button

                                      size="icon"

                                      variant="ghost"

                                      className="h-8 w-8"

                                      onClick={async () => {

                                        try {

                                          const response =
                                            await api.post(

                                              `/services/${s._id}/favorite`,

                                              {}

                                            );

                                          setFavoriteIds(
                                            (response as any).favorites || []
                                          );

                                        } catch (error) {

                                          console.log(error);
                                        }
                                      }}
                                    >

                                      <Heart

                                        className={`h-4 w-4 ${favoriteIds.includes(
                                          s._id
                                        )

                                            ? "fill-red-500 text-red-500"

                                            : "text-gray-400"

                                          }`}
                                      />

                                    </Button>

                                    {s.price && (

                                      <Badge
                                        variant="outline"
                                        className="text-xs"
                                      >

                                        {formatCurrency(s.price)}

                                      </Badge>

                                    )}

                                  </div>

                                </div>
                                <p className="text-xs text-muted-foreground mb-3">
                                  {s.description}
                                </p>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    navigate(
                                      `/book-service?serviceId=${s._id}`
                                    )
                                  }
                                >
                                  Book Now
                                </Button>
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center text-sm text-muted-foreground">
                Loading services...
              </div>
            )}
          </TabsContent>

          {/* Bookings Tab */}
          <TabsContent value="bookings">
            <Card>
              <CardHeader>
                <CardTitle>All Bookings</CardTitle>
                <CardDescription>
                  Complete history of your service bookings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentBookings.map((booking) => (
                    <BookingItem
                      key={booking._id}
                      booking={booking}
                      onEdit={handleEditBooking}
                      onDelete={handleDeleteBooking}
                      onView={(b) => {
                        setSelectedBooking(b);
                        setIsEditingBooking(false);
                        setBookingDialogOpen(true);
                      }}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">

            <div className="space-y-6">

              {recentBookings
                .filter(

                  (booking) =>

                    booking.raw
                      ?.paymentDetails
                      ?.total

                )

                .map((booking) => (

                  <Card
                    key={booking._id}
                  >

                    <CardContent className="p-5">

                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                        <div className="space-y-2">

                          <div className="flex items-center gap-2">

                            <h3 className="font-semibold text-lg">

                              {
                                booking.raw?.serviceTitle}

                            </h3>

                            <Badge
                              variant={

                                booking.raw
                                  ?.paymentDetails
                                  ?.paymentStatus ===
                                  "paid"

                                  ? "default"

                                  : "secondary"
                              }
                            >

                              {
                                booking.raw
                                  ?.paymentDetails
                                  ?.paymentStatus
                              }

                            </Badge>

                          </div>

                          <p className="text-sm text-muted-foreground">

                            Booking Date:

                            {" "}

                            {

                              booking.raw?.date

                                ? new Date(
                                  booking.raw.date
                                ).toLocaleDateString(
                                  "en-IN"
                                )

                                : "N/A"

                            }

                          </p>

                          <p className="text-sm text-muted-foreground">

                            Time Slot:

                            {" "}

                            {
                              booking.raw?.timeSlot
                            }

                          </p>

                          <p className="text-sm text-muted-foreground">

                            Payment Method:

                            {" "}

                            {

                              booking.raw
                                ?.paymentDetails
                                ?.selectedPaymentMethod ||

                              "Pending"

                            }

                          </p>

                        </div>

                        <div className="text-right space-y-3">

                          <div>

                            <p className="text-sm text-muted-foreground">
                              Total Amount
                            </p>

                            <h2 className="text-2xl font-bold">

                              ₹

                              {

                                booking.raw
                                  ?.paymentDetails
                                  ?.total

                              }

                            </h2>

                          </div>

                          <div className="flex gap-2 justify-end">

                            <Button

                              variant="outline"

                              onClick={() =>

                                navigateTo(

                                  `/booking-confirmation?booking=${booking._id}`

                                )

                              }
                            >

                              View Payment

                            </Button>

                            <Button

                              variant="outline"

                              onClick={() =>

                                navigateTo(

                                  `/invoice/${booking._id}`

                                )

                              }

                            >

                              Download Invoice

                            </Button>


                            {

                              booking.raw
                                ?.paymentDetails
                                ?.paymentStatus !==
                              "paid" && (

                                <Button

                                  onClick={() =>

                                    navigateTo(

                                      `/booking-confirmation?booking=${booking._id}`

                                    )

                                  }
                                >

                                  Pay Now

                                </Button>

                              )

                            }

                          </div>

                        </div>

                      </div>

                    </CardContent>

                  </Card>

                ))}

              {

                recentBookings.filter(

                  (booking) =>

                    booking.raw
                      ?.paymentDetails
                      ?.total

                ).length === 0 && (

                  <Card>

                    <CardContent className="py-10 text-center text-muted-foreground">

                      No payment records found

                    </CardContent>

                  </Card>

                )

              }

            </div>

          </TabsContent>

          {/* Profile Tab - Simplified for brevity, similar structure as original but cleaned */}
          {/* Profile Tab */}
          <TabsContent value="profile">

            <div className="max-w-5xl mx-auto">

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* LEFT SIDE */}

                <Card className="lg:col-span-2">

                  <CardHeader>

                    <CardTitle>
                      My Profile
                    </CardTitle>

                    <CardDescription>
                      Manage your account information
                    </CardDescription>

                  </CardHeader>

                  <CardContent className="space-y-6">

                    {/* USER INFO */}

                    <div className="flex items-center gap-5">

                      <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">

                        {
                          (
                            userProfile?.name?.[0] ||
                            "U"
                          ).toUpperCase()
                        }

                      </div>

                      <div className="space-y-1">

                        <h2 className="text-2xl font-semibold">

                          {
                            userProfile?.name ||
                            "User"
                          }

                        </h2>

                        <p className="text-muted-foreground">

                          {
                            userProfile?.email ||
                            "Email not available"
                          }

                        </p>

                        <p className="text-muted-foreground">

                          {
                            userProfile?.phone ||
                            "Phone not available"
                          }

                        </p>

                      </div>

                    </div>

                    {/* STATS */}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                      <div className="border rounded-xl p-4 text-center">

                        <div className="text-2xl font-bold">

                          {
                            dashboardStats.totalBookings
                          }

                        </div>

                        <div className="text-sm text-muted-foreground">

                          Total Bookings

                        </div>

                      </div>

                      <div className="border rounded-xl p-4 text-center">

                        <div className="text-2xl font-bold">

                          {
                            dashboardStats.completedServices
                          }

                        </div>

                        <div className="text-sm text-muted-foreground">

                          Completed

                        </div>

                      </div>

                      <div className="border rounded-xl p-4 text-center">

                        <div className="text-2xl font-bold">

                          {
                            recentBookings.filter(
                              (booking) =>

                                booking.status ===
                                "pending"

                            ).length
                          }

                        </div>

                        <div className="text-sm text-muted-foreground">

                          Pending

                        </div>

                      </div>

                      <div className="border rounded-xl p-4 text-center">

                        <div className="text-2xl font-bold">

                          {
                            userProfile?.createdAt

                              ? new Date(
                                userProfile.createdAt
                              ).getFullYear()

                              : "N/A"
                          }

                        </div>

                        <div className="text-sm text-muted-foreground">

                          Member Since

                        </div>

                      </div>

                    </div>

                    {/* ADDRESS */}

                    <div className="border rounded-xl p-5">

                      <h3 className="font-semibold mb-2">

                        Saved Address

                      </h3>

                      <p className="text-muted-foreground">

                        {
                          userProfile?.address ||
                          "No address added"
                        }

                      </p>

                    </div>

                    {/* EDIT PROFILE */}

                    {isEditingProfile && (

                      <div className="border rounded-xl p-5 space-y-4">

                        <h3 className="font-semibold">

                          Edit Profile

                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                          <Input
                            placeholder="Name"
                            value={profileForm.name}
                            onChange={(e) =>
                              handleProfileInputChange(
                                "name",
                                e.target.value
                              )
                            }
                          />

                          <Input
                            placeholder="Email"
                            value={profileForm.email}
                            onChange={(e) =>
                              handleProfileInputChange(
                                "email",
                                e.target.value
                              )
                            }
                          />

                          <Input
                            placeholder="Phone"
                            value={profileForm.phone}
                            onChange={(e) =>
                              handleProfileInputChange(
                                "phone",
                                e.target.value
                              )
                            }
                          />

                          <Input
                            placeholder="Address"
                            value={profileForm.address}
                            onChange={(e) =>
                              handleProfileInputChange(
                                "address",
                                e.target.value
                              )
                            }
                          />

                        </div>

                        <div className="flex justify-end gap-2">

                          <Button
                            variant="outline"
                            onClick={() => {

                              resetProfileForm();

                              setIsEditingProfile(
                                false
                              );
                            }}
                          >

                            Cancel

                          </Button>

                          <Button
                            onClick={
                              handleProfileSave
                            }
                          >

                            {
                              isSavingProfile

                                ? "Saving..."

                                : "Save Changes"
                            }

                          </Button>

                        </div>

                      </div>

                    )}

                  </CardContent>

                </Card>

                {/* RIGHT SIDE */}

                <div className="space-y-6">

                  {/* ACCOUNT ACTIONS */}

                  <Card>

                    <CardHeader>

                      <CardTitle>
                        Account Actions
                      </CardTitle>

                    </CardHeader>

                    <CardContent className="space-y-3">

                      {!isEditingProfile ? (

                        <Button
                          variant="outline"
                          className="w-full"

                          onClick={() =>

                            setIsEditingProfile(
                              true
                            )

                          }
                        >

                          Edit Profile

                        </Button>

                      ) : (

                        <Button
                          variant="outline"
                          className="w-full"

                          onClick={() => {

                            resetProfileForm();

                            setIsEditingProfile(
                              false
                            );
                          }}
                        >

                          Cancel Edit

                        </Button>

                      )}

                      <Button
                        variant="outline"
                        className="w-full"

                        onClick={() =>

                          setChangePasswordOpen(
                            true
                          )

                        }
                      >

                        Change Password

                      </Button>

                      <Button
                        variant="destructive"
                        className="w-full"

                        onClick={logout}
                      >

                        Logout

                      </Button>

                    </CardContent>

                  </Card>

                  {/* PAYMENT METHODS */}

                  <Card>

                    <CardHeader>

                      <CardTitle>
                        Payment Methods
                      </CardTitle>

                    </CardHeader>

                    <CardContent className="space-y-3">

                      <Button
                        variant="outline"
                        className="w-full"

                        onClick={() =>

                          setAddPayOpen(true)

                        }
                      >

                        Add / Manage Payments

                      </Button>

                      <div className="text-sm text-muted-foreground">

                        Securely manage your payment methods.

                      </div>

                    </CardContent>

                  </Card>

                </div>

              </div>

            </div>

          </TabsContent>
        </Tabs>

        {/* Booking Details Dialog */}
        <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {isEditingBooking ? "Edit Booking" : "Booking Details"}
              </DialogTitle>
              <DialogDescription>
                {isEditingBooking
                  ? "Modify your booking"
                  : "Complete information about your booking"}
              </DialogDescription>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-2">
                {isEditingBooking ? (
                  <>
                    <div>
                      <Label htmlFor="edit-date">Date</Label>
                      <Input
                        id="edit-date"
                        type="date"
                        value={editForm.date}
                        onChange={(e) =>
                          setEditForm({ ...editForm, date: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-time">Time Slot</Label>
                      <Select
                        value={editForm.timeSlot}
                        onValueChange={(value) =>
                          setEditForm({
                            ...editForm,
                            timeSlot: value,
                          })
                        }
                      >

                        <SelectTrigger>
                          <SelectValue placeholder="Select time slot" />
                        </SelectTrigger>

                        <SelectContent>

                          {getTimeSlots(

                            selectedBooking?.raw?.serviceId
                              ?.availabilityFrom || "08:00",

                            selectedBooking?.raw?.serviceId
                              ?.availabilityTo || "20:00"

                          ).map((slot) => (

                            <SelectItem
                              key={slot.id}
                              value={slot.label}
                            >

                              {slot.label}

                            </SelectItem>

                          ))}

                        </SelectContent>

                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="edit-address">Address</Label>
                      <Input
                        id="edit-address"
                        value={editForm.fullAddress}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            fullAddress: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={editForm.isUrgent}
                        onCheckedChange={(val) =>
                          setEditForm({ ...editForm, isUrgent: val })
                        }
                      />
                      <span>Urgent</span>
                    </div>
                    <div>
                      <Label htmlFor="edit-notes">Notes</Label>
                      <Input
                        id="edit-notes"
                        value={editForm.notes}
                        onChange={(e) =>
                          setEditForm({ ...editForm, notes: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <Label>
                        Change Provider
                      </Label>

                      <Select
                        value={selectedProvider}
                        onValueChange={
                          setSelectedProvider
                        }
                      >

                        <SelectTrigger>
                          <SelectValue placeholder="Select provider" />
                        </SelectTrigger>

                        <SelectContent>

                          {nearbyProviders.map(
                            (provider) => (

                              <SelectItem
                                key={provider._id}
                                value={provider._id}
                              >
                                {provider.name}
                              </SelectItem>
                            )
                          )}

                        </SelectContent>

                      </Select>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setBookingDialogOpen(false);
                          setIsEditingBooking(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={async () => {
                          try {
                            await api.put(`/bookings/${selectedBooking.id}`,
                              {
                                date: editForm.date,
                                notes: editForm.notes,
                                fullAddress:
                                  editForm.fullAddress,
                                timeSlot:
                                  editForm.timeSlot,
                                isUrgent:
                                  editForm.isUrgent,

                                providerId:
                                  selectedProvider,
                              }
                            );
                          } catch (e) {
                            console.error("Edit failed", e);
                            alert("Update failed");
                          } finally {
                            setBookingDialogOpen(false);
                            setIsEditingBooking(false);
                          }
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="font-medium">
                        {selectedBooking.service}
                      </div>
                      <Badge
                        variant={
                          selectedBooking.status === "completed"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {selectedBooking.status === "completed"
                          ? "Completed"
                          : selectedBooking.status}
                      </Badge>
                    </div>

                    {selectedBooking.raw?.isUrgent && (
                      <div className="text-red-600 font-medium text-sm">
                        ⚡ This is an urgent request
                      </div>
                    )}

                    <div className="text-sm text-muted-foreground">
                      Provider: {selectedBooking.provider}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      When: {selectedBooking.date}
                    </div>
                    <div className="text-sm">
                      Price: {selectedBooking.price}
                    </div>
                    <div className="pt-2">
                      <Button className="w-full" asChild>
                        <a
                          href={`/booking-confirmation?booking=${selectedBooking._id}&service=${encodeURIComponent(selectedBooking.service)}`}
                        >
                          Go to Booking Page
                        </a>
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Update Schedule Dialog */}
        <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Update Schedule</DialogTitle>
              <DialogDescription>Set your availability</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="user-sch-date">Date</Label>
                <Input
                  id="user-sch-date"
                  type="date"
                  min={new Date().toISOString().split("T")[0]} // ❌ prevents past dates
                  value={schedule.date}
                  onChange={(e) =>
                    setSchedule({ ...schedule, date: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="user-sch-time">Time</Label>
                <Input
                  id="user-sch-time"
                  type="time"
                  value={schedule.time}
                  onChange={(e) => {
                    const selectedDate = schedule.date;
                    const selectedTime = e.target.value;

                    const now = new Date();
                    const today = now.toISOString().split("T")[0];

                    // ⛔ If selected date is today, block past time
                    if (selectedDate === today) {
                      const currentTime = now.toTimeString().slice(0, 5);

                      if (selectedTime < currentTime) {
                        alert("You cannot select past time");
                        return;
                      }
                    }

                    setSchedule({ ...schedule, time: selectedTime });
                  }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setScheduleOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    setScheduleOpen(false);
                    alert("Schedule updated");
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Payment Method Dialog */}
        <Dialog open={addPayOpen} onOpenChange={setAddPayOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
              <DialogDescription>Save UPI, card, or wallet</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="user-vpa">UPI ID</Label>
                <Input id="user-vpa" placeholder="name@bank" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="user-card">Card Number</Label>
                  <Input id="user-card" placeholder="4111 1111 1111 1111" />
                </div>
                <div>
                  <Label htmlFor="user-cvv">CVV</Label>
                  <Input id="user-cvv" placeholder="123" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="user-exp">Expiry</Label>
                  <Input id="user-exp" placeholder="MM/YY" />
                </div>
                <div>
                  <Label htmlFor="user-name">Name on Card</Label>
                  <Input
                    id="user-name"
                    placeholder={userProfile?.name || "John Doe"}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setAddPayOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    setAddPayOpen(false);
                    alert("Payment method saved");
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* OTP Verification Dialog */}
        {/* <Dialog open={otpOpen} onOpenChange={setOtpOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>OTP Verification</DialogTitle>
              <DialogDescription>
                Enter the 6-digit OTP sent to your device
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="______" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOtpOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    setOtpOpen(false);
                    alert("Verified");
                  }}
                >
                  Verify
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog> */}

        {/* KYC Verification Dialog */}
        {/* <Dialog open={kycOpen} onOpenChange={setKycOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>KYC Verification</DialogTitle>
              <DialogDescription>Provide PAN/Aadhaar details</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="PAN" />
              <Input placeholder="Aadhaar" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setKycOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    setKycOpen(false);
                    alert("KYC submitted");
                  }}
                >
                  Submit
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog> */}

        {/* Invoice Dialog */}
        <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Invoice</DialogTitle>
              <DialogDescription>
                Download your invoice/receipt
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="p-3 border rounded">
                Sample invoice details will appear here.
              </div>
              <Button
                variant="outline"
                size="sm"

                disabled={!selectedBooking?._id}

                onClick={() => {

                  if (!selectedBooking?._id) {

                    alert("No booking selected");

                    return;
                  }

                  navigateTo(

                    `/invoice/${selectedBooking._id}`

                  );
                }}
              >

                Download Invoice

              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Change Password Dialog */}
        <Dialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Change Password</DialogTitle>
              <DialogDescription>
                Enter current and new password
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {passwordError && (
                <div className="text-sm text-red-600">{passwordError}</div>
              )}
              {showForgotOption && (
                <div className="text-sm mt-1">
                  <a
                    href="/forgot-password"
                    className="text-blue-600 underline"
                  >
                    Forgot password?
                  </a>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setChangePasswordOpen(false)}
                  disabled={isChangingPassword}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleChangePassword}
                  disabled={isChangingPassword}
                >
                  {isChangingPassword ? "Changing..." : "Save"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
