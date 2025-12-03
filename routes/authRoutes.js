import express from 'express';
import * as AuthController from '../controllers/authController.js';
import { verifyUserToken } from '../services/tokenService.js';
import checkRole from '../utils/checkRole.js';
import imageUpload from '../utils/imageUploader.js';

const authRoutes = express.Router();

authRoutes.route('/register').post(AuthController.register);

authRoutes.route('/verify-email/:token').get(AuthController.verifyEmail);

authRoutes.route('/login').post(AuthController.login);

authRoutes
    .route('/user/details')
    .get(
        verifyUserToken,
        checkRole('employee', 'manager', 'admin'),
        AuthController.getUserDetails
    )
    .put(
        verifyUserToken,
        checkRole('employee', 'manager', 'admin'),
        imageUpload.single('avatar'),
        AuthController.updateUserDetails
    );

authRoutes
    .route('/logout')
    .post(
        verifyUserToken,
        checkRole('employee', 'manager', 'admin'),
        AuthController.logout
    );
export default authRoutes;
