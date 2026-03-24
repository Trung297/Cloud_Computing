import { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import TableSkeleton from '../components/TableSkeleton';
import api from '../services/api';
import useDebounce from '../hooks/useDebounce'; 

const THEME = {
    primary: '#8A7650', secondary: '#5C5248', tertiary: '#A39B8D',
    bgCard: '#FFFFFF', border: '#EAE3D9'
};

const CustomerManagement = () => {
    const [customers, setCustomers] = useState([]); 
    const [availableTags, setAvailableTags] = useState([]); 
    const [loading, setLoading] = useState(true);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [refreshTrigger, setRefreshTrigger] = useState(0); 
    const itemsPerPage = 8;

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // ĐÃ FIX: Xóa bỏ isActive khỏi state khởi tạo
    const [formData, setFormData] = useState({
        id: '', fullName: '', email: '', phoneNumber: '', tagIds: []
    });

    const debouncedSearch = useDebounce(searchTerm, 500);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch]);

    useEffect(() => {
        const fetchTags = async () => {
            try {
                const res = await api.get('/Tags');
                const data = res.data?.items || res.data || [];
                setAvailableTags(Array.isArray(data) ? data : []);
            } catch (error) {
                toast.error('Failed to load tags.');
            }
        };
        fetchTags();
    }, []);

    useEffect(() => {
        const fetchCustomers = async () => {
            setLoading(true);
            try {
                const response = await api.get('/Customers', {
                    params: { SearchTerm: debouncedSearch, PageNumber: currentPage, PageSize: itemsPerPage }
                });
                setCustomers(response.data?.items || response.data || []);
                setTotalPages(response.data?.totalPages || 1);
            } catch (error) {
                toast.error('Failed to fetch customers.');
            } finally {
                setLoading(false);
            }
        };
        fetchCustomers();
    }, [debouncedSearch, currentPage, refreshTrigger]);

    const triggerRefresh = useCallback(() => setRefreshTrigger(prev => prev + 1), []);

    const openAddForm = useCallback(() => {
        // ĐÃ FIX: Xóa isActive
        setFormData({ id: '', fullName: '', email: '', phoneNumber: '', tagIds: [] });
        setIsFormOpen(true);
    }, []);

    const openEditForm = useCallback((customer) => {
        // ĐÃ FIX: Xóa isActive
        setFormData({ 
            id: customer.id, 
            fullName: customer.fullName, 
            email: customer.email, 
            phoneNumber: customer.phoneNumber || '', 
            tagIds: customer.tags ? customer.tags.map(t => t.id) : [] 
        }); 
        setIsFormOpen(true);
    }, []);

    const openDeleteConfirm = useCallback((customer) => {
        setFormData({ ...customer });
        setIsDeleteOpen(true);
    }, []);

    const handleTagToggle = useCallback((tagId) => {
        setFormData(prev => ({
            ...prev,
            tagIds: prev.tagIds.includes(tagId) ? prev.tagIds.filter(id => id !== tagId) : [...prev.tagIds, tagId]
        }));
    }, []);

    const handleSaveCustomer = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            let customerId = formData.id;
            
            // ĐÃ FIX: Xóa isActive khỏi Payload gửi xuống API
            const payload = {
                fullName: formData.fullName, 
                email: formData.email,
                phoneNumber: formData.phoneNumber
            };

            if (customerId) {
                payload.id = customerId;
                await api.put(`/Customers/${customerId}`, payload);
                toast.success('Customer updated successfully!');
            } else {
                const res = await api.post('/Customers', payload);
                customerId = res.data?.id || res.data; 
                toast.success('New customer added successfully!');
            }

            if (customerId && typeof customerId === 'string') {
                await api.post(`/Customers/${customerId}/tags`, { tagIds: formData.tagIds });
            }

            setIsFormOpen(false);
            triggerRefresh(); 
        } catch (err) {
            toast.error(err.response?.data?.message || 'An error occurred while saving.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteCustomer = async () => {
        setIsSubmitting(true);
        try {
            await api.delete(`/Customers/${formData.id}`);
            toast.success('Customer deleted permanently.'); 
            setIsDeleteOpen(false);
            triggerRefresh();
        } catch (err) {
            toast.error('Failed to delete customer.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const TableContent = useMemo(() => {
        if (customers.length === 0) {
            return <tr><td colSpan="4" className="text-center py-5 text-muted">No customers found.</td></tr>;
        }
        return customers.map(customer => {
            return (
                <tr key={customer.id}>
                    <td className="px-4 py-3">
                        <div className="d-flex align-items-center gap-3">
                            <div className="rounded-circle d-flex justify-content-center align-items-center text-white fw-medium" style={{ width: '40px', height: '40px', backgroundColor: THEME.tertiary }}>
                                {customer.fullName?.charAt(0) || 'U'}
                            </div>
                            <div>
                                <div className="fw-semibold" style={{ color: '#2C2724' }}>{customer.fullName}</div>
                                <small className="text-muted">{customer.email}</small>
                            </div>
                        </div>
                    </td>
                    <td className="text-muted">{customer.phoneNumber || 'N/A'}</td>
                    {/* ĐÃ FIX: Xóa hoàn toàn cột Status ở đây */}
                    <td>
                        <div className="d-flex gap-1 flex-wrap">
                            {customer.tags && customer.tags.map(tag => (
                                <span key={tag.id} className="badge bg-light text-muted border fw-medium">{tag.name}</span>
                            ))}
                        </div>
                    </td>
                    <td className="text-end px-4">
                        <button className="btn btn-sm btn-light text-muted me-2" onClick={() => openEditForm(customer)}><Edit2 size={16} /></button>
                        <button className="btn btn-sm btn-light text-danger" onClick={() => openDeleteConfirm(customer)}><Trash2 size={16} /></button>
                    </td>
                </tr>
            );
        });
    }, [customers, openEditForm, openDeleteConfirm]);

    return (
        <div className="fade-in">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
                <div>
                    <h3 className="fw-bold mb-1" style={{ color: '#2C2724' }}>Customers</h3>
                    <p className="text-muted mb-0">Manage your tenant's contact database.</p>
                </div>
                <button className="btn text-white fw-medium px-4 py-2" style={{ backgroundColor: THEME.primary, borderRadius: '8px' }} onClick={openAddForm}>
                    + Add Customer
                </button>
            </div>

            <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '12px' }}>
                <div className="card-body p-3">
                    <div className="position-relative w-100">
                        <div className="position-absolute top-50 translate-middle-y ms-3 text-muted"><Search size={18} /></div>
                        <input type="text" className="form-control bg-light border-0" placeholder="Search by name or email..." 
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ padding: '10px 15px 10px 40px', borderRadius: '8px' }} />
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                {loading ? (
                    <div className="p-4"><TableSkeleton rows={itemsPerPage} columns={4} /></div>
                ) : (
                    <>
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead style={{ backgroundColor: '#FDFBFA' }}>
                                    <tr>
                                        <th className="text-muted fw-semibold py-3 px-4 border-bottom-0">Customer</th>
                                        <th className="text-muted fw-semibold py-3 border-bottom-0">Phone</th>
                                        {/* ĐÃ FIX: Xóa Table Header Status */}
                                        <th className="text-muted fw-semibold py-3 border-bottom-0">Tags</th>
                                        <th className="text-muted fw-semibold py-3 text-end px-4 border-bottom-0">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {TableContent}
                                </tbody>
                            </table>
                        </div>
                        
                        {totalPages > 1 && (
                            <div className="card-footer bg-white border-top py-3 px-4 d-flex justify-content-between align-items-center">
                                <small className="text-muted">Page {currentPage} of {totalPages}</small>
                                <div className="d-flex gap-2">
                                    <button className="btn btn-sm btn-outline-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}>Prev</button>
                                    <button className="btn btn-sm btn-outline-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}>Next</button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {isFormOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered modal-lg">
                            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
                                <div className="modal-header border-bottom-0 pb-0">
                                    <h5 className="modal-title fw-bold">{formData.id ? 'Edit Customer' : 'Add New Customer'}</h5>
                                    <button type="button" className="btn-close" onClick={() => setIsFormOpen(false)}></button>
                                </div>
                                <div className="modal-body pt-4">
                                    <form id="customerForm" onSubmit={handleSaveCustomer}>
                                        <div className="row g-3">
                                            <div className="col-md-6">
                                                <label className="form-label fw-medium text-muted small">Full Name <span className="text-danger">*</span></label>
                                                <input type="text" className="form-control" required value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label fw-medium text-muted small">Email Address <span className="text-danger">*</span></label>
                                                <input type="email" className="form-control" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                                            </div>
                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small">Phone Number</label>
                                                <input type="tel" className="form-control" value={formData.phoneNumber} onChange={e => setFormData({...formData, phoneNumber: e.target.value})} />
                                            </div>
                                            {/* ĐÃ FIX: Xóa Input Select Status ở đây */}
                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small mb-2">Assign Tags (Multi-select)</label>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {availableTags.length === 0 ? (
                                                        <span className="text-muted small fst-italic">No tags found in Database. Please create tags via API first.</span>
                                                    ) : (
                                                        availableTags.map(tag => {
                                                            const isSelected = formData.tagIds.includes(tag.id);
                                                            return (
                                                                <div key={tag.id} onClick={() => handleTagToggle(tag.id)} className={`badge border p-2 px-3 rounded-pill cursor-pointer`}
                                                                    style={{ cursor: 'pointer', backgroundColor: isSelected ? THEME.primary : '#fff', color: isSelected ? '#fff' : '#6c757d', transition: 'all 0.2s ease' }}>
                                                                    {tag.name} {isSelected && <X size={12} className="ms-1" />}
                                                                </div>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                                <div className="modal-footer border-top-0 pt-0">
                                    <button type="button" className="btn btn-light" onClick={() => setIsFormOpen(false)}>Cancel</button>
                                    <button type="submit" form="customerForm" className="btn text-white px-4" style={{ backgroundColor: THEME.primary }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Saving...' : 'Save Customer'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {isDeleteOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered modal-sm">
                            <div className="modal-content border-0 shadow text-center p-4" style={{ borderRadius: '16px' }}>
                                <div className="text-danger mb-3"><AlertTriangle size={48} /></div>
                                <h5 className="fw-bold mb-2">Delete Customer?</h5>
                                <p className="text-muted small mb-4">Are you sure you want to delete <strong>{formData.fullName}</strong>? This action cannot be undone.</p>
                                <div className="d-flex gap-2 w-100">
                                    <button className="btn btn-light w-50" onClick={() => setIsDeleteOpen(false)}>Cancel</button>
                                    <button className="btn btn-danger w-50" disabled={isSubmitting} onClick={handleDeleteCustomer}>{isSubmitting ? 'Deleting...' : 'Yes, Delete'}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default CustomerManagement;