const fs = require('fs');
const path = require('path');
const csvParser = require('csv-parser');
const { Client } = require('pg');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') }); // Load .env from the parent folder

// Database configuration from environment variables
const client = new Client({
  user: process.env.DATABASE_USER,
  host: process.env.DATABASE_HOST,
  database: process.env.DATABASE_NAME,
  password: process.env.DATABASE_PASSWORD,
  port: process.env.DATABASE_PORT,
});

// Folder containing CSV files
const folderPath = './database/dataDump'; // Set the path of the folder containing your CSV files

// Function to read and parse CSV files
const readCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const data = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (row) => {
        data.push(row);
      })
      .on('end', () => {
        resolve(data);
      })
      .on('error', (err) => {
        reject(err);
      });
  });
};

// Function to insert data into a PostgreSQL table
const insertData = async (tableName, data) => {
  try {
    // Create a dynamic insert query based on the table and data keys
    const columns = Object.keys(data[0]).join(', ');
    const values = data.map((row) =>
      `(${Object.values(row)
        .map((value) => `'${value}'`)
        .join(', ')})`
    ).join(', ');
    await client.query(`DROP DATABASE IF EXISTS ${dbname};`)
    await client.query(`CREATE DATABASE ${dbname};`)
    
    const query = `INSERT INTO ${tableName} (${columns}) VALUES ${values};`;
    await client.query(query);
  } catch (err) {
    console.error('Error inserting data into table:', err);
  }
};

// Function to process CSV files and insert data into the database
const processCSVFiles = async () => {
  try {
    // Connect to the database
    await client.connect();

    // Read all files in the folder
    const files = fs.readdirSync(folderPath);

    // Filter for CSV files only
    const csvFiles = files.filter(file => path.extname(file) === '.csv');

    for (const file of csvFiles) {
      const filePath = path.join(folderPath, file);
      const tableName = path.basename(file, '.csv'); // Use the file name as the table name

      console.log(`Processing file: ${file}`);

      // Read and parse the CSV file
      const data = await readCSV(filePath);

      // Insert data into the respective table
      await insertData(tableName, data);
    }

    console.log('All CSV files processed and data seeded.');
  } catch (err) {
    console.error('Error processing CSV files:', err);
  } finally {
    // Close the database connection
    await client.end();
  }
};

// Run the process
processCSVFiles();
