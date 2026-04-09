import express from "express";
import {
  addTask,
  allTaskOrganization,
  allTaskUser,
  allTaskKanban,
  myTaskKanban,
  calendarTasks,
  dashBoardInProgress,
  dashBoardStats,
  dashBoardTodayTask,
  deleteTask,
  editTask,
  updateStatusTask,
  updateTaskPosition,
} from "../controllers/task.controller.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import { optionalUploadMiddleware } from "../middlewares/uploadmiddlware.js";
import { accountTypeMiddleware } from "../middlewares/roleMiddleware.js";
const router = express.Router();
router.post(
  "/add-task",
  authMiddleware,
  optionalUploadMiddleware("attachments", true),
  addTask
);
router.patch(
  "/edit-task/:id",
  authMiddleware,
  optionalUploadMiddleware("attachments", true),
  editTask
);
router.patch("/update-status-task/:id", authMiddleware, updateStatusTask);
router.get("/all-task", authMiddleware, allTaskUser);
router.get(
  "/all-task-org",
  authMiddleware,
  accountTypeMiddleware("organization"),
  allTaskOrganization
);
router.delete("/delete-task/:id", authMiddleware, deleteTask);
router.get("/dashboard-stats", authMiddleware, dashBoardStats);
router.get("/dashboard-today-task", authMiddleware, dashBoardTodayTask);
router.get("/dashboard-inprogress-task", authMiddleware, dashBoardInProgress);
router.get("/calender-task", authMiddleware, calendarTasks);
router.get(
  "/all-task-kanban",
  authMiddleware,
  accountTypeMiddleware("organization"),
  allTaskKanban
);
router.get("/my-task-kanban", authMiddleware, myTaskKanban);
router.patch("/update-position/:id", authMiddleware, updateTaskPosition);
export default router;
