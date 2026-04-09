import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    firstName: { type: String, },
    lastName: { type: String,  },
    email: { type: String, required: true, unique: true },
    phoneNumber: { type: String },
    countryCode: { type: String },
    otp: { type: String },
    password: {
      type: String,
      required: true,
    },
    otpExpiry: { type: Date  },
    resetToken: { type: String },
    isVerified: { type: Boolean, default: false },
    onBoarding: { type: Boolean, default: false },
    enable2fa: { type: Boolean, default: false },
    Channel: { type: String },
    otp2Fa: { type: String },
    Expiry2Fa: { type: Date  },
    phone2fa: { type: Boolean, default: false },
    email2fa: { type: Boolean, default: false },
    isDelete: { type: Boolean, default: false },
    isActive: { type: Boolean, default: false },
    accountType: {
      type: String,
      enum: ["individual", "organization","admin"],
    },
    // Only for individual accounts (optional)
    purposeOfUse: { type: String }, // e.g., "personal project", "freelancing", etc.
    // Default role for user in general context
    role: {
      type: String,
      // enum: [
      //   "admin",
      //   "projectManager",
      //   "teamLead",
      //   "developer",
      //   "qaEngineer",
      //   "uiuxDesigner",
      //   "devopsEngineer",
      //   "client",
      //   "hrManager",
      //   "supportEngineer",
      //   "intern",
      // ],
      default: "intern",
    },
    profilePic: { type: String }, // URL to profile picture
    googleId: { type: String, unique: true, sparse: true }, // optional, for social login
    // Multiple organization memberships with per-org roles
    organizations: [
      {
        organization: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Organization",
        },
        role: {
          type: String,
          enum: [
            "projectManager",
            "teamLead",
            "developer",
            "qaEngineer",
            "uiuxDesigner",
            "devopsEngineer",
            "client",
            "hrManager",
            "supportEngineer",
            "intern",
          ],
          default: "intern",
        },
      },
    ],
    // Primary organization ID (optional — can be used for current/active org)
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      default: null,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
