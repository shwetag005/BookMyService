import { useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Calendar,
  Eye,
  MoreVertical,
  Trash2,
  Info,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface GalleryCardProps {

  gallery: {

    _id: string;

    imageUrl: string;

    title: string;

    description: string;

    category: string;

    createdAt: string;

   
  };

  isProvider?: boolean;

  onDelete?: (id: string) => void;

  onView?: (image: string) => void;
}

export default function GalleryCard({

  gallery,

  isProvider = false,

  onDelete,

  onView,

}: GalleryCardProps) {

  const [showInfo, setShowInfo] = useState(false);

  return (

    <Card className="overflow-hidden hover:shadow-xl transition-all duration-300">

      <div className="relative group overflow-hidden rounded-xl">

        <img

          src={gallery.imageUrl}

          alt={gallery.title}

          className="w-full h-64 object-cover transition-transform duration-300 group-hover:scale-105"

        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">

          <Badge className="w-fit bg-blue-600 text-white mb-2">

            {gallery.category}

          </Badge>

          <h3 className="text-white font-semibold text-lg">

            {gallery.title}

          </h3>

        </div>

       <div className="absolute top-3 right-3 flex gap-2">

  <Button
    size="icon"
    variant="secondary"
    className="rounded-full"
    onClick={() => onView?.(gallery.imageUrl)}
  >
    <Eye className="h-4 w-4" />
  </Button>

  {isProvider && (

    <DropdownMenu>

      <DropdownMenuTrigger asChild>

        <Button
          size="icon"
          variant="secondary"
          className="rounded-full"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>

      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">

        <DropdownMenuItem
          onClick={() => onView?.(gallery.imageUrl)}
        >
          <Eye className="mr-2 h-4 w-4" />
          View Image
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setShowInfo(true)}
        >
          <Info className="mr-2 h-4 w-4" />
          Image Info
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="text-red-600"
          onClick={() => onDelete?.(gallery._id)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>

      </DropdownMenuContent>

    </DropdownMenu>

  )}

</div>

      </div>

      <CardContent  className="hidden">

        <div className="flex justify-between items-start">

          <div>

            <h3 className="font-bold text-lg">

              {gallery.title}

            </h3>

            <p className="text-sm text-muted-foreground mt-1">

              {gallery.description}

            </p>

          </div>

          <Badge>

            {gallery.category}

          </Badge>

        </div>

        <div className="mt-4 space-y-2">

          <div className="flex items-center gap-2 text-sm text-muted-foreground">

            <Calendar className="h-4 w-4" />

            {new Date(

              gallery.createdAt

            ).toLocaleDateString(

              "en-IN"

            )}

          </div>

          

        </div>

        

      </CardContent>

<Dialog
  open={showInfo}
  onOpenChange={setShowInfo}
>

  <DialogContent>

    <DialogHeader>

      <DialogTitle>

        Image Information

      </DialogTitle>

    </DialogHeader>

    <div className="space-y-4">

      <img
        src={gallery.imageUrl}
        alt={gallery.title}
        className="w-full rounded-lg"
      />

      <div>

        <strong>Title</strong>

        <p>{gallery.title}</p>

      </div>

      <div>

        <strong>Category</strong>

        <p>{gallery.category}</p>

      </div>

      <div>

        <strong>Description</strong>

        <p>{gallery.description || "-"}</p>

      </div>

      <div>

        <strong>Uploaded On</strong>

        <p>

          {new Date(
            gallery.createdAt
          ).toLocaleString("en-IN")}

        </p>

      </div>

    </div>

  </DialogContent>

</Dialog>
    </Card>

  );

}