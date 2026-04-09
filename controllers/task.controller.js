import mongoose from "mongoose";
import Task from "../models/task.model.js";
import User from "../models/user.model.js";
import Organization from "../models/organization.model.js";
import Comment from "../models/comment.model.js";
import { sendEmail } from "../services/email-services.service.js";

export const addTask = async (req, res) => {
  const {
    name,
    description,
    image,
    status,
    duedate,
    tags,
    assignto,
    createdBy,
    priority,
    docLinks,
  } = req.body;
  const user = req.user;
  const createdBY = createdBy || user.id;
  const assigned = user.accountType === "individual" ? user.id : assignto;

  try {
    // Calculate position: place at end of target column
    const taskStatus = status || "todo";
    const lastTask = await Task.findOne({ createdBy: createdBY, status: taskStatus })
      .sort({ position: -1 });
    const position = lastTask ? lastTask.position + 1000 : 1000;

    // Handle attachments from multiple file uploads
    const attachments = req.cloudinaryUrls || [];
    if (req.cloudinaryUrl) attachments.push(req.cloudinaryUrl);

    // Parse docLinks if sent as JSON string
    let parsedDocLinks = [];
    if (docLinks) {
      try {
        parsedDocLinks = typeof docLinks === "string" ? JSON.parse(docLinks) : docLinks;
      } catch (e) {
        parsedDocLinks = [];
      }
    }

    const task = new Task({
      name,
      description,
      image: req.cloudinaryUrl || null,
      attachments,
      docLinks: parsedDocLinks,
      status: taskStatus,
      position,
      duedate,
      tags,
      assignto: assigned,
      createdBy: createdBY,
      priority,
    });
    const creator = await User.findById(createdBY);
    const assignee = await User.findById(assigned);
    await task.save();

    // only send email if it's an organization assigning tasks
    if (
      creator.accountType === "organization" &&
      assignee?.email 
    ) {
      const subject = `New Task Assigned: ${name}`;
      const text = `A new task "${name}" has been assigned to you.`;
      const html = `
    <p>Hello ${assignee.firstName},</p>
    <p>A new task <strong>"${name}"</strong> has been assigned to you.</p>
    <p><strong>Due Date:</strong> ${duedate}</p>
    <p><strong>Priority:</strong> ${priority}</p>
    <p>Description: ${description}</p>
  `;

      await sendEmail(assignee.email, subject, text, html);
    }

    return res
      .status(200)
      .json({ success: true, message: "Task Created SuccesFully", task });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internel Server Error" });
  }
};
export const editTask = async (req, res) => {
  const {
    name,
    description,
    image,
    status,
    duedate,
    tags,
    assignto,
    createdBy,
    priority,
    docLinks,
    removeAttachments,
  } = req.body;

  const { id: taskId } = req.params;
  const user = req.user;

  const createdBY = createdBy || user.id;

  try {
    // find existing task
    const existingTask = await Task.findById(taskId);
    if (!existingTask) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    // update fields only if provided
    if (name) existingTask.name = name;
    if (description) existingTask.description = description;
    if (status) existingTask.status = status;
    if (duedate) existingTask.duedate = duedate;
    if (tags) existingTask.tags = tags;
    if (assignto) existingTask.assignto = assignto;
    if (createdBY) existingTask.createdBy = createdBY;
    if (priority) existingTask.priority = priority;

    // only replace image if a new one is uploaded
    if (req.cloudinaryUrl) {
      existingTask.image = req.cloudinaryUrl;
    }

    // Handle new attachments from multiple file uploads
    if (req.cloudinaryUrls && req.cloudinaryUrls.length > 0) {
      existingTask.attachments = [
        ...(existingTask.attachments || []),
        ...req.cloudinaryUrls,
      ];
    }
    if (req.cloudinaryUrl) {
      existingTask.attachments = [
        ...(existingTask.attachments || []),
        req.cloudinaryUrl,
      ];
    }

    // Remove specific attachments if requested
    if (removeAttachments) {
      const toRemove = typeof removeAttachments === "string"
        ? JSON.parse(removeAttachments)
        : removeAttachments;
      existingTask.attachments = (existingTask.attachments || []).filter(
        (url) => !toRemove.includes(url)
      );
    }

    // Update docLinks
    if (docLinks) {
      const parsedDocLinks = typeof docLinks === "string"
        ? JSON.parse(docLinks)
        : docLinks;
      existingTask.docLinks = parsedDocLinks;
    }

    await existingTask.save();

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task: existingTask,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};
export const updateStatusTask = async (req, res) => {
  const { status } = req.body;
  const { id: taskId } = req.params;

  try {
    const updatedTask = await Task.findByIdAndUpdate(
      taskId,
      { status },
      { new: true } // returns the updated document
    )
      .populate("createdBy") // get creator info
      .populate("assignto"); // get assignee info

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }
    console.log("update task staus stas", updatedTask);
    console.log(updatedTask.createdBy?.accountType);
    // if the task was created by an Organization → send status update email
    if (updatedTask.createdBy?.accountType === "organization") {
      let subject = "";
      let text = "";
      let html = "";
      console.log("inside");
      switch (status) {
        case "inProgress":
          subject = `Task In Progress: ${updatedTask.name}`;
          text = `The task "${updatedTask.name}" is now in progress.`;
          html = `
            <p>Hello ${updatedTask.assignto.firstName},</p>
            <p>The task <strong>"${updatedTask.name}"</strong> is now marked as <em>In Progress</em>.</p>
            <p><strong>Due Date:</strong> ${updatedTask.duedate}</p>
          `;
          break;

        case "Completed":
          subject = `Task Completed: ${updatedTask.name}`;
          text = `The task "${updatedTask.name}" has been marked as completed.`;
          html = `
            <p>Hello ${updatedTask.assignto.firstName},</p>
            <p>Great news! The task <strong>"${updatedTask.name}"</strong> has been marked as <em>Completed</em>.</p>
          `;
          break;

        default:
          subject = `Task Update: ${updatedTask.name}`;
          text = `The status of task "${updatedTask.name}" has been updated to ${status}.`;
          html = `
            <p>Hello ${updatedTask.assignto.firstName},</p>
            <p>The status of task <strong>"${updatedTask.name}"</strong> has been updated to <em>${status}</em>.</p>
          `;
          break;
      }

      await sendEmail(updatedTask.createdBy.email, subject, text, html);
    }
    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task: updatedTask, // ✅ return updatedTask instead of undefined variable
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};
export const deleteTask = async (req, res) => {
  const { id } = req.params;
  try {
    const task = await Task.findByIdAndDelete(id);
    if (!task) {
      return res
        .status(400)
        .json({ message: "Task Not Found", success: false });
    }
    return res
      .status(200)
      .json({ success: true, message: "Task Deleted SuccesFully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "internal Server Error", success: false });
  }
};
export const allTaskUser = async (req, res) => {
  const { id: userId } = req.user;
  const { q, status, priority, page = 1, limit = 12 } = req.query;

  try {
    // Base filter → only tasks assigned to this user
    let filter = { assignto: userId };

    // Search
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    // Status filter (only if provided)
    if (status && status !== "all") {
      filter.status = status;
    }

    // Priority filter (only if provided)
    if (priority && priority !== "all") {
      filter.priority = priority;
    }

    // Pagination setup
    const skip = (Number(page) - 1) * Number(limit);

    // Query DB (paginated)
    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate("createdBy")
      .populate("assignto");

    // Count total for pagination
    const total = await Task.countDocuments({ assignto: userId });

    // Stats counts (ignores pagination, counts all for this user)
    const [inProgress, testing, review, completed, overdue] = await Promise.all(
      [
        Task.countDocuments({ assignto: userId, status: "inProgress" }),
        Task.countDocuments({ assignto: userId, status: "Testing" }),
        Task.countDocuments({ assignto: userId, status: "inReveiw" }),
        Task.countDocuments({ assignto: userId, status: "Completed" }),
        Task.countDocuments({
          assignto: userId,
          duedate: { $lt: new Date() },
          status: { $ne: "Completed" },
        }),
      ]
    );

    return res.status(200).json({
      success: true,
      tasks,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        inProgress,
        testing,
        review,
        completed,
        overdue,
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const allTaskOrganization = async (req, res) => {
  const { id: userId } = req.user;
  const { q, status, priority, page = 1, limit = 12 } = req.query;

  try {
    // Base filter
    let filter = { createdBy: userId };

    // Search (case-insensitive in title or description)
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    // Status filter (only if provided)
    if (status && status !== "all") {
      filter.status = status;
    }

    // Priority filter (only if provided)
    if (priority && priority !== "all") {
      filter.priority = priority;
    }

    // Pagination setup
    const skip = (Number(page) - 1) * Number(limit);

    // Query DB
    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 }) // newest first
      .skip(skip)
      .limit(Number(limit))
      .populate("createdBy")
      .populate("assignto");

    // Count total for pagination
    const total = await Task.countDocuments(filter);
    // Stats counts (ignores pagination, counts all for this user)
    const [inProgress, testing, review, completed, overdue] = await Promise.all(
      [
        Task.countDocuments({ createdBy: userId, status: "inProgress" }),
        Task.countDocuments({ createdBy: userId, status: "Testing" }),
        Task.countDocuments({ createdBy: userId, status: "inReveiw" }),
        Task.countDocuments({ createdBy: userId, status: "Completed" }),
        Task.countDocuments({
          createdBy: userId,
          duedate: { $lt: new Date() },
          status: { $ne: "Completed" },
        }),
      ]
    );

    return res.status(200).json({
      success: true,
      tasks,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        inProgress,
        testing,
        review,
        completed,
        overdue,
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const dashBoardStats = async (req, res) => {
  const user = req.user;

  try {
    let taskFilter = {};
    let orgMembersCount = 0;

    if (user.accountType === "organization") {
      // fetch full user from DB to get organizationId
      const dbUser = await User.findById(user.id);
      if (!dbUser || !dbUser.organizationId) {
        return res.status(400).json({
          success: false,
          message: "Organization not found for this user",
        });
      }

      taskFilter = { createdBy: user.id };

      // find organization and members
      const org = await Organization.findById(dbUser.organizationId).populate(
        "members.userid",
        "email profilePic firstName lastName countryCode phoneNumber"
      );
      orgMembersCount = org?.members?.length || 0;
    } else {
      // individual user → tasks created by or assigned to them
      taskFilter = { $or: [{ createdBy: user.id }, { assignto: user.id }] };
    }

    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));

    // Aggregate stats
    const totalTasks = await Task.countDocuments(taskFilter);
    const completedTasks = await Task.countDocuments({
      ...taskFilter,
      status: "Completed",
    });
    console.log(taskFilter);
    const inProgressTasks = await Task.countDocuments({
      ...taskFilter,
      status: "inProgress",
    });
    const overdueTasks = await Task.countDocuments({
      ...taskFilter,
      duedate: { $lt: new Date() },
      status: { $ne: "completed" },
    });
    const todayTasks = await Task.countDocuments({
      ...taskFilter,
      duedate: { $gte: todayStart, $lte: todayEnd },
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalTasks,
        completedTasks,
        completionRate:
          totalTasks > 0
            ? ((completedTasks / totalTasks) * 100).toFixed(1) + "%"
            : "0%",
        inProgressTasks,
        overdueTasks,
        todayTasks,
        ...(user.accountType === "organization" && {
          teamMembers: orgMembersCount,
        }),
      },
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const dashBoardTodayTask = async (req, res) => {
  const user = req.user;

  try {
    let taskFilter = {};

    if (user.accountType === "organization") {
      // fetch full user from DB to get organizationId
      const dbUser = await User.findById(user.id);
      if (!dbUser || !dbUser.organizationId) {
        return res.status(400).json({
          success: false,
          message: "Organization not found for this user",
        });
      }

      taskFilter = { createdBy: user.id };
    } else {
      // individual user → tasks created by or assigned to them
      taskFilter = { $or: [{ createdBy: user.id }, { assignto: user.id }] };
    }

    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));

    const todayTasks = await Task.find({
      ...taskFilter,
      duedate: { $gte: todayStart, $lte: todayEnd },
    });

    return res.status(200).json({
      success: true,
      task: todayTasks,
      total: todayTasks.length,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const dashBoardInProgress = async (req, res) => {
  const user = req.user;

  try {
    let taskFilter = {};

    if (user.accountType === "organization") {
      // fetch full user from DB to get organizationId
      const dbUser = await User.findById(user.id);
      if (!dbUser || !dbUser.organizationId) {
        return res.status(400).json({
          success: false,
          message: "Organization not found for this user",
        });
      }

      taskFilter = { createdBy: user.id };
    } else {
      // individual user → tasks created by or assigned to them
      taskFilter = { $or: [{ createdBy: user.id }, { assignto: user.id }] };
    }

    const inProgressTasks = await Task.find({
      ...taskFilter,
      status: "inProgress",
    })
      .skip(0)
      .limit(10);

    return res.status(200).json({
      success: true,
      inProgressTasks,
      total: inProgressTasks.length,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const calendarTasks = async (req, res) => {
  const user = req.user;
  const { range, date } = req.query; // range: today | week | month, date: YYYY-MM-DD

  try {
    let taskFilter = {};

    if (user.accountType === "organization") {
      const dbUser = await User.findById(user.id);
      if (!dbUser || !dbUser.organizationId) {
        return res.status(400).json({
          success: false,
          message: "Organization not found for this user",
        });
      }

      taskFilter = { createdBy: user.id };
    } else {
      taskFilter = { $or: [{ createdBy: user.id }, { assignto: user.id }] };
    }

    // use given date or today as reference
    const baseDate = date ? new Date(date) : new Date();
    let startDate, endDate;

    if (range === "today") {
      startDate = new Date(baseDate.setHours(0, 0, 0, 0));
      endDate = new Date(baseDate.setHours(23, 59, 59, 999));
    } else if (range === "week") {
      const day = baseDate.getDay(); // Sunday=0
      startDate = new Date(baseDate);
      startDate.setDate(baseDate.getDate() - day); // start of week
      startDate.setHours(0, 0, 0, 0);

      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6); // end of week
      endDate.setHours(23, 59, 59, 999);
    } else if (range === "month") {
      startDate = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
      endDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
      endDate.setHours(23, 59, 59, 999);
    }

    // Add date filter if requested
    if (range) {
      taskFilter.duedate = { $gte: startDate, $lte: endDate };
    }

    // Fetch tasks
    const tasks = await Task.find(taskFilter)
      .populate("assignto", "firstName lastName email")
      .sort({ duedate: 1 });

    const formattedTasks = tasks.map((task) => ({
      id: task._id.toString(),
      title: task.name,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee: task.assignto
        ? `${task.assignto.firstName} ${task.assignto.lastName}`
        : "Unassigned",
      assigneeEmail: task.assignto?.email || "",
      dueDate: task.duedate,
      tags: task.tags,
      image: task.image || null,
      attachments: task.attachments || [],
      docLinks: task.docLinks || [],
      createdAt: task.createdAt,
    }));

    return res.status(200).json({
      success: true,
      range: range || "all",
      referenceDate: date || new Date().toISOString().split("T")[0],
      tasks: formattedTasks,
    });
  } catch (error) {
    console.error("Error fetching calendar tasks:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const allTaskKanban = async (req, res) => {
  const { id: userId } = req.user;
  const { assignto: filterAssignee } = req.query;

  try {
    let matchFilter = { createdBy: new mongoose.Types.ObjectId(userId) };
    if (filterAssignee) {
      matchFilter.assignto = new mongoose.Types.ObjectId(filterAssignee);
    }

    const pipeline = [
      { $match: matchFilter },
      { $sort: { position: 1, createdAt: -1 } },
      {
        $lookup: {
          from: "users",
          localField: "assignto",
          foreignField: "_id",
          as: "assignto",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                email: 1,
                profilePic: 1,
                username: 1,
              },
            },
          ],
        },
      },
      {
        $unwind: { path: "$assignto", preserveNullAndEmptyArrays: true },
      },
      {
        $lookup: {
          from: "users",
          localField: "createdBy",
          foreignField: "_id",
          as: "createdBy",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                email: 1,
                profilePic: 1,
                username: 1,
              },
            },
          ],
        },
      },
      {
        $unwind: { path: "$createdBy", preserveNullAndEmptyArrays: true },
      },
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "taskId",
          as: "comments",
        },
      },
      {
        $addFields: {
          commentCount: { $size: "$comments" },
        },
      },
      {
        $project: { comments: 0 },
      },
      {
        $group: {
          _id: "$status",
          tasks: { $push: "$$ROOT" },
          count: { $sum: 1 },
        },
      },
    ];

    const columns = await Task.aggregate(pipeline);

    return res.status(200).json({
      success: true,
      columns,
    });
  } catch (error) {
    console.error("Kanban error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const myTaskKanban = async (req, res) => {
  const { id: userId } = req.user;

  try {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const user = await User.findById(userId);

    // For org users: show only tasks assigned to them
    // For individual users: show tasks they created or are assigned to
    let matchFilter;
    if (user && user.organizationId) {
      matchFilter = { assignto: userObjectId };
    } else {
      matchFilter = {
        $or: [{ createdBy: userObjectId }, { assignto: userObjectId }],
      };
    }

    const pipeline = [
      { $match: matchFilter },
      { $sort: { position: 1, createdAt: -1 } },
      {
        $lookup: {
          from: "users",
          localField: "assignto",
          foreignField: "_id",
          as: "assignto",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                email: 1,
                profilePic: 1,
                username: 1,
              },
            },
          ],
        },
      },
      { $unwind: { path: "$assignto", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "createdBy",
          foreignField: "_id",
          as: "createdBy",
          pipeline: [
            {
              $project: {
                firstName: 1,
                lastName: 1,
                email: 1,
                profilePic: 1,
                username: 1,
              },
            },
          ],
        },
      },
      { $unwind: { path: "$createdBy", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "taskId",
          as: "comments",
        },
      },
      { $addFields: { commentCount: { $size: "$comments" } } },
      { $project: { comments: 0 } },
      {
        $group: {
          _id: "$status",
          tasks: { $push: "$$ROOT" },
          count: { $sum: 1 },
        },
      },
    ];

    const columns = await Task.aggregate(pipeline);

    return res.status(200).json({ success: true, columns });
  } catch (error) {
    console.error("My Kanban error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const updateTaskPosition = async (req, res) => {
  const { id: taskId } = req.params;
  const { status, position } = req.body;

  try {
    const task = await Task.findById(taskId);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const oldStatus = task.status;
    task.status = status;
    task.position = position;
    await task.save();

    // If status changed, trigger email notification
    if (oldStatus !== status) {
      const populatedTask = await Task.findById(taskId)
        .populate("createdBy")
        .populate("assignto");

      if (populatedTask.createdBy?.accountType === "organization" && populatedTask.assignto) {
        const subject = `Task Update: ${populatedTask.name}`;
        const text = `The status of task "${populatedTask.name}" has been updated to ${status}.`;
        const html = `
          <p>Hello ${populatedTask.assignto.firstName},</p>
          <p>The status of task <strong>"${populatedTask.name}"</strong> has been updated to <em>${status}</em>.</p>
        `;
        await sendEmail(populatedTask.createdBy.email, subject, text, html);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Task position updated",
      task,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
