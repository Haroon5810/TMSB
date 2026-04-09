export const roleMiddleware = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    return res.status(403).json({
      error: "Access denied. You do not have the required permissions.",
    });
  }
  next();
};

export const accountTypeMiddleware = (role) => (req, res, next) => {
  console.log(role)
  console.log(req.user)
  console.log(req.user.accountType)
  if (req.user.accountType !== role) {
    return res.status(403).json({
      error: "Access denied. You do not have the required permissions.",
    });
  }
  next();
};

