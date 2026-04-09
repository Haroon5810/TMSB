import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    industryType: { type: String },
    address: { type: String },
    contactEmail: { type: String },
    logo: { type: String },
    members: [
      {
        userid: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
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
  },
  { timestamps: true }
);

const Organization = mongoose.model("Organization", organizationSchema);
export default Organization;
