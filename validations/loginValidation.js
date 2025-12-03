import Joi from 'joi';

const loginValidation = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Invalid email.',
        'string.empty': 'Email is required.',
    }),
    password: Joi.string().min(8).max(16).required().messages({
        'string.empty': 'Password is required.',
        'string.min': 'Password must be at least 8 characters.',
        'string.max': 'Password cannot be more than 16 characters.',
    }),
});
export default loginValidation;
