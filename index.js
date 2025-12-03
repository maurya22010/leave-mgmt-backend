import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import path from 'path';
import expressRateLimiter from 'express-rate-limit';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import appConfig from './config/app.js';
import connectDb from './config/db.js';
import connectRedis from './config/redisClient.js';
import authRoutes from './routes/authRoutes.js';
import errorHandler from './middleware/errorHandler.js';
import adminRoutes, { adminViewsRoutes } from './routes/adminRoutes.js';
import employeeRoutes, {
    employeeViewsRoutes,
} from './routes/employeeRoutes.js';
import managerRoutes from './routes/managerRoutes.js';
import runMonthlyLeaveCron from './utils/monthlyLeaveCron.js';

connectDb();
connectRedis();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const corsOptions = {
    origin: `${appConfig.frontendUrl}`,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(morgan('dev'));

const apiRequestLimiter = expressRateLimiter({
    windowMs: 1 * 60 * 1000,
    max: 30,
});
app.use(apiRequestLimiter);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static('public'));
app.use(helmet());

app.use('/api/v1', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/manager', managerRoutes);
app.use('/api/v1/employee', employeeRoutes);
app.use('/employee', employeeViewsRoutes);
app.use('/admin', adminViewsRoutes);

app.use(errorHandler);

const port = appConfig.port || 4000;
app.listen(port, async () => {
    console.log(`${appConfig.name} running on ${appConfig.port}.`);
    runMonthlyLeaveCron();
});
