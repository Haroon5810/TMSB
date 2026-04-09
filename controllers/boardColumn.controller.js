import BoardColumn from "../models/boardColumn.model.js";
import User from "../models/user.model.js";

const DEFAULT_COLUMNS = [
  { title: "To Do", statusKey: "todo", position: 1000, isDefault: true, color: "#94a3b8" },
  { title: "In Queue", statusKey: "inQueue", position: 2000, isDefault: true, color: "#818cf8" },
  { title: "In Progress", statusKey: "inProgress", position: 3000, isDefault: true, color: "#3b82f6" },
  { title: "Testing", statusKey: "Testing", position: 4000, isDefault: true, color: "#a855f7" },
  { title: "Bug Found", statusKey: "bugFound", position: 5000, isDefault: true, color: "#ef4444" },
  { title: "Review", statusKey: "inReveiw", position: 6000, isDefault: true, color: "#f97316" },
  { title: "Completed", statusKey: "Completed", position: 7000, isDefault: true, color: "#22c55e" },
];

const seedDefaultColumns = async (filter) => {
  const columns = DEFAULT_COLUMNS.map((col) => ({
    ...col,
    ...filter,
  }));
  await BoardColumn.insertMany(columns);
  return BoardColumn.find(filter).sort({ position: 1 });
};

export const getColumns = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const user = await User.findById(userId);

    // Determine filter: org-based or user-based
    let filter;
    if (user && user.organizationId) {
      filter = { organizationId: user.organizationId };
    } else {
      filter = { userId: user._id };
    }

    let columns = await BoardColumn.find(filter).sort({ position: 1 });

    if (columns.length === 0) {
      columns = await seedDefaultColumns(filter);
    }

    return res.status(200).json({ success: true, columns });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const createColumn = async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { title, color } = req.body;

    if (!title || !title.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Column title is required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User not found" });
    }

    // Determine filter: org-based or user-based
    let filter;
    if (user.organizationId) {
      filter = { organizationId: user.organizationId };
    } else {
      filter = { userId: user._id };
    }

    const statusKey = title.trim().replace(/\s+/g, "_").toLowerCase();

    const existing = await BoardColumn.findOne({
      ...filter,
      statusKey,
    });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: "A column with this name already exists" });
    }

    const lastColumn = await BoardColumn.findOne(filter)
      .sort({ position: -1 });
    const position = lastColumn ? lastColumn.position + 1000 : 1000;

    const column = await BoardColumn.create({
      ...filter,
      title: title.trim(),
      statusKey,
      position,
      isDefault: false,
      color: color || "#e2e8f0",
    });

    return res.status(201).json({
      success: true,
      message: "Column created",
      column,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const updateColumn = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, color } = req.body;

    const column = await BoardColumn.findById(id);
    if (!column) {
      return res
        .status(404)
        .json({ success: false, message: "Column not found" });
    }

    if (title) column.title = title.trim();
    if (color) column.color = color;
    await column.save();

    return res.status(200).json({
      success: true,
      message: "Column updated",
      column,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteColumn = async (req, res) => {
  try {
    const { id } = req.params;

    const column = await BoardColumn.findById(id);
    if (!column) {
      return res
        .status(404)
        .json({ success: false, message: "Column not found" });
    }

    if (column.isDefault) {
      return res
        .status(400)
        .json({ success: false, message: "Cannot delete a default column" });
    }

    await BoardColumn.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Column deleted",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const reorderColumns = async (req, res) => {
  try {
    const { columns } = req.body;

    if (!Array.isArray(columns) || columns.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Columns array is required" });
    }

    const bulkOps = columns.map((col) => ({
      updateOne: {
        filter: { _id: col.id },
        update: { $set: { position: col.position } },
      },
    }));

    await BoardColumn.bulkWrite(bulkOps);

    return res.status(200).json({
      success: true,
      message: "Columns reordered",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
