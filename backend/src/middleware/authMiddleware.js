import jwt from "jsonwebtoken";
import User from "../models/User.js";

const DEMO_EMAIL = "demo@learnflow.local";

const getDemoUser = async () => {
  let demoUser = await User.findOne({
    email: DEMO_EMAIL,
  });

  if (!demoUser) {
    demoUser = await User.create({
      name: "Demo Student",
      email: DEMO_EMAIL,
      passwordHash: "demo-account-no-password",
      role: "admin",
    });
  }

  return demoUser;
};

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.userId).select(
          "-passwordHash"
        );

        if (user) {
          req.user = user;
          return next();
        }
      } catch (error) {
        // Invalid/expired token: fall through to the demo user.
      }
    }

    // Authentication is disabled, so every request runs as a demo user.
    req.user = await getDemoUser();

    next();
  } catch (error) {
    console.error("Auth fallback error:", error.message);

    return res.status(500).json({
      message: "Authentication error",
    });
  }
};

export default protect;
