import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Booking } from '../models/Booking';
import { requireAuth, requireSelfOrAdmin } from '../middleware/auth';
import { User } from '../models/User';

const router = Router();

// Get user dashboard stats
/**
 * @swagger
 * /user/dashboard/{userId}:
 *   get:
 *     summary: Get user dashboard stats
 *     tags: [User]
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
 *         description: User statistics
 */
router.get(
  '/dashboard/:userId',
  requireAuth,
  requireSelfOrAdmin,
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;

      // Total bookings
      const totalBookings = await Booking.countDocuments({ userId });

      // Completed bookings
      const completedBookings = await Booking.find({
        userId,
        status: 'completed'
      });

      const completedServices = completedBookings.length;

      // 💰 Amount spent from estimatedCost
      const amountSpent = completedBookings.reduce(
        (total, booking) => total + (booking.estimatedCost || 0),
        0
      );

      res.json({
        totalBookings,
        amountSpent,
        completedServices,
        favorites: 0 // keep 0 or implement later
      });

    } catch (error) {
      res.status(500).json({
        message: 'Error fetching user stats',
        error
      });
    }
  }
);

// Get user profile

/**
 * @swagger
 * /user/profile/{id}:
 *   get:
 *     summary: Get user profile
 *     tags: [User]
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
 *         description: User profile fetched successfully
 */
router.get('/profile/:id', requireAuth, requireSelfOrAdmin, async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id).select('name email phone address createdAt');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || '',
      createdAt: user.createdAt
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching profile', error });
  }
});

// Update user profile
/**
 * @swagger
 * /user/profile/{id}:
 *   put:
 *     summary: Update user profile
 *     tags: [User]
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
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put('/profile/:id', requireAuth, requireSelfOrAdmin, async (req: Request, res: Response) => {
  try {
    const { name, email, phone, address } = req.body;

    const updates: Record<string, string> = {};
    if (typeof name === 'string') updates.name = name.trim();
    if (typeof email === 'string') updates.email = email.trim().toLowerCase();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof address === 'string') updates.address = address.trim();

    if (updates.email) {
      const existing = await User.findOne({
        email: updates.email,
        _id: { $ne: req.params.id }
      });
      if (existing) {
        return res.status(400).json({ message: 'Email already in use' });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('name email phone address createdAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Booking.updateMany(

  {

    userId: user._id,

  },

  {

    $set: {

      customerName:
        user.name,

      customerEmail:
        user.email,

      customerPhone:
        user.phone,

    },

  }

);

    res.json({
      id: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || '',
      createdAt: user.createdAt
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating profile', error });
  }
});

// Change password
/**
 * @swagger
 * /user/change-password/{id}:
 *   post:
 *     summary: Change user password
 *     tags: [User]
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
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password changed successfully
 */
router.post('/change-password/:id', requireAuth, requireSelfOrAdmin, async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    // verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password incorrect' });
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error changing password', error });
  }
});

// Get favorites
/**
 * @swagger
 * /user/favorites/{userId}:
 *   get:
 *     summary: Get user favorites
 *     tags: [User]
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
 *         description: User favorites
 */
router.get(

  '/favorites/:userId',

  requireAuth,

  requireSelfOrAdmin,

  async (
    req: Request,
    res: Response
  ) => {

    try {

      const user =
        await User.findById(
          req.params.userId
        )

          .populate(
            "favorites"
          );

      if (!user) {

        return res.status(404).json({

          message:
            "User not found"

        });
      }

      res.json(
        user.favorites || []
      );

    } catch (error) {

      res.status(500).json({

        message:
          "Error fetching favorites",

        error

      });
    }
  }
);
// Get transactions
/**
 * @swagger
 * /user/transactions/{userId}:
 *   get:
 *     summary: Get user transactions
 *     tags: [User]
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
 *         description: User transactions
 */
router.get('/transactions/:userId', async (req: Request, res: Response) => {
  res.json([
    { id: 'tx1', date: '2024-01-20', amount: 500, status: 'success', description: 'Plumbing Service' },
    { id: 'tx2', date: '2024-01-15', amount: 1200, status: 'success', description: 'House Cleaning' }
  ]);
});

export const userRouter = router;
