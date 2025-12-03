import ErrorResponse from './errorResponse.js';

const checkRole = (...roles) => {
    return (req, res, next) => {
        if (typeof req.user === 'object') {
            if (!roles.includes(req.user?.role)) {
                return next(
                    new ErrorResponse(
                        'You are not authorized to perform this action.',
                        403
                    )
                );
            }
        }
        next();
    };
};
export default checkRole;
