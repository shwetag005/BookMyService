// ================= BASE URL =================
export const BASE_URL = import.meta.env.VITE_API_BASE_URL;

// ================= TYPES =================
type RequestMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

// ================= CORE REQUEST FUNCTION =================
async function request<T>(
  endpoint: string,
  method: RequestMethod = "GET",
  body?: any
): Promise<T> {

  const token = localStorage.getItem("authToken");

  const headers: HeadersInit = {};

  // Don't set Content-Type for FormData
  if (!(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {

    method,

    headers,

    body: body
      ? body instanceof FormData
        ? body
        : JSON.stringify(body)
      : undefined,

  });

  if (response.status === 401) {

    localStorage.clear();

    window.location.href = "/login-user";

    throw new Error("Unauthorized");

  }

  if (!response.ok) {

    const errorData = await response.json().catch(() => ({
      message: "Something went wrong",
    }));

    throw new Error(
      errorData.message ||
      errorData.error ||
      "Request failed"
    );

  }

  return response.json();

}

// ================= GENERIC API =================
export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, "GET"),
  post: <T>(endpoint: string, body: any) =>
    request<T>(endpoint, "POST", body),
  put: <T>(endpoint: string, body: any) =>
    request<T>(endpoint, "PUT", body),
  delete: <T>(endpoint: string) => request<T>(endpoint, "DELETE"),
  patch: <T>(endpoint: string, body: any) =>
    request<T>(endpoint, "PATCH", body),
};

// ======================================================
// ================= PROVIDER APIs =======================
// ======================================================

// 📊 Dashboard Stats
export const getProviderDashboard = (providerId: string) => {
  return api.get<{
    totalJobs: number;
    earnings: number;
    rating: number;
    activeServices: number;
  }>(`/provider/dashboard/${providerId}`);
};

// 📦 Jobs List
export const getProviderJobs = (providerId: string) => {
  return api.get<any[]>(`/provider/jobs/${providerId}`);
};

// 🔍 Search Providers (optional - for customer side)
export const searchProviders = (params: {
  category?: string;
  serviceTitle?: string;
  location?: string;
  pincode?: string;
}) => {
  const query = new URLSearchParams(params as any).toString();
  return api.get<any[]>(`/provider/search?${query}`);
};


export const getCurrentUser = () => {
  return api.get<{ user: any }>("/auth/me");
};

export const updateProfile = async (data: any) => {
  return api.put("/provider/update-profile", data);
};


// ================= ADMIN CATEGORY APIs =================

// Get all categories
export const getCategories = () => {
  return api.get<any[]>("/admin/categories");
};

// Create category
export const createCategory = (data: {
  name: string;
  subcategories?: string[];
}) => {
  return api.post("/admin/categories", data);
};

// Update category
export const updateCategory = (
  id: string,
  data: {
    name: string;
  }
) => {
  return api.put(`/admin/categories/${id}`, data);
};

// Delete category
export const deleteCategory = (id: string) => {
  return api.delete(`/admin/categories/${id}`);
};

// Toggle category status
export const toggleCategoryStatus = (id: string) => {
  return api.patch(
    `/admin/categories/${id}/toggle`,
    {}
  );
};

// Add subcategory
export const addSubcategory = (
  id: string,
  subcategory: string
) => {
  return api.patch(
    `/admin/categories/${id}/subcategory`,
    {
      subcategory,
    }
  );
};