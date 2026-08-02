import React, { useEffect, useState } from 'react';
import { db } from './config/firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { CheckCircle, XCircle, Clock, Truck, ShieldAlert, Trash2, ChevronDown, ChevronUp, X } from 'lucide-react';

// Fields shown in the expanded detail view, in display order
const DETAIL_FIELDS = [
  { key: 'name',            label: 'Full Name' },
  { key: 'phone',           label: 'Phone Number' },
  { key: 'email',           label: 'Email' },
  { key: 'idNumber',        label: 'ID Number' },
  { key: 'licenseNumber',   label: 'License Number' },
  { key: 'vehicleNumber',   label: 'Vehicle Number' },
  { key: 'hospitalAddress', label: 'Hospital Address' },
];

const PHOTO_FIELDS = [
  { key: 'idPhotoUrl',      label: 'ID Photo' },
  { key: 'vehiclePhotoUrl', label: 'Vehicle Photo' },
  { key: 'aadharPhotoUrl',  label: 'Aadhar Card' },
];

// Common rejection reasons — clicking one fills the textbox below,
// which the admin can then edit or add to before confirming.
const PRESET_REASONS = [
  "ID photo is blurry or unreadable. Please retake in good lighting.",
  "Vehicle photo doesn't clearly show the number plate.",
  "Aadhar card photo is blurry or unreadable.",
  "Vehicle number doesn't match the registration you entered.",
  "License number could not be verified. Please double-check and resubmit.",
  "Vehicle is not registered as an ambulance.",
  "Documents appear altered or inconsistent — please contact support.",
  "Details provided are incomplete.",
];

function StatusBadge({ driver }) {
  if (driver.isVerified) {
    return <CheckCircle className="text-emerald-500 shrink-0" />;
  }
  if (driver.status === 'rejected') {
    return <XCircle className="text-red-500 shrink-0" />;
  }
  return <Clock className="text-orange-500 shrink-0" />;
}

function RejectModal({ driver, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');

  const applyPreset = (preset) => {
    setReason(preset);
  };

  const handleConfirm = () => {
    if (!reason.trim()) return;
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-bold">Reject Application</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>
        <p className="text-sm text-slate-500 mb-4">
          Rejecting {driver.name || "this applicant"}. The reason below will be shown to them in the app.
        </p>

        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Common Reasons</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESET_REASONS.map((preset) => (
            <button
              key={preset}
              onClick={() => applyPreset(preset)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors text-left ${
                reason === preset
                  ? 'bg-red-600 text-white border-red-600'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
          Reason shown to driver
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Pick a common reason above, or write your own here..."
          rows={4}
          className="w-full rounded-lg border border-slate-200 p-3 text-sm mb-5 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-300"
        />

        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!reason.trim()}
            className="flex-1 bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Confirm Rejection
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [drivers, setDrivers] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [rejectingDriver, setRejectingDriver] = useState(null); // holds the driver object being rejected, or null

  useEffect(() => {
    // Real-time listener for your Punjab-based driver network
    const unsubscribe = onSnapshot(collection(db, 'drivers'), (snapshot) => {
      setDrivers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const approveDriver = async (id) => {
    const driverRef = doc(db, 'drivers', id);
    await updateDoc(driverRef, { isVerified: true, status: 'approved', rejectionReason: null });
    alert("Driver Approved! Unlocking their iPhone app.");
  };

  const confirmReject = async (reason) => {
    if (!rejectingDriver) return;
    const driverRef = doc(db, 'drivers', rejectingDriver.id);
    await updateDoc(driverRef, {
      isVerified: false,
      status: 'rejected',
      rejectionReason: reason,
    });
    setRejectingDriver(null);
  };

  // Permanently deletes a record — only offered for entries already rejected,
  // so admins can clear out old/abandoned applications without silently
  // rejecting someone with no explanation.
  const removeDriver = async (id) => {
    const confirmRemoval = window.confirm("Permanently delete this application record? This cannot be undone.");
    if (confirmRemoval) {
      await deleteDoc(doc(db, 'drivers', id));
    }
  };

  const toggleExpanded = (id) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <header className="mb-10 flex items-center justify-between border-b pb-6">
        <div className="flex items-center gap-3">
          <Truck className="text-red-600" size={32} />
          <h1 className="text-2xl font-bold">Golden Hour Punjab Admin</h1>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {drivers.map(driver => {
          const isExpanded = expandedId === driver.id;
          const isRejected = driver.status === 'rejected' && !driver.isVerified;

          return (
            <div
              key={driver.id}
              className={`rounded-2xl bg-white p-6 shadow-sm border transition-all ${
                isRejected ? 'border-red-100' : 'border-slate-200'
              } ${isExpanded ? 'md:col-span-2 lg:col-span-3' : ''}`}
            >
              {/* Header row — always visible, click to expand/collapse */}
              <button
                onClick={() => toggleExpanded(driver.id)}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <StatusBadge driver={driver} />
                  <div>
                    <h3 className="font-bold text-lg">{driver.name || "New Applicant"}</h3>
                    <p className="text-sm text-slate-500">Vehicle: {driver.vehicleNumber || "Pending"}</p>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="text-slate-400 shrink-0" size={20} />
                ) : (
                  <ChevronDown className="text-slate-400 shrink-0" size={20} />
                )}
              </button>

              {/* Rejection reason banner — visible even when collapsed */}
              {isRejected && driver.rejectionReason && (
                <div className="mt-4 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                  <p className="text-xs font-semibold text-red-700 mb-0.5">Rejection reason shown to driver:</p>
                  <p className="text-sm text-red-800">{driver.rejectionReason}</p>
                </div>
              )}

              {/* Expanded detail view */}
              {isExpanded && (
                <div className="mt-6 border-t border-slate-100 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    {DETAIL_FIELDS.map(({ key, label }) => (
                      <div key={key}>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">{label}</p>
                        <p className="text-sm text-slate-800 break-words">{driver[key] || '—'}</p>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Verification Photos</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    {PHOTO_FIELDS.map(({ key, label }) => (
                      <div key={key}>
                        <p className="text-xs text-slate-500 mb-1">{label}</p>
                        {driver[key] ? (
                          <a href={driver[key]} target="_blank" rel="noopener noreferrer">
                            <img
                              src={driver[key]}
                              alt={label}
                              className="w-full h-32 object-cover rounded-lg border border-slate-200 hover:opacity-80 transition-opacity"
                            />
                          </a>
                        ) : (
                          <div className="w-full h-32 rounded-lg border border-dashed border-slate-200 flex items-center justify-center">
                            <ShieldAlert className="text-slate-300" size={20} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions — always visible, vary by status */}
              <div className="flex gap-2 mt-4">
                {isRejected ? (
                  <button
                    onClick={() => removeDriver(driver.id)}
                    className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 size={16} />
                    Remove Record
                  </button>
                ) : (
                  <>
                    {!driver.isVerified && (
                      <button
                        onClick={() => approveDriver(driver.id)}
                        className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-semibold hover:bg-emerald-700 transition-colors"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      onClick={() => setRejectingDriver(driver)}
                      className="flex-1 border border-red-200 text-red-600 py-2 rounded-lg font-semibold hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {rejectingDriver && (
        <RejectModal
          driver={rejectingDriver}
          onCancel={() => setRejectingDriver(null)}
          onConfirm={confirmReject}
        />
      )}
    </div>
  );
}

export default App;
