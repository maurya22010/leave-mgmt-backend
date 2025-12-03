import mongoose from 'mongoose';
import Leave from '../schema/leave.js';

const leaveSummary = async (employeeId) => {
    const summary = await Leave.aggregate([
        {
            $match: {
                employee: new mongoose.Types.ObjectId(employeeId),
                status: 'approved',
            },
        },
        {
            $group: {
                _id: '$employee',
                totalUsed: { $sum: '$duration' },
            },
        },
        {
            $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'employeeInfo',
            },
        },
        {
            $unwind: '$employeeInfo',
        },
        {
            $project: {
                _id: 0,
                employeeId: '$_id',
                used: '$totalUsed',
                allowed: '$employeeInfo.leaveQuota',
                remaining: {
                    $subtract: ['$employeeInfo.leaveQuota', '$totalUsed'],
                },
                name: '$employeeInfo.name',
                email: '$employeeInfo.email',
            },
        },
    ]);

    return summary[0] || null;
};
export default leaveSummary;
