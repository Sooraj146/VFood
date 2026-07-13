import React, { useState } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  HandCoins, 
  Users, 
  ShoppingBag, 
  PlusCircle, 
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  Briefcase
} from 'lucide-react';

export default function Dashboard({ 
  summary, 
  recentTransactions, 
  setActiveTab, 
  customers 
}) {
  const [hoveredData, setHoveredData] = useState(null);

  // Generate chart data for the past 7 days (including today)
  const getWeeklyData = () => {
    const data = [];
    const today = new Date('2026-07-10T15:08:08'); // current context date
    
    // Read from localStorage to aggregate sales and payments per day
    const sales = JSON.parse(localStorage.getItem('vfood_sales') || '[]');
    const payments = JSON.parse(localStorage.getItem('vfood_payments') || '[]');

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      const daySales = sales
        .filter(s => s.date === dateStr)
        .reduce((sum, s) => sum + s.netTotal, 0);

      const dayPayments = payments
        .filter(p => p.date === dateStr)
        .reduce((sum, p) => sum + p.amount, 0);

      const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'short' });
      data.push({
        date: dateStr,
        day: dayOfWeek,
        sales: parseFloat(daySales.toFixed(2)),
        payments: parseFloat(dayPayments.toFixed(2))
      });
    }
    return data;
  };

  const chartData = getWeeklyData();
  const maxVal = Math.max(...chartData.flatMap(d => [d.sales, d.payments]), 500); // fallback minimum max value for scaling Rupees

  // Calculate today's sales
  const todayStr = '2026-07-10';
  const sales = JSON.parse(localStorage.getItem('vfood_sales') || '[]');
  const todaysSales = sales
    .filter(s => s.date === todayStr)
    .reduce((sum, s) => sum + s.netTotal, 0);

  return (
    <div className="dashboard-container">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card emerald">
          <div className="kpi-header">
            <span className="kpi-title">Total Outstanding</span>
            <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary)' }}>₹</span>
          </div>
          <div className="kpi-value">₹{summary.totalOutstanding.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          <div className="kpi-desc">Total money customers owe you</div>
        </div>

        <div className="kpi-card gold">
          <div className="kpi-header">
            <span className="kpi-title">Cash On Hand</span>
            <HandCoins className="kpi-icon" size={20} />
          </div>
          <div className="kpi-value">₹{summary.cashOnHand.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          <div className="kpi-desc">Collected cash ready for Chief</div>
        </div>

        <div className="kpi-card indigo">
          <div className="kpi-header">
            <span className="kpi-title">Paid to Chief</span>
            <Briefcase className="kpi-icon" size={20} />
          </div>
          <div className="kpi-value">₹{summary.totalSettledToChief.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          <div className="kpi-desc">Settlements submitted to the chief</div>
        </div>

        <div className="kpi-card rose">
          <div className="kpi-header">
            <span className="kpi-title">Today's Sales</span>
            <TrendingUp className="kpi-icon" size={20} />
          </div>
          <div className="kpi-value">₹{todaysSales.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          <div className="kpi-desc">Deliveries made today ({todayStr})</div>
        </div>
      </div>

      <div className="section-grid">
        {/* Weekly Chart Panel */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <TrendingUp size={18} className="brand-icon" />
              Weekly Summary (Sales vs Collections)
            </h3>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '3px', background: '#10b981' }}></span>
                <span>Sales</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '3px', background: '#f59e0b' }}></span>
                <span>Payments</span>
              </div>
            </div>
          </div>
          
          <div className="chart-container">
            <svg className="chart-svg" viewBox="0 0 500 200" preserveAspectRatio="none">
              {/* Horizontal grid lines */}
              <line x1="30" y1="20" x2="480" y2="20" stroke="var(--border-light)" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="30" y1="70" x2="480" y2="70" stroke="var(--border-light)" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="30" y1="120" x2="480" y2="120" stroke="var(--border-light)" strokeWidth="0.5" strokeDasharray="4 4" />
              <line x1="30" y1="170" x2="480" y2="170" stroke="var(--border-light)" strokeWidth="1" />

              {/* Data points/bars */}
              {chartData.map((d, index) => {
                const x = 50 + index * 60;
                
                // Heights scaled to max 140px (from y=20 to y=160)
                const salesHeight = (d.sales / maxVal) * 140;
                const paymentsHeight = (d.payments / maxVal) * 140;

                const salesY = 160 - salesHeight;
                const paymentsY = 160 - paymentsHeight;

                return (
                  <g key={index} className="chart-bar-group">
                    {/* Sales Bar (Emerald) */}
                    <rect
                      x={x}
                      y={salesY}
                      width="16"
                      height={Math.max(salesHeight, 2)}
                      rx="3"
                      fill="var(--primary)"
                      opacity="0.85"
                      style={{ cursor: 'pointer', transition: 'all 0.3s' }}
                      onMouseEnter={(e) => setHoveredData({
                        x: e.clientX,
                        y: e.clientY - 40,
                        label: `${d.day} Sales`,
                        value: `₹${d.sales}`
                      })}
                      onMouseLeave={() => setHoveredData(null)}
                    />
                    
                    {/* Payments Bar (Orange/Gold) */}
                    <rect
                      x={x + 20}
                      y={paymentsY}
                      width="16"
                      height={Math.max(paymentsHeight, 2)}
                      rx="3"
                      fill="var(--accent-gold)"
                      opacity="0.85"
                      style={{ cursor: 'pointer', transition: 'all 0.3s' }}
                      onMouseEnter={(e) => setHoveredData({
                        x: e.clientX,
                        y: e.clientY - 40,
                        label: `${d.day} Payments`,
                        value: `₹${d.payments}`
                      })}
                      onMouseLeave={() => setHoveredData(null)}
                    />

                    {/* Day Labels */}
                    <text x={x + 18} y="185" fill="var(--text-secondary)" fontSize="10" textAnchor="middle">
                      {d.day}
                    </text>
                  </g>
                );
              })}
            </svg>
            
            {/* Custom Tooltip */}
            {hoveredData && (
              <div 
                className="chart-tooltip" 
                style={{ 
                  display: 'block', 
                  left: `${hoveredData.x - 200}px`, 
                  top: `${hoveredData.y - 120}px`,
                  position: 'fixed',
                  zIndex: 100
                }}
              >
                <strong>{hoveredData.label}</strong>: {hoveredData.value}
              </div>
            )}
          </div>
          
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              Note: Settlements to Chief are recorded separately.
            </span>
            <button className="btn btn-secondary" onClick={() => setActiveTab('customers')}>
              View Customer Ledger <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div className="panel-header">
              <h3 className="panel-title">Quick Actions</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button className="btn btn-primary" onClick={() => setActiveTab('record-sale')} style={{ width: '100%' }}>
                <ShoppingBag size={18} /> Record New Sale
              </button>
              <button className="btn btn-secondary" onClick={() => setActiveTab('record-payment')} style={{ width: '100%', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--primary)' }}>
                <HandCoins size={18} /> Log Customer Payment
              </button>
              <button className="btn btn-secondary" onClick={() => setActiveTab('chief-settlement')} style={{ width: '100%' }}>
                <Briefcase size={18} /> Settle Money to Chief
              </button>
            </div>
          </div>

          <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Active Customers:</span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>{customers.length}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Outstanding Debtors:</span>
              <strong style={{ fontSize: '0.9rem', color: 'var(--danger)' }}>
                {customers.filter(c => c.outstandingBalance > 0).length}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity Ledger */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Recent Activity Log</h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Latest transactions across all customers</span>
        </div>
        
        {recentTransactions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No recent transactions.</div>
          </div>
        ) : (
          <div className="recent-list">
            {recentTransactions.map((tx) => {
              const customer = customers.find(c => c.id === tx.customerId);
              const customerName = customer ? customer.name : 'Unknown';
              
              let iconClass = 'recent-icon';
              let badgeColor = 'muted';
              let txLabel = '';
              let valPrefix = '';
              let symbol = '';

              if (tx.type === 'sale') {
                badgeColor = 'success';
                txLabel = `Sale: ${tx.itemName} x ${tx.quantity}`;
                valPrefix = '+';
                symbol = tx.discountAmount > 0 ? ' (Adjusted)' : '';
              } else if (tx.type === 'payment') {
                badgeColor = 'info';
                txLabel = `Payment: ${tx.paymentMethod} - ${tx.notes || 'No description'}`;
                valPrefix = '-';
              } else if (tx.type === 'settlement') {
                badgeColor = 'warning';
                txLabel = `Chief Settlement: ${tx.notes || 'Cash handed over'}`;
                valPrefix = '-';
              }

              return (
                <div key={tx.uid} className="recent-item">
                  <div className="recent-meta">
                    <span className={`badge ${badgeColor}`} style={{ width: '90px', justifyContent: 'center' }}>
                      {tx.type}
                    </span>
                    <div className="recent-details">
                      <h4>{tx.type === 'settlement' ? 'Chief Settlement' : customerName}</h4>
                      <p>{txLabel}{symbol}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div style={{ textAlign: 'right' }}>
                      <span 
                        className="recent-value" 
                        style={{ 
                          color: tx.type === 'sale' ? 'var(--text-primary)' : 'var(--primary)' 
                        }}
                      >
                        {valPrefix}₹{tx.amount.toFixed(2)}
                      </span>
                      {tx.discountAmount > 0 && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--accent-gold)' }}>
                          Reduced by ₹{tx.discountAmount.toFixed(2)}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: '80px', textAlign: 'right' }}>
                      {tx.date}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
