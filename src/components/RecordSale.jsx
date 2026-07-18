import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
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
  ChefHat,
  Tag,
  Edit3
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

  // Modal form states (Inverted flow: select food first, then map customer quantities)
  const [isEditingFood, setIsEditingFood] = useState(false);
  const [modalPresetId, setModalPresetId] = useState('');
  const [modalCustomName, setModalCustomName] = useState('');
  const [modalCustomPrice, setModalCustomPrice] = useState('0.00');
  const [customerQuantities, setCustomerQuantities] = useState({}); // { [customerId]: quantity }
  const [originalOrdersMap, setOriginalOrdersMap] = useState({}); // { [customerId]: { saleId, quantity } }

  // Set default time slot on mount based on current hour
  useEffect(() => {
    const slot = getCurrentTimeSlot();
    setSelectedTimeSlot(slot);
  }, []);

  // Filter sales for the selected date and shift
  const activeSales = sales.filter(sale => 
    sale.date === selectedDate && sale.timeSlot === selectedTimeSlot
  );

  // Group active sales by food item for display (Food-Wise Grouping)
  const groupedSalesByFood = activeSales.reduce((acc, sale) => {
    const key = `${sale.itemName}_${sale.unitPrice}`;
    if (!acc[key]) {
      acc[key] = {
        itemName: sale.itemName,
        unitPrice: sale.unitPrice,
        orders: [],
        totalQty: 0,
        totalValue: 0
      };
    }
    const customer = customers.find(c => c.id === sale.customerId);
    const customerName = customer ? customer.name : 'Unknown Customer';
    
    acc[key].orders.push({
      id: sale.id,
      customerName,
      quantity: sale.quantity,
      netTotal: sale.netTotal
    });
    acc[key].totalQty += sale.quantity;
    acc[key].totalValue += sale.netTotal;
    return acc;
  }, {});

  const groupedFoodList = Object.values(groupedSalesByFood);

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

  // Reset modal state on open (Add New context)
  const handleOpenAddModal = () => {
    setIsEditingFood(false);
    setModalPresetId('');
    setModalCustomName('');
    setModalCustomPrice('0.00');
    setCustomerQuantities({});
    setOriginalOrdersMap({});
    setShowAddModal(true);
  };

  // Pre-populate modal states to edit a specific food group's order entries
  const handleEditFoodOrders = (group) => {
    setIsEditingFood(true);
    
    const presetItem = items.find(item => item.name === group.itemName && item.defaultPrice === group.unitPrice);
    if (presetItem) {
      setModalPresetId(presetItem.id);
      setModalCustomName('');
      setModalCustomPrice(presetItem.defaultPrice.toFixed(2));
    } else {
      setModalPresetId('custom');
      setModalCustomName(group.itemName);
      setModalCustomPrice(group.unitPrice.toFixed(2));
    }

    const quantities = {};
    const originalMap = {};

    group.orders.forEach(order => {
      const customer = customers.find(c => c.name === order.customerName);
      if (customer) {
        quantities[customer.id] = order.quantity;
        originalMap[customer.id] = {
          saleId: order.id,
          quantity: order.quantity
        };
      }
    });

    setCustomerQuantities(quantities);
    setOriginalOrdersMap(originalMap);
    setShowAddModal(true);
  };

  // Track selected food and auto-populate standard price
  const handleFoodSelectionChange = (presetId) => {
    setModalPresetId(presetId);
    if (presetId && presetId !== 'custom') {
      const presetItem = items.find(item => item.id === presetId);
      if (presetItem) {
        setModalCustomPrice(presetItem.defaultPrice.toFixed(2));
        setModalCustomName('');
      }
    } else {
      setModalCustomPrice('0.00');
      setModalCustomName('');
    }
  };

  // Single click checkbox/row toggles state (checked = 1, unchecked = 0)
  const handleCheckboxToggle = (custId) => {
    setCustomerQuantities(prev => {
      const currentQty = prev[custId] || 0;
      if (currentQty > 0) {
        return {
          ...prev,
          [custId]: 0
        };
      } else {
        return {
          ...prev,
          [custId]: 1
        };
      }
    });
  };

  // Increments quantity by 1
  const handleIncreaseQty = (custId) => {
    setCustomerQuantities(prev => ({
      ...prev,
      [custId]: (prev[custId] || 0) + 1
    }));
  };

  // Decreases quantity by 1 (unchecks if reaches 0)
  const handleDecreaseQty = (custId) => {
    setCustomerQuantities(prev => {
      const currentQty = prev[custId] || 0;
      const nextQty = Math.max(0, currentQty - 1);
      return {
        ...prev,
        [custId]: nextQty
      };
    });
  };

  // Submit Modal order (handles both insert and diff updates)
  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!modalPresetId) {
      showAlert('Please select a food item.');
      return;
    }

    let finalName = '';
    let finalPrice = 0;

    if (modalPresetId === 'custom') {
      if (!modalCustomName.trim()) {
        showAlert('Please specify custom food name.');
        return;
      }
      const priceVal = parseFloat(modalCustomPrice);
      if (isNaN(priceVal) || priceVal < 0) {
        showAlert('Please specify a valid price for the custom item.');
        return;
      }
      finalName = modalCustomName;
      finalPrice = priceVal;
    } else {
      const presetItem = items.find(item => item.id === modalPresetId);
      if (presetItem) {
        finalName = presetItem.name;
        finalPrice = presetItem.defaultPrice;
      }
    }

    const selectedEntries = Object.entries(customerQuantities).filter(([_, qty]) => qty > 0);
    if (selectedEntries.length === 0 && !isEditingFood) {
      showAlert('Please select at least one customer with a quantity greater than 0.');
      return;
    }

    if (isEditingFood) {
      // Calculate diff and apply changes
      customers.forEach(cust => {
        const original = originalOrdersMap[cust.id];
        const newQty = customerQuantities[cust.id] || 0;

        if (original) {
          // If customer was in list before
          if (newQty === 0) {
            onDeleteSale(original.saleId);
          } else if (newQty !== original.quantity) {
            // Delete old row and insert updated quantity row
            onDeleteSale(original.saleId);
            onAddSale({
              customerId: cust.id,
              date: selectedDate,
              timeSlot: selectedTimeSlot,
              itemName: finalName,
              quantity: newQty,
              unitPrice: finalPrice,
              discountAmount: 0,
              discountReason: ''
            });
          }
        } else {
          // If customer was NOT in list before but is added now
          if (newQty > 0) {
            onAddSale({
              customerId: cust.id,
              date: selectedDate,
              timeSlot: selectedTimeSlot,
              itemName: finalName,
              quantity: newQty,
              unitPrice: finalPrice,
              discountAmount: 0,
              discountReason: ''
            });
          }
        }
      });
    } else {
      // Add New context: insert logs directly
      selectedEntries.forEach(([custId, qty]) => {
        onAddSale({
          customerId: custId,
          date: selectedDate,
          timeSlot: selectedTimeSlot,
          itemName: finalName,
          quantity: qty,
          unitPrice: finalPrice,
          discountAmount: 0,
          discountReason: ''
        });
      });
    }

    // Close and reset
    setShowAddModal(false);
  };

  // Check if selected food is valid to render the customer list
  const isFoodConfigured = modalPresetId && 
    (modalPresetId !== 'custom' || (modalCustomName.trim() && parseFloat(modalCustomPrice) >= 0));

  return (
    <div className="record-sale-container">
      
      {/* Date & Shift Selectors Header bar */}
      <div className="panel record-sales-header-panel" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div className="record-sales-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          
          <div className="sales-header-controls-row" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Left Controls: Date input */}
            <div className="sales-header-date" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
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
            <div className="sales-header-shift" style={{ display: 'flex', background: 'var(--bg-input)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '0.25rem' }}>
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
          </div>

          {/* Right Action: Add button */}
          <button className="btn btn-primary sales-header-add-btn" onClick={handleOpenAddModal}>
            <Plus size={18} /> Add Customer Order
          </button>
        </div>
      </div>

      {/* Main Grid: Orders list vs Kitchen Summary */}
      <div className="section-grid sales-split">
        
        {/* Left Side: Active Shift Orders grouped by Food */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title" style={{ textTransform: 'capitalize' }}>
              <Clock size={18} className="brand-icon" />
              {selectedTimeSlot} Deliveries List
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              ({groupedFoodList.length} food items logged)
            </span>
          </div>

          {groupedFoodList.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-text">No deliveries logged for this date and shift.</div>
              <button className="btn btn-primary" onClick={handleOpenAddModal}>Log First Delivery</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
              {groupedFoodList.map(group => (
                <div key={`${group.itemName}_${group.unitPrice}`} style={{ 
                  background: 'rgba(255, 255, 255, 0.01)', 
                  border: '1px solid var(--border-light)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1.25rem' 
                }}>
                  {/* Food Item Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px dashed var(--border-light)', paddingBottom: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>{group.itemName}</strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>
                        (₹{group.unitPrice.toFixed(2)} each)
                      </span>
                    </div>
                    
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      {/* Edit Button */}
                      <button
                        className="btn-icon-only btn-secondary"
                        onClick={() => handleEditFoodOrders(group)}
                        title="Edit quantities and customers for this food"
                      >
                        <Edit3 size={15} />
                      </button>

                      {/* Delete entire group */}
                      <button 
                        className="btn-icon-only btn-secondary" 
                        style={{ color: 'var(--danger)' }}
                        onClick={() => {
                          showConfirm(`Remove all deliveries logged for ${group.itemName} in this shift?`, () => {
                            group.orders.forEach(order => onDeleteSale(order.id));
                          });
                        }}
                        title="Remove All Deliveries of This Item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Customers sub-list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {group.orders.sort((a,b) => a.customerName.localeCompare(b.customerName)).map(order => (
                      <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          - {order.customerName} <span style={{ color: 'var(--text-muted)' }}>(x{order.quantity})</span>
                        </span>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <span style={{ fontWeight: '500' }}>₹{order.netTotal.toFixed(2)}</span>
                          <button 
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                            onClick={() => {
                              showConfirm(`Delete order of ${group.itemName} for ${order.customerName}?`, () => onDeleteSale(order.id));
                            }}
                            title="Delete Order"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Food summary footer card */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-light)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>Total Qty: <strong>{group.totalQty}</strong></span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      Total Value: <span style={{ color: 'var(--primary)' }}>₹{group.totalValue.toFixed(2)}</span>
                    </span>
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

      {/* Add / Edit Order Dialog Modal */}
      {showAddModal && createPortal(
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px', width: '100%', maxHeight: '90vh' }}>
            <div className="modal-header">
              <h3>
                {isEditingFood ? 'Edit Deliveries' : 'Log Deliveries'}: {selectedTimeSlot.toUpperCase()} shift ({selectedDate})
              </h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleModalSubmit}>
              <div className="modal-body" style={{ overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
                
                {/* Food Selection */}
                <div className="form-group">
                  <label className="form-label">Food Selection</label>
                  <select
                    className="form-control"
                    value={modalPresetId}
                    onChange={e => handleFoodSelectionChange(e.target.value)}
                    required
                    disabled={isEditingFood}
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

                {/* Custom Food Fields */}
                {modalPresetId === 'custom' && (
                  <div className="form-row" style={{ marginTop: '0.5rem', marginBottom: '1rem', animation: 'scaleUp 0.15s ease-out' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Custom Food Name</label>
                      <input 
                        type="text" 
                        className="form-control"
                        placeholder="e.g. Parotta"
                        value={modalCustomName}
                        onChange={e => setModalCustomName(e.target.value)}
                        required
                        disabled={isEditingFood}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Price (₹)</label>
                      <input 
                        type="number" 
                        step="0.01"
                        min="0"
                        className="form-control"
                        placeholder="0.00"
                        value={modalCustomPrice}
                        onChange={e => setModalCustomPrice(e.target.value)}
                        required
                        disabled={isEditingFood}
                      />
                    </div>
                  </div>
                )}

                {/* Customers Selection Grid/List (Only shown after food selection is set) */}
                {isFoodConfigured ? (
                  <div style={{ marginTop: '1.25rem', animation: 'scaleUp 0.15s ease-out' }}>
                    <label className="form-label" style={{ marginBottom: '0.85rem' }}>
                      Select Customers & Quantities (Tap name/checkbox to select, use + and - controls to adjust):
                    </label>
                    <div 
                      className="modal-customer-grid"
                      style={{ 
                        maxHeight: '320px', 
                        overflowY: 'auto', 
                        border: '1px solid var(--border-light)', 
                        borderRadius: 'var(--radius-md)', 
                        padding: '0.75rem',
                        background: 'rgba(0, 0, 0, 0.2)'
                      }}
                    >
                      {customers.sort((a,b) => a.name.localeCompare(b.name)).map(cust => {
                        const qty = customerQuantities[cust.id] || 0;
                        return (
                          <div 
                            key={cust.id}
                            className={`customer-select-row ${qty > 0 ? 'selected' : ''}`}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.65rem 1rem',
                              background: qty > 0 ? 'rgba(16, 185, 129, 0.05)' : 'transparent',
                              border: qty > 0 ? '1px solid var(--primary)' : '1px solid var(--border-light)',
                              borderRadius: 'var(--radius-md)',
                              userSelect: 'none',
                              transition: 'var(--transition-fast)'
                            }}
                          >
                            {/* Checkbox + Name */}
                            <div 
                              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, cursor: 'pointer' }}
                              onClick={() => handleCheckboxToggle(cust.id)}
                            >
                              <input 
                                type="checkbox"
                                checked={qty > 0}
                                onChange={() => {}} // Controlled by div onClick trigger
                                style={{ cursor: 'pointer' }}
                              />
                              <span style={{ 
                                fontWeight: '600', 
                                color: qty > 0 ? 'var(--text-primary)' : 'var(--text-secondary)'
                              }}>
                                {cust.name}
                              </span>
                            </div>

                            {/* Qty Counter [-] qty [+] */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }} onClick={e => e.stopPropagation()}>
                              {qty > 0 && (
                                <div style={{ 
                                  display: 'flex', 
                                  alignItems: 'center', 
                                  gap: '0.5rem', 
                                  background: 'rgba(255,255,255,0.02)', 
                                  border: '1px solid var(--border-light)', 
                                  borderRadius: 'var(--radius-sm)', 
                                  padding: '0.15rem 0.35rem' 
                                }}>
                                  
                                  {/* Decrease Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleDecreaseQty(cust.id)}
                                    style={{ 
                                      width: '22px', 
                                      height: '22px', 
                                      padding: 0,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: 'var(--danger)',
                                      background: 'transparent',
                                      border: 'none',
                                      cursor: 'pointer',
                                      fontWeight: 'bold',
                                      fontSize: '1rem'
                                    }}
                                    title="Decrease Quantity"
                                  >
                                    -
                                  </button>

                                  {/* Qty Display */}
                                  <span style={{ 
                                    color: 'var(--primary)', 
                                    padding: '0 0.25rem',
                                    fontSize: '0.85rem',
                                    fontWeight: '700',
                                    minWidth: '16px',
                                    textAlign: 'center'
                                  }}>
                                    {qty}
                                  </span>

                                  {/* Increase Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleIncreaseQty(cust.id)}
                                    style={{ 
                                      width: '22px', 
                                      height: '22px', 
                                      padding: 0,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      color: 'var(--primary)',
                                      background: 'transparent',
                                      border: 'none',
                                      cursor: 'pointer',
                                      fontWeight: 'bold',
                                      fontSize: '1rem'
                                    }}
                                    title="Increase Quantity"
                                  >
                                    +
                                  </button>

                                </div>
                              )}
                            </div>

                          </div>
                        );
                      })}
                    </div>
                    
                    <div style={{ 
                      marginTop: '1rem', 
                      padding: '0.75rem', 
                      background: 'rgba(16, 185, 129, 0.03)', 
                      border: '1px dashed rgba(16, 185, 129, 0.2)', 
                      borderRadius: 'var(--radius-md)', 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      fontSize: '0.85rem',
                      fontWeight: '600'
                    }}>
                      <span>Selected Customers:</span>
                      <span style={{ color: 'var(--primary)' }}>
                        {Object.values(customerQuantities).filter(q => q > 0).length} logged
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="empty-state" style={{ marginTop: '1.25rem', padding: '2rem' }}>
                    Please select a food item to load the customer list.
                  </div>
                )}

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={!isFoodConfigured}
                >
                  {isEditingFood ? 'Save Changes' : 'Submit Deliveries'}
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
