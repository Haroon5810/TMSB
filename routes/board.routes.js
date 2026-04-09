import express from "express";
import {
  getColumns,
  createColumn,
  updateColumn,
  deleteColumn,
  reorderColumns,
} from "../controllers/boardColumn.controller.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import { accountTypeMiddleware } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/columns", authMiddleware, getColumns);
router.post("/columns", authMiddleware, createColumn);
router.patch("/columns/reorder", authMiddleware, reorderColumns);
router.patch("/columns/:id", authMiddleware, updateColumn);
router.delete("/columns/:id", authMiddleware, deleteColumn);

export default router;
