const express = require('express');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');
const {
    otpEmailTemplate,
    resetPasswordEmailTemplate,
} = require('../utils/emailTemplates');

const router = express.Router();

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// ──────────────────────────────────────────────
// @route   POST /api/auth/register
// @desc    Register a new user & send OTP email
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/register',
    [
        body('name').trim().notEmpty().withMessage('Name is required'),
        body('email').isEmail().withMessage('Please provide a valid email'),
        body('password')
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const { name, email, password } = req.body;

            // Check if user already exists
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                // If already verified, block duplicate registration
                if (existingUser.isVerified) {
                    return res.status(400).json({ message: 'User already exists with this email' });
                }

                // If unverified, update their info and re-send OTP
                existingUser.name = name;
                existingUser.password = password;
                const otp = existingUser.generateOTP();
                await existingUser.save();

                try {
                    await sendEmail({
                        to: existingUser.email,
                        subject: 'TaskFlow — Your Verification Code',
                        html: otpEmailTemplate(existingUser.name, otp),
                    });
                } catch (emailError) {
                    console.error('Email send error:', emailError);
                    return res.status(500).json({
                        message: 'Verification email could not be sent. Please check server email configuration.',
                    });
                }

                return res.status(201).json({
                    message: 'OTP sent to your email. Please verify to continue.',
                    email: existingUser.email,
                });
            }

            const user = await User.create({ name, email, password });

            // Generate OTP and save
            const otp = user.generateOTP();
            await user.save({ validateBeforeSave: false });

            // Send OTP email
            try {
                await sendEmail({
                    to: user.email,
                    subject: 'TaskFlow — Your Verification Code',
                    html: otpEmailTemplate(user.name, otp),
                });
            } catch (emailError) {
                console.error('Email send error:', emailError);
                return res.status(500).json({
                    message: 'Verification email could not be sent. Please check server email configuration.',
                });
            }

            res.status(201).json({
                message: 'OTP sent to your email. Please verify to continue.',
                email: user.email,
            });
        } catch (error) {
            console.error('Register error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   POST /api/auth/verify-otp
// @desc    Verify email using OTP
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/verify-otp',
    [
        body('email').isEmail().withMessage('Please provide a valid email'),
        body('otp')
            .isLength({ min: 6, max: 6 })
            .isNumeric()
            .withMessage('Please provide a valid 6-digit OTP'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const { email, otp } = req.body;

            // Hash the incoming OTP to match what's stored in the DB
            const hashedOTP = crypto
                .createHash('sha256')
                .update(otp)
                .digest('hex');

            const user = await User.findOne({
                email,
                verificationToken: hashedOTP,
                verificationTokenExpires: { $gt: Date.now() },
            });

            if (!user) {
                return res.status(400).json({
                    message: 'Invalid or expired OTP. Please try again.',
                });
            }

            user.isVerified = true;
            user.verificationToken = undefined;
            user.verificationTokenExpires = undefined;
            await user.save({ validateBeforeSave: false });

            res.json({ message: 'Email verified successfully! You can now log in.' });
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   POST /api/auth/resend-otp
// @desc    Resend OTP email
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/resend-otp',
    [body('email').isEmail().withMessage('Please provide a valid email')],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const user = await User.findOne({ email: req.body.email });

            if (!user) {
                return res.json({ message: 'If that email is registered, a new OTP has been sent.' });
            }

            if (user.isVerified) {
                return res.status(400).json({ message: 'This email is already verified.' });
            }

            const otp = user.generateOTP();
            await user.save({ validateBeforeSave: false });

            try {
                await sendEmail({
                    to: user.email,
                    subject: 'TaskFlow — Your Verification Code',
                    html: otpEmailTemplate(user.name, otp),
                });
            } catch (emailError) {
                console.error('Email send error:', emailError);
                return res.status(500).json({ message: 'OTP email could not be sent. Please try again.' });
            }

            res.json({ message: 'If that email is registered, a new OTP has been sent.' });
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/login',
    [
        body('email').isEmail().withMessage('Please provide a valid email'),
        body('password').notEmpty().withMessage('Password is required'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const { email, password } = req.body;

            const user = await User.findOne({ email }).select('+password');
            if (!user) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            const isMatch = await user.matchPassword(password);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            // Check email verification
            if (!user.isVerified) {
                return res.status(403).json({
                    message: 'Please verify your email before logging in.',
                    needsVerification: true,
                    email: user.email,
                });
            }

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                token: generateToken(user._id),
            });
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   POST /api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/forgot-password',
    [body('email').isEmail().withMessage('Please provide a valid email')],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const user = await User.findOne({ email: req.body.email });

            if (!user) {
                return res.json({
                    message: 'If that email is registered, a password reset link has been sent.',
                });
            }

            const resetToken = user.generateResetToken();
            await user.save({ validateBeforeSave: false });

            const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

            try {
                await sendEmail({
                    to: user.email,
                    subject: 'TaskFlow — Password Reset Request',
                    html: resetPasswordEmailTemplate(user.name, resetUrl),
                });
            } catch (emailError) {
                user.resetPasswordToken = undefined;
                user.resetPasswordExpires = undefined;
                await user.save({ validateBeforeSave: false });
                console.error('Email send error:', emailError);
                return res.status(500).json({ message: 'Email could not be sent. Please try again.' });
            }

            res.json({
                message: 'If that email is registered, a password reset link has been sent.',
            });
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   POST /api/auth/reset-password/:token
// @desc    Reset password using token
// @access  Public
// ──────────────────────────────────────────────
router.post(
    '/reset-password/:token',
    [
        body('password')
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters'),
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        try {
            const hashedToken = crypto
                .createHash('sha256')
                .update(req.params.token)
                .digest('hex');

            const user = await User.findOne({
                resetPasswordToken: hashedToken,
                resetPasswordExpires: { $gt: Date.now() },
            });

            if (!user) {
                return res.status(400).json({
                    message: 'Invalid or expired reset link.',
                });
            }

            user.password = req.body.password;
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();

            res.json({ message: 'Password reset successful! You can now log in with your new password.' });
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    }
);

// ──────────────────────────────────────────────
// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
// ──────────────────────────────────────────────
router.get('/me', protect, async (req, res) => {
    res.json({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
    });
});

module.exports = router;
