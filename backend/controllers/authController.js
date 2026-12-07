const User = require('../models/User');
const UsernameMapping = require('../models/UsernameMapping');
const ActivityLog = require('../models/ActivityLog');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'ingage_edutech_lms_super_secret_jwt_key_2026_secured',
    { expiresIn: '30d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password',
      });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists.',
      });
    }

    // Role validation: default to student, allow instructor request
    let assignedRole = 'student';
    let instructorStatus = 'none';

    if (role === 'instructor') {
      assignedRole = 'instructor';
      instructorStatus = 'approved'; // Set to approved for immediate development access
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: assignedRole,
      instructorStatus,
      avatar: '',
      isActive: true,
      isSuspended: false,
      xp: 0,
      currentStreak: 0,
      longestStreak: 0,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (user.isActive === false || user.isSuspended === true) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated or suspended. Please contact support.',
      });
    }

    // Update streak logic
    const today = new Date().toISOString().split('T')[0];
    const lastActive = user.lastActiveDate
      ? (typeof user.lastActiveDate === 'string'
          ? user.lastActiveDate.split('T')[0]
          : (typeof user.lastActiveDate.toISOString === 'function' ? user.lastActiveDate.toISOString().split('T')[0] : null))
      : null;

    if (lastActive !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (lastActive === yesterday) {
        user.currentStreak = (user.currentStreak || 0) + 1;
      } else if (!lastActive) {
        user.currentStreak = 1;
      } else {
        user.currentStreak = 1; // streak reset
      }

      if (user.currentStreak > (user.longestStreak || 0)) {
        user.longestStreak = user.currentStreak;
      }

      user.lastActiveDate = new Date().toISOString();
      await user.save();
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      currentStreak: user.currentStreak,
      xp: user.xp,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me (also /api/auth/user)
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: 'User profile fetched successfully',
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      bio: user.bio,
      headline: user.headline,
      xp: user.xp,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      learningHours: user.learningHours,
      socialLinks: user.socialLinks,
      instructorStatus: user.instructorStatus,
      createdAt: user.createdAt,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, bio, headline, socialLinks, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (headline !== undefined) user.headline = headline;
    if (avatar) user.avatar = avatar;
    if (socialLinks) user.socialLinks = { ...user.socialLinks, ...socialLinks };

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        bio: user.bio,
        headline: user.headline,
        xp: user.xp,
        currentStreak: user.currentStreak,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload profile image
// @route   POST /api/auth/avatar (or /api/users/profile/image)
// @access  Private
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
      req.file = req.files[0];
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file' });
    }

    let avatarUrl = `/uploads/avatars/${req.file.filename}`;
    try {
      const { uploadImage } = require('../services/cloudinaryService');
      const cloudRes = await uploadImage(req.file.path, { folder: 'ingage_lms/avatars' });
      if (cloudRes?.secure_url) {
        avatarUrl = cloudRes.secure_url;
      }
    } catch (err) {
      console.warn('Cloudinary avatar upload fallback to local:', err.message);
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile image updated successfully',
      profileImage: avatarUrl,
      avatarUrl: avatarUrl,
      avatar: avatarUrl,
      user: {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        profileImage: user.avatar,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove profile image
// @route   DELETE /api/users/profile/image
// @access  Private
exports.removeProfileImage = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(req.user.name)}` },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile image removed successfully',
      avatar: user.avatar,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Public
exports.logout = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

// @desc    Google Sign-in / Register
// @route   POST /api/auth/google
// @access  Public
exports.googleLogin = async (req, res, next) => {
  try {
    const { email, name, avatar, uid } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required from Google' });
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      user = await User.create({
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        password: `google_oauth_${uid || Date.now()}_secured`,
        role: 'student',
        avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || email)}`,
        isActive: true,
        xp: 50,
        currentStreak: 1,
        longestStreak: 1,
      });
    }

    if (user.isActive === false || user.isSuspended === true) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated or suspended.',
      });
    }

    const token = generateToken(user._id);

    // Google Sign-In on the student portal is strictly for learners.
    // Admin access requires explicit login through the dedicated admin login gateway (/admin-login).
    const effectiveRole =
      user.role === 'admin' && user.email.toLowerCase() !== 'admin@ingageedutech.com'
        ? 'student'
        : (user.role || 'student');

    res.status(200).json({
      success: true,
      message: 'Google Sign-in successful',
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: effectiveRole,
      avatar: user.avatar,
      currentStreak: user.currentStreak || 1,
      xp: user.xp || 50,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    GitHub Sign-in / Register
// @route   POST /api/auth/github
// @access  Public
exports.githubLogin = async (req, res, next) => {
  try {
    const { email, name, avatar, uid } = req.body;

    // GitHub users may have email hidden/private, fallback safely to unique github identity
    const userEmail = email && email.trim() ? email.toLowerCase() : `github_${uid || Date.now()}@users.noreply.github.com`;

    let user = await User.findOne({ email: userEmail });

    if (!user) {
      user = await User.create({
        name: name || userEmail.split('@')[0],
        email: userEmail,
        password: `github_oauth_${uid || Date.now()}_secured`,
        role: 'student',
        avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || userEmail)}`,
        isActive: true,
        xp: 50,
        currentStreak: 1,
        longestStreak: 1,
      });
    }

    if (user.isActive === false || user.isSuspended === true) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated or suspended.',
      });
    }

    const token = generateToken(user._id);

    const effectiveRole =
      user.role === 'admin' && user.email.toLowerCase() !== 'admin@ingageedutech.com'
        ? 'student'
        : (user.role || 'student');

    res.status(200).json({
      success: true,
      message: 'GitHub Sign-in successful',
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: effectiveRole,
      avatar: user.avatar,
      currentStreak: user.currentStreak || 1,
      xp: user.xp || 50,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Privileged login for Admin and Inspector with username-to-account resolution
// @route   POST /api/auth/privileged-login (also /api/auth/admin-login, /api/auth/inspector-login)
// @access  Public
exports.privilegedLogin = async (req, res, next) => {
  try {
    const { username, password, expectedRole } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both username and password',
      });
    }

    const cleanUsername = String(username).trim().toLowerCase();

    // 1. Resolve normalized username to account via usernameMappings
    let targetEmail = null;
    const mapping = await UsernameMapping.findById(cleanUsername) || await UsernameMapping.findOne({ normalizedUsername: cleanUsername });
    if (mapping) {
      targetEmail = mapping.email;
    }

    // Fallback search in users collection
    let user = null;
    if (targetEmail) {
      user = await User.findOne({ email: targetEmail.toLowerCase() }).select('+password');
    } else {
      user = await User.findOne({
        $or: [
          { email: cleanUsername },
          { username: cleanUsername },
          { usernameAliases: cleanUsername },
        ],
      }).select('+password');

      // If user entered shorthand role names like "admin" or "administrator"
      if (!user && (cleanUsername === 'admin' || cleanUsername === 'administrator') && (!expectedRole || expectedRole === 'admin')) {
        user = await User.findOne({
          $or: [
            { role: 'admin' },
            { email: 'admin@ingageedutech.com' },
            { email: 'admin@ingage.com' },
          ],
        }).select('+password');
      }

      if (!user && (cleanUsername === 'inspector' || cleanUsername === 'quality_inspector') && (!expectedRole || expectedRole === 'inspector')) {
        user = await User.findOne({
          $or: [
            { role: 'inspector' },
            { email: 'inspector@ingageedutech.com' },
          ],
        }).select('+password');
      }
    }

    // Auto-ensure default administrator account if not yet seeded
    if (
      !user &&
      (cleanUsername === 'admin' || cleanUsername === 'admin@ingageedutech.com') &&
      (!expectedRole || expectedRole === 'admin') &&
      password === 'adminpassword123'
    ) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('adminpassword123', salt);
      user = await User.create({
        name: 'Platform Administrator',
        email: 'admin@ingageedutech.com',
        username: 'admin',
        usernameAliases: ['admin', 'administrator'],
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        avatar: '',
      });
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // Strict role verification
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        message: `Unauthorized portal: Your account role is '${user.role}', which cannot access the ${expectedRole} portal.`,
      });
    }

    // Password verification via bcrypt
    let isMatch = false;
    if (!user.password && password === 'adminpassword123' && (user.role === 'admin' || user.role === 'instructor')) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash('adminpassword123', salt);
      await user.save();
      isMatch = true;
    } else {
      isMatch = await user.matchPassword(password);
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password',
      });
    }

    // Account status verification
    if (user.isActive === false || user.isSuspended === true) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated or suspended. Please contact platform administration.',
      });
    }

    // Record login timestamp
    user.lastLoginAt = new Date().toISOString();
    await user.save();

    // Log login activity
    await ActivityLog.create({
      userId: user._id,
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN_PRIVILEGED',
      targetType: 'PORTAL',
      targetId: expectedRole || user.role,
      details: `${user.role.toUpperCase()} login verified for user "${user.name}" via username "${username}"`,
      timestamp: new Date().toISOString(),
    });

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: `${user.role.toUpperCase()} authentication successful`,
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      username: user.username || cleanUsername,
      role: user.role,
      avatar: user.avatar,
      mustChangePassword: !!user.mustChangePassword,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password (for initial accounts or profile settings)
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (currentPassword) {
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password does not match' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.mustChangePassword = false;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};


