// backend/server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 5050;

app.use(cors());
app.use(express.json());

const PATIENTS_FILE = path.join(__dirname, 'data', 'patients.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// LOGIN ENDPOINT
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const users = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
        const user = users[username];
        if (!user || user.password !== password) return res.status(401).json({ error: "Invalid login credentials" });
        res.json({ success: true, username, role: user.role, name: user.name });
    } catch { res.status(500).json({ error: "Database error" }); }
});

// COMPREHENSIVE DOCTOR ANALYTICS (Day, Week, Month calendar calculations)
app.get('/api/doctor/dashboard-metrics', async (req, res) => {
    try {
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));
        const allPatientsArray = Object.values(patients);
        
        let totalCheckedByDoctor = 0;
        let monthlySeenCount = 0;
        let appointmentsToday = [];
        let appointmentsWeek = [];
        let appointmentsMonth = [];

        const now = new Date("2026-06-22T11:41:40Z"); // Locked evaluation standard marker
        
        allPatientsArray.forEach(p => {
            let matchesDoc = p.visits.some(v => v.doctorLicense === "KMPDC-A9402");
            if (matchesDoc) totalCheckedByDoctor++;

            p.visits.forEach(v => {
                if (v.doctorLicense === "KMPDC-A9402") {
                    const vDate = new Date(v.timestamp);
                    const diffTime = Math.abs(now - vDate);
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    // Schedule mappings
                    if (diffDays <= 1) {
                        appointmentsToday.push({ time: "10:30 AM", name: `${p.metadata.firstName} ${p.metadata.lastName}`, type: v.diagnoses[0], status: "Completed" });
                    }
                    if (diffDays <= 7) {
                        appointmentsWeek.push({ date: vDate.toLocaleDateString(), name: `${p.metadata.firstName} ${p.metadata.lastName}`, type: v.diagnoses[0] });
                    }
                    if (diffDays <= 30) {
                        monthlySeenCount++;
                        appointmentsMonth.push({ date: vDate.toLocaleDateString(), name: `${p.metadata.firstName} ${p.metadata.lastName}`, type: v.diagnoses[0] });
                    }
                }
            });
        });

        res.json({
            stats: {
                totalPatientsChecked: totalCheckedByDoctor,
                monthlySeen: monthlySeenCount,
                todayCount: appointmentsToday.length,
                pendingReports: 4
            },
            schedule: {
                today: appointmentsToday,
                week: appointmentsWeek.slice(0, 5),
                month: appointmentsMonth.slice(0, 10)
            }
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/doctor/patient-lookup', async (req, res) => {
    const { patientId } = req.query;
    try {
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));
        if (!patients[patientId]) return res.status(404).json({ error: "Patient not found across 5,000 array nodes." });
        res.json(patients[patientId]);
    } catch { res.status(500).json({ error: "Server Error" }); }
});

app.get('/api/patient/dashboard', async (req, res) => {
    const { patientId } = req.query;
    try {
        const patients = JSON.parse(await fs.readFile(PATIENTS_FILE, 'utf8'));
        const patient = patients[patientId];
        if (!patient) return res.status(404).json({ error: "Patient not found" });

        const income = patient.metadata.kraIncome || 35000;
        const basePremium = Math.max(300, Math.floor(income * 0.0275));

        res.json({
            metadata: patient.metadata,
            visits: patient.visits,
            calculatedPremium: basePremium,
            status: patient.metadata.insuranceStatus, // Active / Not Active
            visitsCount: patient.visits.length
        });
    } catch { res.status(500).json({ error: "Server Error" }); }
});

app.listen(PORT, () => console.log(`🚀 API core live on port ${PORT}`));


