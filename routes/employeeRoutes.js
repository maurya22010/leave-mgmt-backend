import express from 'express';
import { verifyUserToken } from '../services/tokenService.js';
import checkRole from '../utils/checkRole.js';
import * as EmployeeController from '../controllers/employeeController.js';

const employeeRoutes = express.Router();
export const employeeViewsRoutes = express.Router();

employeeRoutes
    .route('/set-manager')
    .patch(
        verifyUserToken,
        checkRole('employee'),
        EmployeeController.setManager
    );

employeeRoutes
    .route('/managers')
    .get(
        verifyUserToken,
        checkRole('employee'),
        EmployeeController.getManagers
    );

employeeRoutes
    .route('/leaves')
    .get(verifyUserToken, checkRole('employee'), EmployeeController.getLeaves)
    .post(verifyUserToken, checkRole('employee'), EmployeeController.takeLeave);

employeeViewsRoutes
    .route('/leave-history')
    .get(
        verifyUserToken,
        checkRole('employee'),
        EmployeeController.getLeaveHistory
    );

export default employeeRoutes;
