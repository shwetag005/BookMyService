import { Router } from "express";
import { Request, Response } from "express";
import streamifier from "streamifier";

import cloudinary from "../config/cloudinary";
import { upload } from "../middleware/upload";

import { ProviderGallery } from "../models/ProviderGallery";
import { requireAuth } from "../middleware/auth";

const router = Router();

/*
POST
/api/provider-gallery
*/

router.post(

  "/",

  requireAuth,

  upload.single("image"),

  async (req: any, res: Response) => {

    try {

      const providerId = req.user.userId;

      const {

      

        title,

        description,

        category,

      } = req.body;

      if (!req.file) {

        return res.status(400).json({

          message: "Image is required",

        });

      }

      if (!title || !category) {

  return res.status(400).json({

    message: "Title and Category are required",

  });

}


     

      const uploadToCloudinary = () =>

        new Promise<any>((resolve, reject) => {

          const stream =

            cloudinary.uploader.upload_stream(

              {

                folder: `serviceflow/provider-gallery/${providerId}`,

              },

              (error, result) => {

                if (error) {

                  reject(error);

                } else {

                  resolve(result);

                }

              }

            );

          streamifier

            .createReadStream(req.file.buffer)

            .pipe(stream);

        });

      const uploadedImage =

        await uploadToCloudinary();

      const gallery = await ProviderGallery.create({

  providerId,

  title,

  description,

  category,

  imageUrl: uploadedImage.secure_url,

  cloudinaryId: uploadedImage.public_id,

});
      res.status(201).json({

        message:

          "Gallery image uploaded successfully",

        gallery,

      });

    } catch (error) {

      console.log(error);

      res.status(500).json({

        message:

          "Failed to upload image",

      });

    }

  }

);

/*
====================================================
GET ALL GALLERY IMAGES OF A PROVIDER
GET /api/provider-gallery/provider/:providerId
====================================================
*/

router.get(

  "/provider/:providerId",

  async (req: Request, res: Response) => {

    try {

      const { providerId } = req.params;

      const gallery = await ProviderGallery.find({

        providerId,

        isDeleted: false,

      })


        .sort({

          createdAt: -1,

        });

      res.json(gallery);

    } catch (error) {

      console.log(error);

      res.status(500).json({

        message: "Failed to fetch provider gallery",

      });

    }

  }

);



/*
====================================================
GET SINGLE GALLERY IMAGE
GET /api/provider-gallery/:galleryId
====================================================
*/

router.get(

  "/:galleryId",

  async (req: Request, res: Response) => {

    try {

      const gallery = await ProviderGallery.findById(

  req.params.galleryId

)

.populate("providerId", "name phone");

      if (!gallery) {

        return res.status(404).json({

          message: "Gallery image not found",

        });

      }

      res.json(gallery);

    } catch (error) {

      console.log(error);

      res.status(500).json({

        message: "Failed to fetch gallery image",

      });

    }

  }

);

/*
====================================================
DELETE GALLERY IMAGE
DELETE /api/provider-gallery/:galleryId
====================================================
*/

router.delete(

  "/:galleryId",

  requireAuth,

  async (req: any, res: Response) => {

    try {

      const providerId = req.user.userId;

      const gallery =
        await ProviderGallery.findById(
          req.params.galleryId
        );

      if (!gallery) {

        return res.status(404).json({

          message:
            "Gallery image not found",

        });

      }

      // Only owner can delete

      if (

        String(gallery.providerId) !==
        String(providerId)

      ) {

        return res.status(403).json({

          message:
            "Unauthorized",

        });

      }

      // Delete from Cloudinary

      try {

        await cloudinary.uploader.destroy(

          gallery.cloudinaryId

        );

      } catch (err) {

        console.log(

          "Cloudinary delete failed",

          err

        );

      }

      // Delete from MongoDB

      await ProviderGallery.findByIdAndDelete(

        gallery._id

      );

      res.json({

        message:

          "Gallery image deleted successfully",

      });

    } catch (error) {

      console.log(error);

      res.status(500).json({

        message:

          "Failed to delete gallery image",

      });

    }

  }

);

export default router;