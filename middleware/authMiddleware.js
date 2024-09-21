const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  //  console.log('Authorization header:', req.headers['authorization']);

    const token = req.headers['authorization']?.split(' ')[1]; // Extract token from Bearer header

//console.log('Extracted token:', token);


    if (!token) {
        return res.status(401).json({ error: 'No token provided' });
    }
try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
    next();
} catch (error) {
    console.error('Error verifying token:', error.message);
    console.error('Token:', token);
    res.status(401).json({ error: 'Invalid token' });
}
};

module.exports = authMiddleware;