import { useEffect, useState } from "react";
import { getUserId } from "@/lib/auth";
import GalleryCard from "@/components/GalleryCard";
import GalleryUploadModal from "@/components/GalleryUploadModal";


import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

import {
  Camera,
  Plus,
} from "lucide-react";

import { api } from "@/lib/api";

interface GalleryItem {

  _id: string;

  providerId: string;

  title: string;

  description: string;

  category: string;

  imageUrl: string;

  createdAt: string;

  serviceId?: {

    _id: string;

    title: string;

  };

}

export default function ProviderGallery() {

  const [gallery, setGallery] =

    useState<GalleryItem[]>([]);

  const [loading, setLoading] =

    useState(true);

  const [uploadOpen, setUploadOpen] =

    useState(false);

  const [previewImage, setPreviewImage] =

    useState("");

  const loadGallery = async () => {

  try {

    setLoading(true);

    const providerId = getUserId();

    if (!providerId) {
      return;
    }

    const data =
      await api.get<GalleryItem[]>(
        `/provider-gallery/provider/${providerId}`
      );

    setGallery(data);

  } catch (error) {

    console.log(error);

  } finally {

    setLoading(false);

  }

};

  useEffect(() => {

    loadGallery();

  }, []);

  const deleteImage = async (

    id: string

  ) => {

    if (

      !window.confirm(

        "Delete this image?"

      )

    ) {

      return;

    }

    try {

      await api.delete(

        `/provider-gallery/${id}`

      );

      loadGallery();

    } catch (error) {

      console.log(error);

      alert(

        "Failed to delete image"

      );

    }

  };

    return (

    <div className="container mx-auto px-6 py-8">

      {/* Header */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

        <div>

          <h1 className="text-3xl font-bold">

            My Work Gallery

          </h1>

          <p className="text-muted-foreground mt-2">

            Showcase your completed work to build customer trust.

          </p>

        </div>

        <Button

          onClick={() =>

            setUploadOpen(true)

          }

        >

          <Plus className="h-4 w-4 mr-2" />

          Upload Work

        </Button>

      </div>

      {/* Loading */}

      {loading && (

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {Array.from({

            length: 6,

          }).map((_, index) => (

            <Card key={index}>

              <CardContent className="p-6">

                <div className="animate-pulse">

                  <div className="bg-gray-200 rounded-xl h-56 w-full"></div>

                  <div className="mt-4 h-5 bg-gray-200 rounded"></div>

                  <div className="mt-2 h-4 bg-gray-200 rounded"></div>

                  <div className="mt-2 h-4 bg-gray-200 rounded w-2/3"></div>

                </div>

              </CardContent>

            </Card>

          ))}

        </div>

      )}

      {/* Empty */}

      {!loading && gallery.length === 0 && (

        <Card>

          <CardContent className="py-20 flex flex-col items-center">

            <Camera className="h-16 w-16 text-gray-400" />

            <h2 className="mt-6 text-2xl font-semibold">

              No Work Uploaded

            </h2>

            <p className="text-muted-foreground mt-2">

              Upload your completed work so customers can view your portfolio.

            </p>

            <Button

              className="mt-6"

              onClick={() =>

                setUploadOpen(true)

              }

            >

              <Plus className="h-4 w-4 mr-2" />

              Upload First Image

            </Button>

          </CardContent>

        </Card>

      )}

      {/* Gallery */}

      {!loading && gallery.length > 0 && (

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {gallery.map((item) => (

            <GalleryCard

              key={item._id}

              gallery={item}

              isProvider

              onDelete={deleteImage}

              onView={(image) =>

                setPreviewImage(image)

              }

            />

          ))}

        </div>

      )}

      {/* Upload Modal */}

      <GalleryUploadModal

        open={uploadOpen}

        onClose={() =>

          setUploadOpen(false)

        }

        onSuccess={loadGallery}

      />
            {/* Image Preview */}

      <Dialog
        open={!!previewImage}
        onOpenChange={() => setPreviewImage("")}
      >
        <DialogContent className="max-w-5xl p-2">

          <img
            src={previewImage}
            alt="Gallery"
            className="w-full max-h-[85vh] object-contain rounded-lg"
          />

        </DialogContent>
      </Dialog>

    </div>

  );

}