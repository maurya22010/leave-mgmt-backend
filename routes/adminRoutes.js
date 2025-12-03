import express from 'express';
import * as AdminController from '../controllers/adminController.js';
import { verifyUserToken } from '../services/tokenService.js';
import checkRole from '../utils/checkRole.js';
import imageUpload from '../utils/imageUploader.js';

const adminRoutes = express.Router();
export const adminViewsRoutes = express.Router();

adminRoutes
    .route('/managers')
    .post(verifyUserToken, checkRole('admin'), AdminController.addManager)
    .get(verifyUserToken, checkRole('admin'), AdminController.getManagers);

adminRoutes
    .route('/leaves')
    .get(verifyUserToken, checkRole('admin'), AdminController.getLeaves);

adminRoutes
    .route('/set-leave-config')
    .patch(
        verifyUserToken,
        checkRole('admin'),
        AdminController.setLeaveQuotaAndLeaveThreshold
    );

adminRoutes
    .route('/managers/:id')
    .get(verifyUserToken, checkRole('admin'), AdminController.getManagerDetails)
    .put(
        verifyUserToken,
        checkRole('admin'),
        imageUpload.single('avatar'),
        AdminController.updateManagerDetails
    )
    .delete(verifyUserToken, checkRole('admin'), AdminController.deleteManager);

adminViewsRoutes
    .route('/employee/leaves')
    .get(
        verifyUserToken,
        checkRole('admin'),
        AdminController.getAllEmployeeLeaves
    );

export default adminRoutes;
