// frontend/src/App.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5050/api';

function App() {
  const [user, setUser] = useState(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [timeFilter, setTimeFilter] = useState('day'); // day, week, month filter for appointments

  // Context Arrays
  const [patientData, setPatientData] = useState(null);
  const [doctorMetrics, setDoctorMetrics] = useState(null);
  const [doctorLookupId, setDoctorLookupId] = useState('0x71C99B75A9D34a1234567890ABCDEF1234567890');
  const [doctorPatientView, setDoctorPatientView] = useState(null);

  useEffect(() => {
    if (user) {
      if (user.role === 'patient') fetchPatientProfile(user.username);
      if (user.role === 'doctor') fetchDoctorMetrics();
    }
  }, [user]);

  const executeLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, { username: loginUsername, password: loginPassword });
      setUser(res.data);
    } catch { setAuthError('Login Verification Failure.'); }
  };

  const fetchPatientProfile = async (id) => {
    const res = await axios.get(`${API_BASE}/patient/dashboard`, { params: { patientId: id } });
    setPatientData(res.data);
  };

  const fetchDoctorMetrics = async () => {
    const res = await axios.get(`${API_BASE}/doctor/dashboard-metrics`);
    setDoctorMetrics(res.data);
  };

  const executeDoctorSearch = async () => {
    try {
      const res = await axios.get(`${API_BASE}/doctor/patient-lookup`, { params: { patientId: doctorLookupId } });
      setDoctorPatientView(res.data);
    } catch { alert('Key mismatch error.'); }
  };

  const renderLabsMatrixTable = (labs) => {
    if (!labs || labs === "Not Applicable") return <p style={{color:'#64748b'}}>No panels loaded.</p>;
    return (
      <div style={styles.labsGridBox}>
        <div style={styles.labBlock}>🧬 <strong>Hemogram (Hb):</strong> {labs.fullHemogram?.Hb}</div>
        <div style={styles.labBlock}>🧪 <strong>Liver (ALT):</strong> {labs.liverFunctionTests?.ALT}</div>
        <div style={styles.labBlock}>🧪 <strong>Renal (Creatinine):</strong> {labs.renalFunctionTests?.Creatinine}</div>
        <div style={styles.labBlock}>📊 <strong>Lipid (Chol):</strong> {labs.lipidProfile?.TotalCholesterol}</div>
        <div style={styles.labBlock}>🩸 <strong>RBS:</strong> {labs.glucoseMetrics?.randomBloodSugar}</div>
        <div style={styles.labBlock}>📉 <strong>HbA1C:</strong> {labs.glucoseMetrics?.HbA1C}</div>
        <div style={styles.labBlock}>🦋 <strong>Thyroid (TSH):</strong> {labs.completeThyroidPanel?.TSH}</div>
        <div style={styles.labBlock}>🔒 <strong>HIV Screening:</strong> {labs.infectiousScreen?.HIV}</div>
        {labs.betaHCG && <div style={{...styles.labBlock, backgroundColor:'#fce7f3'}}>🤰 <strong>Beta HCG:</strong> {labs.betaHCG}</div>}
        {labs.prostateSpecificAntigen && <div style={{...styles.labBlock, backgroundColor:'#eff6ff'}}>🎯 <strong>PSA (Men):</strong> {labs.prostateSpecificAntigen}</div>}
      </div>
    );
  };

  if (!user) {
    return (
      <div style={styles.loginWrapper}>
        <div style={styles.loginCard}>
          <h2 style={{textAlign:'center', color:'#1e3a8a'}}>🛡️ ImaraHealth SHA v2</h2>
          <form onSubmit={executeLogin} style={styles.formStack}>
            <input type="text" placeholder="Account Key Signature ID" value={loginUsername} onChange={e=>setLoginUsername(e.target.value)} style={styles.formInput} required />
            <input type="password" placeholder="Passphrase" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)} style={styles.formInput} required />
            <button type="submit" style={styles.primaryActionBtn}>Initialize Session Gateway</button>
          </form>
          {authError && <p style={{color:'#dc2626', fontSize:'0.85rem', marginTop:'10px'}}>{authError}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.appContainer}>
      {/* SIDEBAR PANEL NAVIGATION */}
      <nav style={styles.sidebar}>
        <h3>🏥 Medicare+</h3>
        <span style={styles.brandBadge}>{user.role.toUpperCase()} ENGINE</span>
        <div style={styles.sidebarMenu}>
          <button onClick={()=>setActiveTab('dashboard')} style={{...styles.sidebarItem, backgroundColor: activeTab === 'dashboard' ? '#2563eb':'transparent', color: activeTab === 'dashboard' ? '#fff':'#64748b'}}>📊 Overview Dashboard</button>
          <button onClick={()=>setActiveTab('patients')} style={{...styles.sidebarItem, backgroundColor: activeTab === 'patients' ? '#2563eb':'transparent', color: activeTab === 'patients' ? '#fff':'#64748b'}}>👥 Patients Lookup</button>
          <button onClick={()=>setActiveTab('appointments')} style={{...styles.sidebarItem, backgroundColor: activeTab === 'appointments' ? '#2563eb':'transparent', color: activeTab === 'appointments' ? '#fff':'#64748b'}}>📅 Schedule Calendar</button>
          <button onClick={()=>setActiveTab('records')} style={{...styles.sidebarItem, backgroundColor: activeTab === 'records' ? '#2563eb':'transparent', color: activeTab === 'records' ? '#fff':'#64748b'}}>📄 Clinical Records</button>
        </div>
        <button onClick={()=>setUser(null)} style={{...styles.primaryActionBtn, backgroundColor:'#dc2626', marginTop:'auto'}}>Exit Portal</button>
      </nav>

      <main style={styles.mainContent}>
        <h2>Session Profile: {user.name}</h2>

        {/* ================= WORKFLOW: DOCTORS SERVER SUITE ================= */}
        {user.role === 'doctor' && doctorMetrics && (
          <div>
            {activeTab === 'dashboard' && (
              <div>
                <div style={styles.imageStatsGrid}>
                  <div style={styles.metricCardBox}><strong>Total Checked by You</strong><span style={styles.metricValue}>{doctorMetrics.stats.totalPatientsChecked} Patients</span></div>
                  <div style={styles.metricCardBox}><strong>Seen This Month</strong><span style={styles.metricValue}>{doctorMetrics.stats.monthlySeen}</span></div>
                  <div style={styles.metricCardBox}><strong>Appointments Today</strong><span style={styles.metricValue}>{doctorMetrics.stats.todayCount}</span></div>
                  <div style={styles.metricCardBox}><strong>Pending Reports</strong><span style={styles.metricValue}>{doctorMetrics.stats.pendingReports}</span></div>
                </div>

                <div style={styles.whiteCardElement}>
                  <h3 style={{margin:0}}>Today's Appointment Schedule List</h3>
                  {doctorMetrics.schedule.today.map((t, i) => (
                    <div key={i} style={styles.scheduleItemRow}><strong>{t.time}</strong> <span>{t.name}</span> <span style={styles.badgeStatusGreen}>{t.type}</span></div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'appointments' && (
              <div style={styles.whiteCardElement}>
                <h3>Calendar Matrix Planning View</h3>
                <div style={{display:'flex', gap:'10px', marginBottom:'20px'}}>
                  {['day', 'week', 'month'].map(mode => (
                    <button key={mode} onClick={()=>setTimeFilter(mode)} style={{...styles.primaryActionBtn, backgroundColor: timeFilter === mode ? '#2563eb':'#e2e8f0', color: timeFilter === mode ? '#fff':'#0f172a'}}>{mode.toUpperCase()}</button>
                  ))}
                </div>
                {timeFilter === 'day' && doctorMetrics.schedule.today.map((item, i) => <div key={i} style={styles.scheduleItemRow}>📅 Today: {item.name} - {item.type}</div>)}
                {timeFilter === 'week' && doctorMetrics.schedule.week.map((item, i) => <div key={i} style={styles.scheduleItemRow}>🗓️ Week Log: {item.date} - {item.name} ({item.type})</div>)}
                {timeFilter === 'month' && doctorMetrics.schedule.month.map((item, i) => <div key={i} style={styles.scheduleItemRow}>📁 Month Horizon: {item.date} - {item.name}</div>)}
              </div>
            )}

            {activeTab === 'patients' && (
              <div style={styles.whiteCardElement}>
                <h3>Query Federated 5,000 Patient Nodes</h3>
                <div style={{display:'flex', gap:'10px', margin:'15px 0'}}>
                  <input type="text" value={doctorLookupId} onChange={e=>setDoctorLookupId(e.target.value)} style={styles.formInput} />
                  <button onClick={executeDoctorSearch} style={styles.primaryActionBtn}>Extract Full History Portfolio</button>
                </div>
                {doctorPatientView && (
                  <div style={styles.visitTimelineBlock}>
                    <h4>Patient Demographics Portfolio:</h4>
                    <p>Name: {doctorPatientView.metadata.firstName} {doctorPatientView.metadata.lastName} | Gender: {doctorPatientView.metadata.gender.toUpperCase()}</p>
                    <p>Dependents: {doctorPatientView.metadata.dependantsCount} Family Members Tied</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'records' && (
              <div style={styles.whiteCardElement}>
                <h3>Clinical Histories & Complete Diagnostic Log Sheets (5-Year Window)</h3>
                {doctorPatientView ? (
                  doctorPatientView.visits.map((v, i) => (
                    <div key={i} style={styles.visitTimelineBlock}>
                      <h4>Date Visited: {new Date(v.timestamp).toLocaleDateString()}</h4>
                      <p><strong>Doctor Report Assessment:</strong> {v.diagnoses.join(', ')}</p>
                      <p><strong>Doctor Prescription Plan:</strong> {v.prescription.join(', ')}</p>
                      <h5>Complete Diagnostic Panels Output Payload:</h5>
                      {renderLabsMatrixTable(v.fhirBiomarkers?.labs)}
                    </div>
                  ))
                ) : <p>Select a patient address token inside the "Patients" tab first.</p>}
              </div>
            )}
          </div>
        )}

        {/* ================= WORKFLOW: SECURE PATIENT WALLET ================= */}
        {user.role === 'patient' && patientData && (
          <div>
            <div style={styles.imageStatsGrid}>
              <div style={{...styles.metricCardBox, borderLeft: '4px solid #059669'}}>
                <span>Calculated Premium Fund Cost</span>
                <h2>KSh {patientData.calculatedPremium} / Mo</h2>
              </div>
              <div style={{...styles.metricCardBox, borderLeft: '4px solid #2563eb'}}>
                <span>Insurance Coverage Status Gate</span>
                <h2 style={{color: patientData.status === 'Active' ? '#16a34a' : '#dc2626'}}>
                  ● {patientData.status === 'Active' ? 'ACTIVE (PREMIUM PAID)' : 'NOT ACTIVE'}
                </h2>
              </div>
              <div style={styles.metricCardBox}><span>Total Hospital Visits</span><h2>{patientData.visitsCount} Times</h2></div>
              <div style={styles.metricCardBox}><span>Registered Dependents Managed</span><h2>{patientData.metadata.dependantsCount} (Wife/Children)</h2></div>
            </div>

            <div style={styles.whiteCardElement}>
              <h3>Your Longitudinal Treatment Records Timeline</h3>
              {patientData.visits.map((v, i) => (
                <div key={i} style={styles.visitTimelineBlock}>
                  <h4>Date Visited: {new Date(v.timestamp).toLocaleDateString()}</h4>
                  <p><strong>Attending Practitioner Diagnosis Report:</strong> {v.diagnoses.join(', ')}</p>
                  <p><strong>Prescription Strategy:</strong> {v.prescription.join(', ')}</p>
                  <h5>Your Secure Integrated Biomarkers Lab Manifest:</h5>
                  {renderLabsMatrixTable(v.fhirBiomarkers?.labs)}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  loginWrapper: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' },
  loginCard: { backgroundColor: '#fff', padding: '40px', borderRadius: '12px', border: '1px solid #e2e8f0', width: '100%', maxWidth: '400px' },
  appContainer: { display: 'flex', minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'system-ui, sans-serif' },
  sidebar: { width: '280px', backgroundColor: '#fff', padding: '30px 20px', display: 'flex', flexDirection: 'column', gap: '20px', borderRight: '1px solid #e2e8f0' },
  brandBadge: { fontSize: '0.7rem', backgroundColor: '#eff6ff', color: '#2563eb', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', width: 'fit-content' },
  sidebarMenu: { display: 'flex', flexDirection: 'column', gap: '8px' },
  sidebarItem: { width: '100%', padding: '12px', border: 'none', borderRadius: '8px', textAlign: 'left', fontWeight: 'bold', cursor: 'pointer' },
  mainContent: { flex: 1, padding: '40px', overflowY: 'auto' },
  imageStatsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '28px' },
  metricCardBox: { backgroundColor: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' },
  metricValue: { fontSize: '1.8rem', fontWeight: '800', display: 'block', marginTop: '6px' },
  whiteCardElement: { backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '24px' },
  scheduleItemRow: { padding: '12px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' },
  badgeStatusGreen: { padding: '4px 8px', backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 'bold' },
  formStack: { display: 'flex', flexDirection: 'column', gap: '12px' },
  formInput: { padding: '12px', borderRadius: '6px', border: '1px solid #cbd5e1', width: '100%', boxSizing: 'border-box' },
  primaryActionBtn: { padding: '12px', border: 'none', borderRadius: '6px', backgroundColor: '#2563eb', color: '#fff', fontWeight: 'bold', cursor: 'pointer' },
  visitTimelineBlock: { padding: '16px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '14px' },
  labsGridBox: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginTop: '12px' },
  labBlock: { padding: '10px', backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8rem' }
};

export default App;


