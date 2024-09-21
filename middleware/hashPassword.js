// middleware/hashPassword.js GPT
const bcrypt = require('bcryptjs');

const hashPassword = async (req, res, next) => {
  try {
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(req.body.password, saltRounds);

    req.body.password = hashedPassword; // Replace plain text password with hashed one
    next(); // Proceed to the next middleware or controller
  } catch (error) {
    console.error('Error hashing password:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = hashPassword;