import moment from 'moment/moment.js';
import Leave from '../schema/leave.js';
import User from '../schema/user.js';
import ErrorResponse from '../utils/errorResponse.js';
import logger from '../utils/logger.js';
import formatDate from '../utils/formatDate.js';
import leaveValidation from '../validations/leaveValidation.js';
import emailQueue from '../utils/emailQueue.js';
import calculateLeaveDays from '../utils/calculateLeaveDays.js';
import renderEmailTemplate from '../services/emailTemplateProvider.js';
import appConfig from '../config/app.js';
import leaveSummary from '../utils/leaveAggregation.js';

export const getManagers = async (req, res, next) => {
    try {
        const { id } = req.user;
        const findUser = await User.findOne({ _id: id });
        if (findUser === null) {
            return next(new ErrorResponse('User not found.', 404));
        }
        if (findUser.manager !== null) {
            return next(
                new ErrorResponse(
                    'You have already selected your manager.',
                    400
                )
            );
        }
        const findManagers = await User.find({ role: 'manager' }).select(
            'name _id'
        );
        res.status(200).json({ data: findManagers });
    } catch (error) {
        logger.error(`Get Managers =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while getting managers.`,
                500
            )
        );
    }
};

export const setManager = async (req, res, next) => {
    try {
        const { id } = req.user;
        if (!req.body.manager || req.body.manager === undefined) {
            return next(new ErrorResponse('Please provide manager id.', 400));
        }
        const managerId = req.body.manager;
        const findUser = await User.findById(id);
        if (findUser === null) {
            return next(new ErrorResponse('Employee not found.', 404));
        }
        if (findUser.manager !== null) {
            return next(
                new ErrorResponse(
                    'You have already selected your manager.',
                    400
                )
            );
        }
        const findManager = await User.findById(managerId);
        if (findManager == null) {
            return next(new ErrorResponse('Manager not found.', 404));
        }
        if (findManager.role !== 'manager') {
            return next(
                new ErrorResponse('Selected user is not a manager.', 400)
            );
        }
        await User.findByIdAndUpdate(findUser._id, {
            manager: findManager._id,
        });
        res.status(200).json({ message: 'Manager selected successfully.' });
    } catch (error) {
        logger.error(`Assign Manager =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while assigning the manager.`,
                500
            )
        );
    }
};

export const takeLeave = async (req, res, next) => {
    try {
        const { id } = req.user;
        const details = { ...req.body };
        const findUser = await User.findById(id).populate({
            path: 'manager',
            select: '_id email name',
        });
        if (!findUser) {
            return next(new ErrorResponse('User not found.', 404));
        }
        if (!findUser.manager) {
            return next(
                new ErrorResponse(
                    'Select your manager first to apply for leave.',
                    400
                )
            );
        }
        const findUserLeaves = await leaveSummary(`${findUser._id}`);
        if (findUserLeaves) {
            if (findUserLeaves.used === findUserLeaves.total) {
                return next(
                    new ErrorResponse(
                        'You have used your all allowed leaves of this year.',
                        400
                    )
                );
            }
        }
        const { error } = leaveValidation.validate(details, {
            abortEarly: false,
        });
        if (error?.details?.length > 0) {
            const message = error.details[0].message.replace(/\"/g, '');
            return next(new ErrorResponse(`${message}`, 422));
        }   
        const fromDate = new Date(details.from);
        const toDate = new Date(details.to);
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const fromMonth = fromDate.getMonth();
        const fromYear = fromDate.getFullYear();
        const toMonth = toDate.getMonth();
        const toYear = toDate.getFullYear();
        if (
            fromYear < currentYear ||
            (fromYear === currentYear && fromMonth < currentMonth)
        ) {
            return next(
                new ErrorResponse(
                    'Leave from date must be in the current or future month/year.',
                    400
                )
            );
        }
        if (
            toYear < currentYear ||
            (toYear === currentYear && toMonth < currentMonth)
        ) {
            return next(
                new ErrorResponse(
                    'Leave to date must be in the current or future month/year.',
                    400
                )
            );
        }
        if ([0, 6].includes(fromDate.getDay())) {
            return next(
                new ErrorResponse(
                    'Leave cannot start on a weekend (Saturday or Sunday).',
                    400
                )
            );
        }
        if ([0, 6].includes(toDate.getDay())) {
            return next(
                new ErrorResponse(
                    'Leave cannot end on a weekend (Saturday or Sunday).',
                    400
                )
            );
        }
        const hasOverlap = await Leave.findOne({
            employee: id,
            status: { $in: ['approved', 'pending'] },
            $or: [{ from: { $lte: toDate }, to: { $gte: fromDate } }],
        });
        if (hasOverlap) {
            return next(
                new ErrorResponse('Overlapping leave request found.', 409)
            );
        }
        const leaveDuration = calculateLeaveDays(fromDate, toDate);
        details.duration = leaveDuration;
        const currentMonthStart = moment(fromDate).startOf('month').toDate();
        const currentMonthEnd = moment(fromDate).endOf('month').toDate();
        const monthlyLeaves = await Leave.aggregate([
            {
                $match: {
                    employee: findUser._id,
                    status: { $in: ['approved', 'pending'] },
                    from: { $lte: currentMonthEnd },
                    to: { $gte: currentMonthStart },
                },
            },
            {
                $group: {
                    _id: '$employee',
                    totalUsed: { $sum: '$duration' },
                },
            },
        ]);
        const usedThisMonth = monthlyLeaves[0]?.totalUsed || 0;
        const monthlyQuota = findUser.monthlyQuota || 2;
        if (usedThisMonth + leaveDuration > monthlyQuota) {
            return next(
                new ErrorResponse(
                    `Monthly leave quota exceeded. Quota: ${monthlyQuota}, Used: ${usedThisMonth}`,
                    400
                )
            );
        }
        details.employee = findUser._id;
        details.manager = findUser.manager._id;
        const leaveCreated = await Leave.create(details);
        res.status(201).json({ message: 'Leave applied successfully.' });
        const templateData = {
            employeeName: findUser.name,
            employeeEmail: findUser.email,
            fromDate: details.from,
            toDate: details.to,
            reason: details.reason,
            reviewLink: `${appConfig.frontendUrl}/manager/leaves/${leaveCreated._id}`,
            managerName: findUser.manager.name,
        };
        const email = renderEmailTemplate('leaveRequest', templateData);
        await emailQueue.add('take-leave', {
            to: findUser.manager.email,
            subject: 'New leave request',
            text: 'New leave request',
            html: email,
        });
    } catch (error) {
        logger.error(`Take Leave => ${error.message}`);
        return next(
            new ErrorResponse('Something went wrong while taking leave.', 500)
        );
    }
};

export const getLeaves = async (req, res, next) => {
    try {
        const { id } = req.user;
        const findUser = await User.findById(id);
        if (findUser === null) {
            return next(new ErrorResponse('User not found.', 404));
        }
        const findLeaves = await Leave.find({ employee: findUser._id });
        res.status(200).json({ data: findLeaves });
    } catch (error) {
        logger.error(`Get Leaves =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while getting leaves.`, 500)
        );
    }
};

export const getLeaveHistory = async (req, res, next) => {
    try {
        const { id } = req.user;
        const findLeaves = await Leave.find({ employee: id });
        const formattedData = [];
        if (findLeaves) {
            findLeaves.map((leave) => {
                formattedData.push({
                    from: formatDate(leave.from),
                    to: formatDate(leave.to),
                    status: leave.status,
                    reason: leave.reason,
                });
            });
        }
        res.status(200).render('employee/leave-history', {
            findLeaves: formattedData,
        });
    } catch (error) {
        logger.error(`Show leave history =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while showing leave history.`,
                500
            )
        );
    }
};
