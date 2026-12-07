const express = require('express');
const router = express.Router();
const {
  register,
  login,
  privilegedLogin,
  changePassword,
  googleLogin,
  githubLogin,
  getMe,
  updateProfile,
  uploadAvatar,
  logout,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register', register);
router.post('/login', login);
router.post('/privileged-login', privilegedLogin);
router.post('/admin-login', (req, res, next) => {
  req.body.expectedRole = 'admin';
  privilegedLogin(req, res, next);
});
router.post('/inspector-login', (req, res, next) => {
  req.body.expectedRole = 'inspector';
  privilegedLogin(req, res, next);
});
router.post('/google', googleLogin);
router.post('/github', githubLogin);
router.get('/me', protect, getMe);
router.get('/user', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.post('/avatar', protect, upload.single('avatar'), uploadAvatar);
router.post('/logout', logout);

module.exports = router;
