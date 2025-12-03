import Leave from '../schema/leave.js';
import renderEmailTemplate from '../services/emailTemplateProvider.js';
import emailQueue from '../utils/emailQueue.js';
import ErrorResponse from '../utils/errorResponse.js';
import logger from '../utils/logger.js';
import formatDate from '../utils/formatDate.js';

export const getLeaves = async (req, res, next) => {
    try {
        const { id } = req.user;
        const findLeaves = await Leave.find({
            manager: id,
            status: 'pending',
        }).populate({ path: 'employee', select: 'name' });
        res.status(200).json({ data: findLeaves });
    } catch (error) {
        logger.error(`Get Leaves =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while getting leaves.`, 500)
        );
    }
};

export const getLeave = async (req, res, next) => {
    try {
        const managerId = req.user.id;
        const { id } = req.params;
        const findLeave = await Leave.findOne({
            _id: id,
            manager: managerId,
        }).populate({
            path: 'employee',
            select: 'name email',
        });
        if (findLeave === null) {
            return next(new ErrorResponse('Leave not found.', 404));
        }
        res.status(200).json({ data: findLeave });
    } catch (error) {
        logger.error(`Get Leave =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while geting leave.`, 500)
        );
    }
};

export const changeleaveStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const { id } = req.params;
        const findLeave = await Leave.findById(id).populate([
            {
                path: 'employee',
                select: 'name email remainingLeaves usedLeaves _id',
            },
            { path: 'manager', select: 'name' },
        ]);
        if (findLeave === null) {
            return next(new ErrorResponse('Leave not found.', 404));
        }
        if (findLeave.status === 'approved') {
            return next(
                new ErrorResponse('You have already approved this leave.', 400)
            );
        }
        if (findLeave.status === 'rejected') {
            return next(
                new ErrorResponse('You have already rejected this leave.', 400)
            );
        }
        if (!['approved', 'rejected'].includes(status)) {
            return next(new ErrorResponse('Invalid status value.', 400));
        }
        const templateData = {
            employeeName: findLeave.employee.name,
            fromDate: formatDate(findLeave.from),
            toDate: formatDate(findLeave.to),
            managerName: findLeave.manager.name,
        };
        if (status === 'approved') {
            await Leave.findByIdAndUpdate(findLeave._id, {
                status,
            });
            res.status(200).json({
                message: 'Employee leave approved successfully.',
            });
            const email = renderEmailTemplate('leaveApproved', {
                ...templateData,
            });
            return await emailQueue.add('approve-leave', {
                to: findLeave.employee.email,
                subject: 'Leave approved',
                text: 'Leave approved',
                html: email,
            });
        }
        if (status === 'rejected') {
            const { comment } = req.body;
            if (typeof comment !== 'string' || !comment.trim()) {
                return next(
                    new ErrorResponse(
                        'Please provide comment as you are rejecting leave.',
                        400
                    )
                );
            }
            await Leave.findByIdAndUpdate(findLeave._id, { status, comment });
            res.status(200).json({
                message: 'Employee leave rejected successfully.',
            });
            const email = renderEmailTemplate('leaveRejected', {
                ...templateData,
                rejectionReason: comment,
            });
            return await emailQueue.add('approve-leave', {
                to: findLeave.employee.email,
                subject: 'Leave rejected',
                text: 'Leave rejected',
                html: email,
            });
        }
    } catch (error) {
        logger.error(`Change leave status =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while changing leave request.`,
                500
            )
        );
    }
};
