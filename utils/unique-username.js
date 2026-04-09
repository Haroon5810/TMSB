import User from "../models/user.model.js";

async function generateUniqueUsername(baseName) {
  let cleanName = baseName.trim().replace(/\s+/g, "_").toLowerCase();
  let username = cleanName;
  let counter = 0;

  while (await User.exists({ username })) {
    counter++;
    username = `${cleanName}_${counter}`;
  }

  return username;
}
export default generateUniqueUsername;