import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Calendar, 
  History, 
  AlertTriangle,
  Search,
  ArrowLeft
} from 'lucide-react';

export default function CustomerPortal({ 
  customers, 
  sales, 
  payments, 
  onBackToLogin 
}) {
  const [activeTab, setActiveTab] = useState('customers');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Filtered customers for Customer Tab
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [customers, searchQuery]);

  // 2. Group sales by combined date + time slot for Order Journal
  const groupedSales = useMemo(() => {
    const groups = {};
    sales.forEach(sale => {
      const key = `${sale.date}_${sale.timeSlot}`;
      if (!groups[key]) {
        groups[key] = {
          date: sale.date,
          timeSlot: sale.timeSlot,
          orders: []
        };
      }
      // Find customer name
      const customer = customers.find(c => c.id === sale.customerId);
      groups[key].orders.push({
        ...sale,
        customerName: customer ? customer.name : 'Unknown'
      });
    });

    // Sort groups descending by date
    return Object.values(groups).sort((a, b) => {
      if (a.date !== b.date) {
        return new Date(b.date) - new Date(a.date);
      }
      // morning < noon < night
      const slots = { morning: 1, noon: 2, night: 3 };
      return slots[b.timeSlot] - slots[a.timeSlot];
    });
  }, [sales, customers]);

  // 3. Payment history list with customer names
  const paymentHistory = useMemo(() => {
    return payments.map(pay => {
      const customer = customers.find(c => c.id === pay.customerId);
      return {
        ...pay,
        customerName: customer ? customer.name : 'Unknown'
      };
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [payments, customers]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#080c14', color: 'var(--text-primary)' }}>
      {/* Top Header */}
      <header style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--border-light)',
        background: 'var(--bg-card)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '0.5px', color: 'var(--text-primary)' }}>
            🥬 VFood Customer Portal
          </span>
        </div>
        <button 
          className="btn btn-secondary" 
          onClick={onBackToLogin}
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={16} /> Admin Login
        </button>
      </header>

      {/* Main Body */}
      <div style={{ flex: 1, padding: '1.5rem', maxWidth: '1200px', width: '100%', margin: '0 auto' }}>
        
        {/* Navigation Tabs */}
        <div className="detail-tabs" style={{ marginBottom: '1.5rem' }}>
          <button 
            className={`detail-tab ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => setActiveTab('customers')}
          >
            <Users size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Customers Overview
          </button>
          <button 
            className={`detail-tab ${activeTab === 'journal' ? 'active' : ''}`}
            onClick={() => setActiveTab('journal')}
          >
            <Calendar size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Order Journal
          </button>
          <button 
            className={`detail-tab ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            <History size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
            Payment History
          </button>
        </div>

        {/* Tab 1: Customers Overview */}
        {activeTab === 'customers' && (
          <div className="panel animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>Outstanding Ledger</h3>
              <div className="search-bar-container" style={{ margin: 0, width: '100%', maxWidth: '300px' }}>
                <Search className="search-bar-icon" size={16} />
                <input 
                  type="text" 
                  className="form-control search-bar" 
                  placeholder="Search your name..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ height: '36px', paddingLeft: '2.5rem' }}
                />
              </div>
            </div>

            <div className="table-wrapper">
              <table className="data-table" style={{ minWidth: '600px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Sl No</th>
                    <th>Name</th>
                    <th style={{ textAlign: 'right' }}>Total Bought</th>
                    <th style={{ textAlign: 'right' }}>Paid</th>
                    <th style={{ textAlign: 'right' }}>Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">No customers found matching search query.</td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust, idx) => (
                      <tr key={cust.id}>
                        <td>{idx + 1}</td>
                        <td style={{ fontWeight: '600' }}>{cust.name}</td>
                        <td style={{ textAlign: 'right' }}>₹{cust.totalPurchased?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', color: 'var(--primary)' }}>₹{cust.totalPaid?.toFixed(2)}</td>
                        <td style={{ 
                          textAlign: 'right', 
                          fontWeight: '700',
                          color: cust.outstandingBalance > 0 ? 'var(--danger)' : 'var(--primary)'
                        }}>
                          ₹{cust.outstandingBalance?.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Order Journal */}
        {activeTab === 'journal' && (
          <div className="recent-list">
            {groupedSales.length === 0 ? (
              <div className="panel empty-state">No orders logged in the system.</div>
            ) : (
              groupedSales.map(group => (
                <div key={`${group.date}_${group.timeSlot}`} className="panel" style={{ marginBottom: '1rem', padding: '1.25rem' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    borderBottom: '1px solid var(--border-light)',
                    paddingBottom: '0.5rem',
                    marginBottom: '0.75rem'
                  }}>
                    <span style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--primary)' }}>
                      {new Date(group.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <span className="badge info" style={{ textTransform: 'capitalize' }}>
                      {group.timeSlot}
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {group.orders.map(order => (
                      <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', padding: '0.25rem 0' }}>
                        <div>
                          <span style={{ fontWeight: '600', marginRight: '0.5rem' }}>{order.customerName}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>bought {order.itemName} (x{order.quantity})</span>
                        </div>
                        <span style={{ fontWeight: '600' }}>₹{order.netTotal?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Payment History */}
        {activeTab === 'payments' && (
          <div className="panel animate-fade-in">
            {/* Custom Warning message */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.75rem', 
              background: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid var(--danger)', 
              borderRadius: 'var(--radius-md)', 
              padding: '1rem', 
              marginBottom: '1.5rem',
              color: 'var(--danger)'
            }}>
              <AlertTriangle size={20} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>
                Tell Vijil to Update if the Payment is not visible
              </span>
            </div>

            <div className="table-wrapper">
              <table className="data-table" style={{ minWidth: '600px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Sl No</th>
                    <th>Date & Time</th>
                    <th>Customer Name</th>
                    <th style={{ textAlign: 'right' }}>Amount Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentHistory.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">No payments logged in the system.</td>
                    </tr>
                  ) : (
                    paymentHistory.map((pay, idx) => (
                      <tr key={pay.id}>
                        <td>{idx + 1}</td>
                        <td>
                          {new Date(pay.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                          <span style={{ textTransform: 'capitalize', marginLeft: '6px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                            ({pay.timeSlot})
                          </span>
                        </td>
                        <td style={{ fontWeight: '600' }}>{pay.customerName}</td>
                        <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--primary)' }}>
                          ₹{pay.amount?.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
