const mysql = require('mysql2');

// Create a connection configuration
const connection = mysql.createConnection({
  host: 'autorack.proxy.rlwy.net',
  user: 'root',
  password: 'jJIxsDBSFfIQaFyZNvjqLpLcvwsqCHoa',
  database: 'valcify',  // Replace XXX with the actual database name
  port: 50103
});

const pool = connection.promise();
// Attempt to connect to the database
connection.connect((err) => {
  if (err) {
    console.error('Error connecting to the database:', err);
    return;
  }

  pool.query('INSERT INTO users (email, password_hash, role) VALUES ("test123@gmail.com", "test123@gmail.com", "tutor")');

  console.log('Successfully connected to the database.');
  
  // Close the connection
  connection.end((endErr) => {
    if (endErr) {
      console.error('Error closing the connection:', endErr);
      return;
    }
    console.log('Connection closed successfully.');
  });
});