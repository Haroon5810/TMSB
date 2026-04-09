import { decodeToken } from "../utils/token.js";

const authMiddleware = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }
  try {
    const decoded = decodeToken(token, "access");
     if (!decoded) {
    return res.status(401).json({ error: "Token Expired" });
  }
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ error: "Invalid token." });
  }
};

export default authMiddleware;
