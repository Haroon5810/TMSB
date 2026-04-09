import User from "../models/user.model.js";
import Task from "../models/task.model.js";
import { userValidationSchema } from "../validators/user.validation.js";
import { comparePassword, hashPassword } from "../utils/crypto.js";
import { checkusername } from "../utils/check-username.js";
import Organization from "../models/organization.model.js";
import logger from "../models/logger.model.js";
import {
  decodeToken,
  generateAccessToken,
  generateRefreshToken,
  generateTempToken,
} from "../utils/token.js";
import { generateOTP } from "../utils/generate-otp.js";
import { sendEmail } from "../services/email-services.service.js";
import { SendSms } from "../services/phone-number.service.js";

export const checkUserName = async (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res
      .status(400)
      .json({ message: "UserName Required", success: false });
  }
  try {
    const takenUsername = await User.find({ username: username });
    console.log(takenUsername.length);
    if (takenUsername.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "Username Already Taken" });
    }

    return res
      .status(200)
      .json({ message: "UserName Available", success: true });
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
export const register = async (req, res) => {
  const parseResult = userValidationSchema.safeParse(req.body);

  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: parseResult.error.flatten().fieldErrors,
    });
  }

  const {
    username,
    email,
    firstName,
    lastName,
    countryCode,
    phoneNumber,
    password,
  } = parseResult.data;

  try {
    const usernameavailable = await checkusername(username);
    if (!usernameavailable) {
      return res.status(400).json({
        success: false,
        message: "UserName Already Taken.",
      });
    }
    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User With this Email Already Exits",
      });
    }
    const hashed = await hashPassword(password);
    console.log(hashed);
    const user = new User({
      username,
      firstName,
      lastName,
      email,
      phoneNumber,
      countryCode,
      password: hashed,
    });
    console.log("User created :", user);

    await user.save();
    console.log("User created but not saved:", user);

    // Log the activity
    await logger.create({
      user: user._id,
      action: "User Registered",
      metadata: {
        email: user.email,
        username: user.username,
      },
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
    const payload = {
      userid: user._id,
      email,
      countryCode,
      phoneNumber,
    };
    const tempToken = await generateTempToken(payload);

    return res.status(201).json({
      success: true,
      message: "Account Register SuccessFully.Please Varify Your Account",
      tempToken,
      payload,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
export const sendOTPChoice = async (req, res) => {
  const { tempToken, channel } = req.body;
  if (!tempToken) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid or Expire Token" });
  }

  try {
    const verifyToken = await decodeToken(tempToken, "temp");
    if (!verifyToken) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired temp token" });
    }
    const { email, countryCode, phoneNumber, userid } = verifyToken;

    // 2. Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 1 * 60 * 1000); // 5 minutes from now
    // 3. Store OTP in DB
    await User.findOneAndUpdate(
      { _id: userid },
      { otp: otp, otpExpiry: otpExpiry, isVerified: false },
      { upsert: true, new: true }
    );
    // 4. Send OTP based on the channel
    if (channel === "email") {
      await sendEmail(
        email,
        "Your OTP Code",
        `Your OTP is: ${otp}`,
        `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
      );
    } else if (channel === "sms") {
      await SendSms(
        `Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
        `${countryCode}${phoneNumber}`
      );
    } else {
      return res.status(400).json({
        success: true,
        message: `Invalid Channel Selcted Or Try Again`,
      });
    }

    const payload = {
      userid,
      email,
      countryCode,
      phoneNumber,
      channel,
    };
    const newtempToken = await generateTempToken(payload);

    // 5. Success response
    return res.status(200).json({
      success: true,
      message: `OTP sent via ${channel}`,
      tempToken: newtempToken,
      channel,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const resendOtp = async (req, res) => {
  const { tempToken } = req.body;
  try {
    const verifyToken = await decodeToken(tempToken, "temp");
    if (!verifyToken) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired temp token" });
    }
    const { userid, channel, email, countryCode, phoneNumber } = verifyToken;
    // 2. Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 1 * 60 * 1000); // 5 minutes from now
    // 3. Store OTP in DB
    await User.findOneAndUpdate(
      { _id: userid },
      { otp: otp, otpExpiry: otpExpiry, isVerified: false },
      { upsert: true, new: true }
    );
    // 4. Send OTP based on the channel
    if (channel === "email") {
      await sendEmail(
        email,
        "Your OTP Code",
        `Your OTP is: ${otp}`,
        `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
      );
    } else if (channel === "sms") {
      await SendSms(
        `Your OTP code is ${otp}. It will expire in 5 minutes.`,
        `${countryCode}${phoneNumber}`
      );
    } else {
      return res.status(400).json({
        success: true,
        message: `Invalid Channel Selcted Or Try Again`,
      });
    }

    const payload = {
      userid,
      email,
      countryCode,
      phoneNumber,
      channel,
    };
    const newtempToken = await generateTempToken(payload);

    // 5. Success response
    return res.status(200).json({
      success: true,
      message: `OTP Resend Successfylly`,
      tempToken: newtempToken,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: true, message: "Internel Server Error" });
  }
};
export const verifyOtp = async (req, res) => {
  const { tempToken, otp } = req.body;
  console.log(tempToken);
  console.log(otp);
  try {
    const verifyToken = await decodeToken(tempToken, "temp");
    if (!verifyToken) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired temp token" });
    }
    const { userid, email, countryCode, phoneNumber, channel } = verifyToken;
    console.log(userid);
    const otpRecord = await User.findOne({ _id: userid });
    if (!otpRecord) {
      return res.status(400).json({ success: false, message: "OTP not found" });
    }

    if (otpRecord.otp !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
    if (Date.now() > otpRecord.otpExpiry) {
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired" });
    }

    const user = await User.findById(userid);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    user.isActive=true
    await user.save();

    const payload = {
      userid,
      email,
      countryCode,
      phoneNumber,
      channel,
    };

    const newtempToken = await generateTempToken(payload, true);

    // 5. Success response
    return res.status(200).json({
      success: true,
      message: `Verification SuccesFully Complete`,
      tempToken: newtempToken,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: true, message: "Internel Server Error" });
  }
};
export const onboardData = async (req, res) => {
  const {
    tempToken,
    accountType,
    purposeofUse,
    role,
    name,
    industryType,
    address,
    contactEmail,
    // logo,
  } = req.body;
  if (!accountType) {
    return res
      .status(404)
      .json({ success: false, message: "Account Type Required" });
  }
  try {
    const verifyToken = await decodeToken(tempToken, "temp");
    if (!verifyToken) {
      return res.status(401).json({ success: false, message: "Login Again" });
    }
    const { userid } = verifyToken;
    const user = await User.findById(userid);
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    if (accountType === "individual") {
      user.accountType = accountType;
      user.purposeOfUse = purposeofUse;
      user.role = role;
      user.onBoarding = true;
      await user.save();
      const accessToken = await generateAccessToken(user);
      const refreshToken = await generateRefreshToken(user);
      return res.status(200).json({
        success: true,
        message: "SuccessFull Individual  Onboarding",
        accessToken,
        refreshToken,
      });
    } else if (accountType === "organization") {
      if (!name) {
        return res
          .status(404)
          .json({ success: false, message: "ORganizaion Name Required" });
      }
      if (!industryType) {
        return res
          .status(404)
          .json({ success: false, message: "Industry Type Required" });
      }
      if (!address) {
        return res
          .status(404)
          .json({ success: false, message: "Address Required" });
      }
      if (!contactEmail) {
        return res
          .status(404)
          .json({ success: false, message: "Contact Email Required" });
      }

      user.accountType = accountType;
      user.onBoarding = true;
      user.role = "admin";

      console.log(user);
      const organization = new Organization({
        name,
        ownerId: user._id,
        industryType,
        address,
        contactEmail,
        // logo,
      });
      await organization.save();
      user.organizationId = organization._id;
      await user.save();
      const accessToken = await generateAccessToken(user);
      const refreshToken = await generateRefreshToken(user);
      return res.status(200).json({
        success: true,
        message: "SuccessFull Organization  Onboarding",
        accessToken,
        refreshToken,
      });
    }
    return res
      .status(400)
      .json({ success: false, message: "Invalid Account Type" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  try {
    const verifyToken = await decodeToken(refreshToken, "refresh");
    if (!verifyToken) {
      return res.status(401).json({ success: false, message: "unauthorized" });
    }
    const { id } = verifyToken;
    const user = await User.findById(id);
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    const accessToken = await generateAccessToken(user);
    return res.status(200).json({
      success: true,
      message: "Token Refreshed SuccesFully",
      accessToken,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const validToken = async (req, res) => {
  const { accessToken } = req.body;
  try {
    const verifyToken = await decodeToken(accessToken, "access");
    if (!verifyToken) {
      return res.status(401).json({ success: false, message: "unauthorized" });
    }

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const updatePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const { id } = req.user;
  if (!oldPassword) {
    return res
      .status(400)
      .json({ success: false, message: "Old Password Required" });
  }
  if (!newPassword) {
    return res
      .status(400)
      .json({ success: false, message: "New Password Required" });
  }
  try {
    const user = await User.findById(id);
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    const userpreviousPassword = user.password;
    const compare = await comparePassword(oldPassword, userpreviousPassword);
    if (!compare) {
      return res.status(400).json({
        success: false,
        message: "In Correct Password",
      });
    }
    const hasedNewPassword = await hashPassword(newPassword);
    const isOld = await comparePassword(newPassword, userpreviousPassword);
    if (isOld) {
      return res.status(400).json({
        success: false,
        message: "New Password Cannot be Old Passowrd",
      });
    }
    user.password = hasedNewPassword;
    await user.save();
    return res
      .status(200)
      .json({ success: true, message: "Password Updated SuccesFully" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Erorr" });
  }
};
export const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: "Email Required" });
  }
  try {
    const user = await User.findOne({ email: email });
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }

    const payload = {
      userid: user._id,
    };
    const resetToken = await generateTempToken(payload);
    user.resetToken = resetToken;
    await user.save();
    const URL = `https://task-managemant-fron-end.vercel.app/auth/reset-password?token=${resetToken}`;

    await sendEmail(
      user.email,
      "Password Reset",
      `Reset your password using the link below`,
      `<p>Click the link below to reset your password:</p>
   <a href="${URL}" target="_blank" style="color: #2F4491;">Reset Password</a>
   <p>This link will expire in 10 minutes.</p>`
    );
    console.log(resetToken);

    return res.status(200).json({ success: true, message: "Reset Link Sent" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  if (!password) {
    return res
      .status(400)
      .json({ success: false, message: "Password Required" });
  }
  try {
    const verifyToken = await decodeToken(token, "temp");
    if (!verifyToken) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid token or Expired" });
    }
    const { userid } = verifyToken;
    const user = await User.findById(userid);
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    const dbResetToken = user.resetToken;
    if (token !== dbResetToken) {
      return res.status(400).json({ success: false, message: "Token Expired" });
    }
    const hashedPassword = await hashPassword(password);
    user.password = hashedPassword;
    user.resetToken = null;
    await user.save();

    await sendEmail(
      user.email,
      "Password Reset",
      `Password Reset Successfully`,
      `<p>Your Passwrod Reset Succesfully</p>`
    );

    return res
      .status(200)
      .json({ success: true, message: "Password Reset SuccesFully" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const login = async (req, res) => {
  const { email, password, isadmin } = req.body;
  if (!email) {
    return res
      .status(400)
      .json({ success: false, message: "Email is Required" });
  }
  if (!password) {
    return res
      .status(400)
      .json({ success: false, message: "Password is Required" });
  }
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User Not Found" });
    }
    console.log("user role", user.accountType);
    // Check if user is admin (by accountType or role) — admin skips 2FA/verification
    const isAdmin = user.accountType === "admin" || user.role === "admin";
    if (isAdmin) {
      const isvalidPassword = await comparePassword(password, user.password);
      if (!isvalidPassword) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid Password" });
      }
      // Ensure accountType is set for token generation
      if (!user.accountType) {
        user.accountType = "admin";
        await user.save();
      }
      const accessToken = await generateAccessToken(user);
      const refreshToken = await generateRefreshToken(user);
      return res.status(200).json({ success: true, message: "Admin Login", accessToken, refreshToken, user });
    }
    if (!user.isActive) {
      return res
        .status(400)
        .json({ success: false, message: "Your Account has been disable by Admin" });
    }

    if (user.isDelete) {
      return res
        .status(410)
        .json({ success: true, message: "Your Account Deleted." });
    }
    const isvalidPassword = await comparePassword(password, user.password);
    if (!isvalidPassword) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid Cardentails" });
    }
    if (!user.isVerified) {
      const payload = {
        userid: user._id,
        email: user.email,
        countryCode: user.countryCode,
        phoneNumber: user.phoneNumber,
      };
      const tempToken = await generateTempToken(payload);
      return res.status(403).json({
        success: false,
        message: "Please Verify Your Account First",
        tempToken,
        payload,
      });
    }
    if (user.enable2fa) {
      console.log(user);
      const payload = {
        userid: user._id,
        email: user.email,
        countryCode: user.countryCode,
        phoneNumber: user.phoneNumber,
      };

      const tempToken = await generateTempToken(payload, true);

      // OTP generation logic
      const generateOTP = () =>
        Math.floor(100000 + Math.random() * 900000).toString();
      const otp = generateOTP();
      const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiry

      if (user.email2fa && user.phone2fa) {
        console.log("Inside");

        // 1. Randomly choose a channel
        const channels = ["email", "phone"];
        const channel = channels[Math.floor(Math.random() * channels.length)];

        // 2. Store OTP in DB
        await User.findByIdAndUpdate(user._id, {
          otp2Fa: otp,
          Expiry2Fa: otpExpiry,
          Channel: channel,
        });

        // // 3. Send OTP
        if (channel === "email") {
          await sendEmail(
            user.email,
            "Your 2FA  OTP Code",
            `Your 2-fa OTP is: ${otp}`,
            `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
          );
        } else {
          await SendSms(
            `Your 2FA OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
            `${user.countryCode}${user.phoneNumber}`
          );
        }

        return res.status(202).json({
          success: true,
          message: `Please verify OTP sent to ${channel}`,
          tempToken,
          channel,
        });
      } else if (user.email2fa) {
        await User.findByIdAndUpdate(user._id, {
          otp2Fa: otp,
          Expiry2Fa: otpExpiry,
          Channel: "email",
        });
        await sendEmail(
          user.email,
          "Your 2FA  OTP Code",
          `Your 2-fa OTP is: ${otp}`,
          `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
        );
        // await sendEmail(user.email, `Your OTP is: ${otp}`);
        return res.status(202).json({
          success: true,
          message: "Please verify OTP sent to Email",
          tempToken,
          channel: "email",
        });
      } else if (user.phone2fa) {
        await User.findByIdAndUpdate(user._id, {
          otp2Fa: otp,
          Expiry2Fa: otpExpiry,
          Channel: "phone",
        });
        await SendSms(
          `Your 2FA OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
          `${user.countryCode}${user.phoneNumber}`
        );
        // await sendSMS(user.phoneNumber, `Your OTP is: ${otp}`);
        return res.status(202).json({
          success: true,
          message: "Please verify OTP sent to Phone Number",
          tempToken,
          channel: "sms",
        });
      }
    }

    if (!user.onBoarding) {
      const payload = {
        userid: user._id,
        email: user.email,
        countryCode: user.countryCode,
        phoneNumber: user.phoneNumber,
      };
      const newtempToken = await generateTempToken(payload, true);
      return res.status(422).json({
        success: false,
        message: "Please Enter OnBoardig Details",
        tempToken: newtempToken,
      });
    }

    const accessToken = await generateAccessToken(user);
    const refreshToken = await generateRefreshToken(user);

    return res.status(200).json({
      success: true,
      message: "Login SuccesFull",
      user,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const allUsers = async (req, res) => {
  try {
    const { q, status, page = 1, limit = 15 } = req.query;

    let filter = { accountType: "individual" };

    if (q) {
      filter.$or = [
        { username: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { firstName: { $regex: q, $options: "i" } },
        { lastName: { $regex: q, $options: "i" } },
      ];
    }

    if (status === "active") filter.isActive = true;
    else if (status === "inactive") filter.isActive = false;

    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -otp -otpExpiry -resetToken -otp2Fa -Expiry2Fa")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const allOrganization = async (req, res) => {
  try {
    const { q, status, page = 1, limit = 15 } = req.query;

    let filter = { accountType: "organization" };

    if (q) {
      filter.$or = [
        { username: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { firstName: { $regex: q, $options: "i" } },
        { lastName: { $regex: q, $options: "i" } },
      ];
    }

    if (status === "active") filter.isActive = true;
    else if (status === "inactive") filter.isActive = false;

    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -otp -otpExpiry -resetToken -otp2Fa -Expiry2Fa")
        .populate("organizationId", "name industryType")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

export const allTasksAdmin = async (req, res) => {
  try {
    const { q, status, priority, page = 1, limit = 15 } = req.query;

    let filter = {};

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
      ];
    }

    if (status && status !== "all") filter.status = status;
    if (priority && priority !== "all") filter.priority = priority;

    const skip = (Number(page) - 1) * Number(limit);

    const [tasks, total, completed, inProgress, overdue] = await Promise.all([
      Task.find(filter)
        .populate("assignto", "firstName lastName email username profilePic")
        .populate("createdBy", "firstName lastName email username profilePic accountType")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Task.countDocuments(filter),
      Task.countDocuments({ status: "Completed" }),
      Task.countDocuments({ status: "inProgress" }),
      Task.countDocuments({
        duedate: { $lt: new Date() },
        status: { $ne: "Completed" },
      }),
    ]);

    return res.status(200).json({
      success: true,
      tasks,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
      stats: {
        total: await Task.countDocuments(),
        completed,
        inProgress,
        overdue,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const toggleActiveInactive = async (req, res) => {
  try {
    const { userId } = req.params;

    // find the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // toggle status
    user.isActive = !user.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User is now ${user.isActive ? "Active" : "Inactive"}`,
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const verifyLogin2faOTP = async (req, res) => {
  const { otp, tempToken } = req.body;
  if (!otp) {
    return res.status(400).json({ success: false, message: "Otp Required" });
  }
  try {
    const decodedToken = await decodeToken(tempToken, "temp");
    if (!decodedToken) {
      return res.status(401).json({ success: false, message: "Invalid Token" });
    }
    const { userid, email, countryCode, phoneNumber } = decodedToken;
    const existinguser = await User.findOne({ email });
    if (!existinguser) {
      return res
        .status(404)
        .json({ success: false, message: "User Not Found" });
    }

    if (existinguser.otp2Fa !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
    if (Date.now() > existinguser.Expiry2Fa) {
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired" });
    }
    existinguser.otp2Fa = null;
    existinguser.Expiry2Fa = null;
    existinguser.Channel = null;

    await existinguser.save();
    const accessToken = await generateAccessToken(existinguser);
    const refreshToken = await generateRefreshToken(existinguser);

    return res.status(200).json({
      success: true,
      message: "Login SuccesFully",
      accessToken,
      refreshToken,
      user: existinguser,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: true, message: "Internal Server Error" });
  }
};
export const resendLogin2faOTP = async (req, res) => {
  const { tempToken } = req.body;
  try {
    const decodedToken = await decodeToken(tempToken, "temp");
    if (!decodedToken) {
      return res.status(401).json({ success: false, message: "Invalid Token" });
    }
    const { userid, email, countryCode, phoneNumber } = decodedToken;
    const existinguser = await User.findOne({ email });
    if (!existinguser) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    const payload = {
      userid: existinguser._id,
      email: existinguser.email,
      countryCode: existinguser.countryCode,
      phoneNumber: existinguser.phoneNumber,
    };
    const channel = existinguser.Channel;
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    const newtempToken = await generateTempToken(payload, true);
    // 2. Store OTP in DB
    await User.findByIdAndUpdate(existinguser._id, {
      otp2Fa: otp,
      Expiry2Fa: otpExpiry,
      Channel: channel,
    });
    // // 3. Send OTP
    if (channel === "email") {
      await sendEmail(
        existinguser.email,
        "Your 2FA  OTP Code",
        `Your 2-fa OTP is: ${otp}`,
        `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
      );
    } else {
      await SendSms(
        `Your 2FA OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
        `${existinguser.countryCode}${existinguser.phoneNumber}`
      );
    }

    return res.status(200).json({
      success: true,
      message: `Please verify OTP sent to ${channel}`,
      tempToken: newtempToken,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: true, message: "Internal Server Error" });
  }
};
export const enable2fa = async (req, res) => {
  const { channel, disabled } = req.body;
  const user = req.user;
  console.log(user);
  try {
    const existinguser = await User.findOne({ email: user.email });
    if (!existinguser) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    } // --- Handle disabling 2FA ---
    if (disabled === true) {
      if (channel === "email") {
        existinguser.email2fa = false;
      } else if (channel === "sms") {
        existinguser.phone2fa = false;
      } else {
        return res
          .status(400)
          .json({ success: false, message: "Invalid Channel" });
      }

      // If both channels are false, disable global 2FA
      if (!existinguser.email2fa && !existinguser.phone2fa) {
        existinguser.enable2fa = false;
      }

      await existinguser.save();
      return res.status(200).json({
        disabled: true,
        success: true,
        message: `${channel} 2FA has been disabled successfully.`,
      });
    }

    if (channel === "email" && existinguser.email2fa) {
      return res.status(200).json({
        success: true,
        message: `Already Enabled.`,
      });
    }
    if (channel === "sms" && existinguser.phone2fa) {
      return res.status(200).json({
        success: true,
        message: `Already Enabled.`,
      });
    }
    // 2. Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 1 * 60 * 1000); // 5 minutes from now
    // 3. Store OTP in DB
    await User.findOneAndUpdate(
      { _id: existinguser._id },
      { otp2Fa: otp, Expiry2Fa: otpExpiry, Channel: channel },
      { upsert: true, new: true }
    );
    // 4. Send OTP based on the channel
    if (channel === "email") {
      await sendEmail(
        existinguser.email,
        "Your 2FA  OTP Code",
        `Your 2-fa OTP is: ${otp}`,
        `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
      );
    } else if (channel === "sms") {
      await SendSms(
        `Your 2FA OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
        `${existinguser.countryCode}${existinguser.phoneNumber}`
      );
    } else {
      return res.status(400).json({
        success: true,
        message: `Invalid Channel Selcted Or Try Again`,
      });
    }
    return res.status(200).json({
      success: true,
      message: `Please Verify OTP Sent to Your ${channel}.`,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: true, message: "Internal Server Error" });
  }
};
export const verify2faOTP = async (req, res) => {
  const { otp } = req.body;
  const user = req.user;
  try {
    const existinguser = await User.findOne({ email: user.email });
    if (!existinguser) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }

    if (existinguser.otp2Fa !== otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
    if (Date.now() > existinguser.Expiry2Fa) {
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired" });
    }
    existinguser.enable2fa = true;
    if (existinguser.Channel === "email") {
      existinguser.email2fa = true;
    }
    if (existinguser.Channel === "sms") {
      existinguser.phone2fa = true;
    }
    existinguser.Channel = null;
    existinguser.Expiry2Fa = null;

    await existinguser.save();

    return res
      .status(200)
      .json({ success: true, message: "2Fa Enabeled SuccesFully" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: true, message: "Internal Server Error" });
  }
};
export const resend2faOTP = async (req, res) => {
  const user = req.user;
  try {
    const existinguser = await User.findOne({ email: user.email });
    if (!existinguser) {
      return res
        .status(400)
        .json({ success: false, message: "User Not Found" });
    }
    const channel = existinguser.Channel;
    // 2. Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 1 * 60 * 1000); // 5 minutes from now
    // 3. Store OTP in DB
    await User.findOneAndUpdate(
      { _id: existinguser._id },
      { otp2Fa: otp, Expiry2Fa: otpExpiry, Channel: channel },
      { upsert: true, new: true }
    );
    // 4. Send OTP based on the channel
    if (channel === "email") {
      await sendEmail(
        existinguser.email,
        "Your 2FA  OTP Code",
        `Your 2-fa OTP is: ${otp}`,
        `<p>Your OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.</p>`
      );
    } else if (channel === "sms") {
      await SendSms(
        `Your 2FA OTP code is <strong>${otp}</strong>. It will expire in 5 minutes.`,
        `${existinguser.countryCode}${existinguser.phoneNumber}`
      );
    } else {
      return res.status(400).json({
        success: true,
        message: `Invalid Channel Selcted Or Try Again`,
      });
    }
    return res.status(200).json({
      success: true,
      message: `Please Verify OTP Re-Sent to Your ${channel}.`,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: true, message: "Internal Server Error" });
  }
};
export const deleteAccount = async (req, res) => {
  console.log(req.user);
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { isDelete: true },
      { new: true }
    );

    if (!updatedUser) {
      return res
        .status(404)
        .json({ message: "User not found", success: false });
    }

    return res
      .status(200)
      .json({ success: true, message: "Account deleted successfully" });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const UpdateUserSetting = async (req, res) => {
  const { username, firstName, lastName, email, countryCode, phoneNumber } =
    req.body;
  const user = req.user;

  try {
    // Ensure user exists
    const existingUser = await User.findById(user.id);
    if (!existingUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Update fields if provided (avoid overwriting with undefined)
    if (username) existingUser.username = username;
    if (firstName) existingUser.firstName = firstName;
    if (lastName) existingUser.lastName = lastName;
    if (email) existingUser.email = email;
    if (countryCode) existingUser.countryCode = countryCode;
    if (phoneNumber) existingUser.phoneNumber = phoneNumber;
    if (req.cloudinaryUrl) {
      existingUser.profilePic = req.cloudinaryUrl;
    }

    // Save updated user
    await existingUser.save();

    return res.status(200).json({
      success: true,
      message: "User settings updated successfully",
      data: existingUser,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const accountType = async (req, res) => {
  const user = req.user;
  console.log(user);

  try {
    // Ensure user exists
    const existingUser = await User.findById(user.id);
    if (!existingUser) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }

    // Use DB user's accountType; fall back to role for admin users
    const resolvedAccountType = existingUser.accountType || existingUser.role;

    return res.status(200).json({
      success: true,
      accountType: resolvedAccountType,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
export const userInfo = async (req, res) => {
  const { id } = req.user;

  try {
    // Ensure user exists
    const user = await User.findById(id);
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};
