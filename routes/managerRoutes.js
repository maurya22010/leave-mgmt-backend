import express from 'express';
import { verifyUserToken } from '../services/tokenService.js';
import checkRole from '../utils/checkRole.js';
import * as ManagerController from '../controllers/managerController.js';

const managerRoutes = express.Router();

managerRoutes
    .route('/leaves')
    .get(verifyUserToken, checkRole('manager'), ManagerController.getLeaves);

managerRoutes
    .route('/leaves/:id')
    .get(verifyUserToken, checkRole('manager'), ManagerController.getLeave)
    .patch(
        verifyUserToken,
        checkRole('manager'),
        ManagerController.changeleaveStatus
    );
export default managerRoutes;
