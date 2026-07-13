import React, { useState, useEffect } from 'react';
import { getCurrentTimeSlot } from '../utils/db';
import { 
  ShoppingBag, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  X, 
  Calendar, 
  Clock, 
  Users, 
  ChefHat,
  Tag
} from 'lucide-react';

export default function RecordSale({ 
  customers, 
  items = [], 
  onAddSale, 
  onDeleteSale,
  sales = [],
  clearPreselectedCustomer,
  showAlert,
  showConfirm
}) {
  // Main view states
  const getTodayDateStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState(getTodayDateStr());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('morning');
  const [copied, setCopied] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Modal form states
  const [formCustomerId, setFormCustomerId] = useState('');
  const [quantityInput, setQuantityInput] = useState('1');
  const [foodRows, setFoodRows] = useState([
    { presetId: '', customName: '', customPrice: '0.00' }
  ]);

  // Set default time slot on mount based on current hour
  useEffect(() => {
    const slot = getCurrentTimeSlot();
    setSelectedTimeSlot(slot);
  }, []);

  // Filter sales for the selected date and shift
  const activeSales = sales.filter(sale => 
    sale.date === selectedDate && sale.timeSlot === selectedTimeSlot
  );

  // Group sales by customer for display
  const groupedOrders = activeSales.reduce((acc, sale) => {
    const customer = customers.find(c => c.id === sale.customerId);
    const customerName = customer ? customer.name : 'Unknown Customer';
    
    if (!acc[sale.customerId]) {
      acc[sale.customerId] = {
        customerId: sale.customerId,
        customerName,
        phone: customer ? customer.phone : 'N/A',
        itemsList: [],
        totalCost: 0
      };
    }
    
    acc[sale.customerId].itemsList.push(sale);
    acc[sale.customerId].totalCost += sale.netTotal;
    return acc;
  }, {});

  const groupedOrdersList = Object.values(groupedOrders);

  // Aggregate chef quantities
  const chefSummary = activeSales.reduce((acc, sale) => {
    if (!acc[sale.itemName]) {
      acc[sale.itemName] = 0;
    }
    acc[sale.itemName] += sale.quantity;
    return acc;
  }, {});

  const chefSummaryList = Object.entries(chefSummary).map(([name, qty]) => ({
    name,
    quantity: qty
  }));

  // Build the copy-paste plain text format
  const getChefSummaryText = () => {
    if (chefSummaryList.length === 0) {
      return 'No items ordered for this shift.';
    }
    return chefSummaryList.map(item => `${item.name}: ${item.quantity}`).join('\n');
  };

  const handleCopyChefList = () => {
    const text = getChefSummaryText();
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Sync rows length in modal with quantity input
  const handleQuantityInputChange = (val) => {
    setQuantityInput(val);
    const parsedQty = parseInt(val) || 0;
    if (parsedQty <= 0) return;

    setFoodRows(prev => {
      const currentLength = prev.length;
      if (parsedQty > currentLength) {
        const additions = Array.from({ length: parsedQty - currentLength }, () => ({
          presetId: '',
          customName: '',
          customPrice: '0.00'
        }));
        return [...prev, ...additions];
      } else if (parsedQty < currentLength) {
        return prev.slice(0, parsedQty);
      }
      return prev;
    });
  };

  const handleRowChange = (index, field, value) => {
    setFoodRows(prev => prev.map((row, idx) => {
      if (idx === index) {
        const updatedRow = { ...row, [field]: value };
        if (field === 'presetId') {
          if (value && value !== 'custom') {
            const presetItem = items.find(item => item.id === value);
            if (presetItem) {
              updatedRow.customPrice = presetItem.defaultPrice.toFixed(2);
              updatedRow.customName = '';
            }
          } else {
            updatedRow.customPrice = '0.00';
            updatedRow.customName = '';
          }
        }
        return updatedRow;
      }
      return row;
    }));
  };

  // Sum modal row totals
  const calculatedFormTotal = foodRows.reduce((sum, row) => {
    if (row.presetId === 'custom') {
      return sum + (parseFloat(row.customPrice) || 0);
    } else if (row.presetId) {
      const presetItem = items.find(item => item.id === row.presetId);
      return sum + (presetItem ? presetItem.defaultPrice : 0);
    }
    return sum;
  }, 0);

  // Submit Modal order
  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!formCustomerId) {
      showAlert('Please select a customer.');
      return;
    }

    // Row validations
    for (let i = 0; i < foodRows.length; i++) {
      const row = foodRows[i];
      if (!row.presetId) {
        showAlert(`Please select food for line item #${i + 1}.`);
        return;
      }
      if (row.presetId === 'custom') {
        if (!row.customName.trim()) {
          showAlert(`Please specify custom food name for line item #${i + 1}.`);
          return;
        }
        const priceVal = parseFloat(row.customPrice);
        if (isNaN(priceVal) || priceVal < 0) {
          showAlert(`Please specify a valid price for the custom item on line item #${i + 1}.`);
          return;
        }
      }
    }

    // Submit individual lines
    foodRows.forEach(row => {
      let finalName = '';
      let finalPrice = 0;

      if (row.presetId === 'custom') {
        finalName = row.customName;
        finalPrice = parseFloat(row.customPrice) || 0;
      } else {
        const presetItem = items.find(item => item.id === row.presetId);
        if (presetItem) {
          finalName = presetItem.name;
          finalPrice = presetItem.defaultPrice;
        }
      }

      onAddSale({
        customerId: formCustomerId,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        itemName: finalName,
        quantity: 1,
        unitPrice: finalPrice,
        discountAmount: 0,
        discountReason: ''
      });
    });

    // Close and reset
    setShowAddModal(false);
    setFormCustomerId('');
    setQuantityInput('1');
    setFoodRows([{ presetId: '', customName: '', customPrice: '0.00' }]);
  };

  // Delete entire customer shift group
  const handleDeleteGroup = (salesList, customerName) => {
    showConfirm(`Remove all orders logged for ${customerName} during this shift?`, () => {
      salesList.forEach(sale => onDeleteSale(sale.id));
    });
  };

  return (
    <div className="record-sale-container">
      
      {/* Date & Shift Selectors Header bar */}
      <div className="panel" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          
          {/* Left Controls: Date input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={18} className="brand-icon" />
            <input 
              type="date" 
              className="form-control" 
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              style={{ width: '160px', padding: '0.5rem' }}
            />
          </div>

          {/* Center Shift Toggle (Radio styles) */}
          <div style={{ display: 'flex', background: 'var(--bg-input)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '0.25rem' }}>
            {['morning', 'noon', 'night'].map(shift => (
              <button
                key={shift}
                type="button"
                className={`btn ${selectedTimeSlot === shift ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedTimeSlot(shift)}
                style={{ 
                  padding: '0.4rem 1rem', 
                  fontSize: '0.8rem',
                  textTransform: 'capitalize',
                  border: 'none',
                  background: selectedTimeSlot === shift ? 'var(--primary)' : 'transparent',
                  color: selectedTimeSlot === shift ? '#000' : 'var(--text-secondary)'
                }}
              >
                {shift}
              </button>
            ))}
          </div>

          {/* Right Action: Add button */}
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={18} /> Add Customer Order
          </button>
        </div>
      </div>

      {/* Main Grid: Orders list vs Kitchen Summary */}
      <div className="section-grid sales-split">
        
        {/* Left Side: Active Shift Orders */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ textTransform: 'capitalize' }}>
              <Clock size={18} className="brand-icon" />
              {selectedTimeSlot} Deliveries List
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              ({groupedOrdersList.length} customers logged)
            </span>
          </div>

          {groupedOrdersList.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-text">No deliveries logged for this date and shift.</div>
              <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>Log First Delivery</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
              {groupedOrdersList.map(group => (
                <div key={group.customerId} style={{ 
                  background: 'rgba(255, 255, 255, 0.01)', 
                  border: '1px solid var(--border-light)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1.25rem' 
                }}>
                  {/* Customer Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px dashed var(--border-light)', paddingBottom: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{group.customerName}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>({group.phone})</span>
                    </div>
                    <button 
                      className="btn-icon-only btn-secondary" 
                      style={{ color: 'var(--danger)' }}
                      onClick={() => handleDeleteGroup(group.itemsList, group.customerName)}
                      title="Remove All Shift Deliveries"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* Items Sub-ledger */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {group.itemsList.map(sale => (
                      <div key={sale.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          - {sale.itemName} <span style={{ color: 'var(--text-muted)' }}>(x{sale.quantity})</span>
                        </span>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <span style={{ fontWeight: '500' }}>₹{sale.netTotal.toFixed(2)}</span>
                          <button 
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                            onClick={() => {
                              showConfirm('Delete this line item?', () => onDeleteSale(sale.id));
                            }}
                            title="Delete Item"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Total summary */}
                  <div style={{ textAlign: 'right', marginTop: '0.75rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-light)', fontSize: '0.9rem', fontWeight: '700' }}>
                    <span>Order Total: </span>
                    <span style={{ color: 'var(--primary)' }}>₹{group.totalCost.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Chef Summary Exporter */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: 'fit-content' }}>
          <div className="panel-header">
            <h3 className="panel-title">
              <ChefHat size={18} className="brand-icon" />
              Kitchen Chef's Summary
            </h3>
          </div>
          
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Consolidated counts of all food items ordered for the kitchen. Send this list directly to chefs.
          </p>

          {/* Copy-paste display box */}
          <div style={{ 
            background: '#070a12', 
            border: '1px solid var(--border-hover)', 
            borderRadius: 'var(--radius-md)', 
            padding: '1.25rem', 
            fontFamily: 'monospace', 
            whiteSpace: 'pre-wrap', 
            fontSize: '0.85rem',
            color: 'var(--text-primary)',
            position: 'relative',
            marginBottom: '1rem'
          }}>
            {getChefSummaryText()}
          </div>

          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={handleCopyChefList}
            disabled={chefSummaryList.length === 0}
            style={{ width: '100%', gap: '0.5rem', background: copied ? 'var(--primary-hover)' : 'var(--primary)' }}
          >
            {copied ? (
              <>
                <Check size={16} /> Copied Summary!
              </>
            ) : (
              <>
                <Copy size={16} /> Copy Chef List
              </>
            )}
          </button>
        </div>
      </div>

      {/* Add Order Dialog Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>
                Log Deliveries: {selectedTimeSlot.toUpperCase()} shift ({selectedDate})
              </h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleModalSubmit}>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                
                {/* Select Customer */}
                <div className="form-group">
                  <label className="form-label">Customer</label>
                  <select 
                    className="form-control"
                    value={formCustomerId}
                    onChange={e => setFormCustomerId(e.target.value)}
                    required
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.sort((a,b) => a.name.localeCompare(b.name)).map(cust => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name} {cust.outstandingBalance > 0 ? `(Owes ₹${cust.outstandingBalance.toFixed(2)})` : '(Settled)'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Foods count */}
                <div className="form-group">
                  <label className="form-label">Quantity of Foods Delivered</label>
                  <input 
                    type="number" 
                    className="form-control"
                    min="1"
                    max="20"
                    value={quantityInput}
                    onChange={e => handleQuantityInputChange(e.target.value)}
                    required
                  />
                </div>

                {/* Dynamic rows selector */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                  <label className="form-label">Line Items:</label>
                  {foodRows.map((row, idx) => (
                    <div key={idx} style={{ 
                      padding: '0.85rem', 
                      background: 'rgba(255,255,255,0.01)', 
                      border: '1px solid var(--border-light)', 
                      borderRadius: 'var(--radius-md)' 
                    }}>
                      <div className="form-row">
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Food Selection #{idx + 1}</label>
                          <select
                            className="form-control"
                            value={row.presetId}
                            onChange={e => handleRowChange(idx, 'presetId', e.target.value)}
                            required
                          >
                            <option value="">-- Choose Food --</option>
                            {items.map(item => (
                              <option key={item.id} value={item.id}>
                                {item.name} (₹{item.defaultPrice.toFixed(2)})
                              </option>
                            ))}
                            <option value="custom">-- Custom Item --</option>
                          </select>
                        </div>
                        
                        {row.presetId && row.presetId !== 'custom' && (
                          <div className="form-group" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                            <span className="form-label">Price</span>
                            <strong style={{ fontSize: '1rem' }}>₹{parseFloat(row.customPrice).toFixed(2)}</strong>
                          </div>
                        )}
                      </div>

                      {row.presetId === 'custom' && (
                        <div className="form-row" style={{ marginTop: '0.5rem', animation: 'scaleUp 0.15s ease-out' }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Custom Food Name</label>
                            <input 
                              type="text" 
                              className="form-control"
                              value={row.customName}
                              onChange={e => handleRowChange(idx, 'customName', e.target.value)}
                              required
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Price (₹)</label>
                            <input 
                              type="number" 
                              step="0.01"
                              min="0"
                              className="form-control"
                              value={row.customPrice}
                              onChange={e => handleRowChange(idx, 'customPrice', e.target.value)}
                              required
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Form total sum */}
                <div style={{ marginTop: '1.5rem', padding: '0.85rem', background: 'rgba(16, 185, 129, 0.03)', border: '1px dashed rgba(16, 185, 129, 0.2)', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', fontWeight: '700' }}>
                  <span>Order Total:</span>
                  <span style={{ color: 'var(--primary)' }}>₹{calculatedFormTotal.toFixed(2)}</span>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Deliveries
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
