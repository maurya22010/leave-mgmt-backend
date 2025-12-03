import path from 'path';
import { fileURLToPath } from 'url';
import appConfig from '../config/app.js';
import User from '../schema/user.js';
import renderEmailTemplate from '../services/emailTemplateProvider.js';
import emailQueue from '../utils/emailQueue.js';
import ErrorResponse from '../utils/errorResponse.js';
import logger from '../utils/logger.js';
import deleteFile from '../utils/deleteFile.js';
import registerValidation from '../validations/registerValidation.js';
import editProfileValidation from '../validations/editProfileValidation.js';
import Leave from '../schema/leave.js';
import formatDate from '../utils/formatDate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', `${appConfig.uploadPath}/users`);

export const getManagers = async (req, res, next) => {
    try {
        const findManagers = await User.find({ role: 'manager' });
        res.status(200).json({ data: findManagers });
    } catch (error) {
        logger.error(`Get managers =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while getting managers.`,
                500
            )
        );
    }
};

export const getManagerDetails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const findManager = await User.findById(id);
        if (findManager === null) {
            return next(new ErrorResponse('Manager not found.', 404));
        }
        if (findManager.role !== 'manager') {
            return next(
                new ErrorResponse(
                    'The user you are searching for is not a manager.',
                    400
                )
            );
        }
        res.status(200).json({ data: findManager });
    } catch (error) {
        logger.error('Get manager details =>');
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while deleting getting manager details.`,
                500
            )
        );
    }
};

export const addManager = async (req, res, next) => {
    try {
        const details = { ...req.body };
        const { error } = registerValidation.validate(details, {
            abortEarly: false,
        });
        if (error?.details?.length > 0) {
            const { message } = error.details[0];
            const errorMessage = message.replace(/\"/g, '');
            return res.status(422).json({ message: errorMessage });
        }
        const findUser = await User.findOne({
            $or: [{ email: details.email }, { phone: details.phone }],
        });
        if (findUser) {
            return next(
                new ErrorResponse('Email or phone already in use.', 400)
            );
        }
        await User.create({
            name: details.name,
            phone: details.phone,
            email: details.email,
            password: details.password,
            role: 'manager',
            isEmailVerified: true,
        });
        res.status(200).json({ message: 'Manager Added Successfully.' });
        const email = renderEmailTemplate('managerCredentials', {
            link: `${appConfig.frontendUrl}/login`,
            email: details.email,
            password: details.password,
        });
        await emailQueue.add('manager-add', {
            to: details.email,
            subject: 'Account Created',
            text: 'Account Created',
            html: email,
        });
    } catch (error) {
        logger.error(`Add manager =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while adding manager.`, 500)
        );
    }
};
export const updateManagerDetails = async (req, res, next) => {
    try {
        let previousImage;
        const { file, body } = req;
        const id = req.params.id;
        const findManager = await User.findById(id);
        if (findManager === null) {
            return next(new ErrorResponse('Manager not found.', 404));
        }
        const { error } = editProfileValidation.validate(body, {
            abortEarly: false,
        });
        if (error?.details?.length > 0) {
            const { message } = error.details[0];
            const cleanedMessage = message.replace(/\"/g, '');
            return res.status(422).json({ message: cleanedMessage });
        }
        if (file) {
            if (!file.mimetype.startsWith('image')) {
                deleteFile(`${uploadDir}/${file.filename}`);
                return next(
                    new ErrorResponse('Please upload an image file.', 422)
                );
            }
            if (file.size > appConfig.fileMaxSize) {
                deleteFile(`${uploadDir}/${file.filename}`);
                return next(
                    new ErrorResponse(
                        'Image size must be less than or equal to 2MB.',
                        422
                    )
                );
            }
        }
        const details = { ...body };
        if (file) {
            previousImage = findManager.avatar ? true : false;
            details.avatar = file.filename;
            if (previousImage) {
                deleteFile(`${uploadDir}/${findManager.avatar}`);
                details.avatar = file.filename;
            }
        }
        await User.findByIdAndUpdate(id, details);
        res.status(200).json({
            message: 'Manager profile updated successfully.',
        });
    } catch (error) {
        logger.error(`Update Manager Details =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while updating manager details.`,
                500
            )
        );
    }
};

export const deleteManager = async (req, res, next) => {
    try {
        const managerId = req.params.id;
        const findManager = await User.findById(managerId);
        if (findManager === null) {
            return next(new ErrorResponse(`Manager not found.`, 404));
        }
        await User.findByIdAndDelete(managerId);
        res.status(200).json({ message: 'Manager deleted successfully.' });
    } catch (error) {
        logger.error(`Delete Manager =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while deleting Manager.`,
                500
            )
        );
    }
};

export const getLeaves = async (req, res, next) => {
    try {
        const findLeaves = await Leave.find().populate({
            path: 'employee',
            select: 'name',
        });
        res.status(200).json({ data: findLeaves });
    } catch (error) {
        logger.error(`Get Leaves =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while getting leaves.`, 500)
        );
    }
};

export const setLeaveQuotaAndLeaveThreshold = async (req, res, next) => {
    try {
        const details = { ...req.body };
        if (!details.leaveQuota || typeof details.leaveQuota !== 'number') {
            return next(
                new ErrorResponse(
                    'Provide leave quota and it must be an number.',
                    400
                )
            );
        }
        if (
            !details.monthlyThreshold ||
            typeof details.monthlyThreshold !== 'number'
        ) {
            return next(
                new ErrorResponse(
                    'Provide monthly threshold and it must be an number.',
                    400
                )
            );
        }
        const allUsers = await User.find();
        allUsers.forEach(async (user) => {
            await User.findByIdAndUpdate(user._id, {
                leaveQuota: details.leaveQuota,
                monthlyThreshold: details.monthlyThreshold,
            });
        });
        res.status(200).json({
            message:
                'Yearly leavequota and monthly threshold set successfully.',
        });
    } catch (error) {
        logger.error(`Monthly threshold  =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while setting yearly leavequota and monthly threshold.`,
                500
            )
        );
    }
};

export const getAllEmployeeLeaves = async (req, res, next) => {
    try {
        const findLeaves = await Leave.find().populate({
            path: 'employee',
            select: 'name',
        });
        const formattedData = [];
        if (findLeaves.length) {
            findLeaves.map((element) => {
                formattedData.push({
                    from: formatDate(element.from),
                    to: formatDate(element.to),
                    reason: element.reason,
                    status: element.status,
                    employeeName: element.employee.name,
                    appliedAt: formatDate(element.createdAt),
                });
            });
        }
        res.status(200).render('admin/all-employees-leave', {
            findLeaves: formattedData,
        });
    } catch (error) {
        logger.error(`Get all employee leaves =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while get employee leaves.`,
                500
            )
        );
    }
};
