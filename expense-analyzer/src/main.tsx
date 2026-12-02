import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Banknote, GraduationCap, Landmark, Printer, UserRound } from 'lucide-react';
import './styles.css';
import { createTrackingId, findCalculation, saveCalculation, supabase } from './lib/supabase';

const FEES = { application: 1500, admission: 25000, verification: 3000, graduation: 12000, optionalActivity: 500 } as const;
type Mode = 'student' | 'bank';
type Program = { id: string; name: string; school: string; credits: number; tuition: number; semesterFee: number; standardSemesters: number };

const programs: Program[] = [
  { id: 'bba', name: 'BBA', school: 'Business & Entrepreneurship', credits: 132, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'economics', name: 'BSc in Economics', school: 'Business & Entrepreneurship', credits: 122, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'environmental', name: 'Environmental Sciences & Management', school: 'Environment & Life Sciences', credits: 135, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'microbiology', name: 'Microbiology', school: 'Environment & Life Sciences', credits: 135, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'biochemistry', name: 'Biochemistry & Biotechnology', school: 'Environment & Life Sciences', credits: 124, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'media', name: 'Media & Communication', school: 'Liberal Arts & Social Sciences', credits: 127, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'anthropology', name: 'Anthropology', school: 'Liberal Arts & Social Sciences', credits: 127, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'sociology', name: 'Sociology', school: 'Liberal Arts & Social Sciences', credits: 126, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'gsg', name: 'Global Studies and Governance (GSG)', school: 'Liberal Arts & Social Sciences', credits: 128, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'english', name: 'English Literature', school: 'Liberal Arts & Social Sciences', credits: 125, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'elt', name: 'English Language Teaching (ELT)', school: 'Liberal Arts & Social Sciences', credits: 125, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'cs', name: 'Computer Science (CS)', school: 'Engineering, Technology & Science', credits: 134, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'ce', name: 'Computer Engineering (CE)', school: 'Engineering, Technology & Science', credits: 134, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'cse', name: 'Computer Science & Engineering (CSE)', school: 'Engineering, Technology & Science', credits: 136, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'eee', name: 'Electrical & Electronic Engineering (EEE)', school: 'Engineering, Technology & Science', credits: 140, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'ete', name: 'Electronic & Telecom. Engineering (ETE)', school: 'Engineering, Technology & Science', credits: 140, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'physics', name: 'Physics (Hons)', school: 'Engineering, Technology & Science', credits: 133, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'math', name: 'Mathematics (Hons)', school: 'Engineering, Technology & Science', credits: 134, tuition: 8000, semesterFee: 9000, standardSemesters: 12 },
  { id: 'llb', name: 'LLB (Hons)', school: 'Law', credits: 141, tuition: 8000, semesterFee: 13500, standardSemesters: 8 },
  { id: 'pharmacy', name: 'Pharmacy', school: 'Pharmacy & Public Health', credits: 170, tuition: 8000, semesterFee: 13500, standardSemesters: 8 },
];

const taka = (amount: number) => `৳${Math.round(amount).toLocaleString('en-IN')}`;
const numberValue = (value: string) => Number(value) || 0;

function Field({ label, value, onChange, min = 0, max, hint, placeholder }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; hint?: string; placeholder?: string }) {
  return <label className="field"><span>{label}</span><input type="number" min={min} max={max} value={value || ''} placeholder={placeholder} onFocus={(event) => { if (value === 0) event.currentTarget.select(); }} onBlur={() => { if (value > 0 && value < min) onChange(min); }} onChange={(event) => { if (event.target.value === '') { onChange(0); return; } const parsed = numberValue(event.target.value); onChange(max === undefined ? parsed : Math.min(parsed, max)); }} />{hint && <small>{hint}</small>}</label>;
}

function Row({ label, value, subdued = false }: { label: string; value: number; subdued?: boolean }) { return <div className={`money-row ${subdued ? 'subdued' : ''}`}><span>{label}</span><strong>{taka(value)}</strong></div>; }

type ChartEntry = { label: string; value: number; color: string };

function DonutChart({ entries }: { entries: ChartEntry[] }) {
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  let offset = 0;
  const segments = entries.map((entry) => {
    const start = offset;
    offset += total ? (entry.value / total) * 100 : 0;
    return `${entry.color} ${start}% ${offset}%`;
  }).join(', ');
  return <div className="chart-panel"><div className="donut-wrap"><div className="donut-chart" style={{ background: `conic-gradient(${segments || '#dbe4f0 0 100%'})` }}><div className="donut-hole"><strong>{taka(total)}</strong><span>total</span></div></div></div><div className="chart-legend">{entries.map((entry) => <div className="legend-row" key={entry.label}><span><i style={{ background: entry.color }} />{entry.label}</span><strong>{taka(entry.value)}</strong></div>)}</div></div>;
}

function CreditProgress({ completed, remaining, total, repeat }: { completed: number; remaining: number; total: number; repeat: number }) {
  const completedWidth = total ? (completed / total) * 100 : 0;
  return <div className="chart-panel progress-panel"><div className="progress-track"><span className="progress-completed" style={{ width: `${completedWidth}%` }} /><span className="progress-remaining" style={{ width: `${100 - completedWidth}%` }} /></div><div className="progress-labels"><span><i className="progress-dot completed-dot" />Completed: {completed}</span><span><i className="progress-dot remaining-dot" />Remaining: {remaining}</span></div><p>{total} total credits{repeat > 0 ? ` · ${repeat} repeated/retaken credits included in attempted credits` : ''}</p></div>;
}

function CostBars({ entries, maxValue }: { entries: ChartEntry[]; maxValue?: number }) {
  const maximum = maxValue ?? Math.max(...entries.map((entry) => entry.value), 1);
  return <div className="chart-panel cost-bars">{entries.map((entry) => <div className="cost-bar-row" key={entry.label}><div className="cost-bar-heading"><span>{entry.label}</span><strong>{taka(entry.value)}</strong></div><div className="cost-bar-track"><span style={{ width: `${maximum ? (entry.value / maximum) * 100 : 0}%`, background: entry.color }} /></div></div>)}</div>;
}

function BudgetComparison({ budget, totalCost }: { budget: number; totalCost: number }) {
  const maximum = Math.max(budget, totalCost, 1);
  return <div className="chart-panel budget-chart"><div className="budget-row"><div><span>Budget</span><strong>{taka(budget)}</strong></div><div className="budget-track"><span className="budget-limit" style={{ width: `${(budget / maximum) * 100}%` }} /></div></div><div className="budget-row"><div><span>Total cost</span><strong>{taka(totalCost)}</strong></div><div className="budget-track"><span className="budget-spent" style={{ width: `${(totalCost / maximum) * 100}%` }} /></div></div></div>;
}

function StudentMode() {
  const [programId, setProgramId] = useState('');
  const [admitted, setAdmitted] = useState(false);
  const [verified, setVerified] = useState(false);
  const [earned, setEarned] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [semesters, setSemesters] = useState(0);
  const [creditsPerSemester, setCreditsPerSemester] = useState(0);
  const [activities, setActivities] = useState<string[]>([]);
  const [activityPastSemesters, setActivityPastSemesters] = useState<Record<string, number>>({});
  const [activityFutureSemesters, setActivityFutureSemesters] = useState<Record<string, number>>({});
  const [studentId, setStudentId] = useState('');
  const [studentLookupId, setStudentLookupId] = useState('');
  const [studentMessage, setStudentMessage] = useState('');
  const [studentBusy, setStudentBusy] = useState(false);
  const program = programs.find((item) => item.id === programId) ?? programs[0];
  const maxCreditsPerSemester = program.id === 'llb' || program.id === 'pharmacy' ? 24 : 18;
  const changeProgram = (id: string) => {
    setProgramId(id);
    const nextProgram = programs.find((item) => item.id === id);
    const nextMaximum = nextProgram && (nextProgram.id === 'llb' || nextProgram.id === 'pharmacy') ? 24 : 18;
    setCreditsPerSemester((current) => Math.min(current, nextMaximum));
  };
  const updateCreditsPerSemester = (value: number) => setCreditsPerSemester(Math.min(value, maxCreditsPerSemester));
  const updateEarned = (value: number) => {
    const next = Math.min(Math.max(value, 0), program.credits);
    setEarned(next);
    setAttempted((current) => Math.max(current, next));
  };
  const updateAttempted = (value: number) => setAttempted(Math.max(value, earned));
  const result = useMemo(() => {
    const completed = Math.min(Math.max(earned, 0), program.credits);
    const tried = Math.max(attempted, completed);
    const remainingCredits = Math.max(program.credits - completed, 0);
    const hasSemesterInput = admitted && (semesters > 0 || creditsPerSemester >= 6);
    const futureSemesters = !admitted
      ? program.standardSemesters
      : hasSemesterInput && remainingCredits
        ? creditsPerSemester > 0
          ? Math.ceil(remainingCredits / creditsPerSemester)
          : Math.max(program.standardSemesters - semesters, 0)
        : 0;
    const paidFixed = admitted ? FEES.application + FEES.admission + (verified ? FEES.verification : 0) : 0;
    const unpaidFixed = admitted ? (verified ? 0 : FEES.verification) : FEES.application + FEES.admission + FEES.verification;
    const optionalFeePerSemester = activities.length * FEES.optionalActivity;
    const optionalPaid = admitted ? activities.reduce((sum, activity) => sum + (activityPastSemesters[activity] || 0) * FEES.optionalActivity, 0) : 0;
    const futureOptional = admitted && hasSemesterInput ? activities.reduce((sum, activity) => sum + (activityFutureSemesters[activity] || 0) * FEES.optionalActivity, 0) : futureSemesters * optionalFeePerSemester;
    const tuitionSpent = tried * program.tuition;
    const semesterFeesSpent = semesters * program.semesterFee;
    const alreadySpent = tuitionSpent + paidFixed + semesterFeesSpent + optionalPaid;
    const futureActivity = futureSemesters * program.semesterFee;
    const remaining = remainingCredits * program.tuition + unpaidFixed + futureActivity + futureOptional + FEES.graduation;
    const futureCost = remainingCredits * program.tuition + futureActivity + futureOptional + FEES.graduation + (!admitted ? FEES.application + FEES.admission + FEES.verification : 0);
    return { completed, tried, remainingCredits, repeat: tried - completed, futureSemesters, alreadySpent, remaining, total: alreadySpent + remaining, futureActivity, futureOptional, futureCost, paidFixed, tuitionSpent, semesterFeesSpent, optionalPaid, program, extra: Math.max(semesters + futureSemesters - program.standardSemesters, 0), hasSemesterInput };
  }, [activityFutureSemesters, activityPastSemesters, admitted, attempted, activities, creditsPerSemester, earned, program, semesters, verified]);
  const toggle = (activity: string) => {
    setActivities((items) => items.includes(activity) ? items.filter((item) => item !== activity) : [...items, activity]);
    setActivityPastSemesters((items) => items[activity] === undefined ? { ...items, [activity]: 0 } : items);
    setActivityFutureSemesters((items) => items[activity] === undefined ? { ...items, [activity]: 0 } : items);
  };
  const setActivityCount = (activity: string, period: 'past' | 'future', value: number) => {
    const update = period === 'past' ? setActivityPastSemesters : setActivityFutureSemesters;
    update((items) => ({ ...items, [activity]: value }));
  };
  const hasAdmittedInput = earned > 0 || attempted > 0 || semesters > 0 || creditsPerSemester > 0 || verified || activities.length > 0;
  const print = () => window.print();
  const saveStudentCalculation = async () => {
    const referenceId = studentId.trim().toUpperCase();
    if (!referenceId) { setStudentMessage('Enter your student ID before saving.'); return; }
    if (!hasAdmittedInput) { setStudentMessage('Enter admitted-student progress information before saving.'); return; }
    setStudentBusy(true);
    setStudentMessage('');
    try {
      await saveCalculation({
        tracking_id: referenceId,
        calculation_type: 'student',
        student_id: referenceId,
        program_name: program.name,
        total_cost: result.remaining,
        calculation_data: { programId, admitted, verified, earned, attempted, semesters, creditsPerSemester, activities, activityPastSemesters, activityFutureSemesters },
      });
      setStudentMessage(`Calculation saved. Use ${referenceId} to find it later.`);
    } catch (error) {
      setStudentMessage(error instanceof Error ? error.message : 'Could not save the calculation.');
    } finally { setStudentBusy(false); }
  };
  const loadStudentCalculation = async () => {
    const referenceId = studentLookupId.trim().toUpperCase();
    if (!referenceId) { setStudentMessage('Enter a student ID to search.'); return; }
    setStudentBusy(true);
    setStudentMessage('');
    try {
      const saved = await findCalculation(referenceId, 'student');
      if (!saved) { setStudentMessage('No saved student calculation was found for that ID.'); return; }
      const data = saved.calculation_data as { programId?: string; verified?: boolean; earned?: number; attempted?: number; semesters?: number; creditsPerSemester?: number; activities?: string[]; activityPastSemesters?: Record<string, number>; activityFutureSemesters?: Record<string, number> };
      setProgramId(data.programId || '');
      setAdmitted(true);
      setStudentId(saved.student_id || saved.tracking_id);
      setVerified(Boolean(data.verified));
      setEarned(Number(data.earned) || 0);
      setAttempted(Number(data.attempted) || 0);
      setSemesters(Number(data.semesters) || 0);
      setCreditsPerSemester(Number(data.creditsPerSemester) || 0);
      setActivities(Array.isArray(data.activities) ? data.activities : []);
      setActivityPastSemesters(data.activityPastSemesters || {});
      setActivityFutureSemesters(data.activityFutureSemesters || {});
      setStudentMessage(`Loaded calculation ${saved.tracking_id}.`);
    } catch (error) {
      setStudentMessage(error instanceof Error ? error.message : 'Could not load the calculation.');
    } finally { setStudentBusy(false); }
  };
  const studentCostEntries: ChartEntry[] = [
    { label: 'Tuition', value: result.remainingCredits * program.tuition, color: '#1d4ed8' },
    { label: 'Fixed fees', value: admitted ? (verified ? 0 : FEES.verification) : FEES.application + FEES.admission + FEES.verification, color: '#7c3aed' },
    { label: 'Semester activities', value: result.futureActivity, color: '#0f766e' },
    { label: 'Optional activities', value: result.futureOptional, color: '#d97706' },
    { label: 'Graduation fee', value: FEES.graduation, color: '#db2777' },
  ].filter((entry) => entry.value > 0);

  if (!programId) {
    return <><section className="card lookup-card"><div className="card-heading"><div><h2>Find a previous calculation</h2><p>Enter the student ID used when an admitted-student calculation was saved.</p></div></div><div className="lookup-row"><input value={studentLookupId} onChange={(event) => setStudentLookupId(event.target.value)} placeholder="Student ID" /><button type="button" className="add-button" onClick={loadStudentCalculation} disabled={studentBusy || !supabase}>Find calculation</button></div>{!supabase && <small className="form-message">Connect Supabase using <code>.env.local</code> to enable saved calculations.</small>}{studentMessage && <small className="form-message">{studentMessage}</small>}</section><section className="card form-card program-picker"><div className="card-heading"><div><h2>Choose your program</h2><p>Select a program to begin your student expense estimate.</p></div><GraduationCap /></div><label className="field"><span>Program</span><select value={programId} onChange={(event) => changeProgram(event.target.value)}><option value="">Select a program</option>{programs.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.credits} credits</option>)}</select></label></section></>;
  }

  return <><section className="card lookup-card"><div className="card-heading"><div><h2>Find a previous calculation</h2><p>Enter the student ID used when an admitted-student calculation was saved.</p></div></div><div className="lookup-row"><input value={studentLookupId} onChange={(event) => setStudentLookupId(event.target.value)} placeholder="Student ID" /><button type="button" className="add-button" onClick={loadStudentCalculation} disabled={studentBusy || !supabase}>Find calculation</button></div>{!supabase && <small className="form-message">Connect Supabase using <code>.env.local</code> to enable saved calculations.</small>}{studentMessage && <small className="form-message">{studentMessage}</small>}</section><div className="content-grid">
    <section className="card form-card"><div className="card-heading"><div><h2>Student details</h2><p>Select a program and enter academic progress.</p></div><GraduationCap /></div>
      <label className="field"><span>Program</span><select value={programId} onChange={(event) => changeProgram(event.target.value)}>{programs.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.credits} credits</option>)}</select></label>
      <div className="segmented"><button className={!admitted ? 'active' : ''} onClick={() => setAdmitted(false)}>Not admitted yet</button><button className={admitted ? 'active' : ''} onClick={() => setAdmitted(true)}>Already admitted</button></div>
      {admitted && <div className="two-fields"><Field label="Completed / earned credits" value={earned} max={program.credits} onChange={updateEarned} hint={`Of ${program.credits} required`} /><Field label="Attempted credits" value={attempted} min={earned} onChange={updateAttempted} hint="Cannot be lower than earned credits; includes failed, withdrawn, retaken" /></div>}
      {admitted && <div className="two-fields"><Field label="Completed semesters" value={semesters} onChange={setSemesters} hint={`Standard: ${program.standardSemesters} semesters`} /><Field label="Expected credits per future semester" value={creditsPerSemester} min={6} max={maxCreditsPerSemester} onChange={updateCreditsPerSemester} hint={`Minimum 6; maximum ${maxCreditsPerSemester} credits`} /></div>}
      {admitted && <label className="check-line"><input type="checkbox" checked={verified} disabled={semesters > 0} onChange={(event) => setVerified(event.target.checked)} /> Certificate verification already completed?{semesters > 0 && ' (must be completed before the first semester)'}</label>}
      <div className="activity-block"><div><strong>Optional activities</strong><p>{admitted ? '৳500 each, charged separately for past and future semesters entered for each activity.' : '৳500 each, charged every semester for the standard program estimate.'}</p></div><div className="activity-grid">{['Gymnasium', 'Self-Defense', 'Yoga'].map((activity) => <div className="activity-option" key={activity}><label className="check-line"><input type="checkbox" checked={activities.includes(activity)} onChange={() => toggle(activity)} /> {activity}</label>{admitted && activities.includes(activity) && <><Field label={`${activity} past semesters`} value={activityPastSemesters[activity] || 0} min={0} onChange={(value) => setActivityCount(activity, 'past', value)} placeholder="e.g. 2" /><Field label={`${activity} future semesters`} value={activityFutureSemesters[activity] || 0} min={0} onChange={(value) => setActivityCount(activity, 'future', value)} placeholder="e.g. 2" /></>}</div>)}</div></div>
      {admitted && <div className="save-block"><label className="field"><span>Student ID for future reference</span><input value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder="Enter your student ID" /></label><button type="button" className="add-button" onClick={saveStudentCalculation} disabled={studentBusy || !supabase || !hasAdmittedInput}>Save calculation</button>{studentMessage && <small className="form-message">{studentMessage}</small>}</div>}
    </section>
     <section className="card charts-card"><div className="card-heading"><div><h2>Visual breakdown</h2><p>See how your remaining cost and credits are distributed.</p></div></div><div className="charts-grid"><div><h3>Where your remaining cost goes</h3><DonutChart entries={studentCostEntries} /></div><div><h3>Credit progress</h3><CreditProgress completed={result.completed} remaining={result.remainingCredits} total={program.credits} repeat={result.repeat} /></div></div></section>
    <section className="card results-card"><div className="card-heading"><div><h2>Expense estimate</h2><p>{program.name} · {program.school}</p></div><button className="icon-button" onClick={print} title="Print or save as PDF"><Printer size={18} /> PDF</button></div>{(!admitted || hasAdmittedInput) && <><div className="hero-total"><span>{admitted ? 'Estimated remaining cost' : 'Estimated cost'}</span><strong>{taka(result.remaining)}</strong></div><div className="breakdown"><Row label={`Tuition for ${result.remainingCredits} remaining credits`} value={result.remainingCredits * program.tuition} />{!admitted && <><Row label="Application Form" value={FEES.application} /><Row label="Admission Fee" value={FEES.admission} /><Row label="Certificate Verification" value={FEES.verification} /></>}{(!admitted || result.hasSemesterInput) && <Row label={`Future activity fees (${result.futureSemesters} semesters)`} value={result.futureActivity} />}<Row label="Future optional activity fees" value={result.futureOptional} /><Row label="Graduation fee" value={FEES.graduation} />{(!admitted || result.hasSemesterInput) && <Row label="Estimated future cost" value={result.futureCost} />}</div><div className="summary">{admitted && <><Row label={`Earned credits cost (${result.completed} credits)`} value={result.completed * program.tuition} subdued /><Row label={`Failed, withdrawn, retaken credits cost (${result.repeat} credits)`} value={result.repeat * program.tuition} subdued /><Row label="Application Form paid" value={FEES.application} subdued /><Row label="Admission Fee paid" value={FEES.admission} subdued /><Row label="Certificate Verification paid" value={verified ? FEES.verification : 0} subdued /><Row label="Semester fees already paid" value={result.semesterFeesSpent} subdued /><Row label="Optional activities already paid" value={result.optionalPaid} subdued /><Row label="Already spent estimate" value={result.alreadySpent} /></>}</div>{result.extra > 0 && <div className="notice">This estimate includes {result.extra} semester(s) beyond the standard program duration.</div>}</>}{admitted && !hasAdmittedInput && <div className="info-box">Enter admitted-student progress information to calculate the estimated costs.</div>}</section>
  </div></>;
}

function BankMode() {
  const [campaignName, setCampaignName] = useState('');
  const [details, setDetails] = useState('');
  const [budget, setBudget] = useState(0);
  const [supervisors, setSupervisors] = useState(0);
  const [assistants, setAssistants] = useState(0);
  const [travelCost, setTravelCost] = useState(0);
  const [outletCost, setOutletCost] = useState(0);
  const [additionalCosts, setAdditionalCosts] = useState([{ name: '', quantity: 0, unitCost: 0 }]);
  const [bankLookupId, setBankLookupId] = useState('');
  const [bankTrackingId, setBankTrackingId] = useState('');
  const [bankMessage, setBankMessage] = useState('');
  const [bankBusy, setBankBusy] = useState(false);
  const supervisorCost = supervisors * 1000;
  const assistantCost = assistants * 600;
  const additionalTotal = additionalCosts.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  const totalCost = supervisorCost + assistantCost + travelCost + outletCost + additionalTotal;
  const balance = budget - totalCost;
  const updateAdditional = (index: number, key: 'name' | 'quantity' | 'unitCost', value: string) => setAdditionalCosts((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: key === 'name' ? value : Math.max(numberValue(value), 0) } : item));
  const addAdditional = () => setAdditionalCosts((items) => [...items, { name: '', quantity: 0, unitCost: 0 }]);
  const removeAdditional = (index: number) => setAdditionalCosts((items) => items.length === 1 ? items : items.filter((_, itemIndex) => itemIndex !== index));
  const bankCostEntries: ChartEntry[] = [
    { label: 'Supervisors', value: supervisorCost, color: '#1d4ed8' },
    { label: 'Assistants', value: assistantCost, color: '#7c3aed' },
    { label: 'Staff travel', value: travelCost, color: '#0f766e' },
    { label: 'Campaign outlet', value: outletCost, color: '#d97706' },
    { label: 'Additional costs', value: additionalTotal, color: '#db2777' },
  ];
  const saveBankCalculation = async () => {
    const trackingId = bankTrackingId || createTrackingId('BNK');
    setBankBusy(true);
    setBankMessage('');
    try {
      await saveCalculation({
        tracking_id: trackingId,
        calculation_type: 'bank',
        student_id: null,
        program_name: campaignName || null,
        total_cost: totalCost,
        calculation_data: { campaignName, details, budget, supervisors, assistants, travelCost, outletCost, additionalCosts },
      });
      setBankTrackingId(trackingId);
      setBankMessage(`Calculation saved. Your tracking ID is ${trackingId}.`);
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Could not save the calculation.');
    } finally { setBankBusy(false); }
  };
  const loadBankCalculation = async () => {
    const trackingId = bankLookupId.trim().toUpperCase();
    if (!trackingId) { setBankMessage('Enter a tracking ID to search.'); return; }
    setBankBusy(true);
    setBankMessage('');
    try {
      const saved = await findCalculation(trackingId, 'bank');
      if (!saved) { setBankMessage('No saved bank calculation was found for that tracking ID.'); return; }
      const data = saved.calculation_data as { campaignName?: string; details?: string; budget?: number; supervisors?: number; assistants?: number; travelCost?: number; outletCost?: number; additionalCosts?: Array<{ name: string; quantity: number; unitCost: number }> };
      setCampaignName(data.campaignName || '');
      setDetails(data.details || '');
      setBudget(Number(data.budget) || 0);
      setSupervisors(Number(data.supervisors) || 0);
      setAssistants(Number(data.assistants) || 0);
      setTravelCost(Number(data.travelCost) || 0);
      setOutletCost(Number(data.outletCost) || 0);
      setAdditionalCosts(data.additionalCosts?.length ? data.additionalCosts : [{ name: '', quantity: 0, unitCost: 0 }]);
      setBankTrackingId(saved.tracking_id);
      setBankMessage(`Loaded calculation ${saved.tracking_id}.`);
    } catch (error) {
      setBankMessage(error instanceof Error ? error.message : 'Could not load the calculation.');
    } finally { setBankBusy(false); }
  };
  return <><section className="card lookup-card bank-lookup"><div className="card-heading"><div><h2>Find a previous bank calculation</h2><p>Enter a tracking ID to restore a saved campaign estimate.</p></div></div><div className="lookup-row"><input value={bankLookupId} onChange={(event) => setBankLookupId(event.target.value)} placeholder="Tracking ID, e.g. BNK-ABC123" /><button type="button" className="add-button" onClick={loadBankCalculation} disabled={bankBusy || !supabase}>Find calculation</button></div>{!supabase && <small className="form-message">Connect Supabase using <code>.env.local</code> to enable saved calculations.</small>}{bankMessage && <small className="form-message">{bankMessage}</small>}</section><div className="content-grid"><section className="card form-card"><div className="card-heading"><div><h2>Campaign voucher planner</h2><p>Prepare a budget for any bank campaign.</p></div><Landmark /></div><label className="field"><span>Campaign name</span><input value={campaignName} onChange={(event) => setCampaignName(event.target.value)} placeholder="e.g. University students account campaign" /></label><label className="field"><span>Campaign details</span><textarea value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Describe the campaign, location, and objectives." rows={4} /></label><Field label="Campaign budget (৳)" value={budget} onChange={setBudget} placeholder="e.g. 30,000" /><div className="two-fields"><Field label="Supervisors" value={supervisors} onChange={setSupervisors} hint="৳1,000 per supervisor" placeholder="e.g. 2" /><Field label="Assistants" value={assistants} onChange={setAssistants} hint="৳600 per assistant" placeholder="e.g. 3" /></div><div className="two-fields"><Field label="Staff travel cost (৳)" value={travelCost} onChange={setTravelCost} placeholder="e.g. 5,000" /><Field label="Campaign outlet cost (৳)" value={outletCost} onChange={setOutletCost} hint="Enter 0 if not applicable" placeholder="e.g. 20,000" /></div><div className="activity-block"><div><strong>Additional campaign costs</strong><p>Enter each item's quantity and unit cost. Example: Banner × 1 × ৳500.</p></div>{additionalCosts.map((item, index) => <div className="additional-row" key={index}><input aria-label={`Additional cost ${index + 1} name`} value={item.name} onChange={(event) => updateAdditional(index, 'name', event.target.value)} placeholder="Item name, e.g. Banner" /><input aria-label={`Additional cost ${index + 1} quantity`} type="number" min={0} value={item.quantity || ''} onFocus={(event) => { if (item.quantity === 0) event.currentTarget.select(); }} onChange={(event) => updateAdditional(index, 'quantity', event.target.value)} placeholder="Quantity" /><input aria-label={`Additional cost ${index + 1} unit cost`} type="number" min={0} value={item.unitCost || ''} onFocus={(event) => { if (item.unitCost === 0) event.currentTarget.select(); }} onChange={(event) => updateAdditional(index, 'unitCost', event.target.value)} placeholder="Unit cost (৳)" /><button type="button" className="remove-button" onClick={() => removeAdditional(index)} disabled={additionalCosts.length === 1}>Remove</button></div>)}<button type="button" className="add-button" onClick={addAdditional}>+ Add another cost</button></div></section><div className="right-column"><section className="card charts-card bank-charts-card"><div className="card-heading"><div><h2>Campaign charts</h2><p>Compare spending categories with the campaign budget.</p></div></div><h3>Cost breakdown</h3><CostBars entries={bankCostEntries} /><h3>Budget versus total cost</h3><BudgetComparison budget={budget} totalCost={totalCost} /></section><section className="card results-card bank-results-card"><div className="card-heading"><div><h2>Campaign estimate</h2><p>{campaignName || 'Unnamed campaign'}</p></div><button className="icon-button" onClick={() => window.print()} title="Print or save as PDF"><Printer size={18} /> PDF</button></div>{details && <div className="campaign-details">{details}</div>}<div className="hero-total"><span>{balance >= 0 ? 'Remaining budget' : 'Over budget by'}</span><strong>{taka(Math.abs(balance))}</strong></div><div className="breakdown"><Row label={`${supervisors} supervisors × ৳1,000`} value={supervisorCost} /><Row label={`${assistants} assistants × ৳600`} value={assistantCost} /><Row label="Staff travel" value={travelCost} /><Row label="Campaign outlet" value={outletCost} /><Row label="Additional campaign costs" value={additionalTotal} /></div><div className="summary"><Row label="Total campaign cost" value={totalCost} /><Row label="Campaign budget" value={budget} /><Row label={balance >= 0 ? 'Budget remaining' : 'Budget shortfall'} value={Math.abs(balance)} /></div>{balance < 0 && <div className="notice">This campaign is currently over budget. Increase the budget or reduce one or more costs.</div>}<div className="save-block"><button type="button" className="add-button" onClick={saveBankCalculation} disabled={bankBusy || !supabase}>Save calculation and create tracking ID</button>{bankTrackingId && <small className="form-message">Tracking ID: <strong>{bankTrackingId}</strong></small>}{bankMessage && <small className="form-message">{bankMessage}</small>}</div></section></div></div></>;
}

export default function App() { const [mode, setMode] = useState<Mode>('student'); return <main><header className="app-header"><div className="brand-mark"><Banknote size={25} /></div><div><p className="eyebrow">Finance tools</p><h1>Expense Analyzer</h1><p>Plan education costs clearly, from first application to graduation.</p></div></header><nav className="mode-switch" aria-label="Analyzer mode"><button className={mode === 'student' ? 'selected' : ''} onClick={() => setMode('student')}><UserRound size={17} /> Student</button><button className={mode === 'bank' ? 'selected' : ''} onClick={() => setMode('bank')}><Landmark size={17} /> Bank</button></nav><div className="page-body">{mode === 'student' ? <StudentMode /> : <BankMode />}<p className="disclaimer">Estimates use the current fee assumptions and should be confirmed with the university or bank before financial decisions.</p></div></main>; }

createRoot(document.getElementById('root')!).render(<App />);




