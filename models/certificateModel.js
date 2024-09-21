const db = require('../config/dbConfig');
const crypto = require('crypto');

// Generate a unique certificate ID
const generateUniqueId = async () => {
    let uniqueId;
    let isUnique = false;

    while (!isUnique) {
        uniqueId = `VALCIFY${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        const [rows] = await db.execute('SELECT COUNT(*) AS count FROM certificates WHERE certificate_unique_id = ?', [uniqueId]);
        if (rows[0].count === 0) {
            isUnique = true;
        }
    }

    return uniqueId;
};

// Helper function to convert Google Docs/Drive link to preview format
const convertToPreviewLink = (link) => {
    if (!link) return null;

    // Check if it's a Google Docs link
    if (link.includes('docs.google.com/document/d/')) {
        // Convert Google Docs link to a preview URL
        return link.replace(/\/(edit|view|.+)?(\?.*)?$/, '/preview');
    }

    // Check if it's a Google Drive file link
    if (link.includes('drive.google.com/file/d/')) {
        // Extract the file ID and construct a preview link
        const fileIdMatch = link.match(/drive\.google\.com\/file\/d\/([^\/]+)/);
        if (fileIdMatch) {
            const fileId = fileIdMatch[1];
            return `https://drive.google.com/file/d/${fileId}/preview`;
        }
    }

    // Return the original link if it's neither a Docs nor a Drive file link
    return link;
};

// Create a new certificate
exports.createCertificate = async (certificateData) => {
    try {
        const { 
            user_id, certificateNumber, certificateDescription, recipientName, 
            issueDate, issuerName, certificateLink, certificateFile 
        } = certificateData;

        // Convert the certificate_link to a preview link if it's a Google Docs or Drive link
        const convertedCertificateLink = convertToPreviewLink(certificateLink);

        const certificate_unique_id = await generateUniqueId();
        const status = "Valid";

        // Insert the certificate details into the database
        const [result] = await db.execute(
            `INSERT INTO certificates (
                user_id, certificate_number, certificate_description, recipient_name, 
                issue_date, issuer_name, certificate_link, certificate_file, 
                certificate_unique_id, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                user_id, certificateNumber, certificateDescription, recipientName, 
                issueDate, issuerName, convertedCertificateLink || null, certificateFile || null, 
                certificate_unique_id, status
            ]
        );

        console.log('Certificate successfully created');
        return result.insertId;
    } catch (error) {
        console.error('Error creating certificate:', error);
        throw error;
    }
};
// Get a certificate by ID
exports.getCertificateById = async (certificateId) => {
    const [rows] = await db.execute('SELECT * FROM certificates WHERE certificate_id = ?', [certificateId]);
    return rows[0];
};
// Get all certificates
exports.getAllCertificates = async (userId) => {
    const [rows] = await db.query('SELECT * FROM certificates WHERE user_id = ? ORDER BY issue_date DESC  ',[userId]);
    return rows;
};

// Update certificate

exports.updateCertificate = async (certificateId, updates) => {
    const allowedUpdates = ['certificateNumber', 'certificateDescription', 'recipientName', 'issueDate', 'issuerName', 'certificateLink'];
    const filteredUpdates = Object.keys(updates)
        .filter(key => allowedUpdates.includes(key))
        .reduce((obj, key) => {
            obj[key] = updates[key];
            return obj;
        }, {});

    if (Object.keys(filteredUpdates).length === 0) {
        throw new Error('No valid updates provided');
    }

    let query = 'UPDATE certificates SET ';
    const params = [];
    
    for (const [key, value] of Object.entries(filteredUpdates)) {
        query += `${key} = ?, `;
        params.push(value);
    }
    
    query = query.slice(0, -2) + ' WHERE certificate_id = ?';
    params.push(certificateId);

    const [result] = await db.execute(query, params);
    return result.affectedRows > 0;
};
// Delete certificate
exports.deleteCertificate = async (certificateId) => {
    const [result] = await db.execute('DELETE FROM certificates WHERE certificate_id = ?', [certificateId]);
    return result.affectedRows > 0;
};
// Approve certificate
exports.approveCertificate = async (certificateId) => {
    const [result] = await db.execute('UPDATE certificates SET status = ? WHERE certificate_id = ?', ['Valid', certificateId]);
    return result.affectedRows > 0;
};

// Revoke certificate
exports.revokeCertificate = async (certificateId) => {
    const [result] = await db.execute('UPDATE certificates SET status = ? WHERE certificate_id = ?', ['Invalid', certificateId]);
    return result.affectedRows > 0;
};

exports.getCertificateByNumberOrUniqueId = async (id) => {
  const [rows] = await db.execute(
    'SELECT * FROM certificates WHERE certificate_number = ? OR certificate_unique_id = ?',
    [id, id]
  );
  return rows[0];
};
