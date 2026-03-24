import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const MainLayout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const { user, logout } = useAuth();
    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className="app-layout">
            <aside className={`sidebar d-flex flex-column py-3 ${isSidebarOpen ? 'show' : ''}`}>
                <div className="px-4 mb-4 d-flex justify-content-between align-items-center">
                    <h4 className="m-0 fw-bold navbar-brand">Cloud SaaS</h4>
                    <button className="btn d-md-none border-0 p-0" onClick={toggleSidebar}>✕</button>
                </div>

                <nav className="nav flex-column gap-2 mt-2">
                    <NavLink to="/" end className="nav-link" onClick={() => setIsSidebarOpen(false)}>
                        Dashboard
                    </NavLink>
                    <NavLink to="/customers" className="nav-link" onClick={() => setIsSidebarOpen(false)}>
                        Customers
                    </NavLink>
                    <NavLink to="/templates" className="nav-link" onClick={() => setIsSidebarOpen(false)}>
                        Message Templates
                    </NavLink>
                    <NavLink to="/providers" className="nav-link" onClick={() => setIsSidebarOpen(false)}>
                        Providers Setup
                    </NavLink>
                    <NavLink to="/logs" className="nav-link" onClick={() => setIsSidebarOpen(false)}>
                        Communication Logs
                    </NavLink>
                </nav>
            </aside>

            {isSidebarOpen && (
                <div
                    className="position-fixed top-0 start-0 w-100 h-100 bg-dark opacity-25 d-md-none"
                    style={{ zIndex: 1030 }}
                    onClick={toggleSidebar}
                ></div>
            )}

            <main className="main-content">
                <header className="top-navbar d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center gap-3">
                        <button className="btn btn-light d-md-none p-1 px-2" onClick={toggleSidebar}>
                            ☰
                        </button>
                        <h5 className="m-0 text-muted d-none d-md-block fs-6 fw-medium">Workspace</h5>
                    </div>

                    <div className="d-flex align-items-center gap-3">
                        <div className="text-end d-none d-sm-block">
                            <div className="fw-semibold" style={{ color: '#2C2724', lineHeight: '1.2' }}>
                                {user?.email || 'Guest User'}
                            </div>
                            <small className="text-muted" style={{ fontSize: '12px' }}>
                                {user?.role || 'No Role'} | {user?.tenantId || 'No Tenant'}
                            </small>
                        </div>

                        <div className="dropdown" style={{ position: 'relative' }}>
                            <button
                                className="btn btn-link p-0 text-decoration-none"
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            >
                                <div className="rounded-circle d-flex justify-content-center align-items-center text-white"
                                    style={{ width: '38px', height: '38px', backgroundColor: '#8A7650' }}>
                                    {user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
                                </div>
                            </button>

                            {isDropdownOpen && (
                                <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2 show" style={{ position: 'absolute', right: 0 }}>
                                    <li>
                                        <button
                                            className="dropdown-item text-danger fw-medium"
                                            onClick={() => {
                                                setIsDropdownOpen(false);
                                                logout();
                                            }}
                                        >
                                            Sign out
                                        </button>
                                    </li>
                                </ul>
                            )}
                        </div>
                    </div>
                </header>

                <div className="p-4 p-md-5">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default MainLayout;