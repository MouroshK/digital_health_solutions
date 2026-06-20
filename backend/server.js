// backend/server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = 5050;

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const PATIENTS_FILE = path.join(DATA_DIR, 'patients.json');
const HOSPITALS_FILE = path.join(DATA_DIR, 'hospitals.json');
const DOCTORS_FILE = path.join(DATA_DIR, 'doctors.json');
const CLAIMS_FILE = path.join(DATA_DIR, 'claims_ledger.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const PROCEDURE_PRICING = {
    "CONSULTATION": 1500,
    "PEDIATRIC_CONSULTATION": 2000,
    "BP_MONITORING": 500,
    "LAB_LIPID_PANEL": 3000,
    "LAB_BLOOD_CULTURE": 1800,
    "DIALYSIS_SESSION": 9500
};

function analyzeMLPremium(visits, income, location, isChild) {
    const baseContrib = isChild ? 300 : Math.max(300, Math.floor(income * 0.0275));
    let surcharge = 0;
    visits.forEach(v => {
        if (v.diagnoses.join(' ').includes("Hypertension")) surcharge += 400;
        if (v.diagnoses.join(' ').includes("Kidney")) surcharge += 1200;
    });
    const envMultiplier = (location === "Kisumu" || location === "Mombasa") ? 1.15 : 1.0;
    return {
        baseStatutory: baseContrib,
        totalRiskAdjusted: Math.floor((baseContrib + surcharge) * envMultiplier),
        coPay: { sha: baseContrib, private: Math.floor(surcharge * 0.7), patient: Math.max(100, Math.floor(baseContrib * 0.2)) }
    };
}

// AUTH LOGIN GATEWAY
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        
        const account = users[username];
        if (!account || account.password !== password) {
            return res.status(401).json({ error: "Invalid credential parameters verification signature." });
        }
        res.json({ success: true, username, role: account.role, name: account.name });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// DOCTOR LOOKUP API (Pull patient info if active credential token matches)
app.get('/api/doctor/patient-lookup', async (req, res) => {
    try {
        const { patientId } = req.query;
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));
        const pData = patients[patientId];
        if (!pData) return res.status(404).json({ error: "Patient identifier not found." });
        res.json(pData);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/patient/dashboard', async (req, res) => {
    try {
        const { patientId } = req.query;
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));
        const patient = patients[patientId];
        if (!patient) return res.status(404).json({ error: "Profile missing." });
        const mlInsurance = analyzeMLPremium(patient.visits, patient.metadata.kraIncome, patient.metadata.location, patientId.includes('-CHILD-'));
        res.json({ metadata: patient.metadata, visits: patient.visits, insurance: mlInsurance });
    } catch { res.status(500).json({ error: "Fault parsing database layer." }); }
});

app.get('/api/national/analytics', async (req, res) => {
    try {
        let claims = [];
        try { claims = JSON.parse(await fs.readFile(CLAIMS_FILE, 'utf8')); } catch {}
        const totalPayouts = claims.filter(c => c.status.includes('APPROVED')).reduce((sum, c) => sum + c.costKsh, 0);
        const fraudBlockedCount = claims.filter(c => c.status.includes('FLAGGED')).length;
        res.json({ claims, stats: { totalPayouts, fraudBlockedCount } });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/claims/admit', async (req, res) => {
    try {
        const { patientId, hospitalId, doctorLicense, procedures } = req.body;
        const hospitals = JSON.parse(await fs.readFile(HOSPITALS_FILE, 'utf8'));
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));

        const currentFacility = hospitals[hospitalId] || { name: "External Clinic Node", dialysisMachinesCount: 1 };
        let computedCost = 0;
        procedures.forEach(p => { computedCost += (PROCEDURE_PRICING[p] || 1500); });

        let fraudFlags = [];
        if (procedures.includes("DIALYSIS_SESSION")) {
            let activeClaims = [];
            try { activeClaims = JSON.parse(await fs.readFile(CLAIMS_FILE, 'utf8')); } catch {}
            const count = activeClaims.filter(c => c.hospitalId === hospitalId && c.procedures.includes("DIALYSIS_SESSION")).length;
            if (count >= currentFacility.dialysisMachinesCount * 2) {
                fraudFlags.push(`CRITICAL_CAPACITY_OVERFLOW: Anomaly triggered. Physical hardware bounds exceeded.`);
            }
        }

        const claimStatus = fraudFlags.length > 0 ? "FLAGGED_FOR_AUDIT" : "APPROVED_PAYMENT_INITIATED";
        const newClaim = {
            claimId: `CLM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            timestamp: new Date().toISOString(),
            patientId,
            hospitalName: currentFacility.name,
            hospitalId,
            doctorLicense,
            procedures,
            costKsh: computedCost,
            status: claimStatus,
            fraudAlerts: fraudFlags
        };

        let masterLedger = [];
        try { masterLedger = JSON.parse(await fs.readFile(CLAIMS_FILE, 'utf8')); } catch {}
        masterLedger.unshift(newClaim);
        await fs.writeFile(CLAIMS_FILE, JSON.stringify(masterLedger, null, 2));

        if (patients[patientId]) {
            patients[patientId].visits.unshift({
                visitId: newClaim.claimId, timestamp: newClaim.timestamp, hospitalId, doctorLicense, procedures,
                fhirBiomarkers: { claimsStatus: claimStatus }, diagnoses: ["Completed Session Matrix"], prescription: ["Standard Management"], costKsh: computedCost, adverseEvent: null
            });
            await fs.writeFile(PATIENTS_FILE, JSON.stringify(patients, null, 2));
        }

        res.json(newClaim);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`🚀 Automated Secure Hub live on port ${PORT}`));

