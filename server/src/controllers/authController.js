const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  businessName: user.businessName,
  settings: user.settings,
  createdAt: user.createdAt,
});

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, businessName } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists', { email: 'Email already registered' });

  const user = await User.create({ name, email, password, businessName });
  res.status(201).json({ success: true, token: generateToken(user._id), user: userResponse(user) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({ success: true, token: generateToken(user._id), user: userResponse(user) });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: userResponse(req.user) });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, businessName } = req.body;
  if (name !== undefined) req.user.name = name;
  if (businessName !== undefined) req.user.businessName = businessName;
  await req.user.save();
  res.json({ success: true, message: 'Profile updated', user: userResponse(req.user) });
});

// PUT /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect', { currentPassword: 'Incorrect password' });
  }

  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
