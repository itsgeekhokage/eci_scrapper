const fs = require("fs");
const { google } = require("googleapis");

const CREDENTIALS_PATH = "credentials.json";
const SHEET_ID = "1ft2uW2AmQ7RE3R2ySTh2-rsAqlaZubVTqrEKr7LwfQ0";


const auth = new google.auth.JWT({
  keyFile: "credentials.json",
  scopes: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive"
  ]
});

async function test() {
  try {
    await auth.authorize();

    const sheets = google.sheets({ version: "v4", auth });

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: "Raw Data!A1",
    });

    console.log("✅ Auth works, value in A1:", res.data.values);
  } catch (err) {
    console.error("❌ Auth failed:", err.response?.data?.error || err.message);
  }
}


test();


