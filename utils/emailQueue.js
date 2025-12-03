import { Queue } from 'bullmq';
import { Worker } from 'bullmq';
import { QueueEvents } from 'bullmq';
import logger from './logger.js';
import mailer from './mailer.js';
import appConfig from '../config/app.js';

const emailQueue = new Queue('Email');

new Worker(
    'Email',
    async (job) => {
        const { to, subject, text, html } = job.data;
        await mailer(to, subject, text, html);
    },
    {
        connection: {
            url: `${appConfig.redis.url}`,
            port: `${appConfig.redis.port}`,
        },
    }
);

const queueEvents = new QueueEvents('Email');

queueEvents.on('failed', ({ jobId, failedReason }) => {
    logger.error(`${jobId}:${failedReason}`);
});

export default emailQueue;
