import { useState } from "react";

const AddCategory = ({ refreshCategories }: any) => {
  const [name, setName] = useState("");
  const [subcategories, setSubcategories] =
    useState("");

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:8080/api/admin/categories",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            subcategories: subcategories
              .split(",")
              .map((s) => s.trim()),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed");
      }

      alert("Category Added");

      setName("");
      setSubcategories("");

      refreshCategories();

    } catch (error) {
      console.log(error);
      alert("Error adding category");
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow mb-6">
      <h2 className="text-xl font-bold mb-4">
        Add Category
      </h2>

      <input
        type="text"
        placeholder="Category Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="border p-2 w-full rounded mb-3"
      />

      <input
        type="text"
        placeholder="Subcategories separated by comma"
        value={subcategories}
        onChange={(e) =>
          setSubcategories(e.target.value)
        }
        className="border p-2 w-full rounded mb-3"
      />

      <button
        onClick={handleSubmit}
        className="bg-black text-white px-5 py-2 rounded"
      >
        Add Category
      </button>
    </div>
  );
};

export default AddCategory;