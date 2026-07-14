import { useEffect, useState } from "react";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  toggleCategoryStatus,
  addSubcategory,
} from "@/lib/api";
import { logout } from "@/lib/auth";
import { Home, User, LogOut, ArrowLeft, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";




// ── Action Icons ──────────────────────────────────────────────────────────────
const AddIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" />
  </svg>
);
const EditIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);
const DeleteIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);
const ToggleIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="7" width="22" height="10" rx="5" />
    <circle cx="16" cy="12" r="3" fill="currentColor" stroke="none" />
  </svg>
);
const SubcatIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M3 12h12M3 18h7" /><path d="M17 15l3 3-3 3" />
  </svg>
);
const ViewIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12S5 4 12 4s11 8 11 8-4 8-11 8S1 12 1 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const XIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ── Types ─────────────────────────────────────────────────────────────────────
type ActionKey = "add" | "edit" | "delete" | "toggle" | "subcategory" | "view" | null;

const ACTIONS: { key: ActionKey; label: string; icon: JSX.Element; color: string }[] = [
  { key: "add",         label: "Add Category",         icon: <AddIcon />,    color: "#2563eb" },
  { key: "edit",        label: "Edit Category",         icon: <EditIcon />,   color: "#16a34a" },
  { key: "delete",      label: "Delete Category",       icon: <DeleteIcon />, color: "#dc2626" },
  { key: "toggle",      label: "Activate / Deactivate", icon: <ToggleIcon />, color: "#d97706" },
  { key: "subcategory", label: "Add Subcategories",     icon: <SubcatIcon />, color: "#9333ea" },
  { key: "view",        label: "View All Categories",   icon: <ViewIcon />,   color: "#0891b2" },
];

// ── Component ─────────────────────────────────────────────────────────────────
interface Props { onBack?: () => void; }

const CategoryManagement = ({ onBack }: Props) => {
  const [active,     setActive]     = useState<ActionKey>(null);
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [menuOpen,   setMenuOpen]   = useState(false);

  const [newName, setNewName] = useState("");
  const [newSubs, setNewSubs] = useState("");
  const [addMsg,  setAddMsg]  = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [editId,   setEditId]   = useState("");
  const [editName, setEditName] = useState("");
  const [editMsg,  setEditMsg]  = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [delId,  setDelId]  = useState("");
  const [delMsg, setDelMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [togId,  setTogId]  = useState("");
  const [togMsg, setTogMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [subCatId, setSubCatId] = useState("");
  const [subNames, setSubNames] = useState("");
  const [subMsg,   setSubMsg]   = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const selectAction = (key: ActionKey) => {
    setActive(prev => prev === key ? null : key);
    setAddMsg(null); setEditMsg(null); setDelMsg(null); setTogMsg(null); setSubMsg(null);
  };

  useEffect(() => { fetchAllCategories(); }, []);

  const fetchAllCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      setCategories([]);
    }
  };

  const handleAdd = async () => {
    try {
      if (!newName.trim()) { setAddMsg({ type: "err", text: "Category name is required." }); return; }
      const subs = newSubs.split(",").map(s => s.trim()).filter(Boolean);
      await createCategory({ name: newName.trim(), subcategories: subs });
      setAddMsg({ type: "ok", text: `"${newName}" added successfully.` });
      setNewName(""); setNewSubs("");
      fetchAllCategories();
    } catch (error: any) { setAddMsg({ type: "err", text: error.message }); }
  };

  const handleEdit = async () => {
    try {
      if (!editId) { setEditMsg({ type: "err", text: "Please select a category." }); return; }
      await updateCategory(editId, { name: editName });
      setEditMsg({ type: "ok", text: "Category updated successfully." });
      setEditId(""); setEditName("");
      fetchAllCategories();
    } catch (error: any) { setEditMsg({ type: "err", text: error.message }); }
  };

  const handleDelete = async () => {
    try {
      if (!delId) { setDelMsg({ type: "err", text: "Please select a category." }); return; }
      await deleteCategory(delId);
      setDelMsg({ type: "ok", text: "Category deleted successfully." });
      setDelId("");
      fetchAllCategories();
    } catch (error: any) { setDelMsg({ type: "err", text: error.message }); }
  };

  const handleToggle = async () => {
    try {
      if (!togId) { setTogMsg({ type: "err", text: "Please select a category." }); return; }
      await toggleCategoryStatus(togId);
      setTogMsg({ type: "ok", text: "Category status updated." });
      setTogId("");
      fetchAllCategories();
    } catch (error: any) { setTogMsg({ type: "err", text: error.message }); }
  };

  const handleSubcategory = async () => {
    try {
      if (!subCatId) { setSubMsg({ type: "err", text: "Please select a category." }); return; }
      if (!subNames.trim()) { setSubMsg({ type: "err", text: "Enter subcategory name." }); return; }
      const subcategories = subNames.split(",").map(s => s.trim()).filter(Boolean);
      for (const sub of subcategories) { await addSubcategory(subCatId, sub); }
      setSubMsg({ type: "ok", text: "Subcategories added successfully." });
      setSubNames(""); setSubCatId("");
      fetchAllCategories();
    } catch (error: any) { setSubMsg({ type: "err", text: error.message }); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-blue-50 to-background">

      {/* ══ NAVBAR — identical to AdminDashboard ══ */}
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

            {/* <Button variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Admin Dashboard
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
            {/* <Button variant="outline" size="sm" className="w-full" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Admin Dashboard
            </Button> */}
            <Button variant="outline" size="sm" className="w-full"
              onClick={() => (window.location.href = "/")}>
              Home
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={() => logout()}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        )}
      </header>

      {/* ══ PAGE BODY ══ */}
      <style>{`
        .cm-body { max-width: 1280px; margin: 0 auto; padding: 2rem 1.5rem 3rem; }
        .cm-page-title { font-size: 1.75rem; font-weight: 800; color: #111827; letter-spacing: -0.03em; margin-bottom: 0.25rem; }
        .cm-page-sub   { font-size: 0.88rem; color: #6b7280; margin-bottom: 2rem; }

        .action-strip { display: flex; gap: 0.85rem; flex-wrap: wrap; }
        .action-btn {
          display: flex; flex-direction: column; align-items: center; gap: 0.55rem;
          padding: 1.1rem 1.05rem 0.9rem; background: #fff;
          border: 1.5px solid #e0eaf8; border-radius: 14px;
          cursor: pointer; min-width: 110px; flex: 1;
          transition: border-color .2s, box-shadow .2s, transform .17s;
          position: relative; overflow: hidden; font-family: inherit;
        }
        .action-btn::after {
          content: ''; position: absolute; bottom: 0; left: 0; right: 0;
          height: 2.5px; opacity: 0; transition: opacity .2s;
          background: var(--action-color, #2563eb);
        }
        .action-btn:hover { border-color: #bfdbfe; box-shadow: 0 4px 18px rgba(37,99,235,.1); transform: translateY(-2px); }
        .action-btn.action-active { border-color: var(--action-color, #2563eb); background: #f8faff; box-shadow: 0 4px 22px rgba(37,99,235,.12); }
        .action-btn.action-active::after { opacity: 1; }

        .action-icon {
          width: 48px; height: 48px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          color: var(--action-color, #2563eb);
          background: color-mix(in srgb, var(--action-color, #2563eb) 12%, white);
          transition: background .2s, color .2s;
        }
        .action-btn.action-active .action-icon { background: var(--action-color, #2563eb); color: #fff; }
        .action-btn:hover .action-icon { background: color-mix(in srgb, var(--action-color, #2563eb) 22%, white); }
        .action-label { font-size: 0.73rem; font-weight: 600; color: #374151; text-align: center; line-height: 1.3; }
        .action-btn.action-active .action-label { color: var(--action-color, #2563eb); }

        .panel-wrap { margin-top: 1.5rem; animation: panelIn .22s cubic-bezier(.4,0,.2,1); }
        @keyframes panelIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        .panel { background: #fff; border: 1.5px solid #e0eaf8; border-radius: 16px; padding: 1.7rem 1.8rem 1.5rem; }
        .panel-title { font-size: 1rem; font-weight: 700; color: #111827; margin-bottom: 1.3rem; display: flex; align-items: center; gap: 0.5rem; }
        .panel-title-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

        .field-group { display: flex; flex-direction: column; gap: 0.38rem; margin-bottom: 1rem; }
        .field-label { font-size: 0.74rem; font-weight: 600; color: #374151; letter-spacing: 0.05em; text-transform: uppercase; }
        .field-hint  { font-size: 0.71rem; color: #9ca3af; margin-top: 0.1rem; }
        .form-row    { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }

        .cm-input, .cm-select {
          width: 100%; padding: 0.62rem 0.88rem;
          border: 1.5px solid #e0eaf8; border-radius: 8px;
          font-size: 0.87rem; color: #111827; background: #f8faff;
          outline: none; transition: border-color .18s, box-shadow .18s; box-sizing: border-box;
          font-family: inherit;
        }
        .cm-input:focus, .cm-select:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.1); background: #fff; }
        .cm-select { cursor: pointer; }

        .cm-btn {
          display: inline-flex; align-items: center; gap: 0.4rem;
          padding: 0.6rem 1.35rem; border-radius: 8px;
          font-size: 0.84rem; font-weight: 600; cursor: pointer; border: none;
          transition: background .18s, box-shadow .18s, transform .14s; font-family: inherit;
        }
        .cm-btn-primary { background: #2563eb; color: #fff; }
        .cm-btn-primary:hover { background: #1d4ed8; box-shadow: 0 4px 14px rgba(37,99,235,.3); transform: translateY(-1px); }
        .cm-btn-danger  { background: #fef2f2; color: #dc2626; border: 1.5px solid #fecaca; }
        .cm-btn-danger:hover { background: #fee2e2; }

        .feedback { display: flex; align-items: center; gap: 0.5rem; padding: 0.58rem 0.88rem; border-radius: 8px; font-size: 0.81rem; font-weight: 500; margin-top: 0.9rem; }
        .feedback-ok  { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
        .feedback-err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        .cat-table { width: 100%; border-collapse: collapse; }
        .cat-table th { text-align: left; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280; padding: 0 0.8rem 0.65rem; border-bottom: 1.5px solid #f0f5fc; }
        .cat-table td { padding: 0.72rem 0.8rem; font-size: 0.84rem; color: #111827; border-bottom: 1px solid #f0f5fc; vertical-align: middle; }
        .cat-table tr:last-child td { border-bottom: none; }
        .cat-table tr:hover td { background: #f8faff; }
        .cat-name-cell { font-weight: 600; }
        .cat-sub-cell  { color: #6b7280; font-size: 0.77rem; }
        .status-badge { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.18rem 0.55rem; border-radius: 20px; font-size: 0.7rem; font-weight: 600; }
        .status-on  { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
        .status-off { background: #fef2f2; color: #9a3412; border: 1px solid #fecaca; }
        .status-dot { width: 6px; height: 6px; border-radius: 50%; }
        .status-on  .status-dot { background: #16a34a; }
        .status-off .status-dot { background: #dc2626; }
        .sub-pill { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 20px; padding: 0.16rem 0.6rem; font-size: 0.73rem; color: #1d4ed8; font-weight: 500; }

        @media(max-width:680px) {
          .action-strip { gap: 0.6rem; }
          .action-btn   { min-width: 80px; padding: 0.85rem 0.6rem 0.7rem; }
          .form-row     { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="cm-body">

        <Button
          variant="outline"
          size="icon"
          className="rounded-full border-blue-500 text-blue-600 hover:bg-blue-50"
          onClick={onBack}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>

        {/* Page heading */}
        <div className="mb-8">
          <h1 className="cm-page-title">Categories Management</h1>
          <p className="cm-page-sub">Select an action below to manage your service categories.</p>
        </div>

        {/* Action Strip */}
        <div className="action-strip">
          {ACTIONS.map(({ key, label, icon, color }) => (
            <button
              key={key}
              className={`action-btn${active === key ? " action-active" : ""}`}
              style={{ "--action-color": color } as React.CSSProperties}
              onClick={() => selectAction(key)}
            >
              <div className="action-icon">{icon}</div>
              <span className="action-label">{label}</span>
            </button>
          ))}
        </div>

        {/* ── ADD ── */}
        {active === "add" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title"><span className="panel-title-dot" style={{ background: "#2563eb" }} /> Add New Category</div>
              <div className="form-row">
                <div className="field-group">
                  <label className="field-label">Category Name</label>
                  <input className="cm-input" placeholder="e.g. Cleaning" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>
                <div className="field-group">
                  <label className="field-label">Subcategories</label>
                  <input className="cm-input" placeholder="e.g. Home Cleaning, Office Cleaning" value={newSubs} onChange={e => setNewSubs(e.target.value)} />
                  <span className="field-hint">Separate multiple subcategories with commas</span>
                </div>
              </div>
              <button className="cm-btn cm-btn-primary" onClick={handleAdd}><CheckIcon /> Add Category</button>
              {addMsg && <div className={`feedback feedback-${addMsg.type}`}>{addMsg.type === "ok" ? <CheckIcon /> : <XIcon />}{addMsg.text}</div>}
            </div>
          </div>
        )}

        {/* ── EDIT ── */}
        {active === "edit" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title"><span className="panel-title-dot" style={{ background: "#16a34a" }} /> Edit Category</div>
              <div className="form-row">
                <div className="field-group">
                  <label className="field-label">Select Category</label>
                  <select className="cm-select" value={editId} onChange={e => { setEditId(e.target.value); setEditName(categories.find(c => c._id === e.target.value)?.name || ""); }}>
                    <option value="">— Choose a category —</option>
                    {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">New Category Name</label>
                  <input className="cm-input" placeholder="Enter new name" value={editName} onChange={e => setEditName(e.target.value)} />
                </div>
              </div>
              <button className="cm-btn cm-btn-primary" style={{ background: "#16a34a" }} onClick={handleEdit}><CheckIcon /> Save Changes</button>
              {editMsg && <div className={`feedback feedback-${editMsg.type}`}>{editMsg.type === "ok" ? <CheckIcon /> : <XIcon />}{editMsg.text}</div>}
            </div>
          </div>
        )}

        {/* ── DELETE ── */}
        {active === "delete" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title"><span className="panel-title-dot" style={{ background: "#dc2626" }} /> Delete Category</div>
              <div className="field-group" style={{ maxWidth: 380 }}>
                <label className="field-label">Select Category to Delete</label>
                <select className="cm-select" value={delId} onChange={e => setDelId(e.target.value)}>
                  <option value="">— Choose a category —</option>
                  {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              {delId && <p style={{ fontSize: "0.8rem", color: "#dc2626", marginBottom: "0.9rem" }}>⚠ This action is permanent and cannot be undone.</p>}
              <button className="cm-btn cm-btn-danger" onClick={handleDelete}><XIcon /> Delete Category</button>
              {delMsg && <div className={`feedback feedback-${delMsg.type}`}>{delMsg.type === "ok" ? <CheckIcon /> : <XIcon />}{delMsg.text}</div>}
            </div>
          </div>
        )}

        {/* ── TOGGLE ── */}
        {active === "toggle" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title"><span className="panel-title-dot" style={{ background: "#d97706" }} /> Activate / Deactivate Category</div>
              <div className="field-group" style={{ maxWidth: 380 }}>
                <label className="field-label">Select Category</label>
                <select className="cm-select" value={togId} onChange={e => setTogId(e.target.value)}>
                  <option value="">— Choose a category —</option>
                  {categories.map(c => (
                    <option key={c._id} value={c._id}>{c.name} ({c.isActive || c.active ? "Active" : "Inactive"})</option>
                  ))}
                </select>
              </div>
              {togId && (() => {
                const cat = categories.find(c => c._id === togId);
                const isOn = cat?.isActive || cat?.active;
                return (
                  <p style={{ fontSize: "0.82rem", color: "#4b5563", marginBottom: "0.9rem" }}>
                    Current status: <strong style={{ color: isOn ? "#16a34a" : "#dc2626" }}>{isOn ? "Active" : "Inactive"}</strong>.
                    {" "}Clicking below will <strong>{isOn ? "deactivate" : "activate"}</strong> it.
                  </p>
                );
              })()}
              <button className="cm-btn cm-btn-primary" style={{ background: "#d97706" }} onClick={handleToggle}><ToggleIcon /> Toggle Status</button>
              {togMsg && <div className={`feedback feedback-${togMsg.type}`}>{togMsg.type === "ok" ? <CheckIcon /> : <XIcon />}{togMsg.text}</div>}
            </div>
          </div>
        )}

        {/* ── SUBCATEGORY ── */}
        {active === "subcategory" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title"><span className="panel-title-dot" style={{ background: "#9333ea" }} /> Add Subcategories</div>
              <div className="form-row">
                <div className="field-group">
                  <label className="field-label">Parent Category</label>
                  <select className="cm-select" value={subCatId} onChange={e => setSubCatId(e.target.value)}>
                    <option value="">— Choose a category —</option>
                    {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">New Subcategories</label>
                  <input className="cm-input" placeholder="e.g. Deep Cleaning, Sanitization" value={subNames} onChange={e => setSubNames(e.target.value)} />
                  <span className="field-hint">Separate multiple subcategories with commas</span>
                </div>
              </div>
              {subCatId && (categories.find(c => c._id === subCatId)?.subcategories?.length > 0) && (
                <div style={{ marginBottom: "1rem" }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>Existing subcategories</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginTop: "0.4rem" }}>
                    {categories.find(c => c._id === subCatId)?.subcategories.map((s: string, i: number) => (
                      <span key={i} className="sub-pill">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              <button className="cm-btn cm-btn-primary" style={{ background: "#9333ea" }} onClick={handleSubcategory}><CheckIcon /> Add Subcategories</button>
              {subMsg && <div className={`feedback feedback-${subMsg.type}`}>{subMsg.type === "ok" ? <CheckIcon /> : <XIcon />}{subMsg.text}</div>}
            </div>
          </div>
        )}

        {/* ── VIEW ── */}
        {active === "view" && (
          <div className="panel-wrap">
            <div className="panel">
              <div className="panel-title">
                <span className="panel-title-dot" style={{ background: "#0891b2" }} /> All Categories
                <span style={{ marginLeft: "auto", fontSize: "0.76rem", fontWeight: 500, color: "#6b7280" }}>{categories.length} total</span>
              </div>
              {categories.length === 0 ? (
                <p style={{ color: "#9ca3af", fontSize: "0.86rem" }}>No categories found.</p>
              ) : (
                <table className="cat-table">
                  <thead>
                    <tr><th>#</th><th>Category Name</th><th>Subcategories</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {categories.map((cat, i) => (
                      <tr key={cat._id}>
                        <td style={{ color: "#9ca3af", fontWeight: 500 }}>{i + 1}</td>
                        <td className="cat-name-cell">{cat.name}</td>
                        <td className="cat-sub-cell">
                          {cat.subcategories?.length ? cat.subcategories.join(" · ") : <em style={{ color: "#d1d5db" }}>None</em>}
                        </td>
                        <td>
                          <span className={`status-badge ${cat.isActive || cat.active ? "status-on" : "status-off"}`}>
                            <span className="status-dot" />{cat.isActive || cat.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CategoryManagement;