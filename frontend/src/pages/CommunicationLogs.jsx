import { useState, useEffect } from 'react';
import { Search, Send, CheckCircle, XCircle, Clock, Activity, AlertTriangle, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import TableSkeleton from '../components/TableSkeleton';
import api from '../services/api';

const THEME = {
    primary: '#8A7650', secondary: '#5C5248', tertiary: '#A39B8D',
    bgCard: '#FFFFFF', border: '#EAE3D9'
};

const formatDateTime = (dateInput) => {
    if (!dateInput) return 'N/A';
    const date = new Date(dateInput);
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = String(date.getFullYear()).slice(-2);
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${d}/${m}/${y} ${h}:${min}`;
};

const CommunicationLogs = () => {
    const [logs, setLogs] = useState([]);
    const [templates, setTemplates] = useState([]); 
    const [providers, setProviders] = useState([]); 
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    
    const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // 🔥 ĐÃ FIX: Đồng nhất dùng biến 'provider' thay vì 'providerId'
    const [formData, setFormData] = useState({ templateId: '', provider: 'Auto', audience: 'All' });

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const logsRes = await api.get('/CommunicationLogs');
                const logsData = logsRes.data?.items || logsRes.data || [];
                setLogs(Array.isArray(logsData) ? logsData : []);
                
                const [tplRes, provRes] = await Promise.all([
                    api.get('/MessageTemplates'),
                    api.get('/CommunicationProviders')
                ]);
                
                const tplData = tplRes.data?.items || tplRes.data || [];
                setTemplates(Array.isArray(tplData) ? tplData : []);

                const provData = provRes.data?.items || provRes.data || [];
                setProviders(Array.isArray(provData) ? provData : []);
            } catch (error) {
                toast.error('Failed to load logs or form data from server.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [refreshTrigger]);

    const filteredLogs = logs.filter(l => 
        l.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.templateName?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalSent = logs.length;
    const successCount = logs.filter(l => l.status === 'Success').length;
    const successRate = totalSent === 0 ? 0 : Math.round((successCount / totalSent) * 100);

    const handleSendCampaign = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        
        try {
            // 🔥 Gửi payload đúng tham số
            const response = await api.post('/Communications/send', {
                templateId: formData.templateId,
                audience: formData.audience,
                provider: formData.provider
            });

            toast.success(response.data?.message || 'Campaign queued successfully!');
            setIsCampaignModalOpen(false);
            setFormData({ templateId: '', provider: 'Auto', audience: 'All' });
            
            // Cập nhật lại UI bảng dữ liệu
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            // BẮT LỖI 429 (RATE LIMITING)
            if (err.response && err.response.status === 429) {
                const warnMsg = err.response.data?.message || 'Bạn gửi tin nhắn quá nhanh! Vui lòng chờ 1 phút rồi thử lại.';
                toast(warnMsg, {
                    icon: '⚠️',
                    style: {
                        borderRadius: '8px',
                        background: '#FFFBEB',
                        color: '#92400E',
                        border: '1px solid #FEF08A',
                        fontWeight: '500'
                    },
                });
            } else {
                const errorMsg = err.response?.data?.message || 'Failed to send campaign.';
                toast.error(errorMsg);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fade-in">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
                <div>
                    <h3 className="fw-bold mb-1" style={{ color: '#2C2724' }}>Communication Logs</h3>
                    <p className="text-muted mb-0">Track message history and trigger background jobs.</p>
                </div>
                <button className="btn text-white fw-medium px-4 py-2 d-flex align-items-center gap-2" 
                        style={{ backgroundColor: THEME.primary, borderRadius: '8px' }}
                        onClick={() => setIsCampaignModalOpen(true)}>
                    <Send size={18} /> Trigger Campaign
                </button>
            </div>

            <div className="row g-4 mb-4">
                <div className="col-12 col-md-4">
                    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
                        <div className="card-body p-4 d-flex align-items-center gap-3">
                            <div className="rounded-circle d-flex justify-content-center align-items-center" style={{ width: '48px', height: '48px', backgroundColor: '#e0f2fe', color: '#0284c7' }}>
                                <Activity size={24} />
                            </div>
                            <div><p className="text-muted small mb-0 fw-medium">Total Queued/Processed</p><h4 className="fw-bold mb-0">{totalSent}</h4></div>
                        </div>
                    </div>
                </div>
                <div className="col-12 col-md-4">
                    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
                        <div className="card-body p-4 d-flex align-items-center gap-3">
                            <div className="rounded-circle d-flex justify-content-center align-items-center" style={{ width: '48px', height: '48px', backgroundColor: '#dcfce7', color: '#16a34a' }}>
                                <CheckCircle size={24} />
                            </div>
                            <div><p className="text-muted small mb-0 fw-medium">Success Rate</p><h4 className="fw-bold mb-0">{successRate}%</h4></div>
                        </div>
                    </div>
                </div>
                <div className="col-12 col-md-4">
                    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
                        <div className="card-body p-4 d-flex align-items-center gap-3">
                            <div className="rounded-circle d-flex justify-content-center align-items-center" style={{ width: '48px', height: '48px', backgroundColor: '#fee2e2', color: '#dc2626' }}>
                                <AlertTriangle size={24} />
                            </div>
                            <div><p className="text-muted small mb-0 fw-medium">Failed Deliveries</p><h4 className="fw-bold mb-0">{totalSent - successCount}</h4></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card border-0 shadow-sm" style={{ borderRadius: '12px', overflow: 'hidden' }}>
                <div className="card-header bg-white border-bottom-0 p-3">
                    <div className="position-relative w-100 w-md-50">
                        <div className="position-absolute top-50 translate-middle-y ms-3 text-muted"><Search size={18} /></div>
                        <input type="text" className="form-control bg-light border-0" placeholder="Search by customer or template..." 
                               value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '10px 15px 10px 40px', borderRadius: '8px' }} />
                    </div>
                </div>
                
                {loading ? (
                    <div className="p-4"><TableSkeleton rows={6} columns={5} /></div>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead style={{ backgroundColor: '#FDFBFA' }}>
                                <tr>
                                    <th className="text-muted fw-semibold py-3 px-4 border-bottom-0">Log ID</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Recipient</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Template Used</th>
                                    <th className="text-muted fw-semibold py-3 border-bottom-0">Status</th>
                                    <th className="text-muted fw-semibold py-3 text-end px-4 border-bottom-0">Timestamp</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredLogs.map(log => (
                                    <tr key={log.id}>
                                        <td className="px-4 py-3"><small className="text-muted fw-medium font-monospace">{log.id}</small></td>
                                        <td className="fw-medium" style={{ color: THEME.textMain }}>{log.customerName}</td>
                                        <td>
                                            <span className={`badge bg-light text-muted border d-inline-flex align-items-center gap-1`}>
                                                {log.templateName} <span className="fw-normal">({log.type})</span>
                                            </span>
                                        </td>
                                        <td>
                                            {log.status === 'Success' && <span className="badge rounded-pill bg-success-subtle text-success d-inline-flex justify-content-center align-items-center" style={{ width: '105px', padding: '6px 0' }}><CheckCircle size={14} className="me-1"/> Delivered</span>}
                                            {log.status === 'Failed' && <span className="badge rounded-pill bg-danger-subtle text-danger d-inline-flex justify-content-center align-items-center" style={{ width: '105px', padding: '6px 0' }}><XCircle size={14} className="me-1"/> Failed</span>}
                                            {log.status === 'Pending' && <span className="badge rounded-pill bg-warning-subtle text-warning d-inline-flex justify-content-center align-items-center" style={{ width: '105px', padding: '6px 0' }}><Clock size={14} className="me-1"/> Pending</span>}
                                            {log.status === 'Processing' && <span className="badge rounded-pill bg-primary-subtle text-primary d-inline-flex justify-content-center align-items-center" style={{ width: '105px', padding: '6px 0' }}><Activity size={14} className="me-1"/> Processing</span>}
                                        </td>
                                        <td className="text-end px-4 text-muted small">{formatDateTime(log.timestamp)}</td>
                                    </tr>
                                ))}
                                {filteredLogs.length === 0 && (<tr><td colSpan="5" className="text-center py-5 text-muted">No logs found in Database.</td></tr>)}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {isCampaignModalOpen && (
                <>
                    <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
                    <div className="modal fade show d-block" tabIndex="-1" style={{ zIndex: 1050 }}>
                        <div className="modal-dialog modal-dialog-centered">
                            <div className="modal-content border-0 shadow" style={{ borderRadius: '12px' }}>
                                <div className="modal-header border-bottom-0 pb-0">
                                    <h5 className="modal-title fw-bold">Trigger Background Campaign</h5>
                                    <button type="button" className="btn-close" onClick={() => setIsCampaignModalOpen(false)}></button>
                                </div>
                                <div className="modal-body pt-4">
                                    <form id="campaignForm" onSubmit={handleSendCampaign}>
                                        <div className="mb-4">
                                            <label className="form-label fw-medium text-muted small d-flex align-items-center gap-2"><Users size={16}/> Target Audience</label>
                                            <select className="form-select" required value={formData.audience} onChange={e => setFormData({...formData, audience: e.target.value})}>
                                                <option value="All">All Active Customers</option>
                                                <option value="VipOnly">VIP Customers Only (Tag: VIP)</option>
                                            </select>
                                        </div>
                                        <div className="mb-4">
                                            <label className="form-label fw-medium text-muted small">Choose Template</label>
                                            <select className="form-select" required value={formData.templateId} onChange={e => setFormData({...formData, templateId: e.target.value})}>
                                                <option value="" disabled>-- Select a template --</option>
                                                {templates.map(t => <option key={t.id} value={t.id}>{t.name} ({t.type})</option>)}
                                            </select>
                                        </div>
                                        <div className="mb-2">
                                            <label className="form-label fw-medium text-muted small">Specific Provider (Optional)</label>
                                            
                                            {/* 🔥 FIX: Cập nhật đúng biến value={formData.provider} */}
                                            <select className="form-select bg-light" value={formData.provider} onChange={e => setFormData({...formData, provider: e.target.value})}>
                                                <option value="Auto">Auto-detect via Template Type</option>
                                                {providers.map(p => <option key={p.id} value={p.id}>Force via {p.name} ({p.providerType})</option>)}
                                            </select>
                                        </div>
                                    </form>
                                </div>
                                <div className="modal-footer border-top-0 pt-0 mt-3">
                                    <button type="button" className="btn btn-light" onClick={() => setIsCampaignModalOpen(false)}>Cancel</button>
                                    <button type="submit" form="campaignForm" className="btn text-white px-4 d-flex align-items-center gap-2" style={{ backgroundColor: THEME.primary }} disabled={isSubmitting}>
                                        {isSubmitting ? 'Queuing Job...' : <><Send size={16}/> Push to Queue</>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default CommunicationLogs;