const jwt = require('jsonwebtoken');
const User = require('../models/User');
const UserPreference = require('../models/UserPreference');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { DEFAULT_PREFERENCES } = require('../utils/constants');

function signToken(userId) {
  return jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone, vehicle } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const vehicles = [];
    if (vehicle && vehicle.make && vehicle.model && vehicle.registrationNumber) {
      vehicles.push({
        make: vehicle.make.trim(),
        model: vehicle.model.trim(),
        year: vehicle.year ? Number(vehicle.year) : undefined,
        registrationNumber: vehicle.registrationNumber.trim().toUpperCase(),
        fuelType: vehicle.fuelType || 'Petrol',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      role: 'customer',
      vehicles,
    });

    await UserPreference.create({
      userId: user._id,
      ...DEFAULT_PREFERENCES,
    });

    const token = signToken(user._id);
    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        token,
        user: user.toSafeObject(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const token = signToken(user._id);
    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        token,
        user: user.toSafeObject(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: req.user.toSafeObject(),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getMe };
