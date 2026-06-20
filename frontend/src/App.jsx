// frontend/src/App.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5050/api';

function App() {
  // Authentication State
  const [user, setUser] = useState(null); // { username, role, name }
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Dashboard Context Data
  const [patientData, setPatientData] = useState(null);
  const [nationalData, setNationalData] = useState(null);
  const [doctorLookupId, setDoctorLookupId] = useState('0x71C99B75A9D34a1234567890ABCDEF1234567890');
  const [doctorPatientView, setDoctorPatientView] = useState(null);
  const [error, setError] = useState('');

  // Hospital Submission Form Elements
  const [selectedProcedures, setSelectedProcedures] = useState([]);
  const [liveClaimResponse, setLiveClaimResponse] = useState(null);

  useEffect(() => {
    if (user) {
      if (user.role === 'patient') fetchPatientProfile(user.username);
      if (user.role === 'national') fetchNationalAuditMetrics();
    }
  }, [user]);

  const executeLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, { username: loginUsername, password: loginPassword });
      setUser(res.data);
    } catch { setAuthError('Authentication verification signature rejected.'); }
  };

  const handleLogout = () => {
    setUser(null);
    setPatientData(null);
    setNationalData(null);
    setDoctorPatientView(null);
    setLoginUsername('');
    setLoginPassword('');
  };

  const fetchPatientProfile = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/patient/dashboard`, { params: { patientId: id } });
      setPatientData(res.data);
    } catch { setError('Failed to pull member account profile data.'); }
  };

  const fetchNationalAuditMetrics = async () => {
    try {
      const res = await axios.get(`${API_BASE}/national/analytics`);
      setNationalData(res.data);
    } catch { setError('National ledger link broken.'); }
  };

  const executeDoctorSearch = async () => {
    try {
      setDoctorPatientView(null);
      const res = await axios.get(`${API_BASE}/doctor/patient-lookup`, { params: { patientId: doctorLookupId } });
      setDoctorPatientView(res.data);
    } catch { alert('Patient wallet address key signature mismatch.'); }
  };

  const handleProcedureToggle = (proc) => {
    setSelectedProcedures(prev => prev.includes(proc) ? prev.filter(p => p !== proc) : [...prev, proc]);
  };

  const submitLiveClaim = async () => {
    if (selectedProcedures.length === 0) return alert('Select procedures.');
    try {
      const res = await axios.post(`${API_BASE}/claims/admit`, {
        patientId: '0x71C99B75A9D34a1234567890ABCDEF1234567890',
        hospitalId: user.username,
        doctorLicense: 'KMPDC-A9402',
        procedures: selectedProcedures
      });
      setLiveClaimResponse(res.data);
      setSelectedProcedures([]);
    } catch { setError('Claims pipeline transmission failure.'); }
  };

  // UN-AUTHENTICATED LANDING GRID SIGN-IN
  if (!user) {
    return (
      <div style={styles.loginWrapper}>
        <div style={styles.loginCard}>
          <div style={{textAlign: 'center', marginBottom: '24px'}}>
            <h1 style={{margin: 0, fontSize: '2rem'}}>🛡️ ImaraHealth</h1>
            <p style={{color: '#64748b', fontSize: '0.9rem', marginTop: '4px'}}>Social Health Authority Decentralized Portal Layer</p>
          </div>
          
          {authError && <div style={styles.errorAlert}>{authError}</div>}
          
          <form onSubmit={executeLogin} style={styles.formStack}>
            <label style={styles.fieldLabel}>National Security Account ID / Key Signature</label>
            <input type="text" placeholder="e.g. 0x71C99..., KMPDC-A9402, HOSP-001" value={loginUsername} onChange={e => setLoginUsername(e.target.value)} style={styles.formInput} required />
            
            <label style={styles.fieldLabel}>Security Passphrase</label>
            <input type="password" placeholder="••••••••" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} style={styles.formInput} required />
            
            <button type="submit" style={styles.primaryActionBtn}>Verify & Initialize Dashboard Session</button>
          </form>

          <div style={styles.demoCredsBox}>
            <strong>Presentation Accounts Shortcut Profiles:</strong>
            <p style={{margin: '4px 0'}}>👤 Patient: <code>0x71C99B75A9D34a1234567890ABCDEF1234567890</code> / password123</p>
            <p style={{margin: '4px 0'}}>📋 Doctor: <code>KMPDC-A9402</code> / doctorpassword</p>
            <p style={{margin: '4px 0'}}>🏥 Hospital: <code>HOSP-001</code> / hospitalpassword</p>
            <p style={{margin: '4px 0'}}>🏛️ National: <code>NATIONAL-GOV</code> / secureaudit2026</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.appContainer}>
      {/* PERSISTENT SYSTEM EXECUTIVE SIDEBAR */}
      <nav style={styles.sidebar}>
        <div style={styles.brandContainer}>
          <h2 style={styles.brandTitle}>🛡️ ImaraHealth</h2>
          <span style={styles.brandBadge}>Active: {user.role.toUpperCase()}</span>
        </div>
        <div style={{padding: '10px 0', fontSize: '0.85rem', color: '#94a3b8'}}>
          Welcome back,<br /><strong style={{color: '#fff'}}>{user.name}</strong>
        </div>
        <button type="button" onClick={handleLogout} style={{...styles.navButton, backgroundColor: '#b91c1c', marginTop: 'auto'}}>🚪 Terminate Session</button>
      </nav>

      <main style={styles.mainContent}>
        {error && <div style={styles.errorAlert}>{error}</div>}

        {/* ================= WORKFLOW 1: PATIENT PORTAL ================= */}
        {user.role === 'patient' && patientData && (
          <div>
            <h2>Sovereign Member Portfolio Deck</h2>
            <div style={{...styles.mainCard, borderLeft: '8px solid #059669', backgroundColor: '#f0fdf4'}}>
              <h3 style={{color: '#065f46'}}>🛡️ Actuarial Account Premium Profile</h3>
              <p>Monthly Rate Premium Contribution: <strong>KSh {patientData.insurance.totalRiskAdjusted} / Month</strong></p>
            </div>
            <h3>📜 Longitudinal Healthcare Visits & FHIR Diagnostic Logs</h3>
            {patientData.visits.map((v, i) => (
              <div key={i} style={styles.visitCard}>
                <p style={{color: '#1e40af', fontWeight: 'bold'}}>Encounter Code: {v.visitId} — {new Date(v.timestamp).toLocaleDateString()}</p>
                <p><strong>Procedures Performed:</strong> {v.procedures.join(', ')}</p>
                <p><strong>FHIR Bio Payload:</strong> <code>{JSON.stringify(v.fhirBiomarkers)}</code></p>
              </div>
            ))}
          </div>
        )}

        {/* ================= WORKFLOW 2: DOCTOR CONSOLE ================= */}
        {user.role === 'doctor' && (
          <div>
            <h2>Licensed Medical Practitioner Diagnostic Desk</h2>
            <div style={styles.mainCard}>
              <h3>Query Interoperable Longitudinal Health Timelines</h3>
              <div style={{display: 'flex', gap: '12px'}}>
                <input type="text" value={doctorLookupId} onChange={e => setDoctorLookupId(e.target.value)} style={{...styles.formInput, flex: 1}} />
                <button type="button" onClick={executeDoctorSearch} style={styles.primaryActionBtn}>Pull Secure Records</button>
              </div>
            </div>

            {doctorPatientView && (
              <div>
                <h3>Unified Health Registers Results for Key Signature</h3>
                {doctorPatientView.visits.map((v, i) => (
                  <div key={i} style={styles.visitCard}>
                    <p><strong>Date:</strong> {new Date(v.timestamp).toLocaleDateString()}</p>
                    <p><strong>Diagnoses:</strong> {v.diagnoses.join(', ')}</p>
                    <p><strong>Prescription Matrix:</strong> {v.prescription.join(', ')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= WORKFLOW 3: HOSPITAL TERMINAL ================= */}
        {user.role === 'hospital' && (
          <div>
            <h2>Hospital Provider Operations Management Deck</h2>
            <div style={styles.dashboardGrid}>
              <div style={styles.mainCard}>
                <h3>Initialize Patient Admittance Transaction Log</h3>
                <label style={styles.fieldLabel}>Select Tariff Treatment Procedures Conducted</label>
                <div style={styles.checkboxGrid}>
                  {['CONSULTATION', 'LAB_LIPID_PANEL', 'DIALYSIS_SESSION', 'BP_MONITORING'].map(p => (
                    <button type="button" key={p} onClick={() => handleProcedureToggle(p)} style={{...styles.toggleBadge, backgroundColor: selectedProcedures.includes(p) ? '#2563eb' : '#f1f5f9', color: selectedProcedures.includes(p) ? '#fff' : '#334155'}}>
                      {selectedProcedures.includes(p) ? '✅ ' : '+ '} {p.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={submitLiveClaim} style={styles.primaryActionBtn}>Transmit Claim to SHA Central Cache</button>
              </div>

              <div style={styles.sideCard}>
                <h3>Live Transaction Clearance Feedback</h3>
                {liveClaimResponse && (
                  <div style={{...styles.statusResponseBox, borderColor: liveClaimResponse.status.includes('FLAGGED') ? '#dc2626' : '#16a34a'}}>
                    <h4>ID: {liveClaimResponse.claimId}</h4>
                    <p>Calculated Total Cost: <strong>KSh {liveClaimResponse.costKsh}</strong></p>
                    <p>Status Indicator Flags: <strong>{liveClaimResponse.status}</strong></p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= WORKFLOW 4: NATIONAL SERVER ================= */}
        {user.role === 'national' && nationalData && (
          <div>
            <h2 style={{color: '#dc2626'}}>National Regulator Server Control Panel</h2>
            <div style={styles.statsStrip}>
              <div style={styles.statMetricCard}><span>APPROVED PAYOUTS</span><strong>KSh {nationalData.stats.totalPayouts}</strong></div>
              <div style={styles.statMetricCard}><span>FRAUDULENT FRAUD SCHEMES BLOCKED</span><strong>{nationalData.stats.fraudBlockedCount} Flags</strong></div>
            </div>

            <div style={styles.mainCard}>
              <h3>Unified Live National Claims Transaction Stream</h3>
              <table style={styles.auditTable}>
                <thead>
                  <tr><th style={styles.th}>Claim Reference ID</th><th style={styles.th}>Facility Nodes</th><th style={styles.th}>Procedures Logged</th><th style={styles.th}>Risk Analysis Evaluation Status</th></tr>
                </thead>
                <tbody>
                  {nationalData.claims.map(c => (
                    <tr key={c.claimId} style={styles.tr}>
                      <td style={styles.td}>{c.claimId}</td><td style={styles.td}>{c.hospitalName}</td>
                      <td style={styles.td}><code style={{backgroundColor: '#e2e8f0', color: '#0f172a', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold'}}>{c.procedures.join(', ')}</code></td>
                      <td style={styles.td}><span style={{...styles.statusTextTag, backgroundColor: c.status.includes('FLAGGED') ? '#dc2626' : '#16a34a'}}>{c.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  loginWrapper: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', padding: '20px' },
  loginCard: { backgroundColor: '#fff', padding: '40px', borderRadius: '16px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', width: '100%', maxWidth: '480px' },
  demoCredsBox: { marginTop: '24px', backgroundColor: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#334155' },
  appContainer: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'system-ui, sans-serif' },
  sidebar: { width: '280px', backgroundColor: '#0f172a', color: '#f8fafc', padding: '30px 20px', display: 'flex', flexDirection: 'column', gap: '20px', borderRight: '1px solid #1e293b' },
  brandContainer: { borderBottom: '1px solid #1e293b', paddingBottom: '15px' },
  brandTitle: { fontSize: '1.5rem', fontWeight: '800', margin: 0 },
  brandBadge: { backgroundColor: '#1e293b', color: '#38bdf8', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold', display: 'inline-block', marginTop: '4px' },
  navGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  navLabel: { fontSize: '0.7rem', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase' },
  navButton: { width: '100%', padding: '12px', border: 'none', borderRadius: '8px', color: '#f8fafc', fontWeight: 'bold', fontSize: '0.9rem', cursor: 'pointer' },
  mainContent: { flex: 1, padding: '40px', overflowY: 'auto' },
  dashboardGrid: { display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' },
  mainCard: { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '24px' },
  sideCard: { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' },
  formStack: { display: 'flex', flexDirection: 'column', gap: '14px' },
  fieldLabel: { fontSize: '0.75rem', fontWeight: 'bold', color: '#475569', textTransform: 'uppercase' },
  formInput: { padding: '12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.95rem', fontWeight: '600', backgroundColor: '#ffffff', color: '#0f172a', width: '100%', display: 'block', boxSizing: 'border-box' },
  checkboxGrid: { display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '10px 0' },
  toggleBadge: { padding: '10px 14px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.85rem', border: '1px solid #cbd5e1' },
  primaryActionBtn: { padding: '14px', border: 'none', borderRadius: '6px', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' },
  statusResponseBox: { border: '2px solid', padding: '16px', borderRadius: '8px' },
  statusTextTag: { color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.75rem' },
  statsStrip: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' },
  statMetricCard: { backgroundColor: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '4px' },
  auditTable: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' },
  th: { padding: '12px', borderBottom: '2px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 'bold' },
  td: { padding: '12px', borderBottom: '1px solid #e2e8f0' },
  visitCard: { backgroundColor: '#fff', padding: '20px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '14px' },
  errorAlert: { padding: '14px', backgroundColor: '#fef2f2', color: '#991b1b', borderRadius: '6px', fontWeight: 'bold', marginBottom: '20px' }
};

export default App;


