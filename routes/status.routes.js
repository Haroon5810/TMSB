import express from "express";
import { mainServerRunning } from "../controllers/status.controller.js";

const router = express.Router();

router.get("/", mainServerRunning);

export default router;
