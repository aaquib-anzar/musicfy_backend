const tokenGeneration = require("../config/jwt");
const userModel = require("../models/user.model");
const sessionModel = require("../models/session.model");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { NODE_ENV } = require("../config/config");
const { generateOTP, getOtphtml } = require("../utils/utils");
const sendEmail = require("../services/email.service");
const otpModel = require("../models/otp.model");

async function register(req, res) {
  let { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Invalid email format" });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }
  username = username.toLowerCase().trim();
  email = email.toLowerCase();

  try {
    const existingUser = await userModel.findOne({
      $or: [{ username }, { email }],
    });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userModel.create({
      username,
      email,
      password: hashedPassword,
      verified: false,
    });
    const otp = generateOTP();
    const html = getOtphtml(otp);
    const otpHash = await crypto.createHash("sha256").update(otp).digest("hex");
    await otpModel.create({ user: user._id, otpHash, email });
    await sendEmail(email, "Verify your account", html);

    res
      .status(201)
      .json(
        {
          message: "User registered successfully",
          user: {
            username: user.username,
            email: user.email,
            verified: user.verified,
          },
        },
      );
  } catch (error) {
    console.log("Error registering user:", error.message);
    res.status(500).json({ message: "Error registering user" });
  }
}
async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (!user.verified) {
      return res
        .status(403)
        .json({ message: "Please verify your email before logging in" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const refreshToken = tokenGeneration.refreshTokenGeneration({
      id: user._id,
    });
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, //7days
    });
    const refreshTokenHash = await crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");
    const session = await sessionModel.create({
      user: user._id,
      refreshTokenHash,
      userAgent: req.headers["user-agent"] || "Unknown",
      ipAddress: req.ip,
    });
    const accessToken = tokenGeneration.accessTokenGeneration({
      id: user._id,
      session: session._id,
    });
    res.status(200).json({
      message: "Login successful",
      user: { username: user.username, email: user.email },
      accessToken,
    });
  } catch (error) {
    console.log("Error logging in user:", error.message);
    res.status(500).json({ message: "Error logging in user" });
  }
}
async function getMe(req, res) {
  try {
    const user = await userModel.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user });
  } catch (error) {
    console.log("Error fetching user:", error.message);
    res.status(500).json({ message: "Error fetching user" });
  }
}
async function refreshToken(req, res) {
  try {
    const refreshToken = req.cookies.refreshtoken;
    if (!refreshToken) {
      return res.status(401).json({ message: "No token provided" });
    }
    const decoded = tokenGeneration.verifyToken(refreshToken);
    const refreshTokenHash = await crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");
    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });
    if (!session) {
      return res.status(401).json({ message: "Invalid session" });
    }
    const accessToken = tokenGeneration.accessTokenGeneration({
      id: decoded.id,
    });
    const newRefreshToken = tokenGeneration.refreshTokenGeneration({
      id: decoded.id,
    });

    const newRefreshTokenHash = await crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");
    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, //7days
    });
    res.status(200).json({ message: "Token refreshed", accessToken });
  } catch (error) {
    console.log("Error refreshing token:", error.message);
    res.status(401).json({ message: "Invalid token" });
  }
}
async function logout(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(400).json({ message: "No token provided" });
    }
    const refreshTokenHash = await crypto
      .createHash("sha256")
      .update(refreshToken, 10)
      .digest("hex");
    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false,
    });
    if (!session) {
      return res.status(400).json({ message: "Invalid session" });
    }
    session.revoked = true;
    await session.save();
    res.clearCookie("refreshToken");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error logging out user:", error.message);
    res.status(500).json({ message: "Error logging out user" });
  }
}
async function logoutAll(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return res.status(400).json({ message: "No token provided" });
    }
    const decoded = tokenGeneration.verifyToken(refreshToken);
    await sessionModel.updateMany(
      { user: decoded.id, revoked: false },
      { revoked: true },
    );
    res.clearCookie("refreshToken");
    res
      .status(200)
      .json({ message: "Logged out from all sessions successfully" });
  } catch (error) {
    console.log("Error logging out user from all sessions:", error.message);
    res
      .status(500)
      .json({ message: "Error logging out user from all sessions" });
  }
}
async function verifyEmail(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }
    const otpHash = await crypto.createHash("sha256").update(otp).digest("hex");
    const otpRecord = await otpModel.findOne({ email, otpHash });
    if (!otpRecord) {
      return res.status(400).json({ message: "Invalid OTP" });
    }
    const user = await userModel.findById(otpRecord.user);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    user.verified = true;
    await user.save();
    await otpModel.deleteMany({ user: otpRecord.user });
    res
      .status(200)
      .json(
        { message: "Email verified successfully" },
        {
          user: {
            username: user.username,
            email: user.email,
            verified: user.verifiednode,
          },
        },
      );
  } catch (error) {
    console.log("Error verifying email:", error.message);
    res.status(500).json({ message: "Error verifying email" });
  }
}
module.exports = {
  register,
  login,
  getMe,
  refreshToken,
  logout,
  logoutAll,
  verifyEmail,
};
