import mongoose from "mongoose";

const providerGallerySchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    imageUrl: {
      type: String,
      required: true,
    },

    cloudinaryId: {
      type: String,
      required: true,
    },

    likes: {
      type: Number,
      default: 0,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
providerGallerySchema.index({
  providerId: 1,
  createdAt: -1,
});

providerGallerySchema.index({
  category: 1,
});

export const ProviderGallery =
  mongoose.models.ProviderGallery ||
  mongoose.model(
    "ProviderGallery",
    providerGallerySchema
  );