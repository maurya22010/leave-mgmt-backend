import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';
import TempToken from '../schema/token.js';
import User from '../schema/user.js';
import ErrorResponse from '../utils/errorResponse.js';
import logger from '../utils/logger.js';
import generateTempToken from '../utils/generateTempToken.js';
import emailQueue from '../utils/emailQueue.js';
import deleteFile from '../utils/deleteFile.js';
import registerValidation from '../validations/registerValidation.js';
import loginValidation from '../validations/loginValidation.js';
import editProfileValidation from '../validations/editProfileValidation.js';
import renderEmailTemplate from '../services/emailTemplateProvider.js';
import { generateToken } from '../services/tokenService.js';
import { redisClient } from '../config/redisClient.js';
import appConfig from '../config/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', `${appConfig.uploadPath}/users`);

export const register = async (req, res, next) => {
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
        const createdUser = await User.create({
            name: details.name,
            phone: details.phone,
            email: details.email,
            password: details.password,
        });
        const token = generateTempToken();
        await TempToken.create({
            user: createdUser._id,
            token,
            expireAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        res.status(201).json({
            message:
                'Thanks for signing up! Check your email to verify your account.',
        });
        const email = renderEmailTemplate('verifyEmail', {
            link: `${appConfig.frontendUrl}/verify-email/${token}`,
        });
        await emailQueue.add('register', {
            to: createdUser.email,
            subject: 'Email Verification',
            text: 'Email Verification',
            html: email,
        });
    } catch (error) {
        logger.error(`Register =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while doing registration.`,
                500
            )
        );
    }
};

export const verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.params;
        if (!token) {
            return next(new ErrorResponse('Token is required.', 400));
        }
        const findUserToken = await TempToken.findOne({ token }).populate({
            path: 'user',
            select: '_id',
        });
        if (findUserToken === null) {
            return next(new ErrorResponse('Token not found.', 404));
        }
        const { user } = findUserToken;
        await User.findByIdAndUpdate(user._id, { isEmailVerified: true });
        await TempToken.findByIdAndDelete(findUserToken._id);
        res.status(200).json({
            message: 'Your email has been verified successfully.',
        });
    } catch (error) {
        logger.error(`Verify Email =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(
                `Something went wrong while verifying email.`,
                500
            )
        );
    }
};

export const login = async (req, res, next) => {
    try {
        const details = { ...req.body };
        const { error } = loginValidation.validate(details, {
            abortEarly: false,
        });
        if (error?.details?.length > 0) {
            const { message } = error.details[0];
            const errorMessage = message.replace(/\"/g, '');
            return res.status(422).json({ message: errorMessage });
        }
        const findUser = await User.findOne({ email: details.email });
        if (findUser === null) {
            return next(
                new ErrorResponse('User not found with these email.', 404)
            );
        }
        const comparePassword = await bcrypt.compare(
            details.password,
            findUser.password
        );
        if (comparePassword) {
            if (findUser.isEmailVerified === false) {
                return next(
                    new ErrorResponse('You have not verified your email.', 401)
                );
            }
            const token = generateToken(findUser._id, findUser.role);
            return res.status(200).json({
                message: 'Login Successfully.',
                role: findUser.role,
                token,
            });
        } else {
            return next(
                new ErrorResponse(
                    'You have entered incorrect password. Please enter correct one.',
                    400
                )
            );
        }
    } catch (error) {
        logger.error(`Login =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while doing login.`, 500)
        );
    }
};

export const logout = async (req, res, next) => {
    try {
        let token;
        const headers = req.headers.authorization;
        if (headers && headers.startsWith('Bearer')) {
            token = headers.split(' ')[1];
        }
        if (!token) {
            return next(new ErrorResponse('Token is required.', 400));
        }
        await redisClient.set(`token:${token}`, 'blacklisted:true', {
            EX: 3600,
        });
        res.status(200).json({ message: 'Logout Successfully.' });
    } catch (error) {
        logger.error(`Logout =>`);
        logger.error(`${error.message}`);
        return next(
            new ErrorResponse(`Something went wrong while logging out.`, 500)
        );
    }
};

export const getUserDetails = async (req, res, next) => {
    try {
        const { id } = req.user;
        const findUser = await User.findOne({ _id: id }).populate({
            path: 'manager',
            select: 'name',
        });
        if (findUser == null) {
            return next(new ErrorResponse('User not found', 404));
        }
        res.status(200).json({ data: findUser });
    } catch (error) {
        logger.error(`Get user details =>`);
        logger.error(`${error}`);
        return next(
            new ErrorResponse(
                `Something went wrong while getting user details.`,
                500
            )
        );
    }
};

export const updateUserDetails = async (req, res, next) => {
    try {
        let previousImage;
        const { file, body } = req;
        const { id } = req.user;
        const findUser = await User.findById(id);
        if (findUser == null) {
            return next(new ErrorResponse('User not found.', 404));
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
        const details = {
            ...body,
        };
        if (file) {
            previousImage = findUser.avatar ? true : false;
            details.avatar = file.filename;
            if (previousImage) {
                deleteFile(`${uploadDir}/${findUser.avatar}`);
                details.avatar = file.filename;
            }
        }
        await User.findByIdAndUpdate(id, details);
        res.status(200).json({ message: 'Profile Updated.' });
    } catch (error) {
        logger.error(`Update user details =>`);
        logger.error(`${error}`);
        return next(
            new ErrorResponse(
                `Something went wrong while updating user details.`,
                500
            )
        );
    }
};
