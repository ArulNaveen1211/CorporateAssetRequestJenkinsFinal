import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import assetRequestService from "../../services/assetRequestService";

function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="dashboard-layout">
      <Sidebar user={user} logout={logout} currentPath={location.pathname} />
      <div className="main-content">
        <Header title="Employee Dashboard" user={user} />
        <div className="content">
          <Routes>
            <Route path="/" element={<DashboardHome />} />
            <Route path="/new-request" element={<NewRequest />} />
            <Route path="/requests/:filter" element={<FilteredRequests />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/employee" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
function Sidebar({ user, logout, currentPath }) {
  const menuItems = [
    { path: "/employee", label: "Dashboard" },
    { path: "/employee/new-request", label: "New Request" },
    { path: "/employee/profile", label: "Profile" },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">CARS</div>
        <div className="sidebar-subtitle">Employee Portal</div>
        <div
          style={{
            fontSize: "10px",
            color: "#059669",
            marginTop: "4px",
            fontWeight: "bold",
          }}
        >
        </div>
      </div>

      <nav>
        <ul className="sidebar-nav">
          {menuItems.map((item) => (
            <li key={item.path} className="sidebar-nav-item">
              <Link
                to={item.path}
                className={`sidebar-nav-link ${
                  currentPath === item.path ? "active" : ""
                }`}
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
          <span>
            {user?.firstName} {user?.lastName}
          </span>
        </div>
      </div>
    </div>
  );
}

function DashboardHome() {
  const [stats, setStats] = useState({
    totalRequests: 0,
    rejectedRequests: 0,
    pendingRequests: 0,
    completedRequests: 0,
    inProgressRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const requests = await assetRequestService.getMyRequests();
      console.log("Dashboard requests loaded:", requests);

      setStats({
        totalRequests: requests.length,
        rejectedRequests: requests.filter((r) => r.status === 4).length, // ✅ CHANGED
        pendingRequests: requests.filter((r) => r.status === 1).length,
        inProgressRequests: requests.filter((r) => r.status === 2).length,
        completedRequests: requests.filter(
          (r) => r.status === 3 || r.status === 5 || r.status === 6
        ).length,
      });
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Dashboard Overview</h2>       
      </div>

      <div className="stats-grid">
        <Link to="/employee/requests/all" className="stat-card clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-title">Total Requests</div>
          <div className="stat-value">{stats.totalRequests}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
          </div>
        </Link>
        <Link to="/employee/requests/rejected" className="stat-card clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-title">Rejected Requests</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>{stats.rejectedRequests}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
          </div>
        </Link>
        
        <Link to="/employee/requests/pending" className="stat-card clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-title">Under Review</div>
          <div className="stat-value" style={{ color: '#f59e0b' }}>
            {stats.pendingRequests + stats.inProgressRequests}
          </div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
          </div>
        </Link>
        
        <Link to="/employee/requests/completed" className="stat-card clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="stat-title">Completed</div>
          <div className="stat-value" style={{ color: '#059669' }}>{stats.completedRequests}</div>
          <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
          </div>
        </Link>
      </div>    
    </div>
  );
}

function FilteredRequests() {
  const { filter } = useParams();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [urgencyFilter, setUrgencyFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await assetRequestService.getMyRequests();
      setRequests(data);
    } catch (error) {
      console.error("Failed to load requests:", error);
      showToast("Failed to load requests", "error");
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAndSortedRequests = () => {
    let filtered = [...requests];
    switch (filter) {
      case 'pending':
        filtered = filtered.filter(r => [1, 2].includes(r.status)); 
        break;
      case 'completed':
        filtered = filtered.filter(r => [3, 5, 6].includes(r.status));
        break;
      case 'rejected':
        filtered = filtered.filter(r => r.status === 4); 
        break;
      case 'all':
      default:
       
        break;
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(request => 
        request.assetType.toLowerCase().includes(query) ||
        request.id.toString().includes(query) ||
        getStatusText(request.status).toLowerCase().includes(query) ||
        (request.comments && request.comments.toLowerCase().includes(query)) ||
        (request.justification && request.justification.toLowerCase().includes(query))
      );
    }

    if (statusFilter !== "All") {
      filtered = filtered.filter(request => {
        const status = parseInt(request.status);
        switch (statusFilter) {
          case "Pending": return status === 1;
          case "Department Approved": return status === 2;
          case "Manager Approved": return status === 3;
          case "Rejected": return status === 4;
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

    if (dateFilter !== "All") {
      const now = new Date();
      filtered = filtered.filter(request => {
        const requestDate = new Date(request.createdAt);
        const daysDiff = (now - requestDate) / (1000 * 60 * 60 * 24);
        
        switch (dateFilter) {
          case "Last 7 days": return daysDiff <= 7;
          case "Last 30 days": return daysDiff <= 30;
          case "Last 90 days": return daysDiff <= 90;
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
        case "status":
          return a.status - b.status;
        case "urgency":
          return b.urgency - a.urgency;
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
    setDateFilter("All");
    setSortBy("newest");
  };

  const getStatusText = (status) => {
    switch (parseInt(status)) {
      case 1: return "Pending Review";
      case 2: return "Approved by Department Head";
      case 3: return "Approved for Allocation";
      case 4: return "Rejected";
      default: return `Unknown Status (${status})`;
    }
  };

  const getStatusClass = (status) => {
    switch (parseInt(status)) {
      case 1: return "status-pending";
      case 2: return "status-department-approved";
      case 3: return "status-approved";
      case 4: return "status-rejected";
      default: return "status-pending";
    }
  };

  const getWorkflowStage = (status, urgency) => {
    switch (parseInt(status)) {
      case 1:
        return urgency === 3
          ? "Awaiting Department Head Approval"
          : "Awaiting Asset Manager Review";
      case 2: return "Awaiting Asset Manager Final Decision";
      case 3: return "Ready for Asset Allocation";
      case 4: return "Request Rejected";
      default: return "Unknown Stage";
    }
  };

  const getDisplayComments = (request) => {
    if (request.status === 4) {
      return request.comments || "Request was rejected";
    } else if (request.status === 2) {
      return `Dept Head: ${request.departmentHeadComments || "Approved"} (Forwarded to Asset Manager)`;
    } else if (request.status === 3) {
      return `Asset Manager: ${request.comments || "Final approval granted"}`;
    } else if (request.status === 5 || request.status === 6) {
      return request.comments || "Asset allocated successfully";
    }
    return "Processing...";
  };

  const getUrgencyText = (urgency) => {
    switch (urgency) {
      case 1: return "Low";
      case 2: return "Medium";
      case 3: return "High";
      default: return "Unknown";
    }
  };

  const getFilterTitle = () => {
    switch (filter) {
      case 'pending': return 'Pending Requests';
      case 'completed': return 'Completed Requests';
      case 'rejected': return 'Rejected Requests';
      case 'all':
      default: return 'All Requests';
    }
  };

  const getFilterDescription = () => {
    switch (filter) {
      case 'pending': return '';
      case 'completed': return '';
      case 'rejected': return '';
      case 'all':
      default: return '';
    }
  };

  if (loading) {
    return <div className="loading">Loading your requests...</div>;
  }

  const filteredRequests = getFilteredAndSortedRequests();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">{getFilterTitle()}</h2>
        <p className="page-subtitle">{getFilterDescription()}</p>
        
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
              placeholder="Search by Asset Type, Request ID, Status, or Comments..."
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
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Status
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
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Department Approved">Department Approved</option>
                <option value="Manager Approved">Manager Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Priority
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
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", fontWeight: "500", color: "#374151" }}>
                Time Period
              </label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white"
                }}
              >
                <option value="All">All Time</option>
                <option value="Last 7 days">Last 7 days</option>
                <option value="Last 30 days">Last 30 days</option>
                <option value="Last 90 days">Last 90 days</option>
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
                <option value="asset">By Asset Type</option>
                <option value="status">By Status</option>
                <option value="urgency">By Priority</option>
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
              Clear Filters
            </button>
          </div>
          <div style={{ marginTop: "12px", fontSize: "13px", color: "#6b7280" }}>
            <strong>Showing {filteredRequests.length} of {requests.length} requests</strong>
            {searchQuery && <span> • Searching for "{searchQuery}"</span>}
            {statusFilter !== "All" && <span> • Status: {statusFilter}</span>}
            {urgencyFilter !== "All" && <span> • Priority: {urgencyFilter}</span>}
            {dateFilter !== "All" && <span> • {dateFilter}</span>}
          </div>
        </div>
        {filteredRequests.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            {requests.length === 0 ? (
              <>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
                <h3>No requests found</h3>
                <p>You haven't submitted any requests yet.</p>
                <Link to="/employee/new-request" className="btn btn-primary">
                  Create Your First Request
                </Link>
              </>
            ) : (
              <div>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
                <h3>No requests match your filters</h3>
                <p style={{ marginBottom: "16px" }}>Try adjusting your search criteria or clearing filters.</p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Asset Requested</th>
                    <th>Status</th>
                    <th>Workflow Stage</th>
                    <th>Priority</th>
                    <th>Submitted</th>
                    <th>Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request.id}>
                      <td>#{request.id}</td>
                      <td>
                        <strong>{request.assetType}</strong>
                      </td>
                      <td>
                        <span
                          className={`status-badge ${getStatusClass(
                            request.status
                          )}`}
                        >
                          {getStatusText(request.status)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`workflow-badge workflow-${
                            request.status === 1
                              ? "pending"
                              : request.status === 2
                              ? "dept-head"
                              : request.status === 3
                              ? "asset-manager"
                              : request.status === 4
                              ? "rejected"
                              : "complete"
                          }`}
                        >
                          {getWorkflowStage(request.status, request.urgency)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`urgency-${getUrgencyText(
                            request.urgency
                          ).toLowerCase()}`}
                        >
                          {getUrgencyText(request.urgency)}
                        </span>
                      </td>
                      <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                      <td>{getDisplayComments(request)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
function NewRequest() {
  const [formData, setFormData] = useState({
    assetType: "",
    justification: "",
    urgency: 1,
    preferredDeliveryDate: "",
  });
  
  const [assetTypes, setAssetTypes] = useState([]);
  const [assetTypesLoading, setAssetTypesLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    loadAssetTypes();
  }, []);

  const loadAssetTypes = async () => {
    try {
      setAssetTypesLoading(true);
      console.log('Loading available asset types...');
      
      const { default: inventoryService } = await import('../../services/inventoryService');
      const inventory = await inventoryService.getAllInventory();
      
      const availableAssets = inventory.filter(item => 
        item.status === 1 && item.availableQuantity > 0
      );
      
      const uniqueAssetTypes = [...new Set(availableAssets.map(item => item.assetType))];
      
      console.log('Loaded asset types:', uniqueAssetTypes);
      setAssetTypes(uniqueAssetTypes);
    } catch (error) {
      console.error('Failed to load asset types:', error);
      showToast('Failed to load asset types. Using default list.', 'warning');
      
      setAssetTypes([
        "Laptop", "Monitor", "Software", "Keyboard",
        "Mouse", "Headset", "Printer", "Tablet",
      ]);
    } finally {
      setAssetTypesLoading(false);
    }
  };

  useEffect(() => {
    const handleFocus = () => {
      console.log('Window focused - refreshing asset types...');
      loadAssetTypes();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log(formData);

    if (formData.justification.trim().length < 10) {
      showToast("Justification must be at least 10 characters long", "error");
      return;
    }

    if (formData.justification.trim().length > 500) {
      showToast("Justification cannot exceed 500 characters", "error");
      return;
    }

    const today = new Date();
    const todayString = today.getFullYear() +
      "-" +
      String(today.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(today.getDate()).padStart(2, "0");

    const selectedDateString = formData.preferredDeliveryDate;

    console.log("Date validation - Today:", todayString, "Selected:", selectedDateString);

    if (selectedDateString < todayString) {
      showToast("Preferred delivery date must be today or later", "error");
      return;
    }

    setLoading(true);

    try {
      await assetRequestService.createRequest({
        ...formData,
        quantity: 1,
        justification: formData.justification.trim(),
      });

      const urgencyText =
        formData.urgency === 3
          ? "HIGH URGENCY"
          : formData.urgency === 2
          ? "MEDIUM"
          : "LOW";

      const nextStep =
        formData.urgency === 3
          ? "Department Head will review first, then Asset Manager"
          : "Asset Manager will review directly";

      showToast(
        `Request submitted successfully${formData.assetType}! (${urgencyText}) - ${nextStep}`,
        "success"
      );

      setFormData({
        assetType: "",
        justification: "",
        urgency: 1,
        preferredDeliveryDate: "",
      });
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "urgency" ? parseInt(value) : value,
    }));
  };

  const handleRefreshAssets = async () => {
    await loadAssetTypes();
    showToast('Asset types refreshed!', 'info');
  };

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">New Asset Request</h2>
        <p className="page-subtitle">Request one asset at a time for better tracking</p>      
      </div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="assetType">
              Asset Type *
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select
                id="assetType"
                name="assetType"
                className="form-select"
                value={formData.assetType}
                onChange={handleChange}
                required
                disabled={loading || assetTypesLoading}
                style={{ flex: 1 }}
              >
                <option value="">
                  {assetTypesLoading ? "Loading assets..." : "Select one asset to request"}
                </option>
                {assetTypes.map((type) => (
                  <option key={type} value={type}>
                    {type} (1 unit per request)
                  </option>
                ))}
              </select>
              
              <button
                type="button"
                onClick={handleRefreshAssets}
                className="btn btn-sm btn-secondary"
                disabled={loading || assetTypesLoading}
                title="Refresh asset list"
              >
                {assetTypesLoading}
                Refresh
              </button>
            </div>           
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="justification">
              Description * (10-500 characters)
            </label>
            <textarea
              id="justification"
              name="justification"
              className="form-input"
              value={formData.justification}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={500}
              rows={4}
              placeholder={`Explain why you need this ${formData.assetType || 'asset'}...`}
            />
            <div
              style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}
            >
              {formData.justification.length}/500 characters
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="urgency">
              Priority Level *
            </label>
            <select
              id="urgency"
              name="urgency"
              className="form-select"
              value={formData.urgency}
              onChange={handleChange}
              required
            >
              <option value={1}>Low</option>
              <option value={2}>Medium</option>
              <option value={3}>High</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="preferredDeliveryDate">
              Preferred Delivery Date * (Today or later)
            </label>
            <input
              type="date"
              id="preferredDeliveryDate"
              name="preferredDeliveryDate"
              className="form-input"
              value={formData.preferredDeliveryDate}
              onChange={handleChange}
              required
              min={new Date().toLocaleDateString('en-CA')}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading || assetTypesLoading}>
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}
function Profile() {
  const { user } = useAuth();

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">My Profile</h2>
        <p className="page-subtitle">
          View your profile information
        </p>
      </div>

      <div className="card">
        <div className="form-group">
          <label className="form-label">First Name</label>
          <input
            type="text"
            className="form-input"
            value={user?.firstName || ""}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label">Last Name</label>
          <input
            type="text"
            className="form-input"
            value={user?.lastName || ""}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-input"
            value={user?.email || ""}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            value={user?.department || ""}
            disabled
          />
        </div>

        <div className="form-group">
          <label className="form-label">Role</label>
          <input
            type="text"
            className="form-input"
            value={user?.role || ""}
            disabled
          />
        </div>

        <p style={{ color: "#6b7280", fontSize: "14px", marginTop: "20px" }}>
          Contact your administrator to update profile information.
        </p>
      </div>
    </div>
  );
}

export default EmployeeDashboard;
