async function test() {
  const { client_email, private_key } = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, "utf8"));

  const auth = new google.auth.JWT(
    client_email,
    null,
    private_key.replace(/\\n/g, "\n"),
    ["https://www.googleapis.com/auth/spreadsheets"]
  );

  try {
    const sheets = google.sheets({ version: "v4", auth });
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: "Sheet1!A1",
    });
    console.log("✅ Auth works, value in A1:", res.data.values);
  } catch (err) {
    console.error("❌ Auth failed:", err.response?.data?.error || err.message);
  }
}
