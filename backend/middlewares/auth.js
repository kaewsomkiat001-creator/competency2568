const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "exam_secret_key";

module.exports = (...roles) => {
  return (req, res, next) => {
    try {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ")
        ? header.slice(7)
        : null;

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Missing token",
        });
      }

      const payload = jwt.verify(token, JWT_SECRET);

      if (roles.length && !roles.includes(payload.role)) {
        return res.status(403).json({
          success: false,
          message: "Forbidden",
        });
      }

      req.user = payload;
      next();
    } catch (e) {
      return res.status(401).json({
        success: false,
        message: "invalid token",
      });
    }
  };
};
