import React, { useState, useEffect } from 'react';
import { getCurrentTimeSlot } from '../utils/db';
import { HandCoins, CheckCircle2, ArrowLeft, Trash2 } from 'lucide-react';

export default function RecordPayment({ 
  customers, 
  payments = [],
  onAddPayment, 
  onDeletePayment,
  setActiveTab, 
  preselectedCustomerId,
  clearPreselectedCustomer,
  showAlert,
  showConfirm
}) {
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  
  // Helper to format today's date context dynamically
  const getTodayDateStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [date, setDate] = useState(getTodayDateStr());
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('PAID');

  // Status state
  const [successMsg, setSuccessMsg] = useState('');

  // Set preselected customer if coming from their profile
  useEffect(() => {
    if (preselectedCustomerId) {
      setSelectedCustomerId(preselectedCustomerId);
    }
  }, [preselectedCustomerId]);

  const activeCustomer = customers.find(c => c.id === selectedCustomerId);

  // Filter payments to display below (contextual if preselected customer is loaded)
  const displayedPayments = preselectedCustomerId
    ? payments.filter(p => p.customerId === preselectedCustomerId)
    : payments;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      showAlert('Please select a customer.');
      return;
    }

    const amtVal = parseFloat(amount);
    if (isNaN(amtVal) || amtVal <= 0) {
      showAlert('Please enter a valid payment amount greater than 0.');
      return;
    }

    onAddPayment({
      customerId: selectedCustomerId,
      date,
      timeSlot: getCurrentTimeSlot(),
      amount: amtVal,
      notes: notes.trim()
    });

    setSuccessMsg(`Successfully logged payment of ₹${amtVal.toFixed(2)} for ${activeCustomer ? activeCustomer.name : 'Customer'}!`);
    setAmount('');
    setNotes('PAID');
    clearPreselectedCustomer();

    // Auto-dismiss notification
    setTimeout(() => {
      setSuccessMsg('');
    }, 4000);
  };

  return (
    <div className="record-payment-container" style={{ maxWidth: '900px', margin: '0 auto' }}>
      
      {/* Return button if preselected context is loaded */}
      {preselectedCustomerId && (
        <button 
          className="btn btn-secondary" 
          onClick={() => { clearPreselectedCustomer(); setActiveTab('customers'); }}
          style={{ marginBottom: '1rem', padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
        >
          <ArrowLeft size={14} /> Back to Customer Profiles
        </button>
      )}

      {/* Payment Receipt Intake Panel */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title" style={{ color: 'var(--primary)' }}>
            <HandCoins size={20} className="brand-icon" />
            Log Customer Payment
          </h3>
        </div>

        {successMsg && (
          <div style={{ 
            background: 'var(--primary-glow)', 
            border: '1px solid var(--primary)', 
            color: 'var(--primary)', 
            padding: '1rem', 
            borderRadius: 'var(--radius-md)', 
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            animation: 'scaleUp 0.15s ease-out'
          }}>
            <CheckCircle2 size={20} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* 2x2 Form Input Grid */}
          <div className="payment-form-grid">
            {/* 1. Customer Select */}
            <div className="form-group">
              <label className="form-label">Customer</label>
              <select
                className="form-control"
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
                required
                disabled={!!preselectedCustomerId}
              >
                <option value="">-- Choose Customer --</option>
                {customers.sort((a,b) => a.name.localeCompare(b.name)).map(cust => (
                  <option key={cust.id} value={cust.id}>
                    {cust.name} {cust.outstandingBalance > 0 ? `(Owes ₹${cust.outstandingBalance.toFixed(2)})` : '(Settled)'}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Date Picker */}
            <div className="form-group">
              <label className="form-label">Payment Date</label>
              <input 
                type="date"
                className="form-control"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
              />
            </div>

            {/* 3. Amount Paid Input */}
            <div className="form-group">
              <label className="form-label">Amount Received (₹)</label>
              <input 
                type="number"
                step="0.01"
                min="0.01"
                className="form-control"
                placeholder="0.00"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
              />
            </div>

            {/* 4. Payment Note Input */}
            <div className="form-group">
              <label className="form-label">Note (Optional)</label>
              <input 
                type="text"
                className="form-control"
                placeholder="e.g. PAID"
                value={notes}
                onChange={e => setNotes(e.target.value)}
              />
            </div>
          </div>

          {/* Render active customer balance indicators */}
          {activeCustomer && (
            <div style={{ 
              marginBottom: '1.25rem', 
              padding: '0.75rem 1rem', 
              background: activeCustomer.outstandingBalance > 0 ? 'rgba(244, 63, 94, 0.05)' : 'rgba(16, 185, 129, 0.05)',
              border: activeCustomer.outstandingBalance > 0 ? '1px solid rgba(244, 63, 94, 0.15)' : '1px solid rgba(16, 185, 129, 0.15)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.85rem',
              display: 'flex',
              justifyContent: 'space-between'
            }}>
              <span>Outstanding Due:</span>
              <strong style={{ color: activeCustomer.outstandingBalance > 0 ? 'var(--danger)' : 'var(--primary)' }}>
                ₹{activeCustomer.outstandingBalance.toFixed(2)}
              </strong>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem 1.5rem' }}>
            Record Payment Receipt
          </button>
        </form>
      </div>

      {/* Payment History section */}
      <div className="panel" style={{ marginTop: '2rem' }}>
        <div className="panel-header">
          <h3 className="panel-title">
            {preselectedCustomerId ? `${activeCustomer?.name}'s Payments History` : 'Payment History Log'}
          </h3>
        </div>
        
        {displayedPayments.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <div className="empty-state-text">No payment receipts logged yet.</div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer Name</th>
                  <th>Amount Paid</th>
                  <th className="hide-mobile">Notes/Reference</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedPayments.slice().sort((a,b) => new Date(b.date) - new Date(a.date)).map(pay => {
                  const customer = customers.find(c => c.id === pay.customerId);
                  return (
                    <tr key={pay.id}>
                      <td>{pay.date}</td>
                      <td style={{ fontWeight: '600' }}>
                        {customer ? customer.name : 'Unknown Customer'}
                      </td>
                      <td style={{ color: 'var(--primary)', fontWeight: '600' }}>
                        ₹{pay.amount.toFixed(2)}
                      </td>
                      <td className="hide-mobile" style={{ color: 'var(--text-secondary)', fontStyle: pay.notes ? 'normal' : 'italic' }}>
                        {pay.notes || 'PAID'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn-icon-only btn-secondary"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => {
                              showConfirm('Delete this payment receipt? Outstanding balance will recalculate.', () => {
                                onDeletePayment(pay.id);
                              });
                            }}
                            title="Delete Payment Receipt"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
