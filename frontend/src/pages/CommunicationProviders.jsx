import { useState, useEffect } from 'react';
import { Settings, Edit2, Trash2, Plus, AlertTriangle, Key, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import TableSkeleton from '../components/TableSkeleton';
import api from '../services/api';

const THEME = {
    primary: '#8A7650', secondary: '#5C5248', tertiary: '#A39B8D', bgCard: '#FFFFFF', border: '#EAE3D9'
};

const CommunicationProviders = () => {
    const [providers, setProviders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // 🔥 ĐÃ FIX: Dùng biến chung `senderAddress` thay vì fromEmail/fromPhone
    const [formData, setFormData] = useState({ id: '', name: '', providerType: 'AWS_SES', apiKey: '', senderAddress: '', isActive: true });
    const [providerToDelete, setProviderToDelete] = useState(null);

    useEffect(() => {
        const fetchProviders = async () => {
            setLoading(true);
            try {
                const res = await api.get('/CommunicationProviders');
                const data = res.data?.items || res.data || [];
                setProviders(Array.isArray(data) ? data : []);
            } catch (error) {
                toast.error('Failed to load providers from server.');
            } finally {
                setLoading(false);
            }
        };
        fetchProviders();
    }, [refreshTrigger]);

    const triggerRefresh = () => setRefreshTrigger(prev => prev + 1);

    const handleOpenForm = (provider = null) => {
        setFormData(provider ? { 
            id: provider.id, 
            name: provider.name, 
            providerType: provider.providerType, 
            apiKey: provider.apiKey || '', 
            senderAddress: provider.senderAddress || '', // 🔥 MAPPING CHUẨN BACKEND
            isActive: provider.isActive ?? true 
        } : { id: '', name: '', providerType: 'AWS_SES', apiKey: '', senderAddress: '', isActive: true });
        setIsFormOpen(true);
    };

    const handleOpenDelete = (provider) => {
        setProviderToDelete(provider);
        setIsDeleteOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // 🔥 ĐÃ FIX: Payload sạch sẽ, gửi thẳng `senderAddress`
            const payload = { 
                name: formData.name,
                providerType: formData.providerType,
                apiKey: formData.apiKey,
                senderAddress: formData.senderAddress,
                isActive: formData.isActive
            };

            if (formData.id) {
                await api.put(`/CommunicationProviders/${formData.id}`, payload);
                toast.success('Provider updated successfully!');
            } else {
                await api.post('/CommunicationProviders', payload);
                toast.success('New provider added successfully!');
            }
            setIsFormOpen(false);
            triggerRefresh();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save provider.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        setIsSubmitting(true);
        try {
            await api.delete(`/CommunicationProviders/${providerToDelete.id}`);
            toast.success('Provider deleted permanently.');
            setIsDeleteOpen(false);
            setProviderToDelete(null);
            triggerRefresh();
        } catch (error) {
            toast.error('Failed to delete provider.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="fw-bold mb-1" style={{ color: '#2C2724' }}>Communication Providers</h3>
                    <p className="text-muted mb-0">Configure gateways for sending emails and SMS.</p>
                </div>
                <button className="btn text-white fw-medium px-4 py-2 d-flex align-items-center gap-2" style={{ backgroundColor: THEME.primary, borderRadius: '8px' }} onClick={() => handleOpenForm()}>
                    <Plus size={18} /> Add Provider
                </button>
            </div>

            <div className="card border-0 shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                {loading ? (
                    <div className="p-4"><TableSkeleton rows={4} columns={5} /></div>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead style={{ backgroundColor: '#FDFBFA' }}>
                                <tr>
                                    <th className="text-muted fw-semibold py-3 px-4 border-bottom-0">Provider Name</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Type</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Sender Info</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Status</th>
                                    <th className="text-muted fw-semibold py-3 text-end px-4 border-bottom-0">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {providers.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center py-5 text-muted">No providers configured yet.</td></tr>
                                ) : (
                                    providers.map(provider => (
                                        <tr key={provider.id}>
                                            <td className="px-4 py-3 fw-medium" style={{ color: THEME.secondary }}>{provider.name}</td>
                                            <td><span className={`badge ${provider.providerType === 'Twilio' ? 'bg-info-subtle text-info' : 'bg-warning-subtle text-warning'}`}>{provider.providerType === 'AWS_SES' ? 'Email (SES)' : 'SMS (Twilio)'}</span></td>
                                            
                                            {/* 🔥 ĐÃ FIX: Hiển thị trực tiếp biến senderAddress */}
                                            <td className="text-muted small">{provider.senderAddress || 'N/A'}</td>
                                            
                                            <td>
                                                <span className={`badge rounded-pill d-inline-flex justify-content-center align-items-center ${provider.isActive !== false ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`} style={{ fontWeight: 500, width: '85px', padding: '6px 0' }}>
                                                    {provider.isActive !== false ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td className="text-end px-4">
                                                <button className="btn btn-sm btn-light text-muted me-2" onClick={() => handleOpenForm(provider)}><Edit2 size={16} /></button>
                                                <button className="btn btn-sm btn-light text-danger" onClick={() => handleOpenDelete(provider)}><Trash2 size={16} /></button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Add/Edit */}
            {isFormOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered modal-lg">
                            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
                                <div className="modal-header border-bottom-0">
                                    <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                                        <Settings size={20} /> {formData.id ? 'Edit Provider' : 'Add New Provider'}
                                    </h5>
                                    <button type="button" className="btn-close" onClick={() => setIsFormOpen(false)}></button>
                                </div>
                                <div className="modal-body">
                                    <form id="providerForm" onSubmit={handleSave}>
                                        <div className="row g-3">
                                            <div className="col-md-8">
                                                <label className="form-label fw-medium text-muted small">Provider Name</label>
                                                <input type="text" className="form-control" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g., AWS SES Main" />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label fw-medium text-muted small">Type</label>
                                                <select className="form-select" value={formData.providerType} onChange={e => setFormData({...formData, providerType: e.target.value})}>
                                                    <option value="AWS_SES">AWS SES (Email)</option>
                                                    <option value="Twilio">Twilio (SMS)</option>
                                                </select>
                                            </div>
                                            
                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small d-flex align-items-center gap-1">
                                                    <Key size={14}/> 
                                                    {formData.providerType === 'AWS_SES' ? 'AWS Credentials (AccessKey | SecretKey)' : 'API Key / Secret Token'}
                                                </label>
                                                <input type="text" className="form-control font-monospace" required 
                                                       value={formData.apiKey} 
                                                       onChange={e => setFormData({...formData, apiKey: e.target.value})} 
                                                       placeholder={formData.providerType === 'AWS_SES' ? 'AKIAxxxxxx... | wJalrXxxxx...' : 'Enter Secret Key'} />
                                                <small className="text-success d-flex align-items-center gap-1 mt-1">
                                                    <ShieldCheck size={12}/> 
                                                    <i>✅ Secured: Credentials are encrypted at rest using AES-256 standard.</i>
                                                </small>
                                            </div>

                                            {/* 🔥 ĐÃ FIX: Gom lại thành 1 ô Sender Address */}
                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small">
                                                    Sender Address {formData.providerType === 'AWS_SES' ? '(Verified Email)' : '(Twilio Phone Number)'}
                                                </label>
                                                <input type={formData.providerType === 'AWS_SES' ? "email" : "text"} className="form-control" required
                                                       value={formData.senderAddress} onChange={e => setFormData({...formData, senderAddress: e.target.value})} 
                                                       placeholder={formData.providerType === 'AWS_SES' ? "noreply@yourdomain.com" : "+1234567890"} />
                                            </div>

                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small">Status</label>
                                                <select className="form-select" value={String(formData.isActive)} onChange={e => setFormData({...formData, isActive: e.target.value === 'true'})}>
                                                    <option value="true">Active</option>
                                                    <option value="false">Inactive</option>
                                                </select>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                                <div className="modal-footer border-top-0 pt-0">
                                    <button type="button" className="btn btn-light" onClick={() => setIsFormOpen(false)}>Cancel</button>
                                    <button type="submit" form="providerForm" className="btn text-white px-4" style={{ backgroundColor: THEME.primary }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Saving...' : 'Save Provider'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Modal Delete */}
            {isDeleteOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered modal-sm">
                            <div className="modal-content border-0 shadow text-center p-4" style={{ borderRadius: '16px' }}>
                                <div className="text-danger mb-3"><AlertTriangle size={48} /></div>
                                <h5 className="fw-bold mb-2">Delete Provider?</h5>
                                <p className="text-muted small mb-4">Are you sure you want to delete <strong>{providerToDelete?.name}</strong>? This action cannot be undone.</p>
                                <div className="d-flex gap-2 w-100">
                                    <button className="btn btn-light w-50" onClick={() => setIsDeleteOpen(false)}>Cancel</button>
                                    <button className="btn btn-danger w-50" disabled={isSubmitting} onClick={handleDelete}>{isSubmitting ? 'Deleting...' : 'Yes, Delete'}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default CommunicationProviders;