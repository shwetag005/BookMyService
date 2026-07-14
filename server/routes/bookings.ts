import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Booking } from '../models/Booking';
import { requireAuth } from '../middleware/auth';
import { Service } from '../models/Service';

const router = Router();

/* =========================
   🔧 HELPER FUNCTION (FIXED)
========================= */
const findBookingByAnyId = async (id: string) => {
  let booking = await Booking.findOne({ id });

  if (!booking && mongoose.Types.ObjectId.isValid(id)) {
    booking = await Booking.findById(id);
  }

  return booking;
};

/* =========================
   🟢 CREATE BOOKING
========================= */

/**
 * @swagger
 * /bookings:
 *   post:
 *     summary: Create a booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       201:
 *         description: Booking created successfully
 *       400:
 *         description: Invalid booking request
 */
router.post('/', requireAuth, async (req: Request, res: Response) => {
  try {
    const tokenUser: any = (req as any).user;

    const service = await Service.findById(req.body.serviceId);
    if (!service) {
      return res.status(400).json({ message: 'Service not found' });
    }

    // ✅ Prevent double booking
    const conflict = await Booking.findOne({
      providerId: service.providerId,
      date: req.body.date,
      timeSlot: req.body.timeSlot,
      status: { $in: ['pending', 'confirmed', 'inprogress'] }
    });

    if (conflict) {
      return res.status(400).json({
        message: 'This time slot is already booked'
      });
    }

    const booking = new Booking({
      ...req.body,
      id: "BK" + new mongoose.Types.ObjectId().toString(), // ✅ BK ID
      userId: tokenUser.userId,
      providerId: service.providerId,
      serviceTitle: service.title,
      category: service.category,
      estimatedCost: Number( String(service.price).replace(/[^\d]/g, "")) || 0
    });

    await booking.save();
    res.status(201).json(booking);

  } catch (error) {
    console.error("CREATE ERROR:", error);
    res.status(500).json({ message: 'Error creating booking' });
  }
});

/* =========================
   🟢 GET USER BOOKINGS
========================= */

/**
 * @swagger
 * /bookings/user/{userId}:
 *   get:
 *     summary: Get bookings of a user
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of bookings
 */
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const bookings = await Booking.find({ userId: req.params.userId })
      .populate('serviceId')
      .populate('providerId', 'name phone address providerProfile');

    res.json(bookings);

  } catch (error) {
    res.status(500).json({ message: 'Error fetching bookings' });
  }
});

/* =========================
   🟢 GET SINGLE BOOKING
========================= */

/**
 * @swagger
 * /bookings/{id}:
 *   get:
 *     summary: Get single booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking details
 *       404:
 *         description: Booking not found
 */
router.get('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const tokenUser: any = (req as any).user;
    const id = String(req.params.id);

    const booking = await findBookingByAnyId(id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    await booking.populate([
      { path: 'serviceId' },
      { path: 'providerId', select: 'name phone address providerProfile' },
      { path: 'userId', select: 'name email phone address' }
    ]);

    // 🔐 Auth check
    if (
      String(booking.userId?._id || booking.userId) !== tokenUser.userId &&
      String(booking.providerId?._id || booking.providerId) !== tokenUser.userId &&
      tokenUser.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    res.json(booking);

  } catch (error) {
    console.error("GET ERROR:", error);
    res.status(500).json({ message: 'Error fetching booking' });
  }
});

/* =========================
   🟡 UPDATE STATUS
========================= */

/**
 * @swagger
 * /bookings/{id}/status:
 *   put:
 *     summary: Update booking status
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *               note:
 *                 type: string
 *     responses:
 *       200:
 *         description: Booking status updated
 */
router.put('/:id/status', requireAuth, async (req: Request, res: Response) => {
  try {
    const { status, note } = req.body;

    const booking = await findBookingByAnyId(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // ✅ Prevent conflict on confirm
    if (status === 'confirmed') {
      const conflict = await Booking.findOne({
        providerId: booking.providerId,
        date: booking.date,
        timeSlot: booking.timeSlot,
        status: { $in: ['confirmed', 'inprogress'] },
        _id: { $ne: booking._id }
      });

      if (conflict) {
        return res.status(400).json({
          message: 'Provider already booked for this slot'
        });
      }
    }

    booking.status = status;

    if (status === 'cancelled') {
      booking.cancelledAt = new Date();
      booking.declineNote = note || '';
    } else {
      booking.cancelledAt = undefined;
      booking.declineNote = undefined;
    }

    await booking.save();
    res.json(booking);

  } catch (error) {
    console.error("STATUS ERROR:", error);
    res.status(500).json({ message: 'Error updating status' });
  }
});

/* =========================
   🟡 EDIT BOOKING
========================= */

/**
 * @swagger
 * /bookings/{id}:
 *   put:
 *     summary: Edit booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Booking updated
 */
router.put('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const tokenUser: any = (req as any).user;

    const booking = await findBookingByAnyId(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (String(booking.userId) !== tokenUser.userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (booking.status !== 'pending') {
      return res.status(403).json({ message: 'Only pending bookings can be edited' });
    }

    // ✅ Prevent conflict

const updatedProviderId =
  req.body.providerId ||
  booking.providerId;

const updatedDate =
  req.body.date ||
  booking.date;

const updatedTimeSlot =
  req.body.timeSlot ||
  booking.timeSlot;

const conflict =
  await Booking.findOne({

    providerId:
      updatedProviderId,

    date:
      updatedDate,

    timeSlot:
      updatedTimeSlot,

    status: {
      $in: [
        'pending',
        'confirmed',
        'inprogress'
      ]
    },

    _id: {
      $ne: booking._id
    }

  });

if (conflict) {

  return res.status(400).json({

    message:
      'Time slot already booked'

  });
}

    const fields = ['date', 'notes', 'fullAddress', 'pincode', 'timeSlot', 'isUrgent'];
    fields.forEach((f) => {

  if (
    req.body[f] !== undefined
  ) {

    booking.set(
      f,
      req.body[f]
    );
  }
});

if (req.body.providerId) {

  booking.providerId =
    req.body.providerId;
}

await booking.save();
    res.json(booking);

  } catch (error) {
    console.error("EDIT ERROR:", error);
    res.status(500).json({ message: 'Error editing booking' });
  }
});

/* =========================
   🔴 DELETE BOOKING
========================= */

/**
 * @swagger
 * /bookings/{id}:
 *   delete:
 *     summary: Delete booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Booking deleted
 *       403:
 *         description: Forbidden
 */
router.delete('/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const tokenUser: any = (req as any).user;

    const booking = await findBookingByAnyId(String(req.params.id));
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // User cancel
    if (String(booking.userId) === tokenUser.userId) {
      if (booking.status !== 'pending') {
        return res.status(403).json({ message: 'Only pending bookings can be deleted' });
      }

      await booking.deleteOne();
      return res.json({ message: 'Booking deleted' });
    }

    // Provider cleanup
    if (tokenUser.role === 'provider' && booking.status === 'cancelled') {
      await booking.deleteOne();
      return res.json({ message: 'Cancelled booking deleted' });
    }

    return res.status(403).json({ message: 'Forbidden' });

  } catch (error) {
    console.error("DELETE ERROR:", error);
    res.status(500).json({ message: 'Error deleting booking' });
  }
});


router.post( "/:id/pay", requireAuth, async (req, res) => {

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

      if (!req.body.paymentMethod) {

      return res.status(400).json({

        message:
          "Please select payment method",

      });
    }

      booking.paymentDetails = {

      ...booking.paymentDetails,

      selectedPaymentMethod:
        req.body.paymentMethod,

      paymentStatus:
        "paid",

      paidAt:
        new Date(),

    };

      

      await booking.save();

      res.json({
        message:
          "Payment successful",
      });

    } catch (error) {

      res.status(500).json({
        message:
          "Payment failed",
      });
    }
  }
);


router.get(
  "/booked-slots/:serviceId/:date",
  async (req, res) => {

    try {
const start =
  new Date(req.params.date);

start.setHours(
  0,
  0,
  0,
  0
);

const end =
  new Date(req.params.date);

end.setHours(
  23,
  59,
  59,
  999
);

const bookings =
  await Booking.find({

    serviceId:
      req.params.serviceId,

    date: {
      $gte: start,
      $lte: end,
    },

    status: {
      $ne: "cancelled",
    },
  });

      const bookedSlots =
        bookings.map(
          (b) => b.timeSlot
        );

      res.json(bookedSlots);

    } catch (err) {

      res.status(500).json({
        message:
          "Failed to fetch booked slots",
      });

    }
  }
);

router.post(
  "/:id/rating",
  requireAuth,

  async (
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

      booking.set({

        rating:
          req.body.rating,

        review:
          req.body.review,

      });

      await booking.save();

      res.json({

        message:
          "Rating submitted",

      });

    } catch (error) {

      console.log(error);

      res.status(500).json({

        message:
          "Error submitting rating",

      });
    }
  }
);

export const bookingRouter = router;