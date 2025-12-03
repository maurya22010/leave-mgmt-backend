import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import logger from '../utils/logger.js';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            minlength: [1, 'Name must be at least 1 character long'],
            maxlength: [50, 'Name must be at most 50 characters long'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
        },
        password: {
            type: String,
            required: [true, 'Please add a password.'],
            minlength: [8, 'Password must be at least 8 characters.'],
        },
        phone: {
            type: Number,
            required: [true, 'Phone number is required'],
            match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'],
            unique: true,
        },
        role: {
            type: String,
            enum: ['admin', 'manager', 'employee'],
            default: 'employee',
        },
        avatar: {
            type: String,
            default: '',
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        leaveQuota: {
            type: Number,
            default: 24,
        },
        monthlyThreshold: {
            type: Number,
            default: 2,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

userSchema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) {
        return next();
    }
    try {
        this.password = await bcrypt.hash(this.password, 10);
        logger.info('Password hashed successfully.');
        next();
    } catch (error) {
        logger.error(`Password hashing =>`);
        logger.error(`${error.message}`);
    }
});

const User = mongoose.model('User', userSchema);

export default User;
