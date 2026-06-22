// backend/seed_data.js
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
const PATIENTS_FILE = path.join(DATA_DIR, 'patients.json');

const FIRST_NAMES_MALE = ["John", "David", "James", "Peter", "Joseph", "Michael", "Emmanuel", "Brian", "Kevin", "Daniel", "Samuel", "Patrick", "Francis", "Christopher", "Andrew"];
const FIRST_NAMES_FEMALE = ["Mary", "Grace", "Esther", "Amina", "Ruth", "Alice", "Mercy", "Sarah", "Florence", "Joy", "Elizabeth", "Beatrice", "Nancy", "Jane", "Winnie"];
const LAST_NAMES = ["Kamau", "Onyango", "Mwangi", "Otieno", "Maina", "Omondi", "Chepngetich", "Wanjiku", "Karanja", "Juma", "Mutua", "Kipkirui", "Odhiambo", "Kimani", "Njoroge", "Musa", "Githu", "Cheruiyot", "Barasa", "Wafula"];
const LOCATIONS = ["Nairobi", "Kisumu", "Mombasa", "Nakuru", "Eldoret", "Kakamega", "Nyeri", "Machakos"];
const HOSPITALS = ["HOSP-001", "HOSP-002", "HOSP-003"];
const DOCTORS = ["KMPDC-A9402", "KMPDC-A2011", "KMPDC-A3145"];

const DIAGNOSES_POOL = ["Essential Hypertension", "Type 2 Diabetes Mellitus", "Chronic Kidney Disease", "Acute Bronchitis", "General Medical Evaluation", "Antenatal Routine Assessment", "Benign Prostatic Hyperplasia"];

function getRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generateVitals(age) {
    const heightCm = Math.floor(Math.random() * (190 - 150) + 150);
    const weightKg = Math.floor(Math.random() * (100 - 50) + 50);
    return {
        bloodPressure: `${Math.floor(Math.random() * (140 - 115) + 115)}/${Math.floor(Math.random() * (90 - 75) + 75)} mmHg`,
        heartRatePulse: `${Math.floor(Math.random() * (95 - 65) + 65)} bpm`,
        respiratoryRate: `${Math.floor(Math.random() * (20 - 14) + 14)} cpm`,
        bodyTemperature: `${(Math.random() * (37.5 - 36.4) + 36.4).toFixed(1)} °C`,
        oxygenSaturation: `${Math.floor(Math.random() * (100 - 95) + 95)} %`,
        heightCm, weightKg,
        bmi: parseFloat((weightKg / ((heightCm / 100) ** 2)).toFixed(1))
    };
}

function generateLabPanels(gender, isPregnant = false) {
    const panels = {
        fullHemogram: { WBC: "6.4 x10^9/L", RBC: "4.8 x10^12/L", Hb: `${(Math.random() * (16 - 12) + 12).toFixed(1)} g/dL`, PLT: "245 x10^9/L" },
        liverFunctionTests: { ALT: "24 U/L", AST: "28 U/L", TotalBilirubin: "0.8 mg/dL", Albumin: "4.1 g/dL" },
        renalFunctionTests: { Urea: "4.2 mmol/L", Creatinine: "84 umol/L", eGFR: ">90 mL/min" },
        lipidProfile: { TotalCholesterol: "4.8 mmol/L", Triglycerides: "1.4 mmol/L", HDL: "1.2 mmol/L", LDL: "3.0 mmol/L" },
        glucoseMetrics: { randomBloodSugar: `${(Math.random() * (7.0 - 4.4) + 4.4).toFixed(1)} mmol/L`, HbA1C: `${(Math.random() * (6.2 - 4.8) + 4.8).toFixed(1)} %` },
        completeThyroidPanel: { TSH: "1.8 mIU/L", FreeT4: "14.2 pmol/L", FreeT3: "4.5 pmol/L" },
        infectiousScreen: { HIV: "Non-Reactive", HepatitisB: "Non-Reactive", VDRL_STI: "Non-Reactive" },
        antenatalProfile: isPregnant ? { BloodGroup: "O Positive", RhesusFactor: "Positive", RubellaIgG: "Immune" } : "Not Applicable"
    };

    if (gender === "female") {
        panels.betaHCG = isPregnant ? "Positive (>5000 mIU/mL) - Confirmed" : "Negative (<5 mIU/mL)";
    } else {
        panels.prostateSpecificAntigen = `${(Math.random() * (2.5 - 0.4) + 0.4).toFixed(2)} ng/mL`;
    }
    return panels;
}

async function runSeeder() {
    console.log("⏳ Re-spawning 5,000 multi-year patient records... Enforcing a STRICT MINIMUM of 6 trend-line records per patient...");
    const masterPatientMap = {};

    // 1. Core test subject baseline (Give John Kamau 6 records to show trends)
    const johnVisits = [];
    for (let j = 0; j < 6; j++) {
        const visitDate = new Date(2026, 5, 22);
        visitDate.setMonth(visitDate.getMonth() - (j * 4)); // Spaced roughly every 4 months back in time
        johnVisits.push({
            visitId: `CLM-BASE-0${j}`,
            timestamp: visitDate.toISOString(),
            hospitalId: "HOSP-001",
            doctorLicense: "KMPDC-A9402",
            procedures: ["CONSULTATION", "LAB_LIPID_PANEL"],
            diagnoses: [j === 0 ? "General Medical Evaluation" : "Essential Hypertension Management Entry"],
            prescription: ["Standard Maintenance Therapeutic Dosage"],
            costKsh: 2500,
            fhirBiomarkers: { status: "final", vitals: generateVitals(42), labs: generateLabPanels("male") }
        });
    }
    masterPatientMap["0x71C99B75A9D34a1234567890ABCDEF1234567890"] = {
        metadata: { firstName: "John", lastName: "Kamau", age: 42, gender: "male", location: "Nairobi", insuranceStatus: "Active", isPremiumPaid: true, dependantsCount: 3 },
        visits: johnVisits
    };

    // 2. Loop for the remaining 4,999 records
    for (let i = 1; i <= 4999; i++) {
        const hexKey = "0x" + crypto.randomBytes(20).toString('hex').toUpperCase();
        const gender = Math.random() > 0.5 ? "male" : "female";
        const firstName = gender === "male" ? getRandom(FIRST_NAMES_MALE) : getRandom(FIRST_NAMES_FEMALE);
        const lastName = getRandom(LAST_NAMES);
        const age = Math.floor(Math.random() * (72 - 19) + 19);
        const isPregnant = (gender === "female" && age < 40 && Math.random() > 0.7);
        
        const visits = [];
        // CRITICAL UPDATE: Enforces a strict floor of 6 trend-line records, capping at 10 max
        const totalVisitsCount = Math.floor(Math.random() * (11 - 6) + 6); 
        
        for (let v = 0; v < totalVisitsCount; v++) {
            const yearOffset = Math.floor(Math.random() * 5); 
            const dayOffset = Math.floor(Math.random() * 365);
            const visitDate = new Date(2026, 5, 22);
            visitDate.setFullYear(visitDate.getFullYear() - yearOffset);
            visitDate.setDate(visitDate.getDate() - dayOffset);

            visits.push({
                visitId: `CLM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
                timestamp: visitDate.toISOString(),
                hospitalId: getRandom(HOSPITALS),
                doctorLicense: getRandom(DOCTORS),
                procedures: ["CONSULTATION", "LAB_LIPID_PANEL"],
                diagnoses: [getRandom(DIAGNOSES_POOL)],
                prescription: ["Standard Therapeutic Regimen Plan"],
                costKsh: Math.floor(Math.random() * (8500 - 1500) + 1500),
                fhirBiomarkers: { status: "final", vitals: generateVitals(age), labs: generateLabPanels(gender, isPregnant) }
            });
        }

        // Sort chronologically (latest first)
        visits.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        masterPatientMap[hexKey] = {
            metadata: {
                firstName, lastName, age, gender,
                location: getRandom(LOCATIONS),
                insuranceStatus: Math.random() > 0.15 ? "Active" : "Not Active",
                isPremiumPaid: Math.random() > 0.15,
                dependantsCount: Math.floor(Math.random() * 5),
                kraIncome: Math.floor(Math.random() * (150000 - 20000) + 20000)
            },
            visits
        };
    }

    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(PATIENTS_FILE, JSON.stringify(masterPatientMap, null, 2));
    console.log("🎉 Success! Every single profile now contains a robust trend-line of at least 6 distinct healthcare records.");
}

runSeeder();

