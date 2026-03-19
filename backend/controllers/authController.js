// ============================================================
//  Auth Controller — Register, Login, Me, Logout
// ============================================================
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'timetablepro_secret_key_2025';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

// Generate JWT token
const signToken = (id) =>
    jwt.sign({ id }, JWT_SECRET, { expiresIn: JWT_EXPIRES });

// Send token response
const sendToken = (user, statusCode, res, message = 'Success') => {
    const token = signToken(user._id);
    res.status(statusCode).json({
        success: true,
        message,
        token,
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
};

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide name, email and password.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
        }

        // Check duplicate email
        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(400).json({ success: false, error: 'Email is already registered. Please log in.' });
        }

        const user = await User.create({ name, email, password });
        sendToken(user, 201, res, 'Account created successfully! Welcome to TimetablePro 🎉');
    } catch (err) {
        next(err);
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide email and password.' });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }

        sendToken(user, 200, res, `Welcome back, ${user.name}! 👋`);
    } catch (err) {
        next(err);
    }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    res.status(200).json({ success: true, user: req.user });
};
