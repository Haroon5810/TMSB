// Route Imports
import authRoutes from "../routes/auth.routes.js";
import uploadRoutes from "../routes/upload.routes.js";
import organizationRoutes from "../routes/organization.routes.js";
import taskRoutes from "../routes/task.routes.js";
import commentRoutes from "../routes/comment.routes.js";
import boardRoutes from "../routes/board.routes.js";

/**
 * Connect all application routes to the Express app.
 *
 * @param {import('express').Express} app - The Express application instance
 */

const connectedRoutes = (app) => {
  app.use("/api/auth", authRoutes);
  app.use("/api/upload", uploadRoutes);
  app.use("/api/organization", organizationRoutes);
  app.use("/api/task", taskRoutes);
  app.use("/api/comment", commentRoutes);
  app.use("/api/board", boardRoutes);
};

export default connectedRoutes;
