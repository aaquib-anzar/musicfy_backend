const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.get('/refresh-token', authController.refreshToken);
router.get('/logout', authController.logout);
router.get('/logout-all', authController.logoutAll);
router.post('/verify-email', authController.verifyEmail);






module.exports = router;