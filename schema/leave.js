import mongoose from 'mongoose';

const leaveSchema = new mongoose.Schema(
    {
        from: {
            type: Date,
            required: [true, 'Leave start date is required'],
        },
        to: {
            type: Date,
            required: [true, 'Leave end date is required'],
        },
        reason: {
            type: String,
            required: [true, 'Reason for leave is required'],
            trim: true,
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending',
        },
        employee: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Employee ID is required'],
        },
        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Manager ID is required'],
        },
        comment: {
            type: String,
            default: '',
        },
        duration: {
            type: Number,
            default: 1,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const Leave = mongoose.model('Leave', leaveSchema);

export default Leave;
