import React, { useState, useEffect } from 'react';
import { db } from './utils/db';
import Customers from './components/Customers';
import RecordSale from './components/RecordSale';
import RecordPayment from './components/RecordPayment';
import ChiefSettlements from './components/ChiefSettlements';
import ManageItems from './components/ManageItems';
import { 
  Users, 
  ShoppingBag, 
  HandCoins, 
  Briefcase,
  Layers,
  Tag
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('record-sale'); 
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [payments, setPayments] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ totalOutstanding: 0, totalCollected: 0, totalSettledToChief: 0, cashOnHand: 0, totalOwedToChief: 0 });
  const [preselectedCustomerId, setPreselectedCustomerId] = useState(null);
  
  // Loading and error states
  const [isLoading, setIsLoading] = useState(true);
  const [dbError, setDbError] = useState(null);

  // Premium custom dialog state
  const [dialog, setDialog] = useState({
    isOpen: false,
    type: 'alert', // 'alert' | 'confirm'
    message: '',
    onConfirm: null
  });

  const showAlert = (message) => {
    setDialog({
      isOpen: true,
      type: 'alert',
      message,
      onConfirm: null
    });
  };

  const showConfirm = (message, onConfirm) => {
    setDialog({
      isOpen: true,
      type: 'confirm',
      message,
      onConfirm
    });
  };

  const closeDialog = () => {
    setDialog(prev => ({ ...prev, isOpen: false }));
  };

  const handleDialogConfirm = () => {
    if (dialog.onConfirm) {
      dialog.onConfirm();
    }
    closeDialog();
  };

  // Load database tables on mount
  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = async () => {
    try {
      setDbError(null);
      const [rawCust, rawSales, rawPayments, rawSettlements, rawItems] = await Promise.all([
        db.getCustomers(),
        db.getSales(),
        db.getPayments(),
        db.getSettlements(),
        db.getItems()
      ]);

      const sumInfo = db.calculateSummary(rawCust, rawSales, rawPayments, rawSettlements);
      
      setCustomers(sumInfo.customersWithBalances);
      setSales(rawSales);
      setPayments(rawPayments);
      setSettlements(rawSettlements);
      setItems(rawItems);
      setSummary({
        totalOutstanding: sumInfo.totalOutstanding,
        totalCollected: sumInfo.totalCollected,
        totalSettledToChief: sumInfo.totalSettledToChief,
        cashOnHand: sumInfo.cashOnHand,
        totalOwedToChief: sumInfo.totalOwedToChief
      });
    } catch (err) {
      console.error('Supabase fetch error:', err);
      setDbError(err.message || 'Failed to connect to Supabase database. Please check your URL and API Keys.');
    } finally {
      setIsLoading(false);
    }
  };

  // Customer handlers
  const handleAddCustomer = async (name, phone) => {
    try {
      setIsLoading(true);
      await db.addCustomer(name, phone);
      await refreshData();
    } catch (err) {
      showAlert(`Error adding customer: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleUpdateCustomer = async (id, name, phone) => {
    try {
      setIsLoading(true);
      await db.updateCustomer(id, name, phone);
      await refreshData();
    } catch (err) {
      showAlert(`Error updating customer: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleDeleteCustomer = async (id) => {
    try {
      setIsLoading(true);
      await db.deleteCustomer(id);
      await refreshData();
    } catch (err) {
      showAlert(`Error deleting customer: ${err.message}`);
      setIsLoading(false);
    }
  };

  // Food Item Preset handlers
  const handleAddItem = async (name, price) => {
    try {
      setIsLoading(true);
      await db.addItem(name, price);
      await refreshData();
    } catch (err) {
      showAlert(`Error adding item: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleUpdateItem = async (id, name, price) => {
    try {
      setIsLoading(true);
      await db.updateItem(id, name, price);
      await refreshData();
    } catch (err) {
      showAlert(`Error updating item: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      setIsLoading(true);
      await db.deleteItem(id);
      await refreshData();
    } catch (err) {
      showAlert(`Error deleting item: ${err.message}`);
      setIsLoading(false);
    }
  };

  // Sale/Delivery handlers
  const handleAddSale = async (saleData) => {
    try {
      setIsLoading(true);
      await db.addSale(saleData);
      await refreshData();
    } catch (err) {
      showAlert(`Error logging delivery: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleDeleteSale = async (id) => {
    try {
      setIsLoading(true);
      await db.deleteSale(id);
      await refreshData();
    } catch (err) {
      showAlert(`Error removing delivery: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleUpdateSaleDiscount = async (saleId, discountAmount, reason) => {
    try {
      setIsLoading(true);
      await db.updateSaleDiscount(saleId, discountAmount, reason);
      await refreshData();
    } catch (err) {
      showAlert(`Error adjusting price: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleApplyBulkDiscount = async (saleIds, totalDiscount, reason) => {
    try {
      setIsLoading(true);
      await db.applyBulkDiscount(saleIds, totalDiscount, reason);
      await refreshData();
    } catch (err) {
      showAlert(`Error applying bulk discount: ${err.message}`);
      setIsLoading(false);
    }
  };

  // Payment handlers
  const handleAddPayment = async (paymentData) => {
    try {
      setIsLoading(true);
      await db.addPayment(paymentData);
      await refreshData();
    } catch (err) {
      showAlert(`Error saving payment: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleDeletePayment = async (id) => {
    try {
      setIsLoading(true);
      await db.deletePayment(id);
      await refreshData();
    } catch (err) {
      showAlert(`Error removing payment: ${err.message}`);
      setIsLoading(false);
    }
  };

  // Chief Settlement handlers
  const handleAddSettlement = async (settlementData) => {
    try {
      setIsLoading(true);
      await db.addSettlement(settlementData);
      await refreshData();
    } catch (err) {
      showAlert(`Error submitting payout: ${err.message}`);
      setIsLoading(false);
    }
  };

  const handleDeleteSettlement = async (id) => {
    try {
      setIsLoading(true);
      await db.deleteSettlement(id);
      await refreshData();
    } catch (err) {
      showAlert(`Error removing payout receipt: ${err.message}`);
      setIsLoading(false);
    }
  };

  // Navigation callbacks from Customer Details to entry forms
  const handleOpenQuickSale = (customerId) => {
    setPreselectedCustomerId(customerId);
    setActiveTab('record-sale');
  };

  const handleOpenQuickPayment = (customerId) => {
    setPreselectedCustomerId(customerId);
    setActiveTab('record-payment');
  };

  const clearPreselectedCustomer = () => {
    setPreselectedCustomerId(null);
  };

  // 1. Sleek Loading overlay
  if (isLoading && customers.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#080c14', color: 'var(--text-primary)' }}>
        <div style={{ 
          width: '50px', 
          height: '50px', 
          border: '3px solid rgba(16, 185, 129, 0.1)', 
          borderTopColor: 'var(--primary)', 
          borderRadius: '50%', 
          animation: 'spin 0.8s linear infinite', 
          filter: 'drop-shadow(0 0 12px var(--primary))', 
          marginBottom: '1.5rem' 
        }}></div>
        <div style={{ fontSize: '1rem', fontWeight: '500', color: 'var(--text-secondary)' }}>
          Connecting to Supabase...
        </div>
      </div>
    );
  }

  // 2. Database Error Page
  if (dbError) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#080c14', color: 'var(--text-primary)', padding: '2rem' }}>
        <div style={{ maxWidth: '500px', padding: '2rem', background: '#0e1422', border: '1px solid var(--danger)', borderRadius: 'var(--radius-lg)', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Database Connection Error</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.5rem' }}>
            {dbError}
          </p>
          <button className="btn btn-primary" onClick={refreshData} style={{ background: 'var(--danger)', border: 'none', color: '#fff' }}>
            Try Reconnecting
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      {/* Premium Collapsible Left Sidebar */}
      <nav className="sidebar">
        <div>
          <div className="brand">
            <Layers className="brand-icon" size={24} />
            <span>VFood</span>
          </div>
          <div className="nav-links">
            <button 
              className={`nav-item ${activeTab === 'record-sale' ? 'active' : ''}`}
              onClick={() => setActiveTab('record-sale')}
              title="Record Sale"
            >
              <ShoppingBag className="nav-item-icon" size={20} />
              <span>Record Sale</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'customers' ? 'active' : ''}`}
              onClick={() => { clearPreselectedCustomer(); setActiveTab('customers'); }}
              title="Customers"
            >
              <Users className="nav-item-icon" size={20} />
              <span>Customers</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'items' ? 'active' : ''}`}
              onClick={() => { clearPreselectedCustomer(); setActiveTab('items'); }}
              title="Manage Items"
            >
              <Tag className="nav-item-icon" size={20} />
              <span>Manage Items</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'record-payment' ? 'active' : ''}`}
              onClick={() => setActiveTab('record-payment')}
              title="Record Payment"
            >
              <HandCoins className="nav-item-icon" size={20} />
              <span>Record Payment</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'chief-settlement' ? 'active' : ''}`}
              onClick={() => { clearPreselectedCustomer(); setActiveTab('chief-settlement'); }}
              title="Chief Settlements"
            >
              <Briefcase className="nav-item-icon" size={20} />
              <span>Chief Settlements</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Right-side main content area */}
      <div className="main-content-area">
        
        {/* Simple inline processing loader overlay during sub-actions */}
        {isLoading && (
          <div style={{ 
            position: 'fixed', 
            top: '1rem', 
            right: '1rem', 
            background: '#0e1422', 
            border: '1px solid var(--primary)', 
            padding: '0.5rem 1rem', 
            borderRadius: 'var(--radius-md)', 
            fontSize: '0.8rem', 
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            animation: 'scaleUp 0.15s ease-out'
          }}>
            <div style={{ width: '12px', height: '12px', border: '2px solid rgba(16,185,129,0.1)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }}></div>
            <span>Updating database...</span>
          </div>
        )}

        <main className="app-container">
          {activeTab === 'customers' && (
            <Customers 
              customers={customers}
              sales={sales}
              payments={payments}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomer={handleUpdateCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onDeleteSale={handleDeleteSale}
              onDeletePayment={handleDeletePayment}
              onOpenQuickSale={handleOpenQuickSale}
              onOpenQuickPayment={handleOpenQuickPayment}
              onUpdateSaleDiscount={handleUpdateSaleDiscount}
              onApplyBulkDiscount={handleApplyBulkDiscount}
              showAlert={showAlert}
              showConfirm={showConfirm}
            />
          )}

          {activeTab === 'items' && (
            <ManageItems 
              items={items}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              showAlert={showAlert}
              showConfirm={showConfirm}
            />
          )}

          {activeTab === 'record-sale' && (
            <RecordSale 
              customers={customers}
              items={items}
              onAddSale={handleAddSale}
              onDeleteSale={handleDeleteSale}
              sales={sales}
              preselectedCustomerId={preselectedCustomerId}
              clearPreselectedCustomer={clearPreselectedCustomer}
              showAlert={showAlert}
              showConfirm={showConfirm}
            />
          )}

          {activeTab === 'record-payment' && (
            <RecordPayment 
              customers={customers}
              onAddPayment={handleAddPayment}
              setActiveTab={setActiveTab}
              preselectedCustomerId={preselectedCustomerId}
              clearPreselectedCustomer={clearPreselectedCustomer}
              showAlert={showAlert}
            />
          )}

          {activeTab === 'chief-settlement' && (
            <ChiefSettlements 
              summary={summary}
              settlements={settlements}
              sales={sales}
              payments={payments}
              customers={customers}
              onAddSettlement={handleAddSettlement}
              onDeleteSettlement={handleDeleteSettlement}
              showAlert={showAlert}
              showConfirm={showConfirm}
            />
          )}
        </main>
      </div>

      {/* Premium Custom Alert / Confirm Dialog Box */}
      {dialog.isOpen && (
        <div className="modal-overlay" style={{ zIndex: 99999 }}>
          <div className="modal-content" style={{ maxWidth: '400px', animation: 'scaleUp 0.15s ease-out' }}>
            <div className="modal-header" style={{ padding: '1rem 1.25rem' }}>
              <h4 style={{ margin: 0, fontSize: '1rem' }}>
                {dialog.type === 'confirm' ? 'Confirmation' : 'Alert'}
              </h4>
            </div>
            <div className="modal-body" style={{ padding: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              {dialog.message}
            </div>
            <div className="modal-footer" style={{ padding: '0.75rem 1.25rem', justifyContent: 'flex-end', gap: '0.5rem' }}>
              {dialog.type === 'confirm' && (
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={closeDialog}
                  style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}
                >
                  Cancel
                </button>
              )}
              <button 
                type="button" 
                className="btn btn-primary" 
                onClick={handleDialogConfirm}
                style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}
                autoFocus
              >
                {dialog.type === 'confirm' ? 'Yes, Confirm' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
