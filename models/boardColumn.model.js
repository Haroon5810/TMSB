import mongoose from "mongoose";

const boardColumnSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    statusKey: {
      type: String,
      required: true,
    },
    position: {
      type: Number,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: "#e2e8f0",
    },
  },
  { timestamps: true }
);

boardColumnSchema.index({ organizationId: 1, statusKey: 1 }, { unique: true, partialFilterExpression: { organizationId: { $exists: true } } });
boardColumnSchema.index({ userId: 1, statusKey: 1 }, { unique: true, partialFilterExpression: { userId: { $exists: true } } });

const BoardColumn = mongoose.model("BoardColumn", boardColumnSchema);
export default BoardColumn;
