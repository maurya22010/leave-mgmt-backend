import BaseJoi from 'joi';
import JoiDate from '@joi/date';

const Joi = BaseJoi.extend(JoiDate);

const leaveValidation = Joi.object({
    from: Joi.date().required().label('From Date').messages({
        'any.required': 'Leave start date is required.',
        'date.base': 'From date must be a valid date.',
    }),
    to: Joi.date().min(Joi.ref('from')).required().label('To Date').messages({
        'any.required': 'Leave end date is required.',
        'date.base': 'To date must be a valid date.',
        'date.min': 'Leave end date must be the same or after start date.',
    }),
    reason: Joi.string()
        .trim()
        .min(3)
        .max(500)
        .required()
        .label('Reason')
        .messages({
            'any.required': 'Reason for leave is required.',
            'string.empty': 'Reason cannot be empty.',
            'string.min': 'Reason must be at least 3 characters.',
            'string.max': 'Reason must be at most 500 characters.',
        }),
});

export default leaveValidation;
