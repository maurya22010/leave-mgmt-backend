import mongoose from 'mongoose';

const tempTokenSchema = new mongoose.Schema(
    {
        token: {
            type: String,
            required: true,
        },
        user: {
            type: mongoose.Schema.ObjectId,
            ref: 'User',
            required: true,
        },
        expireAt: {
            type: Date,
            required: true,
            expires: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);
const TempToken = mongoose.model('TempToken', tempTokenSchema);
export default TempToken;
