import User from '../schema/user.js';
import connectDb from '../config/db.js';
connectDb();

const seedAdmin = async () => {
    try {
        const adminCredentials = {
            name: 'admin',
            email: 'admin@gmail.com',
            phone: 9016317057,
            password: 'admin@1234',
            isEmailVerified: true,
            role: 'admin',
        };
        const findUser = await User.findOne({
            $or: [
                { email: adminCredentials.email },
                { phone: adminCredentials.phone },
            ],
        });
        if (findUser) {
            console.error('phone or email already in use.');
            process.exit(1);
        }
        await User.create(adminCredentials);
        console.log('admin seeded into database successfully.');
        process.exit(0);
    } catch (error) {
        console.error(`error:${error.message}`);
        process.exit(1);
    }
};

seedAdmin();
