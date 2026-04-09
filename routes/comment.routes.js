import express from "express";
import {
  addComment,
  getComments,
  editComment,
  deleteComment,
} from "../controllers/comment.controller.js";
import authMiddleware from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/:taskId", authMiddleware, addComment);
router.get("/:taskId", authMiddleware, getComments);
router.patch("/:commentId", authMiddleware, editComment);
router.delete("/:commentId", authMiddleware, deleteComment);

export default router;
