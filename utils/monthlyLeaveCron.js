import cron from 'node-cron';
import User from '../schema/user.js';
import renderEmailTemplate from '../services/emailTemplateProvider.js';
import leaveSummary from './leaveAggregation.js';
import emailQueue from './emailQueue.js';
import logger from './logger.js';

const runMonthlyLeaveCron = () => {
    cron.schedule('0 10 1 * *', async () => {
        try {
            const findEmployees = await User.find({ role: 'employee' });
            findEmployees.map(async (employee) => {
                const summary = await leaveSummary(`${employee._id}`);
                const templateData = {
                    name: summary.name,
                    total: summary.allowed,
                    used: summary.used,
                    remaining: summary.remaining,
                };
                const email = renderEmailTemplate('monthlySummary', {
                    ...templateData,
                });
                await emailQueue.add(`monthly-report-${employee._id}`, {
                    to: summary.email,
                    subject: 'Monthly Summary',
                    text: 'Monthly Summary',
                    html: email,
                });
            });
            logger.info(`Monthly leave summary sent successfully.`);
        } catch (error) {
            logger.error(`Monthly Summary =>`);
            logger.error(`${error.message}`);
        }
    });
};

export default runMonthlyLeaveCron;
