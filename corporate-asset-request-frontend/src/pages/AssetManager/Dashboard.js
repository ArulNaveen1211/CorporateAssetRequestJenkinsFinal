import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import assetRequestService from '../../services/assetRequestService';
import inventoryService from '../../services/inventoryService';

function AssetManagerDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="dashboard-layout">
      <Sidebar user={user} logout={logout} currentPath={location.pathname} />
      <div className="main-content">
        <Header title="Asset Manager Dashboard" user={user} />
        <div className="content">
          <Routes>
            <Route path="/" element={<AssetManagerHome />} />
            <Route path="/requests" element={<PendingRequests />} />
            <Route path="/inventory" element={<InventoryManagement />} />
            <Route path="/departments" element={<DepartmentOverview />} />
            <Route path="*" element={<Navigate to="/asset-manager" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
function Sidebar({ user, logout, currentPath }) {
  const menuItems = [
    { path: '/asset-manager', label: 'Dashboard'},
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">CARS</div>
        <div className="sidebar-subtitle">Asset Manager</div>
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
          <span className="info-badge success" style={{ marginLeft: '8px', fontSize: '10px' }}>
            Asset Manager
          </span>
        </div>
      </div>
    </div>
  );
}

function AssetManagerHome() {
  const [stats, setStats] = useState({
    pendingRequests: 0,
    departmentHeadApproved: 0,
    totalInventory: 0,
    lowStockItems: 0,
    departmentBreakdown: {}
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [requests, inventory] = await Promise.all([
        assetRequestService.getPendingRequests(), 
        inventoryService.getAllInventory()
      ]);

      const departmentBreakdown = requests.reduce((acc, request) => {
        const dept = request.department || 'Unknown';
        if (!acc[dept]) {
          acc[dept] = {
            total: 0,
            pending: 0,
            deptHeadApproved: 0,
            highPriority: 0
          };
        }
        acc[dept].total++;
        if (request.status === 1) acc[dept].pending++;
        if (request.status === 2) acc[dept].deptHeadApproved++;
        if (request.urgency === 3) acc[dept].highPriority++;
        return acc;
      }, {});

      setStats({
        pendingRequests: requests.filter(r => r.status === 1).length,
        departmentHeadApproved: requests.filter(r => r.status === 2).length,
        totalInventory: inventory.reduce((sum, item) => sum + item.availableQuantity, 0),
        lowStockItems: inventory.filter(item => item.availableQuantity <= 5).length,
        departmentBreakdown
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner"></div><p>Loading cross-department dashboard...</p></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Asset Manager Overview</h2>     
      </div>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-title">Direct Pending (All Depts)</div>
          <div className="stat-value">{stats.pendingRequests}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            Cross-department requests
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Department Head Approved</div>
          <div className="stat-value" style={{ color: '#1e40af' }}>{stats.departmentHeadApproved}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            High priority forwarded
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Available Assets</div>
          <div className="stat-value">{stats.totalInventory}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            Total units ready
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Active Departments</div>
          <div className="stat-value">{Object.keys(stats.departmentBreakdown).length}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
            Departments with requests
          </div>
        </div>
      </div>

      <div className="department-breakdown">
        <h4>Requests by Department</h4>
        <div className="dept-stats">
          {Object.entries(stats.departmentBreakdown).map(([dept, data]) => (
            <div key={dept} className="dept-stat">
              <div className="dept-info">
                <span className={`department-badge ${dept}`}>{dept}</span>
                <div className="dept-numbers">
                  <span className="dept-count">{data.total}</span>
                  <div className="dept-detail">
                    {data.pending} pending, {data.deptHeadApproved} approved, {data.highPriority} high priority
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="card">
       
        <div style={{ marginTop: '20px' }}>
          <Link to="/asset-manager/requests" className="btn btn-primary" style={{ marginRight: '12px' }}>
            View All Department Requests
          </Link>
          <Link to="/asset-manager/departments" className="btn btn-primary" style={{ marginRight: '12px' }}>
            Department Overview
          </Link>
          <Link to="/asset-manager/inventory" className="btn btn-primary" style={{ marginRight: '12px' }}>
            View Inventory
          </Link>
        </div>
      </div>
    </div>
  );
}

function PendingRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [urgencyFilter, setUrgencyFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [assetTypeFilter, setAssetTypeFilter] = useState("All");
  const [dateRangeFilter, setDateRangeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  
  const [departments, setDepartments] = useState([]);
  const [assetTypes, setAssetTypes] = useState([]);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await assetRequestService.getPendingRequests();
      setRequests(data);
      
      const uniqueDepartments = [...new Set(data.map(r => r.department).filter(Boolean))];
      const uniqueAssetTypes = [...new Set(data.map(r => r.assetType).filter(Boolean))];
      
      setDepartments(uniqueDepartments);
      setAssetTypes(uniqueAssetTypes);
    } catch (error) {
      console.error('Failed to load requests:', error);
      showToast('Failed to load cross-department requests', 'error');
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
        (request.department && request.department.toLowerCase().includes(query)) ||
        (request.justification && request.justification.toLowerCase().includes(query))
      );
    }

    if (statusFilter !== "All") {
      filtered = filtered.filter(request => {
        switch (statusFilter) {
          case "Direct Employee": return request.status === 1 && request.urgency !== 3;
          case "High Priority Direct": return request.status === 1 && request.urgency === 3;
          case "From Department Head": return request.status === 2;
          default: return true;
        }
      });
    }

    if (urgencyFilter !== "All") {
      filtered = filtered.filter(request => {
        switch (urgencyFilter) {
          case "Low": return request.urgency === 1;
          case "Medium": return request.urgency === 2;
          case "High": return request.urgency === 3;
          default: return true;
        }
      });
    }

    if (departmentFilter !== "All") {
      filtered = filtered.filter(request => request.department === departmentFilter);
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
        case "urgency":
          return b.urgency - a.urgency;
        case "asset":
          return a.assetType.localeCompare(b.assetType);
        case "employee":
          return a.employeeName.localeCompare(b.employeeName);
        case "department":
          return (a.department || "").localeCompare(b.department || "");
        default:
          return 0;
      }
    });

    return filtered;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setUrgencyFilter("All");
    setDepartmentFilter("All");
    setAssetTypeFilter("All");
    setDateRangeFilter("All");
    setSortBy("newest");
  };

  const handleApproveReject = async (id, isApproved, comments) => {
    try {
      await assetRequestService.assetManagerApproveReject(id, isApproved, comments);
      showToast(`Request ${isApproved ? 'approved' : 'rejected'} successfully! Employee notified and inventory updated.`, 'success');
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

  const getRequestSource = (status, urgency) => {
    if (status === 1) {
      return urgency === 3 ? 'High Priority Direct' : 'Direct from Employee';
    } else if (status === 2) {
      return 'From Department Head';
    }
    return 'Unknown';
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner"></div><p>Loading requests from all departments...</p></div>;
  }

  const filteredRequests = getFilteredAndSortedRequests();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Asset Request Management</h2>
      </div>

      <div className="card">
        <div style={{ 
          background: "#f8fafc", 
          padding: "20px", 
          borderRadius: "8px", 
          marginBottom: "20px",
          border: "1px solid #e2e8f0"
        }}>        
           <div style={{ marginBottom: "16px" }}>
            <input
              type="text"
              placeholder="Search across ALL departments by Asset, Employee, Department, ID, or Justification..."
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
            marginBottom: "12px"
          }}>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Request Source
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white"
                }}
              >
                <option value="All">All Sources</option>
                <option value="Direct Employee">Direct from Employee</option>
                <option value="High Priority Direct">High Priority Direct</option>
                <option value="From Department Head">From Department Head</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Priority Level
              </label>
              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white"
                }}
              >
                <option value="All">All Priorities</option>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Department (All Access)
              </label>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white"
                }}
              >
                <option value="All">All Departments</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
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
          </div>

          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", 
            gap: "12px",
            alignItems: "end"
          }}>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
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
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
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
                <option value="urgency">By Priority</option>
                <option value="asset">By Asset Type</option>
                <option value="employee">By Employee</option>
                <option value="department">By Department</option>
              </select>
            </div>

            <button
              onClick={clearFilters}
              style={{
                padding: "8px 16px",
                background: "#6b7280",
                color: "white",
                border: "none",
                borderRadius: "4px",
                fontSize: "13px",
                cursor: "pointer",
                height: "fit-content"
              }}
            >
              Clear All Filters
            </button>
          </div>

          <div style={{ marginTop: "16px", fontSize: "13px", color: "#6b7280" }}>
            <strong>Showing {filteredRequests.length} of {requests.length} Asset requests</strong>
            {searchQuery && <span> • Search: "{searchQuery}"</span>}
            {statusFilter !== "All" && <span> • Source: {statusFilter}</span>}
            {urgencyFilter !== "All" && <span> • {urgencyFilter} Priority</span>}
            {departmentFilter !== "All" && <span> • Dept: {departmentFilter}</span>}
            {assetTypeFilter !== "All" && <span> • Asset: {assetTypeFilter}</span>}
            {dateRangeFilter !== "All" && <span> • {dateRangeFilter}</span>}
          </div>
        </div>
        {filteredRequests.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            {requests.length === 0 ? (
              <p>No requests pending your review across all departments.</p>
            ) : (
              <div>
                <p style={{ marginBottom: "16px" }}>No requests match your current filters.</p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>           
            <div style={{ overflowX: "auto" }}>
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Asset Requested</th>
                    <th>Priority</th>
                    <th>Source</th>
                    <th>Submitted</th>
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
                      </td>
                      <td>
                        <span className={`department-badge ${request.department || 'Unknown'}`}>
                          {request.department || 'Unknown'}
                        </span>
                      </td>
                      <td>
                        <strong>{request.assetType}</strong>
                        <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                          {(request.justification || "").substring(0, 50)}
                          {(request.justification || "").length > 50 && '...'}
                        </div>
                      </td>
                      <td>
                        <span className={`urgency-badge ${getUrgencyText(request.urgency).toLowerCase()}`}>
                          {getUrgencyText(request.urgency)}
                        </span>
                      </td>
                      <td>
                        <span style={{ 
                          fontSize: '11px', 
                          padding: '2px 6px',
                          borderRadius: '10px',
                          background: request.status === 2 ? '#dbeafe' : '#fef3c7',
                          color: request.status === 2 ? '#1e40af' : '#92400e'
                        }}>
                          {getRequestSource(request.status, request.urgency)}
                        </span>
                      </td>
                      <td>
                        <div>{new Date(request.createdAt).toLocaleDateString()}</div>
                        <div style={{ fontSize: '11px', color: '#6b7280' }}>
                          {new Date(request.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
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

      {showModal && selectedRequest && (
        <RequestModal
          request={selectedRequest}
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
function DepartmentOverview() {
  const [departmentData, setDepartmentData] = useState({});
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    loadDepartmentData();
  }, []);

  const loadDepartmentData = async () => {
    try {
      const requests = await assetRequestService.getPendingRequests();
      
      const departmentBreakdown = requests.reduce((acc, request) => {
        const dept = request.department || 'Unknown';
        if (!acc[dept]) {
          acc[dept] = {
            requests: [],
            stats: {
              total: 0,
              pending: 0,
              deptHeadApproved: 0,
              highPriority: 0,
              lowPriority: 0,
              mediumPriority: 0
            }
          };
        }
        acc[dept].requests.push(request);
        acc[dept].stats.total++;
        if (request.status === 1) acc[dept].stats.pending++;
        if (request.status === 2) acc[dept].stats.deptHeadApproved++;
        if (request.urgency === 3) acc[dept].stats.highPriority++;
        if (request.urgency === 2) acc[dept].stats.mediumPriority++;
        if (request.urgency === 1) acc[dept].stats.lowPriority++;
        return acc;
      }, {});

      setDepartmentData(departmentBreakdown);
    } catch (error) {
      showToast('Failed to load department data', 'error');
    } finally {
      setLoading(false);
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
    return <div className="loading-container"><div className="loading-spinner"></div><p>Loading department overview...</p></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Department Overview</h2>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
        gap: '20px' 
      }}>
        {Object.entries(departmentData).map(([dept, data]) => (
          <div key={dept} className="card">
            <div style={{ marginBottom: '16px' }}>
              <h3><span className={`department-badge ${dept}`}>{dept}</span> Department</h3>
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '12px',
              marginBottom: '16px'
            }}>
              <div className="mini-stat">
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1f2937' }}>{data.stats.total}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Requests</div>
              </div>
              <div className="mini-stat">
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626' }}>{data.stats.highPriority}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>High Priority</div>
              </div>
              <div className="mini-stat">
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2563eb' }}>{data.stats.deptHeadApproved}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>Dept Head Approved</div>
              </div>
              <div className="mini-stat">
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#059669' }}>{data.stats.pending}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>Pending Direct</div>
              </div>
            </div>

            <div>
              <h5>Recent Requests:</h5>
              {data.requests.slice(0, 3).map(request => (
                <div key={request.id} style={{ 
                  padding: '8px', 
                  marginBottom: '4px', 
                  backgroundColor: '#f9fafb', 
                  borderRadius: '4px' 
                }}>
                  <div>#{request.id} - {request.assetType}</div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>
                    {request.employeeName} • {getUrgencyText(request.urgency)} Priority
                  </div>
                </div>
              ))}
              {data.requests.length > 3 && (
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
                  +{data.requests.length - 3} more requests
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RequestModal({ request, onClose, onApproveReject }) {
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

  const getUrgencyText = (urgency) => {
    switch (urgency) {
      case 1: return 'Low';
      case 2: return 'Medium';  
      case 3: return 'High';
      default: return 'Unknown';
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal large">
        <div className="modal-header">
          <h3>Asset Request Review - #{request.id}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-content">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <p><strong>Employee:</strong> {request.employeeName}</p>
            <p><strong>Department:</strong> 
              <span className={`department-badge ${request.department}`} style={{ marginLeft: '8px' }}>
                {request.department || 'Unknown'}
              </span>
            </p>
            <p><strong>Asset:</strong>{request.assetType}</p>
            <p><strong>Priority:</strong> 
              <span className={`urgency-badge ${getUrgencyText(request.urgency).toLowerCase()}`} style={{ marginLeft: '8px' }}>
                {getUrgencyText(request.urgency)}
              </span>
            </p>
            <p><strong>Submitted:</strong> {new Date(request.createdAt).toLocaleDateString()}</p>
            <p><strong>Preferred Date:</strong> {new Date(request.preferredDeliveryDate).toLocaleDateString()}</p>
          </div>

          {request.status === 2 && (
            <div className="info-card">
              <strong style={{ color: '#1e40af' }}>Department Head ({request.department}) Already Approved</strong>
              <div style={{ fontSize: '12px', color: '#1e40af', marginTop: '4px' }}>
                Comments: {request.departmentHeadComments || 'No additional comments'}
              </div>
              <div style={{ fontSize: '12px', color: '#1e40af', marginTop: '2px' }}>
                Approved: {request.departmentHeadApprovedAt ? new Date(request.departmentHeadApprovedAt).toLocaleString() : 'N/A'}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '16px' }}>
            <p><strong>Description:</strong></p>
            <div style={{ backgroundColor: '#f9fafb', padding: '16px', borderRadius: '6px', marginTop: '8px', border: '1px solid #e5e7eb' }}>
              {request.justification || 'No justification provided'}
            </div>
          </div>
          <div className="form-group">
            <label>Asset Manager Final Comments</label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={4}
              placeholder="Add your final decision comments..."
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
            {loadingButton === 'reject' ? 'Processing...' : 'Reject (Final)'}
          </button>
          
          <button
            className="btn btn-success"
            onClick={() => handleSubmit(true)}
            disabled={loadingButton !== null}
          >
            {loadingButton === 'approve' ? 'Processing...' : 'Approve (Final)'}
          </button>
        </div>
      </div>
    </div>
  );
}

function InventoryManagement() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      const data = await inventoryService.getAllInventory();
      setInventory(data);
    } catch (error) {
      console.error('Failed to load inventory:', error);
      showToast('Failed to load inventory data', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner"></div><p>Loading inventory...</p></div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Inventory for ALL departments</h2>
      </div>

      <div className="card">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-title">Total Items</div>
            <div className="stat-value">{inventory.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-title">Available Units</div>
            <div className="stat-value">{inventory.reduce((sum, item) => sum + item.availableQuantity, 0)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-title">Low Stock Items</div>
            <div className="stat-value" style={{ color: '#dc2626' }}>{inventory.filter(item => item.availableQuantity <= 5).length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-title">Asset Types</div>
            <div className="stat-value">{new Set(inventory.map(item => item.assetType)).size}</div>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="requests-table">
            <thead>
              <tr>
                <th>Asset Type</th>
                <th>Available</th>
                <th>Total</th>
                <th>Allocated</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.assetType}</strong></td>
                  <td>{item.availableQuantity}</td>
                  <td>{item.totalQuantity}</td>
                  <td>{item.totalQuantity - item.availableQuantity}</td>
                  <td>
                    <span className={`inventory-status ${
                      item.availableQuantity > 10 ? 'inventory-available' : 
                      item.availableQuantity > 0 ? 'inventory-low' : 'inventory-out-of-stock'
                    }`}>
                      <span className="inventory-status-dot"></span>
                      {item.availableQuantity > 10 ? 'Available' : 
                       item.availableQuantity > 0 ? 'Low Stock' : 'Out of Stock'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AssetManagerDashboard;
