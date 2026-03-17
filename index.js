const express = require("express");
const cron = require("node-cron");
const { runAllSteps } = require("./affidavit.js");

const app = express();
const PORT = 3001;

const totalCandidates = 10000;
const electionType = "30-AC-GENERAL-3-57";
const election = "30-AC-GENERAL-3-57";

// cron.schedule("*/1 * * * *", () => {
cron.schedule("0 1-23/2 * * *", () => {
    console.log(`Cron job started at ${new Date().toLocaleString()}`);
    runAllSteps(totalCandidates, electionType, election)
.then(() => {
        console.log("runAllSteps completed successfully");
    })
    .catch((error) => {
        console.error("runAllSteps failed:", error);
    });
});

app.get("/", (req, res) => {
    res.send("Server is running and scheduled task is set.");
    runAllSteps(totalCandidates, electionType, election)
});

app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});
