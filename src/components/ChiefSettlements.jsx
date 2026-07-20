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

  // FIFO Payment Attribution of all time (to account for payments made on any date)
  const saleAttributions = {}; // { [saleId]: { paidAmt, remainingAmt } }
  const allCustomerIds = [...new Set(sales.map(s => s.customerId))];

  allCustomerIds.forEach(custId => {
    // Total payments of all time made by this customer
    const totalPayments = payments
      .filter(p => p.customerId === custId)
      .reduce((sum, p) => sum + p.amount, 0);

    // Sales of all time for this customer, sorted chronologically
    const customerSales = sales
      .filter(s => s.customerId === custId)
      .sort((a, b) => {
        const dateDiff = new Date(a.date) - new Date(b.date);
        if (dateDiff !== 0) return dateDiff;
        const shiftOrder = { morning: 1, noon: 2, night: 3 };
        const aVal = shiftOrder[a.timeSlot] || 1;
        const bVal = shiftOrder[b.timeSlot] || 1;
        return aVal - bVal;
      });

    let remainingPayment = totalPayments;

    customerSales.forEach(sale => {
      const saleCost = sale.netTotal;
      const paid = Math.min(saleCost, remainingPayment);
      remainingPayment -= paid;
      saleAttributions[sale.id] = {
        paidAmt: paid,
        remainingAmt: saleCost - paid
      };
    });
  });

  // Calculate active ledger totals within the filtered date range (latestSettlementDate < slot.date <= date)
  const activeSales = sales.filter(s => 
    (!latestSettlementDate || s.date > latestSettlementDate) && s.date <= date
  );

  const activeSalesOwed = activeSales.reduce((sum, s) => sum + s.netTotal, 0);

  // Sum up remaining unpaid balances of active sales after allocating all-time payments
  const activeDuesRemaining = activeSales.reduce((sum, s) => {
    const attr = saleAttributions[s.id] || { paidAmt: 0, remainingAmt: s.netTotal };
    return sum + attr.remainingAmt;
  }, 0);

  const activeCollectedAmt = activeSalesOwed - activeDuesRemaining;

  // Compile all unique date/shift slots from sales to group them (Only details of bought foods)
  const allSlotsMap = {};

  sales.forEach(s => {
    const shift = s.timeSlot || 'morning'; // Fallback if timeSlot is missing in old logs
    const key = `${s.date}_${shift}`;
    allSlotsMap[key] = { date: s.date, timeSlot: shift };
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

  const [showChiefSummary, setShowChiefSummary] = useState(false);
  const [showReceivablesSummary, setShowReceivablesSummary] = useState(false);

  // Group active sales by unit price tier (e.g. 10 x 70 = 700) up to selected payout date
  const chiefSummaryTiersMap = {};
  activeSales.forEach(s => {
    const unitPriceVal = s.unitPrice || (s.quantity ? s.netTotal / s.quantity : 0);
    const priceKey = unitPriceVal.toFixed(2);
    if (!chiefSummaryTiersMap[priceKey]) {
      chiefSummaryTiersMap[priceKey] = {
        price: parseFloat(priceKey),
        totalQty: 0,
        totalAmount: 0
      };
    }
    chiefSummaryTiersMap[priceKey].totalQty += s.quantity;
    chiefSummaryTiersMap[priceKey].totalAmount += s.netTotal;
  });
  const chiefSummaryTiers = Object.values(chiefSummaryTiersMap).sort((a, b) => b.price - a.price);

  // Group remaining balances by customer up to selected payout date
  const customerDuesMap = {};
  activeSales.forEach(s => {
    const attr = saleAttributions[s.id] || { paidAmt: 0, remainingAmt: s.netTotal };
    if (!customerDuesMap[s.customerId]) {
      const customer = customers.find(c => c.id === s.customerId);
      customerDuesMap[s.customerId] = {
        customerId: s.customerId,
        customerName: customer ? customer.name : 'Unknown Customer',
        remainingAmt: 0,
        totalCost: 0
      };
    }
    customerDuesMap[s.customerId].remainingAmt += attr.remainingAmt;
    customerDuesMap[s.customerId].totalCost += s.netTotal;
  });
  const receivablesSummaryList = Object.values(customerDuesMap)
    .filter(item => item.remainingAmt > 0)
    .sort((a, b) => b.remainingAmt - a.remainingAmt);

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
                Cash in hand up to date: ₹{activeCollectedAmt.toFixed(2)}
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
                onClick={() => setAmount(activeCollectedAmt.toFixed(2))}
                disabled={activeCollectedAmt <= 0}
                style={{ padding: '0.1rem 0.5rem', fontSize: '0.65rem' }}
              >
                Fill collected (₹{activeCollectedAmt.toFixed(2)})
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
            <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="panel-title" style={{ color: 'var(--text-primary)', margin: 0 }}>
                Chief's Order Ledger
              </h3>
              <button
                type="button"
                className={`btn ${showChiefSummary ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => setShowChiefSummary(!showChiefSummary)}
                style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', fontWeight: '600' }}
              >
                {showChiefSummary ? 'Hide Summary' : 'Summarize'}
              </button>
            </div>

            {/* Summarize Div for Chief's Order Ledger */}
            {showChiefSummary && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-hover)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginBottom: '1.25rem',
                animation: 'scaleUp 0.15s ease-out'
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--accent-gold)', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.4rem' }}>
                  📊 Cost Calculation Breakdown (Up to {date})
                </div>

                {chiefSummaryTiers.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No active orders up to selected payout date.</div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
                      {chiefSummaryTiers.map(tier => (
                        <div key={tier.price} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          <span>• {tier.totalQty} × ₹{tier.price.toFixed(2)}</span>
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>= ₹{tier.totalAmount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderTop: '1px dashed var(--border-light)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: '700' }}>
                      <span>Total Calculation Sum:</span>
                      <span style={{ color: 'var(--accent-gold)' }}>₹{activeSalesOwed.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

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
            <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="panel-title" style={{ color: 'var(--primary)', margin: 0 }}>
                Collections & Receivables Ledger
              </h3>
              <button
                type="button"
                className={`btn ${showReceivablesSummary ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => setShowReceivablesSummary(!showReceivablesSummary)}
                style={{ padding: '0.45rem 1rem', fontSize: '0.85rem', fontWeight: '600' }}
              >
                {showReceivablesSummary ? 'Hide Summary' : 'Summarize'}
              </button>
            </div>

            {/* Summarize Div for Collections & Receivables Ledger */}
            {showReceivablesSummary && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-hover)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginBottom: '1.25rem',
                animation: 'scaleUp 0.15s ease-out'
              }}>
                <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.4rem' }}>
                  📋 Remaining Dues Summary (Up to {date})
                </div>

                {receivablesSummaryList.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No unpaid customer balances up to selected payout date.</div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
                      {receivablesSummaryList.map(item => (
                        <div key={item.customerId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>• {item.customerName}</span>
                          <span style={{ fontWeight: '600', color: 'var(--danger)' }}>₹{item.remainingAmt.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderTop: '1px dashed var(--border-light)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: '700' }}>
                      <span>Total Remaining Dues to Collect:</span>
                      <span style={{ color: 'var(--danger)' }}>₹{activeDuesRemaining.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {sortedSlots.length === 0 ? (
              <div className="empty-state">No active balances after settlement.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '500px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {sortedSlots.map(slot => {
                  const shiftSales = sales.filter(s => s.date === slot.date && (s.timeSlot || 'morning') === slot.timeSlot);
                  if (shiftSales.length === 0) return null;

                  // Get all unique customers who made purchases in this shift
                  const customerIds = [...new Set(shiftSales.map(s => s.customerId))];

                  return (
                    <div key={`${slot.date}_${slot.timeSlot}`} style={{ paddingBottom: '0.75rem', borderBottom: '1px dashed var(--border-light)' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.4rem', textTransform: 'capitalize' }}>
                        {slot.date} ({slot.timeSlot})
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingLeft: '0.5rem' }}>
                        {customerIds.map(custId => {
                          const custShiftSales = shiftSales.filter(s => s.customerId === custId);
                          const customer = customers.find(c => c.id === custId);
                          const customerName = customer ? customer.name : 'Unknown Customer';

                          let totalCost = 0;
                          let totalPaid = 0;
                          custShiftSales.forEach(sale => {
                            totalCost += sale.netTotal;
                            const attr = saleAttributions[sale.id] || { paidAmt: 0, remainingAmt: sale.netTotal };
                            totalPaid += attr.paidAmt;
                          });
                          const totalRemaining = totalCost - totalPaid;

                          if (totalRemaining === 0) {
                            // Fully paid - strike through customer name and cost
                            return (
                              <div key={custId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                                <span>- {customerName}</span>
                                <span>₹{totalCost.toFixed(2)}</span>
                              </div>
                            );
                          } else if (totalPaid > 0) {
                            // Partially paid - strike through paid amount and show balance
                            return (
                              <div key={custId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>- {customerName}</span>
                                <span style={{ color: 'var(--text-primary)' }}>
                                  <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', marginRight: '0.4rem' }}>
                                    ₹{totalPaid.toFixed(2)}
                                  </span>
                                  <span style={{ color: 'var(--danger)', fontWeight: '600' }}>
                                    ₹{totalRemaining.toFixed(2)}
                                  </span>
                                </span>
                              </div>
                            );
                          } else {
                            // Unpaid - show full cost
                            return (
                              <div key={custId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                <span>- {customerName}</span>
                                <span style={{ color: 'var(--danger)', fontWeight: '600' }}>₹{totalCost.toFixed(2)}</span>
                              </div>
                            );
                          }
                        })}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Footer: Total Uncollected Dues */}
          <div style={{ marginTop: 'auto', paddingTop: '1.25rem', borderTop: '1px solid var(--border-light)', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <span>Cash in Hand:</span>
              <strong style={{ color: 'var(--primary)', fontWeight: '600' }}>
                ₹{activeCollectedAmt.toFixed(2)}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>Total Uncollected Dues:</span>
              <strong style={{ fontSize: '1.25rem', color: 'var(--danger)', textShadow: '0 0 10px var(--danger-glow)' }}>
                ₹{activeDuesRemaining.toFixed(2)}
              </strong>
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
