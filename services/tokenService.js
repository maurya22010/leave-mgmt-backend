import jwt from 'jsonwebtoken';
import ErrorResponse from '../utils/errorResponse.js';
import appConfig from '../config/app.js';
import { redisClient } from '../config/redisClient.js';

export const generateToken = (id, role) => {
    if (appConfig.jwt.secret && appConfig.jwt.expire) {
        const token = jwt.sign({ id, role }, appConfig.jwt.secret, {
            expiresIn: appConfig.jwt.expire,
        });
        return token;
    }
};
export const verifyUserToken = async (req, res, next) => {
    let token;
    const headers = req.headers.authorization;
    if (headers && headers.startsWith('Bearer')) {
        token = headers.split(' ')[1];
    }
    if (!token) {
        return next(new ErrorResponse('Token is required.', 400));
    }
    const jwtSecret = appConfig.jwt.secret;
    if (!jwtSecret) {
        return next(new ErrorResponse('Please provide jwt secret key.', 400));
    }
    const searchToken = await redisClient.get(`token:${token}`);
    if (searchToken === 'blacklisted:true') {
        return next(new ErrorResponse('This token is blacklisted.', 401));
    }
    try {
        const decoded = jwt.verify(token, jwtSecret);
        if (decoded) {
            req.user = decoded;
            next();
        }
    } catch (error) {
        return next(new ErrorResponse('Unauthorized user.', 401));
    }
};
