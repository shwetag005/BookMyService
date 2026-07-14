console.log("🚀 FILE LOADED - TOP LEVEL");
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getCurrentUser, updateProfile } from "@/lib/api";
import { Pencil } from "lucide-react";
import ProviderGallery from "./ProviderGallery";


import {
  Home,
  Users,
  Briefcase,
  TrendingUp,
  DollarSign,
  Calendar,
  Car,
  Star,
  Settings,
  LogOut,
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  CheckCircle,
  AlertCircle,
  Eye,
  Edit,
  Plus,
  BarChart3,
  Target,
  Award,
  Bell,
  Wallet,
  Receipt,
  User,
  HomeIcon,
  Camera,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { requireAuth, requireRole, getUserId, logout } from "../lib/auth";
import { api } from "@/lib/api";


const PROVIDER_SERVICE_CARDS = [

  {

    title: "Home Service Jobs",

    description:

      "Manage home maintenance and cleaning requests.",

    services: [

      "Cleaning",

      "Plumbing",

      "Electrical",

      "Painting",

      "Carpentry",

      "Pest Control",

      "Deep Cleaning",

      "Sofa Cleaning",

    ],

    icon: Home,

    color: "blue",

  },

  {

    title: "Machine Repair Jobs",

    description:

      "Handle appliance and electronics repair bookings.",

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

    icon: Settings,

    color: "green",

  },

  {

    title: "Vehicle Service Jobs",

    description:

      "Track vehicle servicing and roadside assistance jobs.",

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

    icon: Car,

    color: "amber",

  },

];

type ServiceFormState = {
  name: string;
  description: string;
  category: string;
  price: string;
  location: string;
  availabilityFrom: string;
  availabilityTo: string;

  coordinates: {
    type: "Point";
    coordinates: [number, number];
  };
  status: "active" | "inactive";
};

const personNameRegex = /^[A-Za-z\s.'-]+$/;

export default function ProviderDashboard() {
  console.log("🔥 NEW CODE LOADED");
  // Authentication check
  useEffect(() => {
    requireAuth('/login-provider');
    requireRole('provider', '/login-user');
  }, []);

  const [activeTab, setActiveTab] = useState("overview");
  const providerId = getUserId() || "test-provider-1";

  const [providerStats, setProviderStats] = useState({
    totalJobs: 0,
    earnings: 0,
    rating: 0,
    activeServices: 0
  });
  const [selectedService, setSelectedService] = useState<any | null>(null);
  const [activeCategories, setActiveCategories] = useState<any[]>([]);
  // setAddServiceOpen
  const [addServiceOpen, setAddServiceOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [jobViewOpen, setJobViewOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineNote, setDeclineNote] = useState("");
  const [editServiceOpen, setEditServiceOpen] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [jobActionLoading, setJobActionLoading] = useState(false);
  const [jobs, setJobs] = useState<any[]>([]);
  const [balance, setBalance] = useState(0);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [jobsTab, setJobsTab] = useState<'requested' | 'accepted' | 'rejected'>('requested');
  const [user, setUser] = useState<any>(null);

  // derive pending job notifications
  const requestedJobs = jobs.filter((j) => j.status === 'pending');
  const acceptedJobs = jobs.filter((j) => ['confirmed', 'completed'].includes(j.status));
  const rejectedJobs = jobs.filter((j) => j.status === 'cancelled');
  const pendingCount = requestedJobs.length;
  // const [schedule, setSchedule] = useState({
  //   date: new Date().toISOString().slice(0, 10),
  //   time: new Date().toISOString().slice(11, 16),
  //   location: "",
  //   notes: ""    
  // });
  const [schedule, setSchedule] = useState({
    fromDate: new Date().toISOString().slice(0, 10),
    toDate: new Date().toISOString().slice(0, 10),
    time: new Date().toISOString().slice(11, 16),
    message: "",
    services: [] as string[]
  });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [defaultMethod, setDefaultMethod] = useState("bank");
  const [currency, setCurrency] = useState("INR");
  const [notifSMS, setNotifSMS] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifApp, setNotifApp] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [addPayOpen, setAddPayOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [kycOpen, setKycOpen] = useState(false);
  const [professionalForm, setProfessionalForm] = useState({
    name: "ServiceFlow Provider",
    company: "GreenClean Services",
    skills: "Cleaning, AC Repair, Plumbing",
    certifications: "ISO, Safety",
  });
  const [professionalErrors, setProfessionalErrors] = useState({
    name: "",
  });

  const [editOpen, setEditOpen] = useState(false);

  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    address: "",
    companyName: "",
    experience: "",
    skills: "",
    certifications: ""
  });
  useEffect(() => {
    const fetchUser = async () => {
      const res = await getCurrentUser();
      const u = res.user;

      setUser(u);

      setEditForm({
        name: u.name || "",
        phone: u.phone || "",
        address: u.address || "",
        companyName: u.providerProfile?.companyName || "",
        experience: u.providerProfile?.experience || "",
        skills: (u.providerProfile?.skills || []).join(", "),
        certifications: (u.providerProfile?.certifications || []).join(", ")
      });
    };

    fetchUser();
  }, []);


  useEffect(() => {
    // Fetch stats
    api.get<any>(`/provider/dashboard/${providerId}`).then(data => {
      setProviderStats(data);
    }).catch(err => console.error(err));

    //fetch active categories 
    api.get<any[]>("/admin/public/categories")
      .then((data) => {

        const onlyActive = Array.isArray(data)
          ? data.filter((cat) => cat.isActive)
          : [];

        setActiveCategories(onlyActive);
      })
      .catch((err) => {
        console.error("Failed to load categories", err);
      });

    // Fetch jobs
    api.get<any[]>(`/provider/jobs/${providerId}`).then((data: any[]) => {
      const mapped = data.map((j: any) => ({

        id: j._id || j.id,

        service:
          j.serviceId?.title ||
          j.serviceTitle ||
          'Service',

        customer:
          j.userId?.name ||
          j.customerName ||
          'Customer',

        location:
          j.fullAddress ||
          j.location ||
          'Location',

        phone:
          j.customerPhone ||

          j.userId?.phone ||

          "",

        // IMPORTANT

        date: j.date,

        timeSlot:
          j.timeSlot,

        time:

          new Date(j.date)
            .toLocaleDateString(
              "en-IN"
            ) +

          " • " +

          j.timeSlot,

        status: j.status,

        price:

          '₹' +

          (

            j.paymentDetails
              ?.total ||

            j.estimatedCost ||

            j.serviceId?.price ||

            '0'

          ),

        isUrgent:
          j.isUrgent || false,

        distance: 'Local',

        notes:
          j.notes || '',

        declineNote:
          j.declineNote || '',

        cancelledAt:
          j.cancelledAt
            ? new Date(
              j.cancelledAt
            )
            : undefined

      }));
      setJobs(mapped);

      const paymentHistory =

        data

          .filter(
            (job: any) =>

              job.status ===
              "completed"
          )

          .map((job: any) => ({

            id:
              job._id,

            customer:

              job.customerName ||

              job.userId?.name ||

              "Customer",

            service:

              job.serviceTitle ||

              job.serviceId?.title ||

              "Service",

            amount:

              job.paymentDetails
                ?.total ||

              job.estimatedCost ||

              0,

            paymentMethod:

              job.paymentDetails
                ?.availablePaymentMethods?.[0] ||

              "UPI",

            paymentStatus:

              job.paymentDetails
                ?.paymentStatus ||

              "pending",

            date:

              new Date(job.date)
                .toLocaleDateString(
                  "en-IN"
                ),

          }));

      setTransactions(
        paymentHistory
      );

      const completedPayments =

        data

          .filter(
            (j: any) =>

              j.status ===
              "completed"
          )

          .map((j: any) => ({

            id:
              j._id,

            service:
              j.serviceId?.title ||

              j.serviceTitle ||

              "Service",

            customer:
              j.userId?.name ||

              j.customerName ||

              "Customer",

            amount:

              j.paymentDetails
                ?.total ||

              j.estimatedCost ||

              0,

            date:
              new Date(j.date)
                .toLocaleDateString(
                  "en-IN"
                ),

            method:

              j.paymentDetails
                ?.availablePaymentMethods?.[0] ||

              "UPI",

            status:

              j.paymentDetails
                ?.paymentStatus ||

              "pending",

          }));

      setTransactions(
        completedPayments
      );

    }).catch(err => console.error(err));
  }, [providerId]);

  const renderRatingStars = (rating: number) => {
    const rounded = Math.round(rating * 2) / 2; // round to nearest 0.5
    const fullStars = Math.floor(rounded);
    const halfStar = rounded - fullStars >= 0.5;

    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }).map((_, idx) => {
          const filled = idx < fullStars || (halfStar && idx === fullStars);
          const isHalf = halfStar && idx === fullStars;
          return (
            <Star
              key={idx}
              className={`h-4 w-4 ${filled ? 'text-yellow-500' : 'text-muted-foreground'}`}
              {...(filled ? { fill: 'currentColor' } : {})}
              style={isHalf ? { clipPath: 'inset(0 50% 0 0)' } : undefined}
            />
          );
        })}
        <span className="text-sm font-semibold">{rating.toFixed(1)}/5</span>
      </div>
    );
  };

  const stats = [
    { label: "Total Jobs", value: providerStats.totalJobs.toString(), trend: "+12%", icon: Briefcase, color: "text-blue-600" },
    { label: "This Month Earnings", value: `₹${providerStats.earnings}`, trend: "+18%", icon: DollarSign, color: "text-green-600" },
    { label: "Average Rating", value: providerStats.rating.toString(), trend: "+0.2", icon: Star, color: "text-yellow-600" },
    { label: "Active Services", value: providerStats.activeServices.toString(), trend: "0", icon: Settings, color: "text-purple-600" }
  ];



  /*
  const jobRequests = [
    // ... kept as reference if needed, but replaced by state
  ];
  */

  const parseTimeSlot = (
    slot: string
  ) => {

    if (!slot) return 0;

    const start =
      slot.split("-")[0]
        .trim();

    const [time, meridian] =
      start.split(" ");

    let [hours, minutes] =
      time
        .split(":")
        .map(Number);

    if (
      meridian === "PM" &&
      hours !== 12
    ) {
      hours += 12;
    }

    if (
      meridian === "AM" &&
      hours === 12
    ) {
      hours = 0;
    }

    return (
      hours * 60 + minutes
    );
  };

  const upcomingJobs =

    jobs

      .filter((job: any) => {

        if (
          !job.date ||
          !job.timeSlot
        ) {
          return false;
        }

        const now =
          new Date();

        const today =
          now.toISOString()
            .split("T")[0];

        const currentMinutes =

          now.getHours() * 60 +

          now.getMinutes();

        const jobDate =
          new Date(job.date)
            .toISOString()
            .split("T")[0];

        const slotMinutes =
          parseTimeSlot(
            job.timeSlot
          );

        // ONLY ACCEPTED JOBS

        if (
          ![
            "confirmed",
            "inprogress"
          ].includes(
            job.status
          )
        ) {
          return false;
        }

        // FUTURE DATE

        if (jobDate > today) {
          return true;
        }

        // TODAY FUTURE TIME

        if (
          jobDate === today &&
          slotMinutes >
          currentMinutes
        ) {
          return true;
        }

        return false;
      })

      .sort(
        (a: any, b: any) => {

          const dateA =
            new Date(a.date)
              .getTime();

          const dateB =
            new Date(b.date)
              .getTime();

          if (
            dateA !== dateB
          ) {

            return (
              dateA - dateB
            );
          }

          return (

            parseTimeSlot(
              a.timeSlot
            ) -

            parseTimeSlot(
              b.timeSlot
            )
          );
        }
      );

  // const defaultServices = [
  //   { id: 1, name: "House Deep Cleaning", category: "Cleaning", price: "₹800-1200", status: "active", bookings: 89 },
  //   { id: 2, name: "AC Repair & Service", category: "Appliances", price: "₹600-1500", status: "active", bookings: 67 },
  //   { id: 3, name: "Electrical Installation", category: "Electrical", price: "₹400-1000", status: "active", bookings: 45 },
  //   { id: 4, name: "Pest Control", category: "Home Care", price: "₹1200-2500", status: "paused", bookings: 23 }
  // ];

  const mapServiceToUi = (service: any) => ({
    id: service._id || service.id,
    name: service.title || service.name || "Untitled Service",
    description: service.description || "",
    category: service.category || "General",
    price: typeof service.price === "string" ? service.price : service.price != null ? `Rs ${service.price}` : "Rs 0",
    status: service.status === "paused" ? "inactive" : service.status || "active",
    bookings: service.bookings ?? 0,
  });

  const [servicesState, setServicesState] = useState<any[]>([]);
  const [serviceForm, setServiceForm] = useState<ServiceFormState>({
    name: "",
    description: "",
    category: "",
    price: "",
    location: "",
    availabilityFrom: "",
    availabilityTo: "",

    coordinates: {

      type: "Point",

      coordinates: [0, 0],


    },


    status: "active",
  });

  const [providerCategories, setProviderCategories] = useState<string[]>([]);

  const fetchProviderServices = useCallback(() => {
    if (!providerId) return Promise.resolve();

    return api.get('/services')
      .then((data: any[]) => {
        const providerServices = Array.isArray(data)
          ? data.filter((s) => String(s.providerId) === String(providerId))
          : [];

        setServicesState(
          providerServices
            .sort(
              (a: any, b: any) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .map(mapServiceToUi)
        );
      })
      .catch((err) => {
        console.error('Failed to load services', err);
      });
  }, [providerId]);

  useEffect(() => {
    api.get<any>("/auth/me")
      .then((data) => {
        const profile = data?.user?.providerProfile || {};
        const rawCategories: string[] = Array.isArray(profile.categories) && profile.categories.length
          ? profile.categories
          : profile.category
            ? [profile.category]
            : [];
        const categories = Array.from(new Set(rawCategories.map((c) => String(c).trim()).filter(Boolean)));
        setProviderCategories(categories);
        if (categories.length === 1) {
          setServiceForm((prev) => ({ ...prev, category: categories[0] }));
        }
      })
      .catch(() => {
        // ignore errors; categories are optional
      });

  }, []);

  useEffect(() => {
    fetchProviderServices();
  }, [fetchProviderServices]);

  const handleAccept = (id: string) => {
    api.put(`/bookings/${id}/status`, { status: "confirmed" }).then((updated: any) => {
      setJobs(prev => prev.map(j => j.id === id ? { ...j, status: updated.status } : j));
    });
  };

  const handleDecline = (id: string) => {
    const job = jobs.find((j) => j.id === id);
    setSelectedJob(job);
    setDeclineNote('');
    setDeclineOpen(true);
  };

  const submitDecline = () => {
    if (!selectedJob) return;

    api.put(`/bookings/${selectedJob.id}/status`, { status: "cancelled", note: declineNote })
      .then((updated: any) => {
        setJobs(prev => prev.map(j => j.id === selectedJob.id ? { ...j, status: updated.status, declineNote: updated.declineNote, cancelledAt: updated.cancelledAt ? new Date(updated.cancelledAt) : undefined } : j));
        setDeclineOpen(false);
      })
      .catch(err => {
        console.error('Failed to decline booking', err);
        alert('Failed to decline booking');
      });
  };

  const handleDeleteCancelled = (id: string) => {
    api.delete(`/bookings/${id}`)
      .then(() => {
        setJobs(prev => prev.filter(j => j.id !== id));
      })
      .catch(err => {
        console.error('Failed to delete cancelled booking', err);
        alert('Failed to delete booking');
      });
  };
  const handleCall = (name: string) => { window.location.href = "tel:+911234567890"; };
  const handleChat = (name: string) => { window.location.href = `/ai-service-assistant?with=${encodeURIComponent(name)}`; };
  const handleAddServiceSubmit = () => {
    const name = serviceForm.name.trim();
    const description = serviceForm.description.trim();
    const price = serviceForm.price.trim();
    const category = serviceForm.category;

    // Basic validation
    if (!name || !description || !price || !category) {
      alert("Please fill all fields");
      return;
    }

    const payload = {
      title: name,
      description,
      price: `${price} minimum`,
      category,
      location: serviceForm.location,
      coordinates: serviceForm.coordinates,
      availabilityFrom: serviceForm.availabilityFrom,
      availabilityTo: serviceForm.availabilityTo,
    };

    api.post("/services", payload)
      .then(async () => {
        await fetchProviderServices();
        window.dispatchEvent(new CustomEvent("services-updated"));
      })
      .catch((err) => {
        console.error("Failed to create service", err);
        alert("Error creating service");
      })
      .finally(() => {
        setServiceForm({
          name: "",
          description: "",
          category: "",
          price: "",
          location: "",
          availabilityFrom: "",
          availabilityTo: "",
          coordinates: {

            type: "Point",

            coordinates: [0, 0],

          },
          status: "active",
        });

        setAddServiceOpen(false);
      });
  };
  const handleEditServiceSubmit = () => {
    if (!selectedService) return;

    const title = String(selectedService.name || "").trim();
    const category = String(selectedService.category || "").trim();
    const price = String(selectedService.price || "").trim();

    if (!title || !category || !price) {
      alert("Please fill all required fields");
      return;
    }

    const payload = {
      title,
      description: String(selectedService.description || "").trim(),
      category,
      price: `₹{price.replace("minimum", "")} minimum`,
    };

    api.put(`/services/${selectedService.id}`, payload)
      .then(async () => {
        await fetchProviderServices();
        window.dispatchEvent(new CustomEvent("services-updated"));
        setEditServiceOpen(false);
        setSelectedService(null);
      })
      .catch(err => {
        console.error('Failed to update service', err);
        alert('Error updating service');
      });
  };
  const toggleServiceStatus = (service: any) => {
    const nextStatus = service.status === "active" ? "inactive" : "active";

    api.put(`/services/${service.id}`, { status: nextStatus })
      .then(async () => {
        await fetchProviderServices();
        window.dispatchEvent(new CustomEvent("services-updated"));
      })
      .catch((err) => {
        console.error("Failed to update service status", err);
        alert("Could not update service status");
      });
  };
  const deleteService = (id: string) => {
    if (!window.confirm("Delete this service?")) return;

    api.delete(`/services/${id}`)
      .then(async () => {
        await fetchProviderServices();
        window.dispatchEvent(new CustomEvent("services-updated"));
      })
      .catch((err) => {
        console.error("Failed to delete service", err);
        alert("Could not delete service");
      });
  };
  const handleWithdraw = () => {
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0 || amt > balance) { alert("Enter a valid amount inside available balance"); return; }
    setBalance(b => b - amt);
    setWithdrawOpen(false);
    setWithdrawAmount("");
    alert("Withdrawal request submitted");
  };

  const handleProfessionalInputChange = (field: string, value: string) => {
    setProfessionalForm((prev) => ({ ...prev, [field]: value }));
    if (field === "name") {
      setProfessionalErrors((prev) => ({ ...prev, name: "" }));
    }
  };

  const handleProfessionalSave = () => {
    const trimmedName = professionalForm.name.trim();

    if (!trimmedName) {
      setProfessionalErrors({ name: "Name is required" });
      return;
    }

    if (!personNameRegex.test(trimmedName)) {
      setProfessionalErrors({
        name: "Name should contain letters only, not numbers",
      });
      return;
    }

    setProfessionalErrors({ name: "" });
    setProfessionalForm((prev) => ({ ...prev, name: trimmedName }));
    alert("Professional info saved");
  };

  const handleServiceSelect = (id: string) => {
    setSchedule(prev => ({
      ...prev,
      services: prev.services.includes(id)
        ? prev.services.filter(s => s !== id)
        : [...prev.services, id]
    }));
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "pending":
        return {
          label: "Pending",
          className: "bg-yellow-100 text-yellow-800",
        };
      case "confirmed":
        return {
          label: "Accepted",
          className: "bg-green-100 text-green-800",
        };
      case "completed":
        return {
          label: "Completed",
          className: "bg-blue-100 text-blue-800",
        };
      case "cancelled":
        return {
          label: "Rejected",
          className: "bg-red-100 text-red-800",
        };
      default:
        return {
          label: status,
          className: "bg-gray-100 text-gray-800",
        };
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-green-50 to-background">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-primary rounded-lg">
              <Home className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ServiceFlow</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="outline" className="text-green-600 border-green-200">
              <Users className="h-3 w-3 mr-1" />
              Provider Account
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setNotificationsOpen(true)} className="relative">
              <Bell className="h-4 w-4" />
              {pendingCount > 0 && (
                <Badge className="absolute top-0 right-0 translate-x-1 -translate-y-1 text-xs" variant="destructive">
                  {pendingCount}
                </Badge>
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={() => { window.location.href = '/'; }}>
              Home
            </Button>
            <Button variant="outline" size="sm" onClick={() => { logout(); }}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Provider Dashboard</h1>
          <p className="text-muted-foreground">Manage your services, track earnings, and grow your business</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <Card key={index} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                      <p className={`text-xs ${stat.trend.startsWith('+') ? 'text-green-600' : stat.trend === '0' ? 'text-muted-foreground' : 'text-red-600'}`}>
                        {stat.trend !== '0' && (stat.trend.startsWith('+') ? '↗' : '↘')} {stat.trend} vs last month
                      </p>
                    </div>
                    <IconComponent className={`h-8 w-8 ${stat.color}`} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 gap-1">
            <TabsTrigger value="overview" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <HomeIcon className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="services" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <Settings className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Services</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <Calendar className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <Receipt className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="gallery" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <Camera className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Gallery</span>
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2">
              <User className="h-5 w-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Profile</span>
            </TabsTrigger>
          </TabsList>


          {/* Overview Tab */}

          <TabsContent value="overview">
            {/* Provider Service Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">

              {PROVIDER_SERVICE_CARDS.map(
                (card) => {

                  const Icon =
                    card.icon;

                  return (

                    <Card
                      key={card.title}
                      className="hover:shadow-lg transition-all duration-300 rounded-2xl border bg-white"
                    >

                      <CardContent className="p-6 text-center">

                        <div
                          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl

                          ${card.color === "blue"

                              ? "bg-blue-100"

                              : card.color ===
                                "green"

                                ? "bg-green-100"

                                : "bg-amber-100"
                            }`}
                        >

                          <Icon
                            className={`h-8 w-8

                            ${card.color ===
                                "blue"

                                ? "text-blue-600"

                                : card.color ===
                                  "green"

                                  ? "text-green-600"

                                  : "text-amber-600"
                              }`}
                          />

                        </div>

                        <h3 className="text-xl font-bold mb-2">

                          {card.title}

                        </h3>

                        <p className="text-sm text-muted-foreground mb-5">

                          {card.description}

                        </p>

                        <div className="flex flex-wrap gap-2 justify-center mb-5">

                          {card.services.map(
                            (service) => (

                              <span

                                key={service}

                                className={`text-xs px-2 py-1 rounded-full font-medium

                                ${card.color ===
                                    "blue"

                                    ? "bg-blue-100 text-blue-700"

                                    : card.color ===
                                      "green"

                                      ? "bg-green-100 text-green-700"

                                      : "bg-amber-100 text-amber-700"
                                  }`}
                              >

                                {service}

                              </span>

                            )
                          )}

                        </div>

                      </CardContent>

                    </Card>
                  );
                }
              )}

            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
              {/* Job Requests */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center">
                      <Briefcase className="h-5 w-5 mr-2" />
                      New Job Requests
                    </CardTitle>
                    <Badge variant="secondary">{jobs.filter(job => job.status === 'pending').length} pending</Badge>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {jobs.map((job) => {

                      console.log("JOB DATA:", job);
                      console.log("URGENT:", job.isUrgent);
                      const statusInfo = getStatusStyle(job.status);

                      return (
                        // <div
                        //   key={job.id}
                        //   className={`p-4 border rounded-lg 
                        //   ${job.isUrgent 
                        //     ? "border-red-500 bg-red-50" 
                        //     : ""}`}
                        // >  

                        <div
                          key={job.id}
                          onClick={() =>
                            window.location.href =
                            `/provider/job/${job.id}`
                          }
                          className={`p-4 border rounded-lg cursor-pointer hover:shadow-md transition
                      ${job.isUrgent
                              ? "border-red-500 bg-red-50"
                              : ""}
                      `}
                        >

                          <div className="mb-2">
                            <h3 className="font-semibold text-lg">
                              {job.service}
                            </h3>

                            <p className="text-sm text-muted-foreground">
                              {job.price}
                            </p>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              {job.isUrgent && (
                                <Badge className="bg-red-500 text-white text-xs">
                                  Urgent
                                </Badge>
                              )}

                              <span className="text-xs text-muted-foreground">
                                {job.time}
                              </span>
                            </div>

                            {job.status === "pending" ? (
                              <div className="flex space-x-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDecline(job.id)}
                                >
                                  Decline
                                </Button>

                                <Button
                                  size="sm"
                                  onClick={() => handleAccept(job.id)}
                                >
                                  Accept
                                </Button>
                              </div>
                            ) : (
                              <Badge className={statusInfo.className}>
                                {statusInfo.label}
                              </Badge>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Quick Actions & Performance */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Target className="h-5 w-5 mr-2" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button className="w-full justify-start" variant="outline" onClick={() => setAddServiceOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add New Service
                    </Button>
                    <Button className="w-full justify-start" variant="outline" onClick={() => setScheduleOpen(true)}>
                      <Calendar className="h-4 w-4 mr-2" />
                      Update Schedule
                    </Button>
                    <Button className="w-full justify-start" variant="outline" onClick={() => { window.location.href = '/dashboard?back=provider-dashboard'; }}>
                      <Eye className="h-4 w-4 mr-2" />
                      View Analytics
                    </Button>
                    <Button className="w-full justify-start" variant="outline" onClick={() => setWithdrawOpen(true)}>
                      <Wallet className="h-4 w-4 mr-2" />
                      Withdraw Earnings
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Award className="h-5 w-5 mr-2" />
                      Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Job Completion Rate</span>
                        <span className="font-medium">94%</span>
                      </div>
                      <Progress value={94} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Customer Satisfaction</span>
                        <span className="font-medium">4.8/5</span>
                      </div>
                      <Progress value={96} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Response Time</span>
                        <span className="font-medium">Good</span>
                      </div>
                      <Progress value={78} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>



            {/* Upcoming Jobs */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Upcoming Jobs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {upcomingJobs.map((job) => (
                    <div key={job.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{job.service}</h4>
                        <Badge variant={job.status === 'confirmed' ? 'default' : 'secondary'}>
                          {job.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">{job.customer}</p>
                      <p className="text-sm text-muted-foreground mb-1">{job.location}</p>
                      <p className="text-sm text-muted-foreground mb-1">{job.price}</p>
                      <p className="text-sm font-medium text-blue-600">{job.phone}</p>
                      <p className="text-sm font-medium text-primary mb-2">{job.time}</p>
                      <p className="text-xs text-muted-foreground">{job.notes}</p>
                      <div className="flex space-x-2 mt-3">
                        <Button size="sm" variant="outline" onClick={() => handleCall(job.customer)}>
                          <Phone className="h-3 w-3 mr-1" />
                          Call
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleChat(job.customer)}>
                          <MessageCircle className="h-3 w-3 mr-1" />
                          Chat
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Jobs Tab */}
          <TabsContent value="jobs">
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="text-center">
                  <CardContent className="p-6">
                    <div className="text-2xl font-bold text-blue-600">{requestedJobs.length}</div>
                    <p className="text-sm text-muted-foreground">Pending Requests</p>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="p-6">
                    <div className="text-2xl font-bold text-green-600">{acceptedJobs.length}</div>
                    <p className="text-sm text-muted-foreground">Accepted Jobs</p>
                  </CardContent>
                </Card>
                <Card className="text-center">
                  <CardContent className="p-6">
                    <div className="text-2xl font-bold text-red-600">{rejectedJobs.length}</div>
                    <p className="text-sm text-muted-foreground">Rejected (24h)</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <CardTitle>Job Requests</CardTitle>
                      <CardDescription>Manage all your job requests and bookings</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={jobsTab === 'requested' ? 'default' : 'outline'}
                        onClick={() => setJobsTab('requested')}
                      >
                        Requested
                      </Button>
                      <Button
                        size="sm"
                        variant={jobsTab === 'accepted' ? 'default' : 'outline'}
                        onClick={() => setJobsTab('accepted')}
                      >
                        Accepted
                      </Button>
                      <Button
                        size="sm"
                        variant={jobsTab === 'rejected' ? 'default' : 'outline'}
                        onClick={() => setJobsTab('rejected')}
                      >
                        Rejected
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(jobsTab === 'requested'
                      ? requestedJobs
                      : jobsTab === 'accepted'
                        ? acceptedJobs
                        : rejectedJobs
                    ).map((job) => {

                      const statusInfo = getStatusStyle(job.status); // ✅ NOW VALID

                      return (
                        <div key={job.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback>{job.customer[0]}</AvatarFallback>
                            </Avatar>

                            <div>
                              <h4 className="font-medium">{job.title}</h4>

                              <div className="flex items-center text-sm text-muted-foreground">
                                <MapPin className="h-3 w-3 mr-1" />
                                {job.location}

                                <Clock className="h-3 w-3 ml-3 mr-1" />
                                {job.time}
                              </div>

                              {jobsTab === 'rejected' && job.declineNote && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Note: {job.declineNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center space-x-3">
                            <div className="text-right">
                              <div className="font-medium">{job.price}</div>

                              <Badge className={statusInfo.className}>
                                {statusInfo.label}
                              </Badge>
                            </div>

                            {jobsTab === 'requested' ? (
                              <div className="flex items-center gap-2">
                                <Button size="sm" variant="outline" onClick={() => handleDecline(job.id)}>
                                  Decline
                                </Button>

                                <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleAccept(job.id)}>
                                  Accept
                                </Button>
                              </div>
                            ) : jobsTab === 'accepted' ? (
                              <Button size="sm" variant="outline" onClick={() => { setSelectedJob(job); setJobViewOpen(true); }}>
                                <Eye className="h-3 w-3 mr-1" />
                                View
                              </Button>
                            ) : (
                              <Button size="sm" variant="destructive" onClick={() => handleDeleteCancelled(job.id)}>
                                Delete
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>


          {/* My Services Tab */}
          <TabsContent value="services">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>My Services</CardTitle>
                  <CardDescription>Manage the services you offer</CardDescription>
                </div>

                <Button onClick={() => setAddServiceOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Service
                </Button>
              </CardHeader>

              <CardContent>
                <div className="space-y-4">

                  {servicesState.length === 0 ? (
                    <div className="p-4 border rounded-lg text-center text-muted-foreground">
                      No services found. Add a service to get started.
                    </div>
                  ) : (

                    servicesState.map((service) => (

                      <div
                        key={service.id}
                        className={`flex items-center justify-between p-4 border rounded-lg
                        ${service.status === "inactive"
                            ? "bg-red-50 border-red-200 opacity-70"
                            : ""
                          }`}
                      >

                        {/* Service Info */}
                        <div>
                          <h4 className="font-medium">{service.name}</h4>

                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <span>{service.category}</span>
                            <span>{service.price}</span>
                            {/* <span>{service.bookings} bookings</span> */}
                          </div>
                        </div>


                        {/* Action Buttons */}
                        <div className="flex items-center space-x-2">

                          {/* Status Toggle */}
                          <Button
                            size="sm"
                            variant={service.status === "active" ? "secondary" : "default"}
                            onClick={() => toggleServiceStatus(service)}
                          >
                            {service.status === "active" ? "Deactivate" : "Activate"}
                          </Button>

                          {/* Edit */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedService(service);
                              setEditServiceOpen(true);
                            }}
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            Edit
                          </Button>

                          {/* Delete */}
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteService(service.id)}
                          >
                            Delete
                          </Button>

                        </div>

                      </div>

                    ))

                  )}

                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Earnings Tab */}
          <TabsContent value="payments">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2" />
                      Earnings Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">₹45,200</div>
                        <p className="text-sm text-green-700">This Month</p>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">₹12,340</div>
                        <p className="text-sm text-blue-700">This Week</p>
                      </div>
                      <div className="text-center p-4 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">₹2,100</div>
                        <p className="text-sm text-purple-700">Today</p>
                      </div>
                    </div>
                    <div className="h-48 bg-muted/20 rounded-lg flex items-center justify-center">
                      <p className="text-muted-foreground">Earnings Chart Placeholder</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Payment Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm">Available Balance</span>
                      <span className="font-semibold text-green-600">₹{balance.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Pending Payments</span>
                      <span className="font-semibold">₹2,340</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Next Payout</span>
                      <span className="font-semibold">Dec 28, 2024</span>
                    </div>
                    <Button className="w-full" onClick={() => setWithdrawOpen(true)}>
                      <Wallet className="h-4 w-4 mr-2" />
                      Withdraw Funds
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Payment Methods</CardTitle>
                    <CardDescription>UPI, Cards, Net Banking, Wallets, BNPL, QR</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge>UPI</Badge><Badge>Visa</Badge><Badge>Mastercard</Badge><Badge>RuPay</Badge><Badge>Net Banking</Badge><Badge>PayPal</Badge><Badge>Amazon Pay</Badge><Badge>Mobikwik</Badge><Badge>BNPL</Badge>
                    </div>
                    <div className="p-3 border rounded">
                      <div className="text-sm font-medium mb-2">Scan & Pay (QR)</div>
                      <div className="h-32 bg-muted flex items-center justify-center rounded">QR Code</div>
                    </div>
                    <Button variant="outline" className="w-full" onClick={() => setAddPayOpen(true)}>Add Payment Method</Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Security & Verification</CardTitle>
                    <CardDescription>OTP, 2FA, Biometric, SSL, Fraud alerts</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center justify-between"><span>OTP Verification</span><Button size="sm" variant="outline" onClick={() => setOtpOpen(true)}>Test OTP</Button></div>
                    <div className="flex items-center justify-between"><span>Two-Factor Auth</span><Badge variant="secondary">Enabled</Badge></div>
                    <div className="flex items-center justify-between"><span>Biometric Authentication</span><Badge variant="secondary">Device Supported</Badge></div>
                    <div className="flex items-center justify-between"><span>SSL Encryption</span><Badge variant="secondary">Active</Badge></div>
                    <div className="flex items-center justify-between"><span>Fraud Detection</span><Badge variant="secondary">On</Badge></div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Transaction Details & Controls</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    {transactions.length === 0 ? (

                      <div className="text-center text-muted-foreground py-6">

                        No payment history found

                      </div>

                    ) : (

                      transactions.map((tx) => (

                        <div
                          key={tx.id}
                          className="p-4 border rounded-lg"
                        >

                          <div className="flex items-center justify-between">

                            <div>

                              <h4 className="font-semibold">

                                {tx.service}

                              </h4>

                              <p className="text-sm text-muted-foreground">

                                {tx.customer}

                              </p>

                            </div>

                            <div className="text-right">

                              <div className="font-bold text-green-600">

                                ₹{tx.amount}

                              </div>

                              <Badge>

                                {tx.status}

                              </Badge>

                            </div>

                          </div>

                          <div className="flex items-center justify-between mt-3 text-sm text-muted-foreground">

                            <span>

                              {tx.date}

                            </span>

                            <span>

                              {tx.method}

                            </span>

                          </div>

                        </div>

                      ))

                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>User Preferences & Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div>
                      <Label>Default Payment Method</Label>
                      <Select value={defaultMethod} onValueChange={setDefaultMethod}>
                        <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upi">UPI</SelectItem>
                          <SelectItem value="card">Card</SelectItem>
                          <SelectItem value="netbanking">Net Banking</SelectItem>
                          <SelectItem value="wallet">Wallet</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Currency</Label>
                      <Select value={currency} onValueChange={setCurrency}>
                        <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INR">INR</SelectItem>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between"><span>SMS Notifications</span><Switch checked={notifSMS} onCheckedChange={setNotifSMS} /></div>
                      <div className="flex items-center justify-between"><span>Email Notifications</span><Switch checked={notifEmail} onCheckedChange={setNotifEmail} /></div>
                      <div className="flex items-center justify-between"><span>In-app Notifications</span><Switch checked={notifApp} onCheckedChange={setNotifApp} /></div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Compliance & Transparency</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div>GST/Tax Breakdown: <span className="font-medium">Included as per invoice</span></div>
                    <div>KYC Verification: <Button size="sm" variant="outline" onClick={() => setKycOpen(true)}>Start/Update KYC</Button></div>
                    <div className="flex items-center gap-2">
                      <input id="terms" type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                      <label htmlFor="terms">I accept Terms & Conditions and Privacy Policy</label>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Services</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { name: "House Cleaning", revenue: "₹18,500", percentage: 65 },
                      { name: "AC Repair", revenue: "₹12,200", percentage: 25 },
                      { name: "Plumbing", revenue: "₹5,750", percentage: 10 }
                    ].map((service, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{service.name}</span>
                          <span className="font-medium">{service.revenue}</span>
                        </div>
                        <Progress value={service.percentage} />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="gallery">
            <ProviderGallery />
          </TabsContent>



          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Provider Profile</CardTitle>
                    <CardDescription>
                      Manage your business profile and settings
                    </CardDescription>
                  </div>

                  <button
                    onClick={() => setEditOpen(true)}
                    className="p-2 rounded-full hover:bg-muted transition"
                  >
                    <Pencil className="h-5 w-5 text-gray-600" />
                  </button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                    {/* LEFT SIDE */}
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <Avatar className="h-14 w-14">
                          <AvatarImage src="/placeholder.svg" />
                          <AvatarFallback>
                            {user?.name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>

                        <div>
                          <div className="text-lg font-semibold">
                            {user?.name}
                          </div>

                          <div className="text-sm text-muted-foreground">
                            {user?.email} • {user?.phone}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">

                        <div>
                          <div className="text-muted-foreground">Company</div>
                          <div className="font-medium">
                            {user?.providerProfile?.companyName || "N/A"}
                          </div>
                        </div>

                        <div>
                          <div className="text-muted-foreground">Category</div>
                          <div className="font-medium">
                            {user?.providerProfile?.categories?.join(", ") || "N/A"}
                          </div>
                        </div>

                        <div>
                          <div className="text-muted-foreground">Experience</div>
                          <div className="font-medium">
                            {user?.providerProfile?.experience || "N/A"}
                          </div>
                        </div>

                        <div>
                          <div className="text-muted-foreground">City</div>
                          <div className="font-medium">
                            {user?.address || "N/A"}
                          </div>
                        </div>

                        <div>
                          <div className="text-muted-foreground">Rating</div>
                          <div className="font-medium">
                            {user?.providerProfile?.rating || 0}/5
                          </div>
                        </div>

                        <div>
                          <div className="text-muted-foreground">Verified</div>
                          <div className="font-medium">
                            {user?.providerProfile?.verified
                              ? "KYC Completed"
                              : "Not Verified"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT SIDE */}
                    <div className="space-y-4">
                      <div className="p-4 border rounded-lg">
                        <div className="font-medium mb-2">
                          Professional Info
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <Input
                            placeholder="Name"
                            value={user?.name || ""}
                            readOnly
                          />

                          <Input
                            placeholder="Company"
                            value={user?.providerProfile?.companyName || ""}
                            readOnly
                          />

                          <Input
                            placeholder="Skills"
                            value={
                              user?.providerProfile?.skills?.join(", ") || ""
                            }
                            readOnly
                          />

                          <Input
                            placeholder="Certifications"
                            value={
                              user?.providerProfile?.certifications || ""
                            }
                            readOnly
                          />
                        </div>
                      </div>

                      <div className="p-4 border rounded-lg">
                        <div className="font-medium mb-2">
                          Design Uploads
                        </div>

                        <div className="space-y-2 text-sm">
                          <Input
                            type="file"
                            accept=".dwg,.dxf,.obj,.fbx,.png,.jpg"
                          />
                          <div className="text-xs text-muted-foreground">
                            Upload AutoCAD files, 3D renders, or sample layouts
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </CardContent>
              </Card>

              {/* RIGHT PANELS (UNCHANGED) */}
              <div className="space-y-6">
                {/* keep your existing cards here unchanged */}
              </div>
            </div>
          </TabsContent>
        </Tabs>


        {/* Add Service Dialog */}
        <Dialog open={addServiceOpen} onOpenChange={setAddServiceOpen}>
          <DialogContent className="max-w-2xl overflow-hidden p-0">

            <DialogHeader>
              <div className="bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-5 text-white">
                <DialogTitle className="text-xl">Add New Service</DialogTitle>
                <DialogDescription className="text-emerald-50">
                  Create a professional listing with service category and tentative price range.
                </DialogDescription>
              </div>
            </DialogHeader>



            <div className="space-y-6 px-6 py-6">
              <div className="space-y-2">
                <Label htmlFor="svc-location">
                  Service Location
                </Label>

                <div className="flex gap-2">

                  <Input
                    id="svc-location"
                    className="h-11"
                    placeholder="Enter service location"
                    value={serviceForm.location}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        location: e.target.value,
                      })
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {

                      if (!navigator.geolocation) {
                        alert(
                          "Geolocation is not supported"
                        );
                        return;
                      }

                      navigator.geolocation.getCurrentPosition(

                        async (position) => {

                          const latitude =
                            position.coords.latitude;

                          const longitude =
                            position.coords.longitude;

                          try {

                            const response = await fetch(
                              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                            );

                            const data =
                              await response.json();

                            const addr =
                              data.address || {};

                            const area =
                              addr.neighbourhood ||
                              addr.suburb ||
                              addr.residential ||
                              addr.hamlet ||
                              "";

                            const city =
                              addr.city ||
                              addr.town ||
                              addr.village ||
                              "Pune";

                            const state =
                              addr.state ||
                              "Maharashtra";

                            const pincode =
                              addr.postcode || "";

                            const address =
                              `${area}, ${city}, ${state} ${pincode}`
                                .replace(/^,\s*/, "")
                                .trim();

                            setServiceForm((prev) => ({
                              ...prev,

                              location: address,

                              coordinates: {

                                type: "Point",

                                coordinates: [
                                  longitude,
                                  latitude,
                                ],

                              },

                            }));

                          } catch (error) {

                            setServiceForm((prev) => ({
                              ...prev,

                              location:
                                `${latitude}, ${longitude}`,

                              coordinates: {

                                type: "Point",

                                coordinates: [
                                  longitude,
                                  latitude,
                                ],

                              },
                            }));

                          }
                        },

                        () => {

                          alert(
                            "Unable to fetch location"
                          );

                        }
                      );
                    }}
                  >

                    GPS

                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Enter manually or use GPS.
                </p>
              </div>

              {/* CATEGORY SELECT */}
              <div className="space-y-2">
                <Label htmlFor="svc-cat">Service Category</Label>

                <Select
                  value={serviceForm.category}
                  onValueChange={(value) =>
                    setServiceForm({ ...serviceForm, category: value })
                  }
                >
                  <SelectTrigger id="svc-cat" className="h-11">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>

                  <SelectContent>

                    {activeCategories.length === 0 ? (

                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        No active categories found
                      </div>

                    ) : (

                      activeCategories.map((cat) => (
                        <SelectItem
                          key={cat._id}
                          value={cat.name}
                        >
                          {cat.name}
                        </SelectItem>
                      ))

                    )}

                  </SelectContent>
                </Select>

                <p className="text-xs text-muted-foreground">
                  Choose the category that best matches your service.
                </p>
              </div>

              {/* SERVICE DETAILS */}
              <div className="grid grid-cols-1 gap-4">

                {/* SERVICE NAME */}
                <div className="space-y-2">
                  <Label htmlFor="svc-name">Service Name</Label>
                  <Input
                    id="svc-name"
                    className="h-11"
                    placeholder="Example: AC Repair and Maintenance"
                    value={serviceForm.name}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, name: e.target.value })
                    }
                  />
                </div>

                {/* DESCRIPTION */}
                <div className="space-y-2">
                  <Label htmlFor="svc-desc">Description</Label>
                  <Input
                    id="svc-desc"
                    className="h-11"
                    placeholder="What is included in this service"
                    value={serviceForm.description}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                {/* PRICE */}
                <div className="space-y-2">
                  <Label htmlFor="svc-price">
                    Tentative Price Range
                  </Label>
                </div>

                <div className="relative">
                  <Input
                    id="svc-price"
                    className="h-11 pr-16"
                    placeholder="Example: Rs 800 - Rs 1500"
                    value={serviceForm.price}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        price: e.target.value,
                      })
                    }
                  />

                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    minimum
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  Price is stored as text so you can provide a flexible range.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">

                <div className="space-y-2">
                  <Label>
                    Available From
                  </Label>

                  <Input
                    type="time"
                    value={serviceForm.availabilityFrom}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        availabilityFrom: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>
                    Available To
                  </Label>

                  <Input
                    type="time"
                    value={serviceForm.availabilityTo}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        availabilityTo: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex justify-end gap-2 border-t pt-4">

                <Button
                  variant="outline"
                  onClick={() => setAddServiceOpen(false)}
                >
                  Cancel
                </Button>

                <Button
                  onClick={handleAddServiceSubmit}
                  disabled={
                    !serviceForm.category ||
                    !serviceForm.name.trim() ||
                    !serviceForm.description.trim() ||
                    !serviceForm.price.trim()
                  }
                >
                  Save Service
                </Button>

              </div>

            </div>
          </DialogContent>
        </Dialog>
        <Dialog open={editServiceOpen} onOpenChange={setEditServiceOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Service</DialogTitle>
              <DialogDescription>Update your service details</DialogDescription>
            </DialogHeader>
            {selectedService && (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="edit-name">Service Name</Label>
                  <Input id="edit-name" value={selectedService.name} onChange={(e) => setSelectedService({ ...selectedService, name: e.target.value })} />
                </div>
                {/* <div>
                  <Label htmlFor="edit-cat">Category</Label>
                  {providerCategories.length === 1 ? (
                    <Input
                      id="edit-cat"
                      value={selectedService.category || providerCategories[0]}
                      readOnly
                      className="bg-muted/10"
                    />
                  ) : providerCategories.length > 1 ? (
                    <Select value={selectedService.category} onValueChange={(value) => setSelectedService({ ...selectedService, category: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>

                        {activeCategories.map((cat) => (

                          <SelectItem
                            key={cat._id}
                            value={cat.name}
                          >
                            {cat.name}
                          </SelectItem>

                        ))}

                      </SelectContent>
                    </Select>
                  ) : (
                    <Input id="edit-cat" value={selectedService.category} onChange={(e) => setSelectedService({ ...selectedService, category: e.target.value })} />
                  )}
                </div> */}

                <div>
                  <Label htmlFor="edit-cat">
                    Category
                  </Label>

                  <Input
                    id="edit-cat"
                    value={selectedService.category}
                    readOnly
                    className="bg-muted/10 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-price">Price Range</Label>
                  <Input id="edit-price" value={selectedService.price} onChange={(e) => setSelectedService({ ...selectedService, price: e.target.value })} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setEditServiceOpen(false)}>Cancel</Button>
                  <Button onClick={handleEditServiceSubmit}>Update</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Update Schedule</DialogTitle>
              <DialogDescription>Set your availability</DialogDescription>
            </DialogHeader>

            <div className="space-y-3">

              {/* FROM DATE */}
              <div>
                <Label>From Date</Label>
                <Input
                  type="date"
                  value={schedule.fromDate}
                  onChange={(e) =>
                    setSchedule({ ...schedule, fromDate: e.target.value })
                  }
                />
              </div>

              {/* TO DATE */}
              <div>
                <Label>To Date</Label>
                <Input
                  type="date"
                  value={schedule.toDate}
                  onChange={(e) =>
                    setSchedule({ ...schedule, toDate: e.target.value })
                  }
                />
              </div>

              {/* TIME */}
              <div>
                <Label>Time</Label>
                <Input
                  type="time"
                  value={schedule.time}
                  onChange={(e) =>
                    setSchedule({ ...schedule, time: e.target.value })
                  }
                />
              </div>

              {/* MESSAGE */}
              <div>
                <Label>Message</Label>
                <Input
                  placeholder="e.g. Not available / Fully booked"
                  value={schedule.message}
                  onChange={(e) =>
                    setSchedule({ ...schedule, message: e.target.value })
                  }
                />
              </div>

              {/* SERVICES MULTI SELECT */}
              <div>
                <Label>Select Services</Label>

                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-2">
                  {servicesState.map((service) => (
                    <div key={service.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={schedule.services.includes(service.id)}
                        onChange={() => handleServiceSelect(service.id)}
                      />
                      <span className="text-sm">{service.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* BUTTONS */}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setScheduleOpen(false)}>
                  Cancel
                </Button>

                <Button
                  onClick={async () => {
                    if (schedule.fromDate > schedule.toDate) {
                      alert("From date cannot be greater than To date");
                      return;
                    }

                    if (schedule.services.length === 0) {
                      alert("Please select at least one service");
                      return;
                    }

                    try {
                      console.log("📤 Sending schedule:", schedule); // debug

                      await api.post("/schedule", schedule);

                      alert("Schedule updated successfully");
                      setScheduleOpen(false);
                    } catch (err) {
                      console.error(err);
                      alert("Failed to update schedule");
                    }
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Withdraw Funds</DialogTitle>
              <DialogDescription>Available balance: ₹{balance.toLocaleString('en-IN')}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="wd-amt">Amount</Label>
                <Input id="wd-amt" type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
                <Button onClick={handleWithdraw}>Request Payout</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Notifications</DialogTitle>
              <DialogDescription>Recent job requests</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              {jobs.filter(j => j.status === 'pending').map(j => (
                <div key={j.id} className="p-3 border rounded cursor-pointer hover:bg-muted" onClick={() => { setNotificationsOpen(false); setActiveTab('jobs'); }}>
                  New job request: {j.service} from {j.customer}
                </div>
              ))}
              {pendingCount === 0 && (
                <div className="p-3 border rounded text-center text-muted-foreground">No new notifications</div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={jobViewOpen} onOpenChange={setJobViewOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Job Details</DialogTitle>
              <DialogDescription>Review and take action</DialogDescription>
            </DialogHeader>
            {selectedJob && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{selectedJob.service}</div>
                  <Badge variant={selectedJob.status === 'confirmed' ? 'default' : selectedJob.status === 'cancelled' ? 'destructive' : 'secondary'}>
                    {selectedJob.status === 'confirmed' ? 'Accepted' : selectedJob.status === 'cancelled' ? 'Rejected' : selectedJob.status}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">Customer: {selectedJob.customer}</div>
                <div className="text-sm text-muted-foreground">Location: {selectedJob.location}</div>
                <div className="text-sm">Price: {selectedJob.price}</div>
                {selectedJob.status === 'cancelled' && selectedJob.declineNote && (
                  <div className="text-sm text-muted-foreground">Note: {selectedJob.declineNote}</div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" className="text-red-600 border-red-200" onClick={() => { handleDecline(selectedJob.id); setJobViewOpen(false); }}>Decline</Button>
                  <Button onClick={() => { handleAccept(selectedJob.id); setJobViewOpen(false); }}>Accept</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={declineOpen} onOpenChange={setDeclineOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Decline Job Request</DialogTitle>
              <DialogDescription>
                Optional note to send to the customer (they will see this in their booking history).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="decline-note">Note (optional)</Label>
                <Input
                  id="decline-note"
                  value={declineNote}
                  onChange={(e) => setDeclineNote(e.target.value)}
                  placeholder="Reason for declining (e.g., unavailable time slot)"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDeclineOpen(false)}>Cancel</Button>
                <Button onClick={submitDecline}>Send & Decline</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payments: Add Method */}
        <Dialog open={addPayOpen} onOpenChange={setAddPayOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
              <DialogDescription>Save UPI, card, or wallet</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="vpa">UPI ID</Label>
                <Input id="vpa" placeholder="name@bank" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="card">Card Number</Label>
                  <Input id="card" placeholder="4111 1111 1111 1111" />
                </div>
                <div>
                  <Label htmlFor="cvv">CVV</Label>
                  <Input id="cvv" placeholder="123" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="exp">Expiry</Label>
                  <Input id="exp" placeholder="MM/YY" />
                </div>
                <div>
                  <Label htmlFor="name">Name on Card</Label>
                  <Input id="name" placeholder="Provider Name" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setAddPayOpen(false)}>Cancel</Button>
                <Button onClick={() => { setAddPayOpen(false); alert('Payment method saved'); }}>Save</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payments: OTP */}
        <Dialog open={otpOpen} onOpenChange={setOtpOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>OTP Verification</DialogTitle>
              <DialogDescription>Enter the 6-digit OTP sent to your device</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="______" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOtpOpen(false)}>Cancel</Button>
                <Button onClick={() => { setOtpOpen(false); alert('Verified'); }}>Verify</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payments: KYC */}
        <Dialog open={kycOpen} onOpenChange={setKycOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>KYC Verification</DialogTitle>
              <DialogDescription>Provide PAN/Aadhaar details</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <Input placeholder="PAN" />
              <Input placeholder="Aadhaar" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setKycOpen(false)}>Cancel</Button>
                <Button onClick={() => { setKycOpen(false); alert('KYC submitted'); }}>Submit</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Payments: Invoice */}
        <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Invoice</DialogTitle>
              <DialogDescription>Download your invoice/receipt</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div className="p-3 border rounded">Sample invoice details will appear here.</div>
              <Button onClick={() => { const blob = new Blob([JSON.stringify({ sample: true, date: new Date().toISOString() }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'invoice.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }}>Download</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Profile */}

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Profile</DialogTitle>
              <DialogDescription>Update your details</DialogDescription>
            </DialogHeader>

            <div className="space-y-3">

              <Input
                placeholder="Name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />

              <Input
                placeholder="Phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />

              <Input
                placeholder="Address"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              />

              <Input
                placeholder="Company"
                value={editForm.companyName}
                onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })}
              />

              <Input
                placeholder="Experience"
                value={editForm.experience}
                onChange={(e) => setEditForm({ ...editForm, experience: e.target.value })}
              />

              <Input
                placeholder="Skills (comma separated)"
                value={editForm.skills}
                onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
              />

              <Input
                placeholder="Certifications"
                value={editForm.certifications}
                onChange={(e) => setEditForm({ ...editForm, certifications: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>

                <Button
                  onClick={async () => {
                    try {

                      const payload = {
                        userId: user._id,
                        ...editForm,

                        skills: editForm.skills
                          ? editForm.skills.split(",").map(s => s.trim()).filter(Boolean)
                          : [],

                        certifications: editForm.certifications
                          ? editForm.certifications.split(",").map(c => c.trim()).filter(Boolean)
                          : []
                      };

                      await updateProfile(payload);

                      alert("Profile updated ✅");
                      setEditOpen(false);

                      const res = await getCurrentUser();
                      setUser(res.user);

                    } catch (err) {
                      alert("Update failed ❌");
                    }
                  }}
                >
                  Save
                </Button>
              </div>

            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>

  );
}








