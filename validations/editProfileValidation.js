import Joi from 'joi';

const editProfileValidation = Joi.object({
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
});

export default editProfileValidation;
