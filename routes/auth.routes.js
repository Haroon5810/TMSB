/**
 * @file auth.routes.js
 * @description Defines authentication and user account related routes.
 * Includes registration, login, password management, OTP, 2FA, account updates,
 * and Google OAuth integration.
 */

import express from "express";
import passport from "../config/googleStrategy.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import {
  accountType,
  allOrganization,
  allUsers,
  checkUserName,
  deleteAccount,
  enable2fa,
  forgotPassword,
  login,
  onboardData,
  refreshToken,
  register,
  resend2faOTP,
  resendLogin2faOTP,
  resendOtp,
  resetPassword,
  sendOTPChoice,
  toggleActiveInactive,
  allTasksAdmin,
  updatePassword,
  UpdateUserSetting,
  userInfo,
  validToken,
  verify2faOTP,
  verifyLogin2faOTP,
  verifyOtp,
} from "../controllers/auth.controller.js";
import { optionalUploadMiddleware } from "../middlewares/uploadmiddlware.js";
import { accountTypeMiddleware, roleMiddleware } from "../middlewares/roleMiddleware.js";

const router = express.Router();

/**
 * @route POST /check-username
 * @description Checks if a username is available.
 * @access Public
 */
router.post("/check-username", checkUserName);

/**
 * @route POST /register
 * @description Registers a new user.
 * @access Public
 */
router.post("/register", register);

/**
 * @route POST /choice-otp
 * @description Sends an OTP based on the user's chosen method (email/phone).
 * @access Public
 */
router.post("/choice-otp", sendOTPChoice);

/**
 * @route POST /resend-otp
 * @description Resends OTP for verification.
 * @access Public
 */
router.post("/resend-otp", resendOtp);

/**
 * @route POST /verify-otp
 * @description Verifies OTP during registration or onboarding.
 * @access Public
 */
router.post("/verify-otp", verifyOtp);

/**
 * @route POST /onboard-data
 * @description Saves additional onboarding information for a user.
 * @access Public
 */
router.post("/onboard-data", onboardData);

/**
 * @route POST /refresh-token
 * @description Refreshes an expired access token using a refresh token.
 * @access Public
 */
router.post("/valid-token", validToken);
/**
 * @route POST /refresh-token
 * @description Refreshes an expired access token using a refresh token.
 * @access Public
 */
router.post("/refresh-token", refreshToken);

/**
 * @route PUT /update-password
 * @description Updates a user's password.
 * @access Private
 */
router.put("/update-password", authMiddleware, updatePassword);

/**
 * @route POST /forgot-password
 * @description Sends a password reset link or OTP to the user.
 * @access Public
 */
router.post("/forgot-password", forgotPassword);

/**
 * @route POST /reset-password
 * @description Resets a user's password using OTP or reset token.
 * @access Public
 */
router.post("/reset-password", resetPassword);

/**
 * @route POST /login
 * @description Authenticates a user and returns tokens (may require 2FA).
 * @access Public
 */
router.post("/login", login);
router.get("/all-users",authMiddleware, accountTypeMiddleware("admin"), allUsers);
router.get("/all-org",authMiddleware, accountTypeMiddleware("admin"), allOrganization);
router.get("/all-tasks-admin",authMiddleware, accountTypeMiddleware("admin"), allTasksAdmin);
router.patch("/active-inactive/:userId",authMiddleware, accountTypeMiddleware("admin"), toggleActiveInactive);

/**
 * @route POST /login-verify
 * @description Verifies the OTP for 2FA during login.
 * @access Public
 */
router.post("/login-verify", verifyLogin2faOTP);

/**
 * @route POST /resend-login-otp
 * @description Resends 2FA OTP during login.
 * @access Public
 */
router.post("/resend-login-otp", resendLogin2faOTP);

/**
 * @route POST /enable-2fa
 * @description Enables 2FA for a user account.
 * @access Private
 */
router.post("/enable-2fa", authMiddleware, enable2fa);

/**
 * @route POST /verify-2fa
 * @description Verifies the OTP for enabling 2FA.
 * @access Private
 */
router.post("/verify-2fa", authMiddleware, verify2faOTP);

/**
 * @route GET /resend-2fa
 * @description Resends OTP for enabling 2FA.
 * @access Private
 */
router.get("/resend-2fa", authMiddleware, resend2faOTP);

/**
 * @route POST /delete-account
 * @description Deletes a user account.
 * @access Private
 */
router.delete("/delete-account", authMiddleware, deleteAccount);

/**
 * @route POST /update-settings
 * @description Updates user account settings (name, email, phone, etc.).
 * @access Private
 */
router.post(
  "/update-settings",
  authMiddleware,
  optionalUploadMiddleware("image"),
  UpdateUserSetting
);
router.get("/accountype", authMiddleware, accountType);
router.get("/user-info", authMiddleware, userInfo);
/**
 * @route GET /google
 * @description Initiates Google OAuth 2.0 authentication process.
 * @access Public
 */
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

/**
 * @route GET /google/callback
 * @description Handles Google OAuth 2.0 callback after authentication.
 * @access Public
 */
// router.get(
//   "/google/callback",
//   passport.authenticate("google", { failureRedirect: "/login" }),
//   (req, res) => {
//     console.log(req.user);
//     res.redirect("http://localhost:3000/auth/sign-up");
//   }
// );
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login",
    session: false,
  }),
  (req, res) => {
    const { accessToken, refreshToken, newtempToken, onBoarding, user } =
      req.user;

    const data = {
      success: true,
      onBoarding: !!onBoarding,
      tempToken: newtempToken,
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
      },
    };

    res.send(`
      <script>
        window.opener.postMessage(${JSON.stringify(data)}, "${
      process.env.FRONTEND_URL
    }");
        window.close();
      </script>
    `);
  }
);

export default router;
