import Joi from 'joi';

const registerValidation = Joi.object({
    name: Joi.string().min(1).max(50).required().messages({
        'string.empty': 'Name is required.',
        'string.min': 'Name must be at least 1 character long.',
        'string.max': 'Name must be at most 50 characters long.',
    }),
    email: Joi.string().email().required().messages({
        'string.email': 'Invalid email.',
        'string.empty': 'Email is required.',
    }),
    phone: Joi.string()
        .pattern(/^\d{10}$/)
        .required()
        .messages({
            'string.empty': 'Phone number is required.',
            'string.pattern.base': 'Phone number must be exactly 10 digits.',
        }),
    password: Joi.string().min(8).max(16).required().messages({
        'string.empty': 'Password is required.',
        'string.min': 'Password must be at least 8 characters.',
        'string.max': 'Password cannot be more than 16 characters.',
    }),
    confirmPassword: Joi.any().valid(Joi.ref('password')).required().messages({
        'any.only': 'Passwords do not match.',
        'any.required': 'Confirm password is required.',
    }),
});
export default registerValidation;
