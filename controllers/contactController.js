const axios = require('axios');

const nodemailer = require('nodemailer');

// Create nodemailer transporter using Gmail credentials
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

// Controller to handle contact form submission
const sendContactMessage = async (req, res) => {
  const { name, email, message,recaptchaToken } = req.body;

  // Validate request body
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const mailOptions = {
    from: email,
    to: process.env.GMAIL_USER, // Receiving address
    subject: `New Contact Message from ${name}`,
    text: `
      Name: ${name}
      Email: ${email}
      Message: ${message}
    `,
  };

  try {
  const recaptchaResponse = await axios.post(
    `https://www.google.com/recaptcha/api/siteverify`, 
    {}, 
    {
      params: {
        secret: process.env.RECAPTCHA_SECRET_KEY,
        response: recaptchaToken,
      },
    }
  );
  console.log('ReCAPTCHA response:', recaptchaResponse.data);
  if (!recaptchaResponse.data.success) {
    return res.status(400).json({ error: 'reCAPTCHA verification failed.' });
  }
    // Send email using nodemailer
    await transporter.sendMail(mailOptions);
    return res.status(200).json({ message: 'Message sent successfully' });
  } catch (error) {
    console.error('Error sending email:', error);
    return res.status(500).json({ error: 'Failed to send message. Try again later.' });
  }
};

module.exports = {
  sendContactMessage,
};
