import nodemailer from 'nodemailer';
import logger from './logger.js';
import appConfig from '../config/app.js';

const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
        user: appConfig.mail.email,
        pass: appConfig.mail.password,
    },
});

const mailer = async (to, subject, text, html) => {
    try {
        const mailOptions = {
            from: appConfig.mail.email,
            to,
            subject,
            text,
            html,
        };

        const info = await transporter.sendMail(mailOptions);
        logger.info(`Email successfully sent to ${to}`);
        logger.info(`Response: ${info.response}`);
    } catch (error) {
        logger.error(`Failed to send email to ${to}`);
        logger.error(`Error: ${error.message}`);
    }
};

export default mailer;
