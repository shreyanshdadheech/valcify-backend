const db = require('../config/dbConfig'); // Adjust path as needed

const checkExistingUser = async (req, res, next) => {


  const { email } = req.body;

  try {
    console.log('Checking if user exists:', email);
    const [existingUser] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
    
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    
    next(); 
  } catch (error) {
    console.error('Error checking existing user:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
module.exports = checkExistingUser;