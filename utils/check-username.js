import User from "../models/user.model.js";

export const checkusername = async (username) => {
  const existingUser = await User.findOne({ username: username });
  return !existingUser; // true if available
};
