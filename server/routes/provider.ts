import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Service } from '../models/Service';
import { Booking } from '../models/Booking';
import { Payment } from '../models/Payment';
import { Review } from '../models/Review';
import { User } from '../models/User';
import {
  extractPincode,
} from '../utils/location';
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

/**
 * Utility: Ensure param is always a string
 */
const getSingleValue = (value: string | string[]) => {
  return Array.isArray(value) ? value[0] : value;
};

/**
 * @swagger
 * /providers/search:
 *   get:
 *     summary: Search providers
 *     tags: [Providers]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: serviceTitle
 *         schema:
 *           type: string
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *       - in: query
 *         name: pincode
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of matched providers
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const requestedCategory = String(req.query.category || '').trim();
    const requestedServiceTitle = String(req.query.serviceTitle || '').trim();
    const requestedLocation = String(req.query.location || '').trim();
    const requestedPincode = String(req.query.pincode || '').trim();

    const serviceFilter: any = {
      status: { $ne: 'inactive' },
    };

    if (requestedCategory) {
      serviceFilter.category = new RegExp(requestedCategory, 'i');
    }

    if (requestedServiceTitle) {
      serviceFilter.title = new RegExp(requestedServiceTitle, 'i');
    }

    const services = await Service.find(serviceFilter).lean();

    const providerIds = Array.from(
      new Set(
        services
          .map((service: any) => String(service.providerId))
          .filter(Boolean)
      )
    );

    if (!providerIds.length) {
      return res.json([]);
    }

    const providers = await User.find({
      _id: { $in: providerIds.map(id => new mongoose.Types.ObjectId(id)) },
      role: 'provider',
    })
      .select('name phone address providerProfile')
      .lean();

    const providerMap = new Map(
      providers.map((provider: any) => [String(provider._id), provider])
    );

    const matches = services
      .map((service: any) => {
        const provider = providerMap.get(String(service.providerId));
        if (!provider) return null;

        const providerPincode =
          extractPincode(provider.providerProfile?.pincode) ||
          extractPincode(provider.address);

        const address = (provider.address || '').toLowerCase();
        const normalizedLocation = requestedLocation.toLowerCase();
        const normalizedPincode = requestedPincode.trim();

        if (normalizedPincode) {
          if (providerPincode !== normalizedPincode) {
            if (!address.includes(normalizedLocation)) {
              return null;
            }
          }
        } else {
          if (normalizedLocation && !address.includes(normalizedLocation)) {
            return null;
          }
        }

        const rating = Number(provider.providerProfile?.rating ?? service.rating ?? 0);
        const reviews = Number(service.reviews ?? 0);
        const companyName = provider.providerProfile?.companyName || provider.name;

        return {
          providerId: String(provider._id),
          serviceId: String(service._id),
          name: provider.name,
          companyName,
          rating,
          reviews,
          phone: provider.phone || '',
          location: provider.address || requestedLocation || 'Nearby area',
          pincode: providerPincode,
          responseTime: 'Usually replies within 30 mins',
          price: service.price,
          features: Array.isArray(service.features) ? service.features : [],
          experience: provider.providerProfile?.experience || '',
          image: '/placeholder.svg',
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => {
        const pincodeScore =
          Number(b.pincode === requestedPincode) -
          Number(a.pincode === requestedPincode);

        if (pincodeScore !== 0) return pincodeScore;

        return (b.rating || 0) - (a.rating || 0);
      });

    res.json(matches);
  } catch (error) {
    console.error("❌ SEARCH ERROR:", error);
    res.status(500).json({
      message: 'Error searching providers',
      error,
    });
  }
});

/**
 * @swagger
 * /providers/dashboard/{providerId}:
 *   get:
 *     summary: Get provider dashboard stats
 *     tags: [Providers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: providerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Provider dashboard data
 */
router.get(

  '/dashboard/:providerId',

  requireAuth,

  async (
    req: Request,
    res: Response
  ) => {

    try {

      const providerId =
        req.params.providerId;

      // TOTAL JOBS

      const totalJobs =
        await Booking.countDocuments({

          providerId,

        });

      // COMPLETED JOBS

      const completedJobs =
        await Booking.find({

          providerId,

          status: "completed",

        });

      // TOTAL EARNINGS

      const earnings =
        completedJobs.reduce(

          (total, booking: any) =>

            total +

            Number(

              booking?.paymentDetails
                ?.total || 0
            ),

          0
        );

      // ACTIVE SERVICES

      const activeServices =
        await Service.countDocuments({

          providerId,

          status: "active",

          isDeleted: false,

        });

      // AVG RATING

      const services =
        await Service.find({

          providerId,

        });

      const ratings =
        services
          .map(
            (service: any) =>

              Number(
                service.rating || 0
              )
          )
          .filter(
            (rating) =>
              rating > 0
          );

      const rating =

        ratings.length > 0

          ? Number(

              (
                ratings.reduce(
                  (a, b) =>
                    a + b,
                  0
                ) /

                ratings.length
              ).toFixed(1)
            )

          : 0;

      res.json({

        totalJobs,

        earnings,

        rating,

        activeServices,

      });

    } catch (error) {

      console.log(
        "Provider dashboard error",
        error
      );

      res.status(500).json({

        message:
          "Failed to load dashboard"

      });
    }
  }
);

/**
 * @swagger
 * /providers/jobs/{providerId}:
 *   get:
 *     summary: Get provider jobs
 *     tags: [Providers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: providerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Provider jobs list
 */
router.get(
  '/jobs/:providerId',
  requireAuth,

  async (
    req: Request<{ providerId: string }>,
    res: Response
  ) => {

    try {

      const providerId =
        getSingleValue(
          req.params.providerId
        );

      if (
        !mongoose.Types.ObjectId.isValid(
          providerId
        )
      ) {

        return res.status(400).json({
          message:
            'Invalid providerId'
        });
      }

      const providerObjectId =
        new mongoose.Types.ObjectId(
          providerId
        );

      let jobs =
        await Booking.find({

          providerId:
            providerObjectId,

        })

          .populate(
            'userId',
            'name'
          )

          .populate(
            'serviceId',
            'title price providerId'
          )

          .sort({
            createdAt: -1
          });

      const cutoff =
        new Date(
          Date.now() -
          24 * 60 * 60 * 1000
        );

      jobs = jobs.filter(

        


        (job: any) => {

          if (
            job.status !==
            'cancelled'
          ) return true;

          const cancelledAt =
            job.cancelledAt

              ? new Date(
                  job.cancelledAt
                )

              : job.updatedAt

              ? new Date(
                  job.updatedAt
                )

              : job.createdAt;

          return (
            cancelledAt >=
            cutoff
          );
        }
      );

      

      res.json(jobs);

    } catch (error) {

      res.status(500).json({

        message:
          'Error fetching jobs',

        error,

      });
    }
  }
);

/**
 * @swagger
 * /providers/update-profile:
 *   put:
 *     summary: Update provider profile
 *     tags: [Providers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put("/update-profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const {
      name,
      phone,
      address,
      companyName,
      experience,
      skills,
      certifications,
    } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        name,
        phone,
        address,
        "providerProfile.companyName": companyName,
        "providerProfile.experience": experience,
        "providerProfile.skills": Array.isArray(skills) ? skills : [],
        "providerProfile.certifications": Array.isArray(certifications)
          ? certifications
          : [],
      },
      { returnDocument: "after" }
    );

    res.json({
      message: "Profile updated",
      user: updatedUser,
    });

  } catch (error) {
    console.error("❌ Update error:", error);
    res.status(500).json({
      message: "Error updating profile",
      error,
    });
  }
});


const getProviderJobById = async (
  req: Request,
  res: Response
) => {
  try {

    const job =
      await Booking.findById(
        req.params.id
      )
        .populate(
          "userId",
          "name email phone"
        )
        .populate(
          "serviceId",
          "title category price"
        );

    if (!job) {
      return res.status(404).json({
        message: "Job not found",
      });
    }

    res.json(job);

  } catch (error) {

    res.status(500).json({
      message:
        "Error fetching job",
      error,
    });
  }
};

const addPaymentDetails = async (
  req: Request,
  res: Response
) => {
  try {

    const booking =
      await Booking.findById(
        req.params.id
      );

    if (!booking) {
      return res.status(404).json({
        message:
          "Booking not found",
      });
    }

   booking.paymentDetails = {

      selfCharges:
        req.body.selfCharges,

      materialCost:
        req.body.materialCost,

      total:
        req.body.total,

      availablePaymentMethods:
        req.body.availablePaymentMethods,

      paymentStatus:
        "pending",

      paidAt: null,
    };

    booking.status =
      "completed";

    await booking.save();

    res.json({
      message:
        "Payment saved successfully",
    });

  } catch (error) {

    res.status(500).json({
      message:
        "Error saving payment",
      error,
    });
  }
};

router.get( "/job/:id", getProviderJobById );

router.post( "/job/:id/payment", addPaymentDetails );

router.get( "/nearby", async ( req: Request, res: Response) => {

    try {

      const {
  category,
  location,
} = req.query;

const providers =
  await Service.find({

    category,

    location: {
      $regex: location,
      $options: "i",
    },

    status: "active",
    isDeleted: false,
  }).populate(
    "providerId",
    "name email phone"
  );

const uniqueProviders =
  providers.reduce(
    (acc, item) => {

      const exists =
        acc.find(
          (p : any) =>
            String(p._id) ===
            String(
              item.providerId?._id
            )
        );

      if (!exists && item.providerId) {
        acc.push(item.providerId);
      }

      return acc;
    },
    []
  );

res.json(uniqueProviders);

    } catch (error) {

      res.status(500).json({
        message:
          "Error fetching nearby providers",
      });
    }
  }
);


router.get( "/:id", async (  req: Request, res: Response) => {

    try {

      const provider =
        await User.findById(
          req.params.id
        ).select(
          "name phone address providerProfile"
        );

      if (!provider) {

        return res.status(404).json({
          message:
            "Provider not found",
        });
      }

      res.json({
        _id: provider._id,
        name: provider.name,
        phone: provider.phone,
        location: provider.address,

        rating:
          provider.providerProfile
            ?.rating || 4.5,

        experience:
          provider.providerProfile
            ?.experience || "",

        companyName:
          provider.providerProfile
            ?.companyName || "",

        image: "/placeholder.svg",
      });

    } catch (error) {

      res.status(500).json({
        message:
          "Error fetching provider",
        error,
      });
    }
  }
);

router.post(
  "/job/:id/status",
  requireAuth,
  async (req, res) => {

    try {

      const booking =
        await Booking.findByIdAndUpdate(
          req.params.id,
          {
            status:
              req.body.status,
          },
          {
            new: true,
          }
        );

      if (!booking) {

        return res.status(404).json({
          message:
            "Booking not found",
        });
      }

      res.json({
        message:
          "Status updated successfully",
        booking,
      });

    } catch (error) {

      console.log(error);

      res.status(500).json({
        message:
          "Error updating status",
      });
    }
  }
);



export const providerRouter = router;