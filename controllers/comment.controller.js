import Comment from "../models/comment.model.js";
import Task from "../models/task.model.js";

export const addComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;
    const { id: userId } = req.user;

    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Comment content is required" });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const comment = await Comment.create({
      content: content.trim(),
      taskId,
      commentedBy: userId,
    });

    const populated = await Comment.findById(comment._id).populate(
      "commentedBy",
      "firstName lastName profilePic username email"
    );

    return res.status(201).json({
      success: true,
      message: "Comment added",
      comment: populated,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const getComments = async (req, res) => {
  try {
    const { taskId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      Comment.find({ taskId })
        .populate("commentedBy", "firstName lastName profilePic username email")
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limit),
      Comment.countDocuments({ taskId }),
    ]);

    return res.status(200).json({
      success: true,
      comments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const editComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    const { id: userId } = req.user;

    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Comment content is required" });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    if (comment.commentedBy.toString() !== userId) {
      return res
        .status(403)
        .json({ success: false, message: "You can only edit your own comments" });
    }

    comment.content = content.trim();
    comment.isEdited = true;
    await comment.save();

    const populated = await Comment.findById(comment._id).populate(
      "commentedBy",
      "firstName lastName profilePic username email"
    );

    return res.status(200).json({
      success: true,
      message: "Comment updated",
      comment: populated,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { id: userId } = req.user;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    if (comment.commentedBy.toString() !== userId) {
      return res
        .status(403)
        .json({ success: false, message: "You can only delete your own comments" });
    }

    await Comment.findByIdAndDelete(commentId);

    return res.status(200).json({
      success: true,
      message: "Comment deleted",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
