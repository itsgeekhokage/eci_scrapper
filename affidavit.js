const axios = require("axios");
const cheerio = require("cheerio");
const fs = require("fs");
const readline = require("readline");
const { google } = require("googleapis");
const { chalk } = require("chalk")

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const CREDENTIALS_PATH = "credentials.json";
const SHEET_ID = "1ft2uW2AmQ7RE3R2ySTh2-rsAqlaZubVTqrEKr7LwfQ0";

const auth = new google.auth.JWT({
  keyFile: CREDENTIALS_PATH,
  scopes: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive"
  ]
});

const cookies = [
  {
    "domain": "affidavit.eci.gov.in",
    "expirationDate": 1712351589.838859,
    "hostOnly": true,
    "httpOnly": true,
    "name": "laravel_session",
    "path": "/",
    "sameSite": "lax",
    "secure": false,
    "session": false,
    "storeId": null,
    "value": "eyJpdiI6InlTT3djc1F5ZXpLWmZXSHN2dUlyc3c9PSIsInZhbHVlIjoiMFNTVWc4WSs5VjYwNUxCV3cxUy9WYS8zYmZ3QkkzNm96RDlZbTJ0NmFvbC8wNGNUWGhZM0xkSGE2MHFJMUVHSjBBbndqT3NoWEM2WkREWmh1dVFLdEZGVU9BQnFmeXFzZGduY3dWZzRaWmkyaGZDU2l2UUo5eWJ2NXQydGhiL0wiLCJtYWMiOiJmOGYzYTdlMTdiNjI5MzFiMWEzNGUwNGZkYzk5N2IzYzRmNDlkNjY3ZGYyYjZmN2EyODMzZjMxYmVhZjEzOTJlIiwidGFnIjoiIn0%3D"
  },
  {
    "domain": ".affidavit.eci.gov.in",
    "expirationDate": 1712949190,
    "hostOnly": false,
    "httpOnly": false,
    "name": "RT",
    "path": "/",
    "sameSite": null,
    "secure": false,
    "session": false,
    "storeId": null,
    "value": "\"sl=3&ss=lun1mkoj&tt=1iv&bcn=%2F%2F684d0d46.akstat.io%2F&z=1&dm=affidavit.eci.gov.in&si=4d5fa51c-43a0-4740-94bc-0af95cc8abd2&ld=euw\""
  },
  {
    "domain": "affidavit.eci.gov.in",
    "hostOnly": true,
    "httpOnly": false,
    "name": "Affidavit",
    "path": "/",
    "sameSite": null,
    "secure": false,
    "session": true,
    "storeId": null,
    "value": "Am+FQGSJ9wouz80Z7LVtaQ$$"
  },
  {
    "domain": "affidavit.eci.gov.in",
    "expirationDate": 1712351589.838824,
    "hostOnly": true,
    "httpOnly": false,
    "name": "XSRF-TOKEN",
    "path": "/",
    "sameSite": "lax",
    "secure": false,
    "session": false,
    "storeId": null,
    "value": "eyJpdiI6IjNBWVhoOHpEN2h3bnhOcWhFOEdzSmc9PSIsInZhbHVlIjoiMyt2bldSZHNienMxT2QrOVV1d3JWV1B1b2hNbWQ3VGhyd2JHUVVZV0wxZStyUHJ0UktSa2JKb0VkVFE0RkEydFhBMStyM0FvWWQweEhDS0hMREpha0w4RGJzTi9qQ0dGY2g2YnNObjlRdlRVYWlEdjNVbjZvU0hiLzZIUENoLy8iLCJtYWMiOiIxNGIzNjJlMTViZTM2OWYwYmIwMWI4OTBlNGI1ZDhiMzUwYjlmZDZkYjEwZDY4ZTU1N2YwYmE5NGFjNTUyZTIwIiwidGFnIjoiIn0%3D"
  }
]

// Construct the Cookie header
const cookieHeader = cookies
  .map((cookie) => `${cookie.name}=${cookie.value}`)
  .join("; ");

async function fetchHTML(url) {
  const response = await axios.get(url, {
    headers: {
      accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "accept-language": "en-GB,en-US;q=0.9,en;q=0.8,en-IN;q=0.7,hi;q=0.6",
      Cookie: cookieHeader,
    },
  });
  return response.data;
}

async function fetchAndExtractLinks(electionType, election, pageNumber) {
  const html = await fetchHTML(
    `https://affidavit.eci.gov.in/CandidateCustomFilter?electionType=${electionType}&election=${election}&page=${pageNumber}`
  );
  const $ = cheerio.load(html);
  const links = $("#data-tab tbody tr td div a")
    .map((i, link) => $(link).attr("href"))
    .get();
  return links;
}

async function fetchAndExtractProfile(url) {
  const html = await fetchHTML(url);
  const $ = cheerio.load(html);
  return {
    name: $(
      "div.card-body.detail-person > div > div > form > div > div:nth-child(1) > div:nth-child(3) > div > p"
    )
      .text()
      .trim(),
    father_or_husband_name: $(
      "div.card-body.detail-person > div > div > form > div > div:nth-child(1) > div:nth-child(1) > div > p"
    )
      .text()
      .trim(),
    state: $(
      "div.card.profileCandidate > div:nth-child(2) > div > div:nth-child(2) > div > div:nth-child(6) > div:nth-child(2) > div > p"
    )
      .text()
      .trim(),
    status: $(
      "div.card.profileCandidate > div:nth-child(2) > div > div:nth-child(2) > div > div:nth-child(8) > div:nth-child(2) > div > p > strong > font"
    )
      .text()
      .trim(),
    constituency: $(
      "div.card.profileCandidate > div:nth-child(2) > div > div:nth-child(2) > div > div:nth-child(5) > div:nth-child(2) > div > p"
    )
      .text()
      .trim(),
    party: $(
      "div.card.profileCandidate > div:nth-child(2) > div > div:nth-child(2) > div > div:nth-child(1) > div:nth-child(2)"
    )
      .text()
      .trim(),
    application_uploaded: $(
      "div.card.profileCandidate > div:nth-child(2) > div > div:nth-child(2) > div > div:nth-child(7) > div:nth-child(2)"
    )
      .text()
      .trim(),
    gender: $(
      "div.card-body.detail-person > div > div > form > div > div:nth-child(1) > div:nth-child(6) > div > p"
    )
      .text()
      .trim(),
    age: $(
      "div.card-body.detail-person > div > div > form > div > div:nth-child(1) > div:nth-child(7) > div > p"
    )
      .text()
      .trim(),
    address: $(
      "div.card-body.detail-person > div > div > form > div > div:nth-child(1) > div:nth-child(5) > div > p"
    )
      .text()
      .trim().replace(/,/g, ""),

    image: $("#imagePreview > img").attr("src").trim(),
  };
}

async function fetchPagesInBatch(startPage, endPage, electionType, election) {
  const pageNumbers = [];
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }
  const pageLinksPromises = pageNumbers.map((pageNumber) =>
    fetchAndExtractLinks(electionType, election, pageNumber)
  );
  const pagesLinks = await Promise.all(pageLinksPromises);
  return pagesLinks.flat();
}

async function fetchAndMergeLinksWithLocalStorage(totalCandidates, electionType, election) {
  const totalPages = Math.ceil(totalCandidates / 10);
  let allLinks = {};

  for (let currentPage = 1; currentPage <= totalPages; currentPage += 10) {
    const endPage = Math.min(currentPage + 9, totalPages); // Ensure we do not exceed the total pages
    console.log(`Fetching pages ${currentPage} to ${endPage}...`);
    const links = await fetchPagesInBatch(currentPage, endPage, electionType, election);
    links.forEach((link) => {
      allLinks[link] = {};
    });
    console.log(
      `Pages ${currentPage} to ${endPage} fetched, ${links.length} new links found.`
    );
  }

  fs.writeFileSync("linksprofile.json", JSON.stringify(allLinks));
  console.log(
    `All links fetched and stored. Total pages fetched: ${totalPages}. Total unique links found: ${Object.keys(allLinks).length
    }`
  );
}

 async function fetchAndMergeProfileWithLocalStorage() {
  console.log("🔍 Starting fetchAndMergeProfileWithLocalStorage...\n");

  let linksProfile;
  try {
    const content = fs.readFileSync("linksprofile.json", "utf8") || "{}";
    linksProfile = JSON.parse(content);
  } catch (err) {
    console.error("❌ Failed to read or parse linksprofile.json");
    console.error("Reason:", analyzeError(err));
    return;
  }

  const allLinks = Object.keys(linksProfile);
  if (allLinks.length === 0) {
    console.log("⚠️ No links found in linksprofile.json — nothing to process.");
    return;
  }

  const batchSize = 50; // reduced to avoid rate limits
  const delayBetweenBatches = 4000; // 4 seconds between batches
  console.log(
    `⚙️  Processing ${allLinks.length} links in batches of ${batchSize}, with ${delayBetweenBatches / 1000}s between batches.\n`
  );

  const startTime = Date.now();
  let updatedCount = 0;

  for (let i = 0; i < allLinks.length; i += batchSize) {
    const batch = allLinks.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(allLinks.length / batchSize);
    console.log(`🚀 Starting batch ${batchNumber}/${totalBatches} (${batch.length} links)...`);

    const batchStart = Date.now();

    const batchResults = await Promise.all(
      batch.map((link) => handleProfileFetch(link, linksProfile))
    );

    updatedCount += batchResults.filter((r) => r.success).length;

    const batchTime = ((Date.now() - batchStart) / 1000).toFixed(2);
    console.log(`✅ Finished batch ${batchNumber}/${totalBatches} in ${batchTime}s\n`);

    if (i + batchSize < allLinks.length) {
      console.log(`⏳ Waiting ${delayBetweenBatches / 1000}s before next batch...\n`);
      await sleep(delayBetweenBatches);
    }
  }

  // Step 3: Save updated data
  try {
    fs.writeFileSync("linksprofile.json", JSON.stringify(linksProfile, null, 2));
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(
      `💾 Merged ${updatedCount}/${allLinks.length} profiles successfully — completed in ${totalTime}s`
    );
  } catch (err) {
    console.error("❌ Failed to save updated profiles.");
    console.error("Reason:", analyzeError(err));
  }
}

/**
 * Handles fetching a single profile with retries and detailed error reporting.
 */
async function handleProfileFetch(link, linksProfile) {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    attempt++;
    try {
      console.log(`[${new Date().toISOString()}] Fetching (${attempt}/${maxRetries}): ${link}`);

      const profileData = await fetchAndExtractProfile(link);

      if (profileData && Object.keys(profileData).length > 0) {
        linksProfile[link] = profileData;
        return { link, success: true };
      } else {
        console.log(`⚠️ Empty data for ${link}, keeping previous record.`);
        return { link, success: false };
      }
    } catch (error) {
      const reason = analyzeError(error);
      console.error(`❌ Error fetching profile for ${link} (Attempt ${attempt}/${maxRetries})`);
      console.error("Reason:", reason);

      if (
        typeof reason === "string"
          ? /(timeout|forbidden|rate limit)/i.test(reason)
          : /(403|429|timeout)/i.test(JSON.stringify(reason))
      ) {
        const backoff = attempt * 3000;
        console.log(`🔁 Retrying ${link} after ${backoff / 1000}s...`);
        await sleep(backoff);
      } else {
        linksProfile[link] = linksProfile[link] || {};
        return { link, success: false };
      }
    }
  }

  console.warn(`⚠️ Failed to fetch ${link} after ${maxRetries} attempts.`);
  linksProfile[link] = linksProfile[link] || {};
  return { link, success: false };
}

/**
 * Analyzes errors and returns readable explanations.
 */
function analyzeError(error) {
  if (!error) return "Unknown error.";

  if (axios.isAxiosError(error)) {
    const { response, request, config, code, message } = error;

    if (response) {
      const { status, statusText, data } = response;
      let reason = `HTTP ${status} ${statusText}`;
      if (status === 403) reason += " — Forbidden (bot protection or invalid cookies).";
      if (status === 429) reason += " — Rate limited (too many requests).";
      if (status === 404) reason += " — Not found (invalid URL or missing data).";

      return {
        type: "AxiosResponseError",
        reason,
        url: config?.url,
        snippet:
          typeof data === "string"
            ? data.slice(0, 200).replace(/\s+/g, " ") + "..."
            : "[non-text response]",
      };
    }

    if (request) {
      return {
        type: "AxiosNoResponse",
        reason:
          "No response received — likely network, timeout, or blocked by firewall/CDN.",
        code,
      };
    }

    return { type: "AxiosSetupError", reason: message || "Axios setup failure." };
  }

  // File or parsing issues
  if (error.code === "ENOENT") return "File not found.";
  if (error.code === "EACCES") return "Permission denied when accessing file.";
  if (error instanceof SyntaxError && /JSON/.test(error.message))
    return "JSON parse error: malformed data file.";

  return `${error.name || "Error"}: ${error.message || "No message available"}`;
}


function jsonToCsv(json) {
  const csvRows = [];
  const headers = Object.keys(json[Object.keys(json)[0]]).join(",");
  csvRows.push(headers);

  for (const [key, value] of Object.entries(json)) {
    if (Object.keys(value).length === 0) {
      csvRows.push("");
    } else {
      const row = Object.values(value).map((e) => e.replace(",", "")).join(",");
      csvRows.push(row);
    }
  }

  return csvRows.join("\n");
}

function saveCsvFile(data, filename) {
  fs.writeFileSync(filename, data, "utf8");
  console.log(`CSV data saved to ${filename}`);
}


// Simple async delay
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Retry fetching empty profiles from linksprofile.json in batches.
 */
 async function retryEmptyProfiles() {
  console.log("🔍 Starting retryEmptyProfiles...\n");

  // Step 1: Load existing data
  let linksProfile;
  try {
    const fileContent = fs.readFileSync("linksprofile.json", "utf8") || "{}";
    linksProfile = JSON.parse(fileContent);
  } catch (err) {
    console.error("❌ Failed to read or parse linksprofile.json");
    console.error("Reason:", analyzeError(err));
    return;
  }

  const allLinks = Object.keys(linksProfile);
  const emptyLinks = allLinks.filter(
    (link) => !linksProfile[link] || Object.keys(linksProfile[link]).length === 0
  );

  if (emptyLinks.length === 0) {
    console.log("✅ No empty profiles found — nothing to refetch.");
    return;
  }

  const batchSize = 10;
  const delayBetweenBatches = 5000; // 5 seconds
  console.log(
    `⚙️  Refetching ${emptyLinks.length} empty profiles in batches of ${batchSize}, waiting ${delayBetweenBatches / 1000}s between batches.\n`
  );

  const startTime = Date.now();

  for (let i = 0; i < emptyLinks.length; i += batchSize) {
    const batch = emptyLinks.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(emptyLinks.length / batchSize);
    console.log(`🚀 Starting batch ${batchNumber}/${totalBatches} (${batch.length} links)...`);

    const batchStart = Date.now();

    const batchPromises = batch.map((link) => handleLinkRefetch(link, linksProfile));

    await Promise.all(batchPromises);

    const batchTime = ((Date.now() - batchStart) / 1000).toFixed(2);
    console.log(`✅ Finished batch ${batchNumber}/${totalBatches} in ${batchTime}s`);

    // Delay between batches to avoid rate limits
    if (i + batchSize < emptyLinks.length) {
      console.log(`⏳ Waiting ${delayBetweenBatches / 1000}s before next batch...\n`);
      await sleep(delayBetweenBatches);
    }
  }

  // Step 3: Save updated data
  try {
    fs.writeFileSync("linksprofile.json", JSON.stringify(linksProfile, null, 2));
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`💾 Retry complete in ${totalTime}s — saved to linksprofile.json`);
  } catch (err) {
    console.error("❌ Failed to write updated profiles to file.");
    console.error("Reason:", analyzeError(err));
  }
}

/**
 * Handles fetching and updating a single link, with retry logic and diagnostics.
 */
async function handleLinkRefetch(link, linksProfile) {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    attempt++;
    try {
      console.log(`[${new Date().toISOString()}] Fetching (${attempt}/${maxRetries}): ${link}`);
      const profileData = await fetchAndExtractProfile(link);

      if (profileData && Object.keys(profileData).length > 0) {
        linksProfile[link] = profileData;
        console.log(`✅ Updated profile for ${link}`);
        return;
      } else {
        console.log(`⚠️ No data found for ${link}, keeping empty.`);
        return;
      }
    } catch (error) {
      const reason = analyzeError(error);
      console.error(`❌ Error refetching profile for ${link} (Attempt ${attempt}/${maxRetries})`);
      console.error("Reason:", reason);

      // If retryable (e.g., 403, 429, timeout), wait before retrying
      if (
        typeof reason === "string"
          ? /(timeout|forbidden|rate limit)/i.test(reason)
          : /(403|429|timeout)/i.test(JSON.stringify(reason))
      ) {
        const backoff = attempt * 3000;
        console.log(`🔁 Retrying ${link} after ${backoff / 1000}s...`);
        await sleep(backoff);
      } else {
        // Not retryable (e.g., 404, parse error)
        return;
      }
    }
  }

  console.warn(`⚠️ Failed to fetch ${link} after ${maxRetries} attempts.`);
}

/**
 * Returns a detailed explanation for a caught error.
 */
function analyzeError(error) {
  if (!error) return "Unknown error.";

  if (axios.isAxiosError(error)) {
    const { response, request, config, code, message } = error;

    if (response) {
      const { status, statusText, data } = response;
      let reason = `HTTP ${status} ${statusText}`;
      if (status === 403) reason += " — Forbidden (bot protection or invalid session cookie).";
      if (status === 429) reason += " — Rate limited (too many requests).";
      if (status === 404) reason += " — Page not found (invalid URL or parameters).";

      return {
        type: "AxiosResponseError",
        reason,
        url: config?.url,
        snippet:
          typeof data === "string"
            ? data.slice(0, 200).replace(/\s+/g, " ") + "..."
            : "[non-text response]",
      };
    }

    if (request) {
      return {
        type: "AxiosNoResponse",
        reason:
          "No response received — likely a network issue, DNS error, or blocked request (firewall).",
        code,
      };
    }

    return { type: "AxiosSetupError", reason: message || "Axios setup failure." };
  }

  // File system / parsing issues
  if (error.code === "ENOENT") return "File not found.";
  if (error.code === "EACCES") return "Permission denied when accessing file.";
  if (error instanceof SyntaxError && /JSON/.test(error.message))
    return "JSON parse error: malformed file.";

  return `${error.name || "Error"}: ${error.message || "No message available"}`;
}



function csvToArray(csvString) {
  return csvString
    .trim()
    .split("\n")
    .map(row => row.split(","));
}

// Function: Upload CSV data to Google Sheets
async function uploadDataToSheet(csvData, range = "Raw Data!A1") {
  try {
    await auth.authorize();

    const sheets = google.sheets({ version: "v4", auth });

    const values = csvToArray(csvData);

    const response = await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: range,
      valueInputOption: "RAW",
      requestBody: {
        values: values
      }
    });

    console.log(`✅ Uploaded ${values.length} rows to range ${range}`);
    return response.data;
  } catch (err) {
    console.error("❌ Upload failed:", err.response?.data?.error || err.message);
    throw err;
  }
}


const runAllSteps = async (totalCandidates, electionType, election) => {
  try {
    console.log("👉 Running Step 1");
    await fetchAndMergeLinksWithLocalStorage(totalCandidates, electionType, election);
    await new Promise((res) => setTimeout(res, 1500));

    console.log("👉 Running Step 2");
    await fetchAndMergeProfileWithLocalStorage();
    await new Promise((res) => setTimeout(res, 1500));

    console.log("👉 Running Step 3 (Retry Empty Profiles)");
    await retryEmptyProfiles();
    await new Promise((res) => setTimeout(res, 1500));

    console.log("👉 Running Step 4 (Export to CSV)");
    const linksProfile = JSON.parse(
      fs.readFileSync("linksprofile.json", "utf8") || "[]"
    );
    const csvData = jsonToCsv(linksProfile);


    const filename = `${electionType}___${election}.csv`;


    saveCsvFile(csvData, filename);

    uploadDataToSheet(csvData);
    console.log(`✅ Done! Saved CSV as: ${filename}`);
  } catch (err) {
    console.error("Error in automation:", err);
  } finally {
    rl.close();
  }
};

// rl.question("Enter the total number of candidates: ", (answer) => {
//   const totalCandidates = parseInt(answer, 10);
//   if (isNaN(totalCandidates)) {
//     console.error("Please enter a valid number.");
//     rl.close();
//     return;
//   }

//   rl.question("Enter the election type (e.g., 23-AC-GENERAL-3-45): ", (electionType) => {
//     rl.question("Enter the election (e.g., 23-AC-GENERAL-3-45): ", (election) => {
//       runAllSteps(totalCandidates, electionType, election);
//     });
//   });
// });


module.exports = { runAllSteps };