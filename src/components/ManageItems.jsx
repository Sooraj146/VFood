import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Tag, 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  TrendingUp, 
  Percent,
  CheckCircle2
} from 'lucide-react';

export default function ManageItems({ 
  items, 
  onAddItem, 
  onUpdateItem, 
  onDeleteItem,
  showAlert,
  showConfirm
}) {
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  
  // Form states
  const [name, setName] = useState('');
  const [defaultPrice, setDefaultPrice] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filtering
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenAddModal = () => {
    setName('');
    setDefaultPrice('');
    setEditingItemId(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (item) => {
    setName(item.name);
    setDefaultPrice(item.defaultPrice.toString());
    setEditingItemId(item.id);
    setShowModal(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const priceVal = parseFloat(defaultPrice);
    if (isNaN(priceVal) || priceVal < 0) {
      showAlert('Please enter a valid price.');
      return;
    }

    if (editingItemId) {
      onUpdateItem(editingItemId, name, priceVal);
      setSuccessMsg(`Successfully updated item "${name}"!`);
    } else {
      onAddItem(name, priceVal);
      setSuccessMsg(`Successfully added new preset item "${name}"!`);
    }

    setShowModal(false);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleDelete = (id, itemName) => {
    showConfirm(`Are you sure you want to delete the food item "${itemName}"? It will no longer appear in the default selection list when recording new sales.`, () => {
      onDeleteItem(id);
      setSuccessMsg(`Removed food item "${itemName}" from presets.`);
      setTimeout(() => setSuccessMsg(''), 4000);
    });
  };

  return (
    <div className="manage-items-container">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h2>Manage Food Presets & Pricing</h2>
        <button className="btn btn-primary" onClick={handleOpenAddModal}>
          <Plus size={18} /> Add New Preset
        </button>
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

      {/* Search and List */}
      <div className="panel">
        <div className="search-bar-container">
          <Search className="search-bar-icon" size={18} />
          <input 
            type="text" 
            className="form-control search-bar" 
            placeholder="Search preset items..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No items found matching your search.</div>
            <button className="btn btn-primary" onClick={handleOpenAddModal}>Create Preset</button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Food Item Name</th>
                  <th>Default Unit Price</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>{item.name}</strong>
                    </td>
                    <td style={{ color: 'var(--primary)', fontWeight: '600', fontSize: '1.05rem' }}>
                      ₹{item.defaultPrice.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button 
                          className="btn-icon-only btn-secondary" 
                          onClick={() => handleOpenEditModal(item)}
                          title="Edit preset price/name"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button 
                          className="btn-icon-only btn-secondary" 
                          style={{ color: 'var(--danger)' }}
                          onClick={() => handleDelete(item.id, item.name)}
                          title="Delete preset"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Preset Modal */}
      {showModal && createPortal(
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>{editingItemId ? 'Edit Preset Item' : 'Add New Preset Item'}</h3>
              <button className="btn-icon-only btn-secondary" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Food Name (e.g. Parotta, Chicken Biryani)</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="Enter food item name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Default Price (₹)</label>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    placeholder="0.00"
                    value={defaultPrice}
                    onChange={e => setDefaultPrice(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingItemId ? 'Save Changes' : 'Create Preset'}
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
