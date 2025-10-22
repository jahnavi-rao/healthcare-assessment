// Step 1: Import axios
const axios = require("axios");

// Step 2: Store your API key and base URL
const API_KEY = "ak_413db334974760ff4d6e8cd5714c768ee2c86358f6d29451";
const BASE_URL = "https://assessment.ksensetech.com/api";

// Step 3: Helper to pause between retries
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Step 4: Fetch all patient data
async function fetchAllPatients() {
  let allPatients = [];
  const totalPages = 10;

  for (let page = 1; page <= totalPages; page++) {
    let attempts = 0;
    let success = false;

    while (!success && attempts < 5) { // retry up to 5 times
      try {
        const res = await axios.get(`${BASE_URL}/patients?page=${page}&limit=5`, {
          headers: { "x-api-key": API_KEY },
        });
        allPatients.push(...res.data.data);
        success = true;
        console.log(`✅ Page ${page} fetched successfully`);
      } catch (err) {
        attempts++;
        console.log(`⚠️ Page ${page} failed (attempt ${attempts}), retrying...`);
        await sleep(1500 * attempts); // wait longer between retries
      }
    }

    if (!success) {
      console.log(`❌ Page ${page} completely failed after 5 attempts`);
    }
  }

  console.log(`✅ Fetched ${allPatients.length} patients total`);
  return allPatients;
}

// Step 5: Risk scoring functions
function parseBP(bp) {
  if (!bp || typeof bp !== "string" || !bp.includes("/")) return null;
  const [s, d] = bp.split("/").map(x => parseInt(x));
  if (isNaN(s) || isNaN(d)) return null;
  return { s, d };
}

function bpRisk(bp) {
  const p = parseBP(bp);
  if (!p) return 0;
  const { s, d } = p;
  if (s < 120 && d < 80) return 1;
  if (s >= 120 && s <= 129 && d < 80) return 2;
  if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) return 3;
  if (s >= 140 || d >= 90) return 4;
  return 0;
}

function tempRisk(t) {
  if (typeof t !== "number") return 0;
  if (t <= 99.5) return 0;
  if (t >= 99.6 && t <= 100.9) return 1;
  if (t >= 101) return 2;
  return 0;
}

function ageRisk(a) {
  if (typeof a !== "number") return 0;
  if (a < 40) return 1;
  if (a <= 65) return 1;
  if (a > 65) return 2;
  return 0;
}

// Step 6: Analyze all patients
function analyzePatients(patients) {
  const highRisk = [];
  const fever = [];
  const badData = [];

  for (const p of patients) {
    const bp = bpRisk(p.blood_pressure);
    const tr = tempRisk(p.temperature);
    const ar = ageRisk(p.age);
    const total = bp + tr + ar;

    const invalid =
      !p.blood_pressure || !p.age || !p.temperature ||
      isNaN(parseInt(p.age)) || isNaN(parseFloat(p.temperature));

    if (total >= 4) highRisk.push(p.patient_id);
    if (p.temperature >= 99.6) fever.push(p.patient_id);
    if (invalid) badData.push(p.patient_id);
  }

  return { highRisk, fever, badData };
}

// Step 7: Submit results
async function submitResults(highRisk, fever, badData) {
  try {
    const res = await axios.post(`${BASE_URL}/submit-assessment`, {
      high_risk_patients: highRisk,
      fever_patients: fever,
      data_quality_issues: badData
    }, {
      headers: {
        "x-api-key": API_KEY,
        "Content-Type": "application/json"
      }
    });

    console.log("✅ Submitted successfully!");
    console.log(res.data);
  } catch (err) {
    console.error("❌ Submission failed:", err.response?.data || err.message);
  }
}

// Step 8: Main runner
(async function main() {
  const patients = await fetchAllPatients();
  const { highRisk, fever, badData } = analyzePatients(patients);
  console.log("📊 Results:", { highRisk, fever, badData });
  await submitResults(highRisk, fever, badData);
})();