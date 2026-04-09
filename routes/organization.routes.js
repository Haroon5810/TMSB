import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
  addMember,
  deleteMember,
  editMember,
  organizationMembers,
} from "../controllers/organization.controller.js";
import { accountTypeMiddleware } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post(
  "/add",
  authMiddleware,
  accountTypeMiddleware("organization"),
  addMember
);
router.post(
  "/:id",
  authMiddleware,
  accountTypeMiddleware("organization"),
  editMember
);
router.delete(
  "/:id",
  authMiddleware,
  accountTypeMiddleware("organization"),
  deleteMember
);
router.get(
  "/:id",
  authMiddleware,
  accountTypeMiddleware("organization"),
  organizationMembers
);
export default router;
