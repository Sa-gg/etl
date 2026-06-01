const fs = require('fs');

// ============================================================
// EXTRACT — Fetch data from the JSONPlaceholder API
// ============================================================
async function extract() {
  console.log('--- EXTRACT phase ---');
  const url = 'https://jsonplaceholder.typicode.com/users';
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  const data = await response.json();
  console.log(`Fetched ${data.length} records from ${url}`);

  // Inspect nested fields
  console.log('\nSample record (first user):');
  console.log(JSON.stringify(data[0], null, 2));
  console.log('\nNested fields found: address, address.geo, company');

  return data;
}

// ============================================================
// TRANSFORM — Clean, flatten, and validate the data
// ============================================================
function transform(rawData) {
  console.log('\n--- TRANSFORM phase ---');
  console.log(`Records before transform: ${rawData.length}`);

  const cleaned = rawData
    .map((user) => {
      // Validate email — must contain '@'
      if (!user.email || !user.email.includes('@')) {
        console.log(`  Removed user id=${user.id}: invalid email`);
        return null;
      }

      return {
        id: user.id,
        name: user.name.trim(),
        username: user.username.toLowerCase(),
        email: user.email.toLowerCase().trim(),
        phone: user.phone.split(' ')[0],       // keep only the first part
        website: user.website,
        street: user.address.street,
        suite: user.address.suite,
        city: user.address.city,
        zipcode: user.address.zipcode,
        lat: parseFloat(user.address.geo.lat),
        lng: parseFloat(user.address.geo.lng),
        companyName: user.company.name,
        companyCatchPhrase: user.company.catchPhrase,
        companyBs: user.company.bs,
      };
    })
    .filter((row) => row !== null);

  console.log(`Records after transform: ${cleaned.length}`);
  return cleaned;
}

// ============================================================
// LOAD — Write the cleaned data to a CSV file
// ============================================================
function load(data, outputPath = 'output.csv') {
  console.log('\n--- LOAD phase ---');

  if (data.length === 0) {
    console.log('No data to write.');
    return;
  }

  // Build CSV header from the keys of the first record
  const columns = Object.keys(data[0]);
  console.log(`CSV columns (${columns.length}): ${columns.join(', ')}`);

  const header = columns.join(',');
  const rows = data.map((row) =>
    columns
      .map((col) => {
        let val = String(row[col] ?? '');
        // Escape values that contain commas or quotes
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          val = `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      })
      .join(',')
  );

  const csv = [header, ...rows].join('\n');
  fs.writeFileSync(outputPath, csv, 'utf-8');
  console.log(`Saved ${data.length} rows to ${outputPath}`);
}

// ============================================================
// MAIN — Run the full ETL pipeline
// ============================================================
async function main() {
  try {
    console.log('========== ETL Pipeline Start ==========\n');

    const rawData = await extract();
    const cleanedData = transform(rawData);
    load(cleanedData);

    console.log('\n========== ETL Pipeline Complete ==========');
  } catch (err) {
    console.error('ETL Pipeline failed:', err.message);
    process.exit(1);
  }
}

main();
