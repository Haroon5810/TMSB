/**
 * @file Initializes and starts the Express server for the Task Management System.
 * Configures middleware, session handling, passport authentication, routes, and database connection.
 */

import express from "express";
import cors from "cors";
import redis from "./config/redisClient.js";
import bodyParser from "body-parser";
import { createServer } from "http";

import colors from "colors";
import ConnectDataBase from "./config/connection.js";
import dotenv from "dotenv";
import morgan from "morgan";
import passport from "passport";
import expressSession from "express-session";
import connectedRoutes from "./routes/server.routes.js";
import limiter from "./middlewares/ratelimiter.js";
import { mainServerRunnig } from "./controllers/status.controller.js";

// Load environment variables from .env file
dotenv.config();
const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 5050;

// Enable console colors for development
colors.enable();

/**
 * Logs incoming HTTP requests using Morgan middleware.
 */
app.use(morgan("dev"));
// Apply rate limiter to **all requests**
// app.use(limiter);

/**
 * Session configuration middleware for handling user sessions.
 *
 * @property {string} secret - Secret key used to sign the session ID cookie.
 * @property {boolean} resave - Forces session to be saved even when unmodified.
 * @property {boolean} saveUninitialized - Forces uninitialized sessions to be saved.
 * @property {object} cookie - Settings for the session cookie.
 */
app.use(
  expressSession({
    secret: process.env.SESSION_SECRET || "keyboard cat", // Use a strong secret in production
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true if using HTTPS in production
      maxAge: 24 * 60 * 60 * 1000, // 1 day
    },
  })
);

/**
 * Initializes Passport authentication and session handling.
 */
app.use(passport.initialize());
app.use(passport.session());

/**
 * Enables Cross-Origin Resource Sharing (CORS).
 */
// Allow only Next.js local dev URL
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "https://task-managemant-fron-end.vercel.app",
      "https://tmsf.vercel.app/auth/sign-in"
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  })
);

app.use(express.json());
app.use(bodyParser.json());
app.use(express.json());

/**
 * Middleware to parse incoming JSON requests.
 */

/**
 * Loads all application routes.
 *
 * @function connectedRoutes
 * @param {Express.Application} app - The Express app instance.
 */
connectedRoutes(app);

// Test route
app.get("/", mainServerRunnig);

/**
 * Starts the Express server after establishing a database connection.
 *
 * @async
 * @function
 * @param {number|string} PORT - The port number to listen on.
 */
// app.listen(PORT, async () => {
//   await ConnectDataBase(); // Ensure database connection is established
//   console.log(`Server listening on port ${PORT}`.blue.underline);
// });

httpServer.listen(PORT, () => {
  console.log(
    `🚀 Server running on port ${PORT}\n${`http://localhost:${PORT}/`}`.green
      .underline
  );
});
// Connect to the database
ConnectDataBase().catch((err) => {
  console.error("❌ Database connection failed:", err);
});

// Export app
export default app;
