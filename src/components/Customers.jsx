import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Search, 
  UserPlus, 
  Users,
  Phone, 
  Calendar, 
  FileText, 
  History, 
  Trash2, 
  X, 
  Edit3, 
  Plus, 
  ShoppingBag, 
  HandCoins,
  Sparkles,
  ClipboardList,
  CheckSquare,
  Square
} from 'lucide-react';

export default function Customers({ 
  customers, 
  sales = [], 
  payments = [], 
  onAddCustomer, 
  onUpdateCustomer, 
  onDeleteCustomer,
  onDeleteSale,
  onDeletePayment,
  onOpenQuickSale,
  onOpenQuickPayment,
  onUpdateSaleDiscount,
  onApplyBulkDiscount,
  showAlert,
  showConfirm
}) {
  const [search, setSearch] = useState('');
  const [filterDebtors, setFilterDebtors] = useState(false);
  
  // Modal states
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [activeProfileTab, setActiveProfileTab] = useState('purchases');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Post-arrival price adjustment states
  const [checkedSaleIds, setCheckedSaleIds] = useState([]);
  const [editingSale, setEditingSale] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  
  // Single edit form state
  const [singleDiscount, setSingleDiscount] = useState('');
  const [singleReason, setSingleReason] = useState('');
  
  // Bulk edit form state
  const [bulkDiscount, setBulkDiscount] = useState('');
  const [bulkReason, setBulkReason] = useState('');

  // Form states
  const [formData, setFormData] = useState({ name: '', phone: '' });

  // Filter customers
  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || 
                          c.phone.includes(search);
    const matchesDebtors = filterDebtors ? c.outstandingBalance > 0 : true;
    return matchesSearch && matchesDebtors;
  });

  const handleOpenAddModal = () => {
    setFormData({ name: '', phone: '' });
    setIsEditing(false);
    setShowAddModal(true);
  };

  const handleOpenEditModal = (customer) => {
    setFormData({ name: customer.name, phone: customer.phone });
    setIsEditing(customer.id);
    setShowAddModal(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (isEditing) {
      onUpdateCustomer(isEditing, formData.name, formData.phone);
    } else {
      onAddCustomer(formData.name, formData.phone);
    }
    setShowAddModal(false);
    
    // Refresh selected customer state if we are viewing the details
    if (selectedCustomer && selectedCustomer.id === isEditing) {
      setSelectedCustomer(prev => ({
        ...prev,
        name: formData.name,
        phone: formData.phone
      }));
    }
  };

  const handleDelete = (id) => {
    showConfirm("Are you sure you want to delete this customer? All their purchase and payment logs will be removed!", () => {
      onDeleteCustomer(id);
      if (selectedCustomer && selectedCustomer.id === id) {
        setSelectedCustomer(null);
      }
    });
  };

  const handleCallCustomer = (phone, name) => {
    if (!phone) {
      showAlert(`No phone number registered for ${name}.`);
      return;
    }
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
    } else {
      showAlert('This feature is only available on mobile phones.');
    }
  };

  // Get specific histories for the customer
  const customerSales = selectedCustomer 
    ? sales.filter(s => s.customerId === selectedCustomer.id).sort((a,b) => new Date(b.date) - new Date(a.date))
    : [];

  const customerPayments = selectedCustomer
    ? payments.filter(p => p.customerId === selectedCustomer.id).sort((a,b) => new Date(b.date) - new Date(a.date))
    : [];

  // Checkbox interactions
  const handleCheckSale = (saleId) => {
    setCheckedSaleIds(prev => 
      prev.includes(saleId) ? prev.filter(id => id !== saleId) : [...prev, saleId]
    );
  };

  const handleSelectAllSales = () => {
    if (checkedSaleIds.length === customerSales.length) {
      setCheckedSaleIds([]);
    } else {
      setCheckedSaleIds(customerSales.map(s => s.id));
    }
  };

  // Single discount modal trigger
  const handleOpenSingleDiscount = (sale) => {
    setEditingSale(sale);
    setSingleDiscount(sale.netTotal.toString());
    setSingleReason(sale.discountReason || '');
  };

  const handleSingleDiscountSubmit = (e) => {
    e.preventDefault();
    const newAmtVal = parseFloat(singleDiscount);
    if (isNaN(newAmtVal) || newAmtVal < 0) {
      showAlert('New amount must be ₹0 or greater.');
      return;
    }

    const baseCost = editingSale.quantity * editingSale.unitPrice;
    const discountVal = baseCost - newAmtVal;

    if (discountVal !== 0 && !singleReason.trim()) {
      showAlert('Please specify a reason for the price adjustment.');
      return;
    }

    onUpdateSaleDiscount(editingSale.id, discountVal, singleReason);
    setEditingSale(null);
    
    // Refresh parent customer metrics in current view
    if (selectedCustomer) {
      const updatedCust = customers.find(c => c.id === selectedCustomer.id);
      if (updatedCust) setSelectedCustomer(updatedCust);
    }
  };

  const handleOpenBulkModal = () => {
    const selectedSales = sales.filter(s => checkedSaleIds.includes(s.id));
    const currentNetTotal = selectedSales.reduce((acc, s) => acc + s.netTotal, 0);
    setBulkDiscount(currentNetTotal.toString());
    setBulkReason('');
    setShowBulkModal(true);
  };

  // Bulk discount trigger
  const handleBulkDiscountSubmit = (e) => {
    e.preventDefault();
    const newTotalAmt = parseFloat(bulkDiscount);
    if (isNaN(newTotalAmt) || newTotalAmt < 0) {
      showAlert('New total amount must be ₹0 or greater.');
      return;
    }

    const selectedSales = sales.filter(s => checkedSaleIds.includes(s.id));
    const totalBaseCost = selectedSales.reduce((acc, s) => acc + (s.quantity * s.unitPrice), 0);
    const totalAdjustment = totalBaseCost - newTotalAmt;

    if (totalAdjustment !== 0 && !bulkReason.trim()) {
      showAlert('Please select or specify a reason for the price adjustment.');
      return;
    }

    onApplyBulkDiscount(checkedSaleIds, totalAdjustment, bulkReason);
    setCheckedSaleIds([]);
    setShowBulkModal(false);
    setBulkDiscount('');
    setBulkReason('');

    // Refresh parent customer metrics in current view
    if (selectedCustomer) {
      const updatedCust = customers.find(c => c.id === selectedCustomer.id);
      if (updatedCust) setSelectedCustomer(updatedCust);
    }
  };

  const selectedSalesSummaryTotal = sales
    .filter(s => checkedSaleIds.includes(s.id))
    .reduce((acc, s) => acc + (s.quantity * s.unitPrice), 0);

  return (
    <div className="customers-container">
      {/* Search and Filters Header */}
      <div className="customers-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="customers-filter-group" style={{ display: 'flex', gap: '1rem', flex: 1, minWidth: '280px' }}>
          <div className="search-bar-container customers-search-bar" style={{ flex: 1, marginBottom: 0 }}>
            <Search className="search-bar-icon" size={18} />
            <input 
              type="text" 
              className="form-control search-bar" 
              placeholder="Search customers by name or phone..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        
        <div className="customers-actions-row" style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className={`btn customers-filter-btn ${filterDebtors ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterDebtors(!filterDebtors)}
            style={{ whiteSpace: 'nowrap' }}
          >
            {filterDebtors ? 'Showing Debtors Only' : 'Filter by Debtors'}
          </button>
          
          <button className="btn btn-primary customers-add-btn" onClick={handleOpenAddModal}>
            <UserPlus size={18} /> Add Customer
          </button>
        </div>
      </div>

      {/* Customers List Table */}
      {filteredCustomers.length === 0 ? (
        <div className="panel empty-state">
          <div className="empty-state-icon"><Users size={48} /></div>
          <div className="empty-state-text">No customers found matching your criteria.</div>
          <button className="btn btn-primary" onClick={handleOpenAddModal}>Add New Customer</button>
        </div>
      ) : (
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrapper">
            <table className="data-table" style={{ minWidth: '750px' }}>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Sl. No.</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Total Bought</th>
                  <th>Paid</th>
                  <th>Outstanding</th>
                  <th style={{ textAlign: 'right', minWidth: '130px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.sort((a,b) => a.name.localeCompare(b.name)).map((customer, index) => {
                  const isDebtor = customer.outstandingBalance > 0;
                  const paid = customer.totalPurchased - customer.outstandingBalance;
                  return (
                    <tr key={customer.id}>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>
                        {index + 1}
                      </td>
                      <td>
                        <span
                          className="clickable-customer-name"
                          onClick={() => {
                            setSelectedCustomer(customer);
                            setActiveProfileTab('purchases');
                            setCheckedSaleIds([]);
                          }}
                          style={{ 
                            color: 'var(--primary)', 
                            fontWeight: '600', 
                            cursor: 'pointer'
                          }}
                        >
                          {customer.name}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {customer.phone || 'N/A'}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        ₹{customer.totalPurchased.toFixed(2)}
                      </td>
                      <td style={{ color: 'var(--success)', whiteSpace: 'nowrap' }}>
                        ₹{paid.toFixed(2)}
                      </td>
                      <td style={{ 
                        color: isDebtor ? 'var(--danger)' : 'var(--primary)', 
                        fontWeight: '600',
                        whiteSpace: 'nowrap'
                      }}>
                        ₹{customer.outstandingBalance.toFixed(2)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          {/* Call Button */}
                          <button 
                            className="btn-icon-only btn-secondary" 
                            style={{ color: 'var(--primary)' }}
                            onClick={() => handleCallCustomer(customer.phone, customer.name)}
                            title={`Call ${customer.name}`}
                          >
                            <Phone size={14} />
                          </button>
                          
                          {/* Edit Button */}
                          <button 
                            className="btn-icon-only btn-secondary" 
                            onClick={() => handleOpenEditModal(customer)}
                            title="Edit customer details"
                          >
                            <Edit3 size={14} />
                          </button>
                          
                          {/* Delete Button */}
                          <button 
                            className="btn-icon-only btn-secondary" 
                            style={{ color: 'var(--danger)' }}
                            onClick={() => handleDelete(customer.id)}
                            title="Delete customer"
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
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {showAddModal && createPortal(
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>{isEditing ? 'Edit Customer' : 'Add New Customer'}</h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Enter customer name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number (Optional)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. +91 98765 43210"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {isEditing ? 'Save Changes' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Customer Profile Ledger Modal */}
      {selectedCustomer && createPortal(
        <div className="modal-overlay" onClick={() => setSelectedCustomer(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>{selectedCustomer.name}</h2>
                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span><Phone size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> {selectedCustomer.phone}</span>
                  <span><Calendar size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Registered: {selectedCustomer.createdAt}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary btn-icon-only" onClick={() => handleOpenEditModal(selectedCustomer)} title="Edit Customer Details">
                  <Edit3 size={16} />
                </button>
                <button className="btn btn-danger btn-icon-only" onClick={() => handleDelete(selectedCustomer.id)} title="Delete Customer">
                  <Trash2 size={16} />
                </button>
                <button className="btn btn-secondary btn-icon-only" onClick={() => setSelectedCustomer(null)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="modal-body">
              {/* Financial Profile Header Cards */}
              <div className="details-summary">
                <div className="details-summary-item">
                  <span className="details-summary-label">Outstanding Due</span>
                  <span 
                    className="details-summary-value" 
                    style={{ color: selectedCustomer.outstandingBalance > 0 ? 'var(--danger)' : 'var(--primary)' }}
                  >
                    ₹{selectedCustomer.outstandingBalance.toFixed(2)}
                  </span>
                </div>
                <div className="details-summary-item">
                  <span className="details-summary-label">Total Purchased</span>
                  <span className="details-summary-value">₹{selectedCustomer.totalPurchased.toFixed(2)}</span>
                </div>
                <div className="details-summary-item">
                  <span className="details-summary-label">Total Paid</span>
                  <span className="details-summary-value" style={{ color: 'var(--primary)' }}>
                    ₹{selectedCustomer.totalPaid.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Tab Navigation */}
              <div className="detail-tabs">
                <button 
                  className={`detail-tab ${activeProfileTab === 'purchases' ? 'active' : ''}`}
                  onClick={() => setActiveProfileTab('purchases')}
                >
                  <ShoppingBag size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Food Bought History ({customerSales.length})
                </button>
                <button 
                  className={`detail-tab ${activeProfileTab === 'payments' ? 'active' : ''}`}
                  onClick={() => setActiveProfileTab('payments')}
                >
                  <History size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Payment History ({customerPayments.length})
                </button>
              </div>

              {/* Tab Contents */}
              {activeProfileTab === 'purchases' ? (
                <div>
                  {/* Action Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <h3 style={{ fontSize: '1rem', marginBottom: 0 }}>Purchase Register</h3>
                      {customerSales.length > 0 && (
                        <button 
                          className="btn btn-secondary" 
                          onClick={handleSelectAllSales}
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        >
                          {checkedSaleIds.length === customerSales.length ? 'Deselect All' : 'Select All'}
                        </button>
                      )}
                    </div>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => {
                        onOpenQuickSale(selectedCustomer.id);
                        setSelectedCustomer(null);
                      }}
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    >
                      <Plus size={14} /> Record Food Sale
                    </button>
                  </div>

                  {/* Bulk Adjustments Floating Banner */}
                  {checkedSaleIds.length > 0 && (
                    <div style={{ 
                      background: 'rgba(245, 158, 11, 0.05)', 
                      border: '1px solid rgba(245, 158, 11, 0.2)', 
                      padding: '0.75rem 1rem', 
                      borderRadius: 'var(--radius-md)', 
                      marginBottom: '1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      animation: 'scaleUp 0.15s ease-out'
                    }}>
                      <div style={{ fontSize: '0.85rem', color: 'var(--accent-gold)' }}>
                        <strong>{checkedSaleIds.length} orders selected</strong> (Base value: ₹{selectedSalesSummaryTotal.toFixed(2)})
                      </div>
                      <button 
                        className="btn btn-primary" 
                        onClick={handleOpenBulkModal}
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', background: 'var(--accent-gold)', color: '#000' }}
                      >
                        <Sparkles size={13} /> Apply Bulk Adjustment
                      </button>
                    </div>
                  )}
                  
                  {customerSales.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                      <div className="empty-state-text">No purchases found for this customer.</div>
                    </div>
                  ) : (
                    <div className="table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th style={{ width: '40px' }}></th>
                            <th style={{ whiteSpace: 'nowrap' }}>Date</th>
                            <th>Food Item</th>
                            <th>Qty</th>
                            <th>Unit Price</th>
                            <th>Total Cost</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customerSales.map(sale => {
                            const isChecked = checkedSaleIds.includes(sale.id);
                            return (
                              <tr key={sale.id} style={{ background: isChecked ? 'rgba(245, 158, 11, 0.02)' : 'transparent' }}>
                                <td>
                                  <div 
                                    onClick={() => handleCheckSale(sale.id)} 
                                    style={{ cursor: 'pointer', display: 'inline-flex', color: isChecked ? 'var(--accent-gold)' : 'var(--text-muted)' }}
                                  >
                                    {isChecked ? <CheckSquare size={16} /> : <Square size={16} />}
                                  </div>
                                </td>
                                <td style={{ whiteSpace: 'nowrap' }}>{sale.date}</td>
                                <td>
                                  <strong style={{ color: 'var(--text-primary)' }}>{sale.itemName}</strong>
                                  {sale.discountAmount > 0 && (
                                    <div>
                                      <span className="adjustment-banner">
                                        <Sparkles size={10} />
                                        Adjusted -₹{sale.discountAmount.toFixed(2)} ({sale.discountReason})
                                      </span>
                                    </div>
                                  )}
                                </td>
                                <td>{sale.quantity}</td>
                                <td>₹{sale.unitPrice.toFixed(2)}</td>
                                <td>
                                  <strong style={{ textDecoration: sale.discountAmount > 0 ? 'line-through' : 'none', color: sale.discountAmount > 0 ? 'var(--text-muted)' : 'inherit', fontSize: sale.discountAmount > 0 ? '0.8rem' : '0.9rem' }}>
                                    ₹{(sale.quantity * sale.unitPrice).toFixed(2)}
                                  </strong>
                                  {sale.discountAmount > 0 && (
                                    <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                                      ₹{sale.netTotal.toFixed(2)}
                                    </div>
                                  )}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <div style={{ display: 'inline-flex', gap: '0.25rem' }}>
                                    <button 
                                      className="btn-icon-only btn-secondary" 
                                      style={{ color: 'var(--accent-gold)', padding: '0.2rem' }}
                                      onClick={() => handleOpenSingleDiscount(sale)}
                                      title="Adjust Price (Discount)"
                                    >
                                      <Sparkles size={14} />
                                    </button>
                                    <button 
                                      className="btn-icon-only btn-secondary" 
                                      style={{ color: 'var(--danger)', padding: '0.2rem' }}
                                      onClick={() => {
                                        showConfirm('Delete this purchase record? Outstanding balance will recalculate.', () => {
                                          onDeleteSale(sale.id);
                                        });
                                      }}
                                      title="Delete Purchase"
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
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontSize: '1rem' }}>Payment Register</h3>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => {
                        onOpenQuickPayment(selectedCustomer.id);
                        setSelectedCustomer(null);
                      }}
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                    >
                      <Plus size={14} /> Log Customer Payment
                    </button>
                  </div>

                  {customerPayments.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem 1rem' }}>
                      <div className="empty-state-text">No payments recorded for this customer.</div>
                    </div>
                  ) : (
                    <div className="table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Amount Paid</th>
                            <th>Notes/Reference</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customerPayments.map(pay => (
                            <tr key={pay.id}>
                              <td>{pay.date}</td>
                              <td style={{ color: 'var(--primary)', fontWeight: '600' }}>
                                ₹{pay.amount.toFixed(2)}
                              </td>
                              <td style={{ color: 'var(--text-secondary)', fontStyle: pay.notes ? 'normal' : 'italic' }}>
                                {pay.notes || 'None'}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button 
                                  className="btn-icon-only btn-secondary" 
                                  style={{ color: 'var(--danger)', padding: '0.2rem' }}
                                  onClick={() => {
                                    showConfirm('Delete this payment record? Outstanding balance will recalculate.', () => {
                                      onDeletePayment(pay.id);
                                    });
                                  }}
                                  title="Delete Payment"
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
              )}
            </div>
            
          </div>
        </div>,
        document.body
      )}

      {/* Individual Order Price Adjustment Modal */}
      {editingSale && createPortal(
        <div className="modal-overlay" onClick={() => setEditingSale(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Adjust Price</h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setEditingSale(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSingleDiscountSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                    <span>Item:</span>
                    <strong>{editingSale.itemName}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                    <span>Quantity:</span>
                    <span>{editingSale.quantity}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <span>Original Price:</span>
                    <strong>₹{(editingSale.quantity * editingSale.unitPrice).toFixed(2)}</strong>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">New Amount (₹)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    className="form-control"
                    placeholder="0.00"
                    value={singleDiscount}
                    onChange={e => setSingleDiscount(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason for Adjustment</label>
                  <select
                    className="form-control"
                    value={singleReason}
                    onChange={e => setSingleReason(e.target.value)}
                    required={parseFloat(singleDiscount) !== (editingSale.quantity * editingSale.unitPrice)}
                  >
                    <option value="">-- Select Reason --</option>
                    <option value="Damaged/Spoiled Goods">Damaged/Spoiled Goods</option>
                    <option value="Expiry adjustment">Expiry adjustment</option>
                    <option value="Bulk Purchase Adjustment">Bulk Purchase Adjustment</option>
                    <option value="Loyalty/Regular Buyer Adjustment">Loyalty/Regular Buyer Adjustment</option>
                    <option value="Special adjustment / Waiver">Special adjustment / Waiver</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingSale(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Adjustments
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Set Price Adjustment Modal */}
      {showBulkModal && createPortal(
        <div className="modal-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3>Bulk Price Adjustment</h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setShowBulkModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleBulkDiscountSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span>Selected Deliveries:</span>
                    <strong>{checkedSaleIds.length}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Total Standard Value:</span>
                    <strong>₹{selectedSalesSummaryTotal.toFixed(2)}</strong>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem', display: 'block' }}>
                    Note: The new total amount entered below will be distributed proportionally across all selected orders based on their values.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">New Total Amount (₹)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    className="form-control"
                    placeholder="0.00"
                    value={bulkDiscount}
                    onChange={e => setBulkDiscount(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Reason for Adjustment</label>
                  <select
                    className="form-control"
                    value={bulkReason}
                    onChange={e => setBulkReason(e.target.value)}
                    required
                  >
                    <option value="">-- Select Reason --</option>
                    <option value="Damaged/Spoiled Goods">Damaged/Spoiled Goods</option>
                    <option value="Expiry adjustment">Expiry adjustment</option>
                    <option value="Bulk Purchase Adjustment">Bulk Purchase Adjustment</option>
                    <option value="Loyalty/Regular Buyer Adjustment">Loyalty/Regular Buyer Adjustment</option>
                    <option value="Other / Special Waiver">Other / Special Waiver</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBulkModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Apply Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
