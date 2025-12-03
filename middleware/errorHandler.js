import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
    logger.error(`error =>`);
    logger.error(`${err.message}`);
    let error = {
        message: err.message || 'Server Error',
        statusCode: err.statusCode || 500,
    };
    if (err.name === 'CastError') {
        const message = `Not found.`;
        error = {
            message: message,
            statusCode: 404,
        };
    }
    if (err.code === 11000) {
        const message = 'Duplicate field value entered.';
        error = {
            message: message,
            statusCode: 400,
        };
    }
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map((val) => val.message)[0];
        error = {
            message: message,
            statusCode: 422,
        };
    }
    res.status(error.statusCode).json({
        message: error.message,
    });
};

export default errorHandler;
