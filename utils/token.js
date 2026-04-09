import jwt from "jsonwebtoken";

const ACCESS_TOKEN_SECRET =
  process.env.ACCESS_TOKEN_SECRET || "=dlknakfnkanf,nabkjfbaugwfuahfyuaguyfa";
const REFRESH_TOKEN_SECRET =
  process.env.REFRESH_TOKEN_SECRET || "dbakjbwdkjanfhafhiafhkljahfnanflkan";
const TEMP_TOKEN_SECRET =
  process.env.TEMP_TOKEN_SECRET ||
  "dlkankfhnkajwdkuay783t78i4h1oiy2u1yhlken@*$Y@84bdjkabjfb";

export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      accountType: user.accountType,
    },
    ACCESS_TOKEN_SECRET,
    // { expiresIn: "1m" } // short expiry for access token
    { expiresIn: "134d" } // short expiry for access token
  );
};

export const generateRefreshToken = (user, rememberMe = false) => {
  return jwt.sign(
    {
      id: user._id,
    },
    REFRESH_TOKEN_SECRET,
    { expiresIn: rememberMe ? "30d" : "7d" } // long expiry for refresh token
  );
};

export const generateTempToken = (payload, verify = false) => {
  return jwt.sign(
    payload,
    TEMP_TOKEN_SECRET,
    { expiresIn: verify?"7d":"30m" } // temporary purpose, like OTP or email verification
  );
};

export const decodeToken = (token, type = "access") => {
  try {
    const secret =
      type === "refresh"
        ? REFRESH_TOKEN_SECRET
        : type === "temp"
        ? TEMP_TOKEN_SECRET
        : ACCESS_TOKEN_SECRET;

    return jwt.verify(token, secret);
  } catch (err) {
    return null;
  }
};
