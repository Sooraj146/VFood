import React, { useState } from 'react';
import { Briefcase, Calendar, CheckCircle2, Trash2 } from 'lucide-react';

export default function ChiefSettlements({
  summary,
  settlements = [],
  sales = [],
  payments = [],
  customers = [],
  onAddSettlement,
  onDeleteSettlement,
  showAlert,
  showConfirm
}) {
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
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const amtVal = parseFloat(amount);
    if (isNaN(amtVal) || amtVal <= 0) {
      showAlert('Please enter a valid settlement amount greater than 0.');
      return;
    }

    onAddSettlement({
      date,
      amount: amtVal
    });

    setSuccessMsg(`Successfully recorded settlement of ₹${amtVal.toFixed(2)} to Chief!`);
    setAmount('');

    // Auto-dismiss success message
    setTimeout(() => {
      setSuccessMsg('');
    }, 4000);
  };

  // Find the latest settlement date in handover receipts
  const latestSettlementDate = settlements.reduce((max, s) => s.date > max ? s.date : max, '');

  // Calculate the outstanding amount owed up to the selected date
  const salesTotalUpToDate = sales
    .filter(s => s.date <= date)
    .reduce((sum, s) => sum + s.netTotal, 0);

  const settlementsTotal = settlements.reduce((sum, s) => sum + s.amount, 0);
  const owedUpToDate = Math.max(0, salesTotalUpToDate - settlementsTotal);

  // Calculate active ledger totals within the filtered date range (latestSettlementDate < slot.date <= date)
  const activeSalesOwed = sales
    .filter(s => (!latestSettlementDate || s.date > latestSettlementDate) && s.date <= date)
    .reduce((sum, s) => sum + s.netTotal, 0);

  const activePaymentsReceived = payments
    .filter(p => (!latestSettlementDate || p.date > latestSettlementDate) && p.date <= date)
    .reduce((sum, p) => sum + p.amount, 0);

  const activeDuesRemaining = Math.max(0, activeSalesOwed - activePaymentsReceived);

  // Compile all unique date/shift slots from both sales and payments to group them
  const allSlotsMap = {};

  sales.forEach(s => {
    const shift = s.timeSlot || 'morning'; // Fallback if timeSlot is missing in old logs
    const key = `${s.date}_${shift}`;
    allSlotsMap[key] = { date: s.date, timeSlot: shift };
  });

  payments.forEach(p => {
    const shift = p.timeSlot || 'morning'; // Fallback if timeSlot is missing in old logs
    const key = `${p.date}_${shift}`;
    allSlotsMap[key] = { date: p.date, timeSlot: shift };
  });

  // Sort slots and filter out slots on or before the latest settlement date, and up to the selected payout date
  const sortedSlots = Object.values(allSlotsMap)
    .filter(slot => (!latestSettlementDate || slot.date > latestSettlementDate) && slot.date <= date)
    .sort((a, b) => {
      const dateDiff = new Date(b.date) - new Date(a.date);
      if (dateDiff !== 0) return dateDiff;

      const shiftOrder = { night: 3, noon: 2, morning: 1 };
      return shiftOrder[b.timeSlot] - shiftOrder[a.timeSlot];
    });

  return (
    <div className="chief-settlement-container">

      {/* Top Banner KPI Cards - Cash on Hand & Cash Owed */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card gold">
          <div className="kpi-header">
            <span className="kpi-title">Cash On Hand (Unsettled)</span>
            <span style={{ fontWeight: 'bold', color: 'var(--accent-gold)' }}>₹</span>
          </div>
          <div className="kpi-value">₹{summary.cashOnHand.toFixed(2)}</div>
          <div className="kpi-desc">Customer collections ready for Chief</div>
        </div>

        <div className="kpi-card rose">
          <div className="kpi-header">
            <span className="kpi-title">Cash Owed to Chief</span>
            <Briefcase className="kpi-icon" size={20} />
          </div>
          <div className="kpi-value">₹{summary.totalOwedToChief.toFixed(2)}</div>
          <div className="kpi-desc">Total shift value owed (Orders minus Payouts)</div>
        </div>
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
          animation: 'scaleUp 0.2s ease-out'
        }}>
          <CheckCircle2 size={20} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Record Payout Form Card */}
      <div className="panel" style={{ marginBottom: '2rem' }}>
        <div className="panel-header">
          <h3 className="panel-title">Record Payout to Chief</h3>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: '150px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Payout Date</label>
              <span style={{ fontSize: '0.7rem', color: 'var(--accent-gold)', fontWeight: 'bold' }}>
                Owed up to date: ₹{owedUpToDate.toFixed(2)}
              </span>
            </div>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0, flex: 1.5, minWidth: '200px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Payout Amount (₹)</label>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setAmount(owedUpToDate.toFixed(2))}
                disabled={owedUpToDate <= 0}
                style={{ padding: '0.1rem 0.5rem', fontSize: '0.65rem' }}
              >
                Fill calculated (₹{owedUpToDate.toFixed(2)})
              </button>
            </div>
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

          <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 1.5rem', height: '43px' }}>
            Submit Payout
          </button>
        </form>

        {latestSettlementDate && (
          <div style={{
            marginTop: '1rem',
            padding: '0.5rem 0.75rem',
            background: 'rgba(99, 102, 241, 0.04)',
            border: '1px solid rgba(99, 102, 241, 0.12)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)'
          }}>
            ℹ️ Ledgers below hide settled items on or before the latest payout date: <strong>{latestSettlementDate}</strong>.
          </div>
        )}
      </div>

      {/* 50/50 Dual Ledger Layout */}
      <div className="section-grid split-equal">

        {/* Left Column: Chief's Order Owed Ledger */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="panel-header">
              <h3 className="panel-title" style={{ color: 'var(--text-primary)' }}>
                Chief's Order Ledger
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Orders sorted by Date & Shift</span>
            </div>

            {sortedSlots.length === 0 ? (
              <div className="empty-state">No active orders after settlement.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {sortedSlots.map(slot => {
                  const shiftSales = sales.filter(s => s.date === slot.date && (s.timeSlot || 'morning') === slot.timeSlot);
                  if (shiftSales.length === 0) return null;

                  // Group items inside this shift to avoid listing duplicate items
                  const itemSummary = shiftSales.reduce((acc, sale) => {
                    if (!acc[sale.itemName]) {
                      acc[sale.itemName] = { quantity: 0, cost: 0 };
                    }
                    acc[sale.itemName].quantity += sale.quantity;
                    acc[sale.itemName].cost += sale.netTotal;
                    return acc;
                  }, {});

                  return (
                    <div key={`${slot.date}_${slot.timeSlot}`} style={{ paddingBottom: '0.75rem', borderBottom: '1px dashed var(--border-light)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem', fontSize: '0.8rem', fontWeight: '700', color: 'var(--accent-gold)', textTransform: 'capitalize' }}>
                        <span>{slot.date} ({slot.timeSlot})</span>
                        <span>₹{shiftSales.reduce((s, salesObj) => s + salesObj.netTotal, 0).toFixed(2)}</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingLeft: '0.5rem' }}>
                        {Object.entries(itemSummary).map(([name, info]) => (
                          <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            <span>- {name} (x{info.quantity})</span>
                            <span>₹{info.cost.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left Footer: Net Owed to Chief */}
          <div style={{ marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>Total Cash Owed to Chief:</span>
            <strong style={{ fontSize: '1.25rem', color: 'var(--danger)', textShadow: '0 0 10px var(--danger-glow)' }}>
              ₹{activeSalesOwed.toFixed(2)}
            </strong>
          </div>
        </div>

        {/* Right Column: Collections & Receivables Ledger */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="panel-header">
              <h3 className="panel-title" style={{ color: 'var(--primary)' }}>
                Collections & Receivables Ledger
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Payments & Dues by Date & Shift</span>
            </div>

            {sortedSlots.length === 0 ? (
              <div className="empty-state">No active balances after settlement.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {sortedSlots.map(slot => {
                  const shiftSales = sales.filter(s => s.date === slot.date && (s.timeSlot || 'morning') === slot.timeSlot);
                  const shiftPayments = payments.filter(p => p.date === slot.date && (p.timeSlot || 'morning') === slot.timeSlot);

                  const receivedTotal = shiftPayments.reduce((s, p) => s + p.amount, 0);

                  // Calculate remaining dues by customer for this specific shift's orders
                  const customerDues = [];

                  // Collect all customers involved in this shift
                  const customerIds = new Set([
                    ...shiftSales.map(s => s.customerId),
                    ...shiftPayments.map(p => p.customerId)
                  ]);

                  customerIds.forEach(custId => {
                    const custSales = shiftSales.filter(s => s.customerId === custId);
                    const custPayments = shiftPayments.filter(p => p.customerId === custId);

                    const ordersCost = custSales.reduce((s, sObj) => s + sObj.netTotal, 0);
                    const paymentsAmt = custPayments.reduce((s, pObj) => s + pObj.amount, 0);

                    const remaining = ordersCost - paymentsAmt;

                    if (remaining > 0) {
                      const customer = customers.find(c => c.id === custId);
                      customerDues.push({
                        name: customer ? customer.name : 'Unknown',
                        due: remaining
                      });
                    }
                  });

                  if (receivedTotal === 0 && customerDues.length === 0) return null;

                  return (
                    <div key={`${slot.date}_${slot.timeSlot}`} style={{ paddingBottom: '0.75rem', borderBottom: '1px dashed var(--border-light)' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.4rem', textTransform: 'capitalize' }}>
                        {slot.date} ({slot.timeSlot})
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingLeft: '0.5rem' }}>
                        {/* Amount Obtained total for this shift (no customer name) */}
                        {receivedTotal > 0 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '500' }}>
                            <span>Received :</span>
                            <span>₹{receivedTotal.toFixed(2)}</span>
                          </div>
                        )}

                        {/* Customer Dues list */}
                        {customerDues.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', marginTop: '0.2rem', borderTop: receivedTotal > 0 ? '1px dotted var(--border-light)' : 'none', paddingTop: receivedTotal > 0 ? '0.2rem' : 'none' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Dues:</span>
                            {customerDues.map(cd => (
                              <div key={cd.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--danger)' }}>
                                <span>- {cd.name}</span>
                                <span>₹{cd.due.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Footer: Total Obtained & Remaining to be Obtained */}
          <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span>Total Amount Obtained:</span>
              <strong style={{ color: 'var(--primary)' }}>₹{activePaymentsReceived.toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
              <span style={{ fontWeight: '700' }}>Total to be Obtained:</span>
              <strong style={{ color: 'var(--danger)', fontSize: '1.1rem' }}>₹{activeDuesRemaining.toFixed(2)}</strong>
            </div>
          </div>
        </div>

      </div>

      {/* Settlements ledger log list - Handover receipts table */}
      <div className="panel" style={{ marginTop: '2rem' }}>
        <div className="panel-header">
          <h3 className="panel-title">Chief Settlement Handover Receipts</h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>({settlements.length} payout events)</span>
        </div>

        {settlements.length === 0 ? (
          <div className="empty-state">No payout records in system.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Handover Date</th>
                  <th>Amount Settled</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map(set => (
                  <tr key={set.id}>
                    <td>{set.date}</td>
                    <td style={{ color: 'var(--primary)', fontWeight: '600' }}>₹{set.amount.toFixed(2)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn-icon-only btn-secondary"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => {
                          showConfirm("Delete this payout receipt?", () => onDeleteSettlement(set.id));
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
