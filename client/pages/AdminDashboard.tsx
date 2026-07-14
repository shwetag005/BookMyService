import { useEffect, useState } from "react";
import CategoryManagement from "./CategoryManagement";
import { api } from "@/lib/api";
import { logout } from "@/lib/auth";
import { Home, User, LogOut, Menu, X, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
// ── Card SVG Icons ────────────────────────────────────────────────────────────
const CategoryIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
    <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
  </svg>
);
const ProviderIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="7" r="3"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0-3-3.85"/>
  </svg>
);
const UserMgmtIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const BookingIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
    <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
  </svg>
);
const ArrowRightIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M12 5l7 7-7 7"/>
  </svg>
);

// ── Types ─────────────────────────────────────────────────────────────────────
type PageKey = "categories" | "providers" | "users" | "bookings" | null;

type DashboardStats = {
  totalCategories: number;
  activeCategories: number;
  totalProviders: number;
  totalUsers: number;
  totalBookings: number;
  todayBookings: number;
};

// ── Card config (stat is now dynamic, computed from fetched data) ──────────────
const getCards = (stats: DashboardStats) => [
  {
    key:         "categories" as PageKey,
    title:       "Categories Management",
    description: "Organise and manage service categories & subcategories",
    icon:        <CategoryIcon />,
    stat:        stats.activeCategories > 0
                   ? `${stats.activeCategories} Active`
                   : stats.totalCategories > 0
                     ? `${stats.totalCategories} Total`
                     : "0 Active",
    statLabel:   "Categories",
    color:       "#2563eb",
    gradient:    "linear-gradient(90deg,#2563eb,#60a5fa)",
  },
  {
    key:         "providers" as PageKey,
    title:       "Provider Management",
    description: "Oversee service providers, approvals and profiles",
    icon:        <ProviderIcon />,
    stat:        stats.totalProviders > 0 ? `${stats.totalProviders} Listed` : "0 Listed",
    statLabel:   "Providers",
    color:       "#16a34a",
    gradient:    "linear-gradient(90deg,#16a34a,#4ade80)",
  },
  {
    key:         "users" as PageKey,
    title:       "User Management",
    description: "Manage registered users, roles and account status",
    icon:        <UserMgmtIcon />,
    stat:        stats.totalUsers > 0 ? `${stats.totalUsers} Users` : "0 Users",
    statLabel:   "Registered",
    color:       "#9333ea",
    gradient:    "linear-gradient(90deg,#9333ea,#c084fc)",
  },
  {
    key:         "bookings" as PageKey,
    title:       "Booking Management",
    description: "Track, review and manage all service bookings",
    icon:        <BookingIcon />,
    stat:        stats.todayBookings > 0
                   ? `${stats.todayBookings} Today`
                   : `${stats.totalBookings} Total`,
    statLabel:   "Bookings",
    color:       "#ea580c",
    gradient:    "linear-gradient(90deg,#ea580c,#fb923c)",
  },
];

// ── Component ─────────────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [categories,   setCategories]   = useState<any[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [activePage,   setActivePage]   = useState<PageKey>(null);
  const [menuOpen,     setMenuOpen]     = useState(false);

  const [stats, setStats] = useState<DashboardStats>({
    totalCategories:  0,
    activeCategories: 0,
    totalProviders:   0,
    totalUsers:       0,
    totalBookings:    0,
    todayBookings:    0,
  });

  // ── Fetch everything on mount ──────────────────────────────────────────────
  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    await Promise.all([fetchCategories(), fetchStats()]);
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await api.get<any[]>("/admin/categories");
      const cats = Array.isArray(data) ? data : [];
      setCategories(cats);
    } catch (error) {
      console.log("Category Fetch Error:", error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      setStatsLoading(true);

      // Fetch all in parallel — fall back gracefully if any endpoint 404s
      const [catsRes, providersRes, usersRes, bookingsRes] = await Promise.allSettled([
        api.get<any[]>("/admin/categories"),
        api.get<any[]>("/admin/providers"),
        api.get<any[]>("/admin/users"),
        api.get<any[]>("/admin/bookings"),
      ]);

      const cats      = catsRes.status      === "fulfilled" && Array.isArray(catsRes.value)      ? catsRes.value      : [];
      const providers = providersRes.status === "fulfilled" && Array.isArray(providersRes.value) ? providersRes.value : [];
      const users     = usersRes.status     === "fulfilled" && Array.isArray(usersRes.value)     ? usersRes.value     : [];
      const bookings  = bookingsRes.status  === "fulfilled" && Array.isArray(bookingsRes.value)  ? bookingsRes.value  : [];

      // Count active categories (isActive === true OR active === true)
      const activeCats = cats.filter(
        (c: any) => c.isActive === true || c.active === true
      ).length;

      // Count today's bookings
      const todayStr = new Date().toISOString().slice(0, 10);
      const todayBookings = bookings.filter((b: any) => {
        const d = b.date || b.createdAt || "";
        return d.slice(0, 10) === todayStr;
      }).length;

      setStats({
        totalCategories:  cats.length,
        activeCategories: activeCats,
        totalProviders:   providers.length,
        totalUsers:       users.length,
        totalBookings:    bookings.length,
        todayBookings,
      });
    } catch (err) {
      console.log("Stats fetch error:", err);
    } finally {
      setStatsLoading(false);
    }
  };

  // ── Sub-page routing ───────────────────────────────────────────────────────
  if (activePage === "categories") {
    return <CategoryManagement onBack={() => { setActivePage(null); fetchAll(); }} />;
  }

  const cards = getCards(stats);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-blue-50 to-background">

      {/* ── Navbar — exact same structure as UserDashboard ── */}
      <header className="bg-white/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">

          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-primary rounded-lg">
              <Home className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-foreground">
              ServiceFlow
            </h1>
          </div>

          {/* Mobile badge */}
          <Badge variant="outline" className="text-blue-600 border-blue-200 md:hidden">
            <User className="h-3 w-3 mr-1" />
            Admin
          </Badge>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center space-x-3">
            <Badge variant="outline" className="text-blue-600 border-blue-200">
              <User className="h-3 w-3 mr-1" />
              Admin Panel
            </Badge>

            {/* ← Back to User Dashboard */}
            {/* <Button
              variant="outline"
              size="sm"
              onClick={() => (window.location.href = "/user-dashboard")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              User Dashboard
            </Button> */}

            <Button variant="outline" size="sm" onClick={() => (window.location.href = "/")}>
              Home
            </Button>

            <Button variant="outline" size="sm" onClick={() => logout()}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden border-t border-border bg-white px-4 pb-4 space-y-3">
            {/* <Button
              variant="outline" size="sm" className="w-full"
              onClick={() => (window.location.href = "/user-dashboard")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              User Dashboard
            </Button> */}
            <Button
              variant="outline" size="sm" className="w-full"
              onClick={() => (window.location.href = "/")}
            >
              Home
            </Button>
            <Button
              variant="outline" size="sm" className="w-full"
              onClick={() => logout()}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        )}
      </header>

      {/* ── Body ── */}
      <div className="container mx-auto px-4 py-8">


        <Button
          variant="outline"
          size="icon"
          className="rounded-full border-blue-500 text-blue-600 hover:bg-blue-50"
          onClick={() => navigate("/user-dashboard")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>

        {/* Welcome heading — same font/style as UserDashboard */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, Admin!
          </h1>
          <p className="text-muted-foreground">
            Manage your platform and stay on top of every service operation.
          </p>
        </div>

        {/* ── Management Cards ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "1rem",
            marginBottom: "2rem",
          }}
          className="admin-cards-grid"
        >
          <style>{`
            @media(max-width:900px){ .admin-cards-grid{ grid-template-columns: repeat(2,1fr) !important; } }
            @media(max-width:540px){ .admin-cards-grid{ grid-template-columns: 1fr !important; } }
            .mgmt-card-btn {
              background: #fff;
              border: 1.5px solid #e0eaf8;
              border-radius: 14px;
              padding: 1.4rem 1.2rem 1.1rem;
              cursor: pointer;
              transition: border-color .2s, box-shadow .2s, transform .16s;
              position: relative; overflow: hidden;
              text-align: left; width: 100%;
              font-family: inherit;
            }
            .mgmt-card-btn::before {
              content: ''; position: absolute; top: 0; left: 0; right: 0;
              height: 3px; opacity: 0; transition: opacity .2s;
              border-radius: 14px 14px 0 0;
            }
            .mgmt-card-btn:hover {
              border-color: #bfdbfe;
              box-shadow: 0 6px 24px rgba(37,99,235,.1);
              transform: translateY(-2px);
            }
            .mgmt-card-btn:hover::before { opacity: 1; }
            .mgmt-card-icon {
              width: 48px; height: 48px; border-radius: 12px;
              display: flex; align-items: center; justify-content: center;
              margin-bottom: 1rem;
              transition: transform .16s;
            }
            .mgmt-card-btn:hover .mgmt-card-icon { transform: scale(1.08); }
            .mgmt-card-title {
              font-size: 0.92rem; font-weight: 700; color: #111827;
              margin-bottom: 0.3rem; letter-spacing: -0.01em;
            }
            .mgmt-card-desc {
              font-size: 0.76rem; color: #6b7280;
              line-height: 1.5; margin-bottom: 1rem;
            }
            .mgmt-card-footer {
              display: flex; align-items: center; justify-content: space-between;
              border-top: 1px solid #f0f5fc; padding-top: 0.8rem;
            }
            .mgmt-card-stat-val {
              font-size: 0.98rem; font-weight: 700; color: #111827; line-height: 1.1;
            }
            .mgmt-card-stat-val.loading {
              opacity: 0.4;
              animation: pulse 1.4s infinite;
            }
            @keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:.9} }
            .mgmt-card-stat-label {
              font-size: 0.67rem; color: #9ca3af;
              font-weight: 500; letter-spacing: 0.05em; text-transform: uppercase;
            }
            .mgmt-card-arrow {
              width: 28px; height: 28px; border-radius: 50%;
              display: flex; align-items: center; justify-content: center;
              transition: background .16s, transform .14s;
            }
            .mgmt-card-btn:hover .mgmt-card-arrow { transform: translateX(2px); }
          `}</style>

          {cards.map((card, i) => (
            <button
              key={i}
              className="mgmt-card-btn"
              style={{ ["--grad" as any]: card.gradient }}
              onClick={() => setActivePage(card.key)}
            >
              {/* top gradient bar */}
              <span
                style={{
                  position: "absolute", top: 0, left: 0, right: 0, height: 3,
                  background: card.gradient,
                  borderRadius: "14px 14px 0 0",
                  opacity: 0,
                  transition: "opacity .2s",
                }}
                className="card-grad-bar"
              />

              <div
                className="mgmt-card-icon"
                style={{ background: card.color + "18", color: card.color }}
              >
                {card.icon}
              </div>
              <div className="mgmt-card-title">{card.title}</div>
              <div className="mgmt-card-desc">{card.description}</div>
              <div className="mgmt-card-footer">
                <div>
                  <div className={`mgmt-card-stat-val${statsLoading ? " loading" : ""}`}>
                    {statsLoading ? "—" : card.stat}
                  </div>
                  <div className="mgmt-card-stat-label">{card.statLabel}</div>
                </div>
                <div
                  className="mgmt-card-arrow"
                  style={{ background: card.color + "18", color: card.color }}
                >
                  <ArrowRightIcon />
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* ── Categories preview list ── */}
        <div className="bg-white rounded-2xl border border-blue-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Categories</h2>
            {!loading && categories.length > 0 && (
              <Badge variant="outline" className="text-blue-600 border-blue-200">
                {categories.length} total
              </Badge>
            )}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading categories…</p>
          ) : categories.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No categories found</p>
          ) : (
            <div className="space-y-2">
              {categories.map((cat: any) => (
                <div
                  key={cat._id}
                  className="flex items-center justify-between border border-blue-50 rounded-xl px-4 py-3 hover:border-blue-200 hover:bg-blue-50/40 transition-colors"
                >
                  <div>
                    <div className="font-semibold text-sm text-foreground">{cat.name}</div>
                    {cat.subcategories?.length > 0 && (
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {cat.subcategories.join("  ·  ")}
                      </div>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      cat.isActive || cat.active
                        ? "text-green-600 border-green-200 bg-green-50"
                        : "text-gray-400 border-gray-200"
                    }
                  >
                    {cat.isActive || cat.active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;