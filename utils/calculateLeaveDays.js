const calculateLeaveDays = (from, to) => {
    const diffTime = new Date(to) - new Date(from);
    return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
};

export default calculateLeaveDays;