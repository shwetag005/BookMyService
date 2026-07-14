import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { Category } from "../models/Category";

const router = Router();

const requireAdmin = (
  req: any,
  res: any,
  next: any
) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Admin only",
    });
  }

  next();
};

/* =========================================================
   PUBLIC ROUTE
   ========================================================= */

/**
 * @swagger
 * /admin/public/categories:
 *   get:
 *     summary: Get all active categories
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: List of active categories
 */
router.get(
  "/public/categories",
  async (_req, res) => {
    try {

      const categories =
        await Category.find({
          isActive: true,
        });

      res.json(categories);

    } catch (error) {

      res.status(500).json({
        message:
          "Error fetching active categories",
      });

    }
  }
);

/* =========================================================
   ADMIN ROUTES
   ========================================================= */

/**
 * @swagger
 * /admin/categories:
 *   post:
 *     summary: Create category
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post(
  "/categories",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {

      const category =
        new Category(req.body);

      await category.save();

      res.status(201).json(category);

    } catch (error) {

      res.status(500).json({
        message:
          "Error creating category",
      });

    }
  }
);

/**
 * @swagger
 * /admin/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get(
  "/categories",
  requireAuth,
  requireAdmin,
  async (_req, res) => {
    try {

      const categories =
        await Category.find();

      res.json(categories);

    } catch (error) {

      res.status(500).json({
        message:
          "Error fetching categories",
      });

    }
  }
);

/**
 * @swagger
 * /admin/categories/{id}:
 *   put:
 *     summary: Update category
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.put(
  "/categories/:id",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {

      const {
        name,
        subcategories,
        icon,
      } = req.body;

      const updatedCategory =
        await Category.findByIdAndUpdate(
          req.params.id,
          {
            name,
            subcategories,
            icon,
          },
          {
            returnDocument: "after",
          }
        );

      if (!updatedCategory) {
        return res.status(404).json({
          message:
            "Category not found",
        });
      }

      res.json(updatedCategory);

    } catch (error) {

      res.status(500).json({
        message:
          "Error updating category",
      });

    }
  }
);

/**
 * @swagger
 * /admin/categories/{id}:
 *   delete:
 *     summary: Delete category
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.delete(
  "/categories/:id",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {

      const deletedCategory =
        await Category.findByIdAndDelete(
          req.params.id
        );

      if (!deletedCategory) {
        return res.status(404).json({
          message:
            "Category not found",
        });
      }

      res.json({
        message:
          "Category deleted successfully",
      });

    } catch (error) {

      res.status(500).json({
        message:
          "Error deleting category",
      });

    }
  }
);

/**
 * @swagger
 * /admin/categories/{id}/toggle:
 *   patch:
 *     summary: Activate or deactivate category
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.patch(
  "/categories/:id/toggle",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {

      const category =
        await Category.findById(
          req.params.id
        );

      if (!category) {
        return res.status(404).json({
          message:
            "Category not found",
        });
      }

      category.isActive =
        !category.isActive;

      await category.save();

      res.json({
        message: `Category ${
          category.isActive
            ? "activated"
            : "deactivated"
        } successfully`,
        category,
      });

    } catch (error) {

      res.status(500).json({
        message:
          "Error updating category status",
      });

    }
  }
);

/**
 * @swagger
 * /admin/categories/{id}/subcategory:
 *   patch:
 *     summary: Add subcategory
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.patch(
  "/categories/:id/subcategory",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {

      const { subcategory } =
        req.body;

      if (!subcategory) {
        return res.status(400).json({
          message:
            "Subcategory is required",
        });
      }

      const category =
        await Category.findById(
          req.params.id
        );

      if (!category) {
        return res.status(404).json({
          message:
            "Category not found",
        });
      }

      if (
        !category.subcategories.includes(
          subcategory
        )
      ) {
        category.subcategories.push(
          subcategory
        );
      }

      await category.save();

      res.json(category);

    } catch (error) {

      res.status(500).json({
        message:
          "Error adding subcategory",
      });

    }
  }
);

export const adminRouter = router;