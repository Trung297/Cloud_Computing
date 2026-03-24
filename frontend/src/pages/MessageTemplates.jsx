import { useState, useEffect } from 'react';
import { Search, Edit2, Trash2, Plus, MessageSquare, Mail, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import TableSkeleton from '../components/TableSkeleton';
import api from '../services/api'; 
import { sanitizeInput } from '../utils/security'; // 🔥 IMPORT BỘ LỌC BẢO MẬT

const THEME = {
    primary: '#8A7650', secondary: '#5C5248', tertiary: '#A39B8D', bgCard: '#FFFFFF', border: '#EAE3D9'
};

const DYNAMIC_VARIABLES = ['{{Customer.FullName}}', '{{Customer.Phone}}', '{{Customer.Email}}', '{{Tenant.Name}}'];

const MessageTemplates = () => {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const [formData, setFormData] = useState({ id: '', name: '', type: 'SMS', content: '' });
    const [templateToDelete, setTemplateToDelete] = useState(null);

    useEffect(() => {
        const fetchTemplates = async () => {
            setLoading(true);
            try {
                const res = await api.get('/MessageTemplates');
                const data = res.data?.items || res.data || [];
                setTemplates(Array.isArray(data) ? data : []);
            } catch (error) {
                toast.error(error.message || 'Failed to load templates.');
            } finally {
                setLoading(false);
            }
        };
        fetchTemplates();
    }, [refreshTrigger]);

    const triggerRefresh = () => setRefreshTrigger(prev => prev + 1);

    const filteredTemplates = templates.filter(t => t.name?.toLowerCase().includes(searchTerm.toLowerCase()));

    const handleOpenForm = (template = null) => {
        setFormData(template ? { 
            id: template.id, 
            name: template.name, 
            type: template.type, 
            content: template.content || template.body || '' 
        } : { id: '', name: '', type: 'SMS', content: '' });
        setIsFormOpen(true);
    };

    const insertVariable = (variable) => {
        setFormData(prev => ({ ...prev, content: (prev.content || '') + variable + ' ' }));
    };

    const handleOpenDelete = (template) => {
        setTemplateToDelete(template);
        setIsDeleteOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // 🔥 SECURITY FIX: Sanitize input (Phòng chống XSS Injection)
            // Lọc sạch mọi thẻ <script> hay HTML rác trước khi đẩy xuống Database
            const safeName = sanitizeInput(formData.name);
            const safeContent = sanitizeInput(formData.content);

            const payload = {
                name: safeName,
                type: formData.type,
                content: safeContent,
                body: safeContent 
            };

            if (formData.id) {
                payload.id = formData.id;
                await api.put(`/MessageTemplates/${formData.id}`, payload);
                toast.success('Template updated successfully!');
            } else {
                await api.post('/MessageTemplates', payload);
                toast.success('New template created!');
            }
            setIsFormOpen(false);
            triggerRefresh();
        } catch (error) {
            toast.error(error.response?.data?.message || error.message || 'Failed to save template.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        setIsSubmitting(true);
        try {
            await api.delete(`/MessageTemplates/${templateToDelete.id}`);
            toast.success('Template deleted permanently.');
            setIsDeleteOpen(false);
            setTemplateToDelete(null);
            triggerRefresh();
        } catch (error) {
            toast.error(error.message || 'Failed to delete template.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3 className="fw-bold mb-1" style={{ color: '#2C2724' }}>Message Templates</h3>
                    <p className="text-muted mb-0">Design dynamic SMS and Email templates.</p>
                </div>
                <button className="btn text-white fw-medium px-4 py-2 d-flex align-items-center gap-2" style={{ backgroundColor: THEME.primary, borderRadius: '8px' }} onClick={() => handleOpenForm()}>
                    <Plus size={18} /> Create Template
                </button>
            </div>

            <div className="card border-0 shadow-sm mb-4 p-3" style={{ borderRadius: '12px' }}>
                <div className="position-relative">
                    <div className="position-absolute top-50 translate-middle-y ms-3 text-muted"><Search size={18} /></div>
                    <input type="text" className="form-control bg-light border-0" placeholder="Search templates..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '10px 15px 10px 40px', borderRadius: '8px' }} />
                </div>
            </div>

            {loading ? (
                 <div className="card border-0 shadow-sm p-4" style={{ borderRadius: '12px' }}><TableSkeleton rows={4} columns={3} /></div>
            ) : (
                <div className="row g-4">
                    {filteredTemplates.length === 0 ? (
                        <div className="col-12 text-center text-muted py-5">No templates found. Create one to get started!</div>
                    ) : (
                        filteredTemplates.map(template => (
                            <div className="col-12 col-lg-6" key={template.id}>
                                <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
                                    <div className="card-body p-4">
                                        <div className="d-flex justify-content-between align-items-start mb-3">
                                            <div className="d-flex align-items-center gap-2">
                                                {template.type === 'SMS' ? <MessageSquare size={20} color={THEME.secondary} /> : <Mail size={20} color={THEME.primary} />}
                                                <h6 className="fw-bold m-0">{template.name}</h6>
                                            </div>
                                            <span className={`badge ${template.type === 'SMS' ? 'bg-info-subtle text-info' : 'bg-warning-subtle text-warning'}`}>{template.type}</span>
                                        </div>
                                        <div className="p-3 bg-light rounded text-muted small mb-3 border" style={{ minHeight: '80px', fontFamily: 'monospace' }}>
                                            {template.content || template.body || <span className="text-danger">Empty content</span>}
                                        </div>
                                        <div className="d-flex justify-content-end gap-2">
                                            <button className="btn btn-sm btn-light text-muted" onClick={() => handleOpenForm(template)}><Edit2 size={16} /></button>
                                            <button className="btn btn-sm btn-light text-danger" onClick={() => handleOpenDelete(template)}><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {isFormOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered modal-lg">
                            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
                                <div className="modal-header border-bottom-0">
                                    <h5 className="modal-title fw-bold">{formData.id ? 'Edit Template' : 'New Template'}</h5>
                                    <button type="button" className="btn-close" onClick={() => setIsFormOpen(false)}></button>
                                </div>
                                <div className="modal-body">
                                    <form id="templateForm" onSubmit={handleSave}>
                                        <div className="row g-3">
                                            <div className="col-md-8">
                                                <label className="form-label fw-medium text-muted small">Template Name</label>
                                                <input type="text" className="form-control" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label fw-medium text-muted small">Type</label>
                                                <select className="form-select" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                                                    <option value="SMS">SMS</option>
                                                    <option value="Email">Email</option>
                                                </select>
                                            </div>
                                            <div className="col-12">
                                                <label className="form-label fw-medium text-muted small d-flex justify-content-between"><span>Message Content</span></label>
                                                <div className="mb-2 d-flex flex-wrap gap-2">
                                                    {DYNAMIC_VARIABLES.map(variable => (
                                                        <button key={variable} type="button" className="btn btn-sm btn-outline-secondary" style={{ fontSize: '12px' }} onClick={() => insertVariable(variable)}>+ {variable}</button>
                                                    ))}
                                                </div>
                                                <textarea className="form-control" rows="5" required value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} placeholder="Type your message here..."></textarea>
                                            </div>
                                        </div>
                                    </form>
                                </div>
                                <div className="modal-footer border-top-0 pt-0">
                                    <button type="button" className="btn btn-light" onClick={() => setIsFormOpen(false)}>Cancel</button>
                                    <button type="submit" form="templateForm" className="btn text-white px-4" style={{ backgroundColor: THEME.primary }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Saving...' : 'Save Template'}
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
                                <h5 className="fw-bold mb-2">Delete Template?</h5>
                                <p className="text-muted small mb-4">Are you sure you want to delete <strong>{templateToDelete?.name}</strong>? This action cannot be undone.</p>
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

export default MessageTemplates;