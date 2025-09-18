import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import assetRequestService from '../../services/assetRequestService';

function DepartmentHeadDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="dashboard-layout">
      <Sidebar user={user} logout={logout} currentPath={location.pathname} />
      <div className="main-content">
        <Header title={`${user?.department} Department Head Dashboard`} user={user} />
        <div className="content">
          <Routes>
            <Route path="/" element={<DepartmentHeadHome />} />
            <Route path="/escalated" element={<EscalatedRequests />} />
            <Route path="*" element={<Navigate to="/department-head" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ user, logout, currentPath }) {
  const menuItems = [
    { path: '/department-head', label: 'Dashboard' }
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">CARS</div>
        <div className="sidebar-subtitle">Department Head</div>
      </div>
      <nav>
        <ul className="sidebar-nav">
          {menuItems.map((item) => (
            <li key={item.path} className="sidebar-nav-item">
              <Link
                to={item.path}
                className={`sidebar-nav-link ${currentPath === item.path ? 'active' : ''}`}
              >
                <span className="sidebar-nav-icon">{item.icon}</span>
                {item.label}
              </Link>
            </li>
          ))}
          <li className="sidebar-nav-item">
            <button onClick={logout} className="sidebar-nav-link">
              <span className="sidebar-nav-icon"></span>
              Logout
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function Header({ title, user }) {
  return (
    <div className="header">
      <h1 className="header-title">{title}</h1>
      <div className="header-actions">
        <div className="user-menu-button">
          <span>👤</span>
          <span>{user?.firstName} {user?.lastName}</span>
          <span className="info-badge warning" style={{ marginLeft: '8px', fontSize: '10px' }}>
            {user?.department} Dept Head
          </span>
        </div>
      </div>
    </div>
  );
}

function DepartmentHeadHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    escalatedRequests: 0,
    highPriorityPending: 0,
    approvedThisMonth: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const escalated = await assetRequestService.getEscalatedRequests();
      
      setStats({
        escalatedRequests: escalated.length,
        highPriorityPending: escalated.filter(r => r.urgency === 3).length,
        approvedThisMonth: 12
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Loading {user?.department} department dashboard...</p>
    </div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">{user?.department} Department Head Overview</h2>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-title">{user?.department} High Priority</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{stats.highPriorityPending}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            Asset requests
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Requiring Your Review</div>
          <div className="stat-value">{stats.escalatedRequests}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            From {user?.department} only
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Department Access</div>
          <div className="stat-value" style={{ fontSize: '24px' }}></div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            {user?.department} department only
          </div>
        </div>
      </div>
      
      <div className="card"> 
        <div style={{ marginTop: '20px' }}>
          <Link to="/department-head/escalated" className="btn btn-primary">
            View {user?.department} High Priority Requests
          </Link>
        </div>
      </div>
    </div>
  );
}
function EscalatedRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [assetTypeFilter, setAssetTypeFilter] = useState("All");
  const [dateRangeFilter, setDateRangeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  
  const [assetTypes, setAssetTypes] = useState([]);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await assetRequestService.getEscalatedRequests();
      setRequests(data);
      
      const uniqueAssetTypes = [...new Set(data.map(r => r.assetType).filter(Boolean))];
      setAssetTypes(uniqueAssetTypes);
    } catch (error) {
      console.error('Failed to load escalated requests:', error);
      showToast(`Failed to load ${user?.department} department high priority requests`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAndSortedRequests = () => {
    let filtered = requests;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(request => 
        request.assetType.toLowerCase().includes(query) ||
        request.employeeName.toLowerCase().includes(query) ||
        request.id.toString().includes(query) ||
        (request.justification && request.justification.toLowerCase().includes(query))
      );
    }

    if (assetTypeFilter !== "All") {
      filtered = filtered.filter(request => request.assetType === assetTypeFilter);
    }

    if (dateRangeFilter !== "All") {
      const now = new Date();
      filtered = filtered.filter(request => {
        const requestDate = new Date(request.createdAt);
        const daysDiff = (now - requestDate) / (1000 * 60 * 60 * 24);
        
        switch (dateRangeFilter) {
          case "Today": return daysDiff < 1;
          case "This Week": return daysDiff <= 7;
          case "This Month": return daysDiff <= 30;
          case "Older": return daysDiff > 30;
          default: return true;
        }
      });
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt) - new Date(a.createdAt);
        case "oldest":
          return new Date(a.createdAt) - new Date(b.createdAt);
        case "asset":
          return a.assetType.localeCompare(b.assetType);
        case "employee":
          return a.employeeName.localeCompare(b.employeeName);
        case "deliveryDate":
          return new Date(a.preferredDeliveryDate) - new Date(b.preferredDeliveryDate);
        default:
          return 0;
      }
    });

    return filtered;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setAssetTypeFilter("All");
    setDateRangeFilter("All");
    setSortBy("newest");
  };

  const handleApproveReject = async (id, isApproved, comments) => {
    try {
      await assetRequestService.departmentHeadApproveReject(id, isApproved, comments);
      if (isApproved) {
        showToast(`${user?.department} department request approved and forwarded to Asset Manager!`, 'success');
      } else {
        showToast(`${user?.department} department request rejected. Employee will be notified.`, 'info');
      }
      loadRequests();
      setShowModal(false);
      setSelectedRequest(null);
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const getUrgencyText = (urgency) => {
    switch (urgency) {
      case 1: return 'Low';
      case 2: return 'Medium';
      case 3: return 'High';
      default: return 'Unknown';
    }
  };

  if (loading) {
    return <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Loading {user?.department} department high priority requests...</p>
    </div>;
  }

  const filteredRequests = getFilteredAndSortedRequests();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">{user?.department} Department High Priority Requests</h2>
       
      </div>

      <div className="card">
        {requests.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}></div>
            <p style={{ fontSize: '18px', color: '#059669', fontWeight: 'bold', marginBottom: '8px' }}>
              No high priority requests from {user?.department} department!
            </p>
            <p style={{ color: '#6b7280', fontSize: '14px' }}>
              High priority requests from <strong>{user?.department}</strong> employees requiring your approval will appear here.
            </p>
            
          </div>
        ) : (
          <div>
            <div style={{ 
              background: "#fff3cd", 
              padding: "20px", 
              borderRadius: "8px", 
              marginBottom: "20px",
            }}>
              
              <div style={{ marginBottom: "16px" }}>
                <input
                  type="text"
                  placeholder={`Search ${user?.department} department requests by Asset, Employee, ID, or Justification...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    border: "1px solid #d1d5db",
                    borderRadius: "6px",
                    fontSize: "14px",
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", 
                gap: "12px",
                alignItems: "end"
              }}>
                <div>
                  <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#92400e" }}>
                    Asset Type
                  </label>
                  <select
                    value={assetTypeFilter}
                    onChange={(e) => setAssetTypeFilter(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #d1d5db",
                      borderRadius: "4px",
                      fontSize: "13px",
                      background: "white"
                    }}
                  >
                    <option value="All">All Assets</option>
                    {assetTypes.map(asset => (
                      <option key={asset} value={asset}>{asset}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#92400e" }}>
                    Submitted
                  </label>
                  <select
                    value={dateRangeFilter}
                    onChange={(e) => setDateRangeFilter(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #d1d5db",
                      borderRadius: "4px",
                      fontSize: "13px",
                      background: "white"
                    }}
                  >
                    <option value="All">Any Time</option>
                    <option value="Today">Today</option>
                    <option value="This Week">This Week</option>
                    <option value="This Month">This Month</option>
                    <option value="Older">Older than 30 days</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#92400e" }}>
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #d1d5db",
                      borderRadius: "4px",
                      fontSize: "13px",
                      background: "white"
                    }}
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="asset">By Asset Type</option>
                    <option value="employee">By Employee</option>
                    <option value="deliveryDate">By Delivery Date</option>
                  </select>
                </div>

                <button
                  onClick={clearFilters}
                  style={{
                    padding: "8px 16px",
                    background: "#92400e",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    fontSize: "13px",
                    cursor: "pointer",
                    height: "fit-content"
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
            {filteredRequests.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px" }}>
                <p style={{ marginBottom: "16px" }}>No {user?.department} department requests match your current filters.</p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div>               
                <div style={{ overflowX: "auto" }}>
                  <table className="requests-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>{user?.department} Employee</th>
                        <th>Asset Requested</th>
                        <th>Priority</th>
                        <th>Submitted</th>
                        <th>Preferred Delivery</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.map((request) => (
                        <tr key={request.id}>
                          <td>
                            <strong>#{request.id}</strong>
                          </td>
                          <td>
                            <strong>{request.employeeName}</strong>
                            <div style={{ fontSize: '12px', color: '#6b7280' }}>
                              <span className={`department-badge ${user?.department}`}>
                                {user?.department}
                              </span>
                            </div>
                          </td>
                          <td>
                            <strong>{request.assetType}</strong>
                            <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                              {(request.justification || "").substring(0, 50)}
                              {(request.justification || "").length > 50 && '...'}
                            </div>
                          </td>
                          <td>
                            <span className="urgency-badge high">
                              {getUrgencyText(request.urgency)}
                            </span>
                          </td>
                          <td>
                            <div>{new Date(request.createdAt).toLocaleDateString()}</div>
                            <div style={{ fontSize: '11px', color: '#6b7280' }}>
                              {new Date(request.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </div>
                          </td>
                          <td>
                            <div>{new Date(request.preferredDeliveryDate).toLocaleDateString()}</div>
                          </td>
                          <td>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowModal(true);
                              }}
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showModal && selectedRequest && (
        <EscalatedRequestModal
          request={selectedRequest}
          user={user}
          onClose={() => {
            setShowModal(false);
            setSelectedRequest(null);
          }}
          onApproveReject={handleApproveReject}
        />
      )}
    </div>
  );
}
function EscalatedRequestModal({ request, user, onClose, onApproveReject }) {
  const [comments, setComments] = useState('');
  const [loadingButton, setLoadingButton] = useState(null);

  const handleSubmit = async (isApproved) => {
    setLoadingButton(isApproved ? 'approve' : 'reject');
    
    try {
      await onApproveReject(request.id, isApproved, comments);
    } finally {
      setLoadingButton(null);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal large">
        <div className="modal-header">
          <h3>{user?.department} Department Head Review - Request #{request.id}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-content">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <p><strong>Employee:</strong> {request.employeeName}</p>
            <p><strong>Department:</strong> 
              <span className={`department-badge ${user?.department}`} style={{ marginLeft: '8px' }}>
                {user?.department}
              </span>
            </p>
            <p><strong>Single Asset:</strong>{request.assetType}</p>
            <p><strong>Priority:</strong> 
              <span className="urgency-badge high" style={{ marginLeft: '8px' }}>
                HIGH PRIORITY
              </span>
            </p>
            <p><strong>Submitted:</strong> {new Date(request.createdAt).toLocaleDateString()}</p>
            <p><strong>Preferred Date:</strong> {new Date(request.preferredDeliveryDate).toLocaleDateString()}</p>
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <p><strong>Description:</strong></p>
            <div style={{ backgroundColor: '#f9fafb', padding: '16px', borderRadius: '6px', marginTop: '8px', border: '1px solid #e5e7eb' }}>
              {request.justification || 'No justification provided'}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">{user?.department} Department Head Comments</label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={4}
              placeholder={`Provide strategic context from ${user?.department} department perspective for Asset Manager...`}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                resize: 'vertical'
              }}
            />
          </div>
        </div>

        <div className="modal-actions">
          <button
            className="btn btn-secondary"
            onClick={onClose}
            disabled={loadingButton !== null}
          >
            Cancel
          </button>
          
          <button
            className="btn btn-danger"
            onClick={() => handleSubmit(false)}
            disabled={loadingButton !== null}
          >
            {loadingButton === 'reject' ? 'Processing...' : `Reject (Notify ${user?.department} Employee)`}
          </button>
          
          <button
            className="btn btn-success"
            onClick={() => handleSubmit(true)}
            disabled={loadingButton !== null}
          >
            {loadingButton === 'approve' ? 'Processing...' : 'Approve & Forward to Asset Manager'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DepartmentHeadDashboard;
