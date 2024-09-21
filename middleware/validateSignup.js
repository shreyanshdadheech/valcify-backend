// middleware/validateSignup.js GPT 
const validateSignup = (req, res, next) => {
  const { email, password, confirmPassword, role } = req.body;
  const errors = {};

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errors.email = 'Invalid email address';
  }

  // Password validation (At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character)
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(password)) {
    errors.password = 'Password must be at least 8 characters long and include uppercase, lowercase, number, and special character';
  }

  // Confirm password
  if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  // Role validation
  if (!role) {
    errors.role = 'Please select a role';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json(errors);
  }

  next(); // Move to the next middleware or route handler if validation passes
};

module.exports = validateSignup;