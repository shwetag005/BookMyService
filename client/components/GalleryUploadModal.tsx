import { useEffect, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { Label } from "@/components/ui/label";

import { Textarea } from "@/components/ui/textarea";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { UploadCloud } from "lucide-react";

import { api } from "@/lib/api";

interface GalleryUploadModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface Category {
  _id: string;
  name: string;
  isActive: boolean;
}

export default function GalleryUploadModal({
  open,
  onClose,
  onSuccess,
}: GalleryUploadModalProps) {

  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(false);

  const [preview, setPreview] = useState("");

  const [imageFile, setImageFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
  });

  useEffect(() => {

    if (!open) return;

    loadCategories();

  }, [open]);

  const loadCategories = async () => {

    try {

      const data = await api.get<Category[]>(
        "/admin/public/categories"
      );

      const activeCategories = Array.isArray(data)
        ? data.filter((cat) => cat.isActive)
        : [];

      setCategories(activeCategories);

    } catch (error) {

      console.log(error);

    }

  };

  const handleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {

    const file = e.target.files?.[0];

    if (!file) return;

    setImageFile(file);

    setPreview(URL.createObjectURL(file));

  };

  return (

    <Dialog
      open={open}
      onOpenChange={onClose}
    >

      <DialogContent className="max-w-xl">

        <DialogHeader>

          <DialogTitle>

            Upload Work Image

          </DialogTitle>

        </DialogHeader>

        <div className="space-y-5">

          {/* Image */}

          <div>

            <Label>Work Image</Label>

            <div className="mt-2">

              <label className="border-2 border-dashed rounded-xl h-56 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50">

                {preview ? (

                  <img
                    src={preview}
                    alt="Preview"
                    className="h-full w-full object-cover rounded-xl"
                  />

                ) : (

                  <>

                    <UploadCloud className="h-10 w-10 text-gray-400" />

                    <p className="mt-3 text-sm text-gray-500">

                      Click to upload image

                    </p>

                  </>

                )}

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />

              </label>

            </div>

          </div>

          {/* Title */}

          <div>

            <Label>Title</Label>

            <Input
              placeholder="Enter title"
              value={form.title}
              onChange={(e) =>
                setForm({
                  ...form,
                  title: e.target.value,
                })
              }
            />

          </div>

          {/* Description */}

          <div>

            <Label>Description</Label>

            <Textarea
              rows={4}
              placeholder="Describe your work..."
              value={form.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  description: e.target.value,
                })
              }
            />

          </div>

          {/* Category */}

          <div>

            <Label>Category</Label>

            <Select
              value={form.category}
              onValueChange={(value) =>
                setForm({
                  ...form,
                  category: value,
                })
              }
            >

              <SelectTrigger>

                <SelectValue placeholder="Select Category" />

              </SelectTrigger>

              <SelectContent>

                {categories.map((category) => (

                  <SelectItem
                    key={category._id}
                    value={category.name}
                  >
                    {category.name}
                  </SelectItem>

                ))}

              </SelectContent>

            </Select>

          </div>

          {/* Upload Button starts from here */}

          <div className="pt-4 flex justify-end gap-3">

  <Button
    variant="outline"
    onClick={() => {

      setPreview("");

      setImageFile(null);

      setForm({

        title: "",

        description: "",

        category: "",

      });

      onClose();

    }}
  >
    Cancel
  </Button>

  <Button

    disabled={loading}

    onClick={async () => {

      try {

        if (!imageFile) {

          alert("Please select an image");

          return;

        }

        if (!form.title.trim()) {

          alert("Please enter title");

          return;

        }

        if (!form.category) {

          alert("Please select category");

          return;

        }

        setLoading(true);

        const formData = new FormData();

        formData.append("image", imageFile);

        formData.append("title", form.title);

        formData.append("description", form.description);

        formData.append("category", form.category);

       await api.post(
          "/provider-gallery",
          formData
        );

        alert("Image uploaded successfully");

        setPreview("");

        setImageFile(null);

        setForm({

          title: "",

          description: "",

          category: "",

        });

        onSuccess();

        onClose();

      } catch (error: any) {

        console.error(error);

        alert(

          error?.response?.data?.message ||

          "Failed to upload image"

        );

      } finally {

        setLoading(false);

      }

    }}

  >

    {loading ? "Uploading..." : "Upload Image"}

  </Button>

</div>

</div>

</DialogContent>

</Dialog>

);

}