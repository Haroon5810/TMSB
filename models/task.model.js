import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String },
    attachments: [{ type: String }],
    docLinks: [
      {
        title: { type: String, required: true },
        url: { type: String, required: true },
      },
    ],
    status: {
      type: String,
      default: "todo",
    },
    position: { type: Number, default: 0 },
    duedate: { type: Date },
    tags: [{ type: String }],

    assignto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    priority: {
      type: String,
      enum: ["urgent", "high", "medium", "low"],
      default: "low",
    },
  },
  { timestamps: true }
);

const Task = mongoose.model("Task", taskSchema);
export default Task;
