import { Schema, model } from "mongoose";
import { generateQrCode } from "../utils/qrCode";

const cardSchema = new Schema({
  // Card identification
  card_id: {
    type: String,
    required: true,
    unique: true
  },

  // Dynamic QR: the printed QR encodes this code, never the username.
  // Sparse so legacy cards can exist until backfilled (utils/backfillQrCodes.ts).
  qr_code: {
    type: String,
    unique: true,
    sparse: true
  },

  // User data
  user_id: {
    type: String,
    unique: true,
    sparse: true  // Allows multiple null values, set on activation
  },
  privy_id: {
    type: String,
    unique: true,
    sparse: true  // Allows multiple null values, set on activation
  },
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: false
  },
  wallet: {
    type: String,
    required: false
  },

  // Profile (linktree-style)
  display_name: {
    type: String,
    required: false
  },
  bio: {
    type: String,
    maxlength: 200,
    required: false
  },
  profile_photo: {
    type: String,
    required: false
  },
  social_links: {
    type: [{
      platform: { type: String, required: true },
      url: { type: String, required: true },
      visible: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],
    default: []
  },

  // Card state
  isActivated: {
    type: Boolean,
    default: false
  },

  // Analytics
  taps_count: {
    type: Number,
    default: 0
  },
  profile_views: {
    type: Number,
    default: 0
  },
  qr_scans: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true // Automatically adds createdAt and updatedAt
});

// Every new card gets a QR code before it's first saved
cardSchema.pre('validate', function(next) {
  if (this.isNew && !this.qr_code) {
    this.qr_code = generateQrCode();
  }
  next();
});

// Pre-save hook to generate user_id when card is activated
cardSchema.pre('save', function(next) {
  // Only generate user_id if card is being activated and user_id doesn't exist
  if (this.isActivated && !this.user_id) {
    // Generate base64 ID from card_id + timestamp
    const data = `${this.card_id}-${Date.now()}`;
    this.user_id = Buffer.from(data).toString('base64').substring(0, 16);
  }
  next();
});

// Index for faster queries
cardSchema.index({ username: 1 });
cardSchema.index({ user_id: 1 });
cardSchema.index({ privy_id: 1 });

export const Card = model("Card", cardSchema);