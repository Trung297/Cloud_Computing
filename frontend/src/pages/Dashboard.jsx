import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Users, Mail, FileText, Settings, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const THEME = {
  primary: '#8A7650',
  secondary: '#5C5248',
  tertiary: '#A39B8D',
  textMain: '#2C2724',
  bgCard: '#FFFFFF',
  bgIcon: '#FDFBFA'
};

// Hàm tính toán thời gian trôi qua (ĐÃ FIX: Ép chuẩn múi giờ UTC)
const timeAgo = (dateString) => {
    if (!dateString) return '';
    
    // Ép trình duyệt hiểu đây là giờ UTC+0 bằng cách thêm 'Z' nếu C# quên trả về
    const safeDateString = dateString.endsWith('Z') ? dateString : `${dateString}Z`;
    const seconds = Math.floor((new Date() - new Date(safeDateString)) / 1000);
    
    if (seconds < 60) return "Just now";
    
    let interval = seconds / 31536000;
    if (interval >= 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval >= 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval >= 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval >= 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval >= 1) return Math.floor(interval) + " mins ago";
    
    return "Just now";
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // 🔥 STATE LƯU TRỮ DATA THẬT
  const [stats, setStats] = useState({ customers: 0, messages: 0, templates: 0 });
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔥 GỌI API LẤY DỮ LIỆU TỔNG QUAN KHI VÀO TRANG
  useEffect(() => {
      const fetchDashboardData = async () => {
          try {
              // Gọi song song 3 API để tiết kiệm thời gian
              const [custRes, logRes, tplRes] = await Promise.all([
                  api.get('/Customers?pageNumber=1&pageSize=1'), // Chỉ cần lấy totalCount
                  api.get('/CommunicationLogs'),
                  api.get('/MessageTemplates')
              ]);

              const customersCount = custRes.data?.totalCount || 0;
              const logsData = logRes.data?.items || logRes.data || [];
              const templatesCount = (tplRes.data?.items || tplRes.data || []).length;

              setStats({
                  customers: customersCount,
                  messages: logsData.length,
                  templates: templatesCount
              });

              // Cắt lấy 4 sự kiện mới nhất cho cột Recent Activity
              setRecentLogs(logsData.slice(0, 4));
          } catch (error) {
              console.error("Lỗi khi tải dữ liệu Dashboard:", error);
          } finally {
              setLoading(false);
          }
      };
      
      fetchDashboardData();
  }, []);

  const statCards = [
    { title: 'Total Customers', value: stats.customers, icon: <Users size={28} color={THEME.primary} />, borderColor: THEME.primary },
    { title: 'Messages Queued', value: stats.messages, icon: <Mail size={28} color={THEME.secondary} />, borderColor: THEME.secondary },
    { title: 'Active Templates', value: stats.templates, icon: <FileText size={28} color={THEME.tertiary} />, borderColor: THEME.tertiary }
  ];

  return (
    <div className="fade-in">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: THEME.textMain }}>Overview</h2>
          <p className="text-muted mb-0">Welcome back, {user?.email || 'Admin'}. Here is your real-time summary.</p>
        </div>
        <button 
            className="btn text-white fw-medium px-4 d-flex align-items-center gap-2" 
            style={{ backgroundColor: THEME.primary, borderRadius: '8px' }}
            onClick={() => navigate('/logs')} 
        >
          <Activity size={18} /> New Campaign
        </button>
      </div>

      {/* HIỂN THỊ CÁC THẺ THỐNG KÊ (DATA THẬT) */}
      <div className="row g-4 mb-4">
        {statCards.map((stat) => (
          <div className="col-12 col-md-4" key={stat.title}>
            <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px', backgroundColor: THEME.bgCard }}>
              <div className="card-body p-4 d-flex align-items-center">
                <div className="rounded-circle d-flex justify-content-center align-items-center me-3" 
                     style={{ width: '56px', height: '56px', backgroundColor: THEME.bgIcon, border: `1px solid ${stat.borderColor}` }}>
                  {stat.icon}
                </div>
                <div>
                  <h6 className="text-muted mb-1 fw-medium">{stat.title}</h6>
                  <h3 className="mb-0 fw-bold" style={{ color: THEME.textMain }}>
                      {loading ? <span className="spinner-border spinner-border-sm text-muted"></span> : stat.value}
                  </h3>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        {/* ĐÃ FIX: XÓA BIỂU ĐỒ ẢO -> THAY BẰNG HƯỚNG DẪN SỬ DỤNG QUICK SETUP */}
        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-header bg-white border-0 pt-4 pb-0 px-4">
              <h6 className="fw-bold" style={{ color: THEME.textMain }}>Quick Setup Guide</h6>
            </div>
            <div className="card-body p-4">
                <p className="text-muted mb-4 small">Follow these steps to start sending automated campaigns on CloudSaaS.</p>
                <div className="d-flex flex-column gap-3">
                    <div className="p-3 bg-light rounded border d-flex align-items-center gap-3 cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => navigate('/customers')}>
                        <div className="bg-white p-2 rounded shadow-sm"><Users size={20} color={THEME.primary}/></div>
                        <div>
                            <h6 className="mb-1 fw-bold" style={{ color: THEME.textMain }}>1. Build Audience</h6>
                            <p className="mb-0 small text-muted">Add customer contacts and assign tags for targeted campaigns.</p>
                        </div>
                    </div>
                    <div className="p-3 bg-light rounded border d-flex align-items-center gap-3 cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => navigate('/templates')}>
                        <div className="bg-white p-2 rounded shadow-sm"><FileText size={20} color={THEME.tertiary}/></div>
                        <div>
                            <h6 className="mb-1 fw-bold" style={{ color: THEME.textMain }}>2. Design Templates</h6>
                            <p className="mb-0 small text-muted">Create personalized Email/SMS templates with dynamic variables.</p>
                        </div>
                    </div>
                    <div className="p-3 bg-light rounded border d-flex align-items-center gap-3 cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => navigate('/providers')}>
                        <div className="bg-white p-2 rounded shadow-sm"><Settings size={20} color={THEME.secondary}/></div>
                        <div>
                            <h6 className="mb-1 fw-bold" style={{ color: THEME.textMain }}>3. Configure Providers</h6>
                            <p className="mb-0 small text-muted">Connect your AWS SES or Twilio credentials securely.</p>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        </div>
        
        {/* ĐÃ FIX: ĐỔ DỮ LIỆU LOG THẬT VÀO HOẠT ĐỘNG GẦN ĐÂY */}
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: '12px' }}>
            <div className="card-header bg-white border-0 pt-4 pb-0 px-4">
              <h6 className="fw-bold" style={{ color: THEME.textMain }}>Recent Activity</h6>
            </div>
            <div className="card-body p-4">
              {loading ? (
                  <div className="text-center text-muted mt-4"><span className="spinner-border spinner-border-sm me-2"></span> Loading activities...</div>
              ) : (
                  <ul className="list-unstyled mb-0">
                    {recentLogs.length === 0 ? (
                        <li className="text-muted small text-center mt-4">No recent communication logs found.</li>
                    ) : (
                        recentLogs.map((log) => (
                            <li className="mb-3 border-bottom pb-2" key={log.id}>
                                <small className="text-muted d-block">{timeAgo(log.timestamp || log.createdAt)}</small>
                                <span style={{ color: THEME.secondary, fontSize: '0.9rem' }}>
                                    Sent <strong>{log.templateName}</strong> to {log.customerName || log.recipientName}
                                    {log.status === 'Failed' && <span className="text-danger ms-1 fw-medium">(Failed)</span>}
                                    {log.status === 'Pending' && <span className="text-warning ms-1 fw-medium">(Pending)</span>}
                                </span>
                            </li>
                        ))
                    )}
                  </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;