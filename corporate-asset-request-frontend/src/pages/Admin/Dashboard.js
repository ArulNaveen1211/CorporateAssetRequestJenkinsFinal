import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import adminService from "../../services/adminService";
import authService from "../../services/authService";
import inventoryService from "../../services/inventoryService";
import api from "../../services/api";
function AdminDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  return (
    <div className="dashboard-layout">
      <Sidebar user={user} logout={logout} currentPath={location.pathname} />
      <div className="main-content">
        <Header
          title="Administrator Dashboard"
          user={user}
        />
        <div className="content">
          <Routes>
            <Route path="/" element={<AdminHome />} />
            <Route path="/assets" element={<AssetManagement />} />
            <Route path="/users" element={<UserManagement />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/analytics" element={<SystemAnalytics />} />
            <Route path="/audit" element={<AuditLogs />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
function Sidebar({ user, logout, currentPath }) {
  const menuItems = [
    { path: "/admin",label: "Dashboard" },
    { path: "/admin/reports", label: "Export Reports" }
    
  ];
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">Asset Requst System</div>
        <div className="sidebar-subtitle">Administrator</div>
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
      <div className="user-menu-button">
        <span>👤</span>
        <span>
          {user?.firstName} {user?.lastName}
        </span>
      </div>
    </div>
  );
}
function AdminHome() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRequests: 0,
    systemUptime: "99.9%",
    activeAssets: 0,
    totalAssets: 0,
    availableAssets: 0,
    lowStockAssets: 0,
  });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    loadDashboardData();
  }, []);
  const loadDashboardData = async () => {
    try {
      const [users, inventory] = await Promise.all([
        adminService.getUsers(),
        inventoryService.getAllInventory(),
      ]);
      setStats({
        totalUsers: users.length,
        totalRequests: 1245,
        systemUptime: "99.9%",
        totalAssets: inventory.length,
        activeAssets: inventory.reduce(
          (sum, item) => sum + item.availableQuantity,
          0
        ),
        availableAssets: inventory.filter((item) => item.status === 1).length,
        lowStockAssets: inventory.filter((item) => item.availableQuantity <= 5)
          .length,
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
        <h2 className="page-title">System Overview</h2>        
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-title">Total Users</div>
          <div className="stat-value">{stats.totalUsers}</div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            System-wide accounts
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Total Assets</div>
          <div className="stat-value">{stats.totalAssets}</div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            Asset types managed
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Available Assets</div>
          <div className="stat-value" style={{ color: "#059669" }}>
            {stats.availableAssets}
          </div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            Ready for requests
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Low Stock Items</div>
          <div className="stat-value" style={{ color: "#d97706" }}>
            {stats.lowStockAssets}
          </div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            Need restocking
          </div>
        </div>
      </div>
      <div className="card">
      <div
          style={{
            marginTop: "20px",
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <Link to="/admin/assets" className="btn btn-primary">
            Manage Assets
          </Link>
          <Link to="/admin/users" className="btn btn-primary">
            Manage Users
          </Link>
          <Link to="/admin/analytics" className="btn btn-primary">
            View Analytics
          </Link>
          
        </div>
      </div>
    </div>
  );
}

function AssetManagement() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [stockLevelFilter, setStockLevelFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  useEffect(() => {
    loadAssets();
  }, []);
  const loadAssets = async () => {
    try {
      const data = await inventoryService.getAllInventory();
      setAssets(data);
    } catch (error) {
      console.error("Failed to load assets:", error);
      showToast("Failed to load assets", "error");
    } finally {
      setLoading(false);
    }
  };
  const getFilteredAndSortedAssets = () => {
    let filtered = assets;
    // Text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (asset) =>
          asset.assetType.toLowerCase().includes(query) ||
          asset.id.toString().includes(query)
      );
    }
    // Status filter
    if (statusFilter !== "All") {
      filtered = filtered.filter((asset) => {
        switch (statusFilter) {
          case "Available":
            return asset.status === 1;
          case "Low Stock":
            return asset.status === 2 || asset.availableQuantity <= 5;
          case "Out of Stock":
            return asset.status === 3 || asset.availableQuantity === 0;
          default:
            return true;
        }
      });
    }
    // Stock level filter
    if (stockLevelFilter !== "All") {
      filtered = filtered.filter((asset) => {
        switch (stockLevelFilter) {
          case "High Stock":
            return asset.availableQuantity > 20;
          case "Medium Stock":
            return asset.availableQuantity > 5 && asset.availableQuantity <= 20;
          case "Low Stock":
            return asset.availableQuantity > 0 && asset.availableQuantity <= 5;
          case "Out of Stock":
            return asset.availableQuantity === 0;
          default:
            return true;
        }
      });
    }
    // Sorting
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "name":
          aVal = a.assetType.toLowerCase();
          bVal = b.assetType.toLowerCase();
          break;
        case "available":
          aVal = a.availableQuantity;
          bVal = b.availableQuantity;
          break;
        case "total":
          aVal = a.totalQuantity;
          bVal = b.totalQuantity;
          break;
        case "lastUpdated":
          aVal = new Date(a.lastUpdated);
          bVal = new Date(b.lastUpdated);
          break;
        default:
          return 0;
      }
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return filtered;
  };
  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("All");
    setStockLevelFilter("All");
    setSortBy("name");
    setSortOrder("asc");
  };
  const handleUpdateAsset = async (id, assetData) => {
    try {
      console.log("Updating asset:", id, assetData);
      const updatedAsset = await inventoryService.updateAsset(id, assetData);
      console.log("Updated asset response:", updatedAsset);
      if (!updatedAsset || !updatedAsset.id) {
        throw new Error("Invalid response from server");
      }
      showToast("Asset updated successfully!", "success");
      setAssets((prevAssets) =>
        prevAssets.map((asset) =>
          asset.id === id
            ? {
                ...asset,
                ...updatedAsset,
                id: asset.id,
                lastUpdated:
                  updatedAsset.lastUpdated || new Date().toISOString(),
              }
            : asset
        )
      );
      setShowEditModal(false);
      setSelectedAsset(null);
    } catch (error) {
      console.error("Update asset error:", error);
      showToast(error.message || "Failed to update asset", "error");
      loadAssets();
    }
  };
  const handleAddAsset = async (assetData) => {
    try {
      console.log("Adding asset:", assetData);
      const newAsset = await inventoryService.addAsset(assetData);
      console.log("Added asset response:", newAsset);
      if (!newAsset || !newAsset.id) {
        throw new Error("Invalid response from server");
      }
      showToast("Asset added successfully!", "success");
      setAssets((prevAssets) => [
        ...prevAssets,
        {
          ...newAsset,
          lastUpdated: newAsset.lastUpdated || new Date().toISOString(),
        },
      ]);
      setShowAddModal(false);
    } catch (error) {
      console.error("Add asset error:", error);
      showToast(error.message || "Failed to add asset", "error");
      loadAssets();
    }
  };
  const handleDeleteAsset = async (id, assetName) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${assetName}"? This action cannot be undone.`
      )
    ) {
      try {
        await inventoryService.deleteAsset(id);
        showToast("Asset deleted successfully!", "success");
        setAssets((prevAssets) =>
          prevAssets.filter((asset) => asset.id !== id)
        );
      } catch (error) {
        showToast(error.message, "error");
      }
    }
  };
 
  const getStatusBadge = (asset) => {
    if (asset.availableQuantity === 0) {
      return <span className="status-badge status-rejected">Out of Stock</span>;
    } else if (asset.availableQuantity <= 5) {
      return <span className="status-badge status-low">Low Stock</span>;
    } else {
      return <span className="status-badge status-approved">Available</span>;
    }
  };
  if (loading) {
    return <div className="loading">Loading assets...</div>;
  }
  const filteredAssets = getFilteredAndSortedAssets();
  return (
    <div>
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2 className="page-title">Stock Management</h2>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowAddModal(true)}
        >
          Add New Asset Type
        </button>
      </div>
      <div className="card">
        <div
          style={{
            background: "#f8fafc",
            padding: "20px",
            borderRadius: "8px",
            marginBottom: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <input
              type="text"
              placeholder="Search by Asset Type or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "12px",
              alignItems: "end",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Availability Status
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
                  background: "white",
                }}
              >
                <option value="All">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Stock Level Range
              </label>
              <select
                value={stockLevelFilter}
                onChange={(e) => setStockLevelFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="All">All Levels</option>
                <option value="High Stock">High Stock (&gt;20)</option>
                <option value="Medium Stock">Medium Stock (6-20)</option>
                <option value="Low Stock">Low Stock (1-5)</option>
                <option value="Out of Stock">Out of Stock (0)</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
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
                  background: "white",
                }}
              >
                <option value="name">Asset Name</option>
                <option value="available">Available Quantity</option>
                <option value="total">Total Quantity</option>
                <option value="lastUpdated">Last Updated</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Order
              </label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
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
                height: "fit-content",
              }}
            >
              Clear All
            </button>
          </div>
          <div
            style={{ marginTop: "12px", fontSize: "13px", color: "#6b7280" }}
          >
            <strong>
              Showing {filteredAssets.length} of {assets.length} asset types
            </strong>
            {searchQuery && <span> • Searching for "{searchQuery}"</span>}
            {statusFilter !== "All" && <span> • Status: {statusFilter}</span>}
            {stockLevelFilter !== "All" && <span> • {stockLevelFilter}</span>}
            <span>
              {" "}
              • Sorted by {sortBy} ({sortOrder})
            </span>
          </div>
        </div>
        {filteredAssets.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            {assets.length === 0 ? (
              <div>
                <p>No assets found in the system.</p>
                <button
                  className="btn btn-primary"
                  onClick={() => setShowAddModal(true)}
                >
                  Add Your Asset Type
                </button>
              </div>
            ) : (
              <div>
                <p style={{ marginBottom: "16px" }}>
                  No assets match your current filters.
                </p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear Filters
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
                    <th>Asset Type</th>
                    <th>Available for Single Requests</th>
                    <th>Total Quantity</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <strong>{asset.assetType}</strong>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          ID: {asset.id} • Single Asset Tracking
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: "18px",
                            fontWeight: "bold",
                            color:
                              asset.availableQuantity === 0
                                ? "#dc2626"
                                : asset.availableQuantity <= 5
                                ? "#d97706"
                                : "#059669",
                          }}
                        >
                          {asset.availableQuantity}
                        </span>
                        <div style={{ fontSize: "11px", color: "#6b7280" }}>
                          units available
                        </div>
                      </td>
                      <td>
                        <strong>{asset.totalQuantity}</strong>
                      </td>
                      <td>{getStatusBadge(asset)}</td>
                      <td>
                        <div>
                          {new Date(asset.lastUpdated).toLocaleDateString()}
                        </div>
                        <div style={{ fontSize: "11px", color: "#6b7280" }}>
                          {new Date(asset.lastUpdated).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>
                      <td>
                        <div
                          className="action-buttons"
                          style={{ display: "flex", gap: "8px" }}
                        >
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setSelectedAsset(asset);
                              setShowEditModal(true);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() =>
                              handleDeleteAsset(asset.id, asset.assetType)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      {showAddModal && (
        <AssetFormModal
          title="Add New Asset Type"
          onClose={() => setShowAddModal(false)}
          onSubmit={handleAddAsset}
        />
      )}
      {showEditModal && selectedAsset && (
        <AssetFormModal
          title="Edit Asset Type"
          asset={selectedAsset}
          onClose={() => {
            setShowEditModal(false);
            setSelectedAsset(null);
          }}
          onSubmit={(data) => handleUpdateAsset(selectedAsset.id, data)}
        />
      )}
    </div>
  );
}
function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddUser, setShowAddUser] = useState(false);
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [departments, setDepartments] = useState([]);
  useEffect(() => {
    loadUsers();
  }, []);
  const loadUsers = async () => {
    try {
      const data = await adminService.getUsers();
      setUsers(data);
      const uniqueDepartments = [
        ...new Set(data.map((u) => u.department).filter(Boolean)),
      ];
      setDepartments(uniqueDepartments);
    } catch (error) {
      console.error("Failed to load users:", error);
      showToast("Failed to load users", "error");
    } finally {
      setLoading(false);
    }
  };
  const getFilteredAndSortedUsers = () => {
    let filtered = users;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (user) =>
          `${user.firstName} ${user.lastName}`.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          (user.department && user.department.toLowerCase().includes(query)) ||
          user.id.toString().includes(query)
      );
    }
    // Role filter
    if (roleFilter !== "All") {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }
    // Department filter
    if (departmentFilter !== "All") {
      filtered = filtered.filter(
        (user) => user.department === departmentFilter
      );
    }
    // Status filter
    if (statusFilter !== "All") {
      filtered = filtered.filter((user) => {
        switch (statusFilter) {
          case "Active":
            return user.isActive === true;
          case "Inactive":
            return user.isActive === false;
          default:
            return true;
        }
      });
    }
    // Sorting
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case "name":
          aVal = `${a.firstName} ${a.lastName}`.toLowerCase();
          bVal = `${b.firstName} ${b.lastName}`.toLowerCase();
          break;
        case "email":
          aVal = a.email.toLowerCase();
          bVal = b.email.toLowerCase();
          break;
        case "department":
          aVal = (a.department || "").toLowerCase();
          bVal = (b.department || "").toLowerCase();
          break;
        case "role":
          aVal = a.role.toLowerCase();
          bVal = b.role.toLowerCase();
          break;
        case "created":
          aVal = new Date(a.createdAt);
          bVal = new Date(b.createdAt);
          break;
        default:
          return 0;
      }
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return filtered;
  };
  const clearFilters = () => {
    setSearchQuery("");
    setRoleFilter("All");
    setDepartmentFilter("All");
    setStatusFilter("All");
    setSortBy("name");
    setSortOrder("asc");
  };
  const handleStatusChange = async (userId, isActive) => {
    try {
      await adminService.updateUserStatus(userId, isActive);
      showToast(
        `User ${isActive ? "activated" : "deactivated"} successfully`,
        "success"
      );
      loadUsers();
    } catch (error) {
      showToast(error.message, "error");
    }
  };
  if (loading) {
    return <div className="loading">Loading users...</div>;
  }
  const filteredUsers = getFilteredAndSortedUsers();
  return (
    <div>
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <h2 className="page-title">User Management</h2>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowAddUser(true)}
        >
          Add New User
        </button>
      </div>
      <div className="card">
        <div
          style={{
            background: "#f8fafc",
            padding: "20px",
            borderRadius: "8px",
            marginBottom: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <input
              type="text"
              placeholder="Search by Name, Email, Department, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "12px",
              alignItems: "end",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Role
              </label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="All">All Roles</option>
                <option value="Employee">Employee</option>
                <option value="AssetManager">Asset Manager</option>
                <option value="DepartmentHead">Department Head</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Department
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
                  background: "white",
                }}
              >
                <option value="All">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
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
                  background: "white",
                }}
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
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
                  background: "white",
                }}
              >
                <option value="name">Name</option>
                <option value="email">Email</option>
                <option value="department">Department</option>
                <option value="role">Role</option>
                <option value="created">Created Date</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Order
              </label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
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
                height: "fit-content",
              }}
            >
              Clear All
            </button>
          </div>
          <div
            style={{ marginTop: "12px", fontSize: "13px", color: "#6b7280" }}
          >
            <strong>
              Showing {filteredUsers.length} of {users.length} users
            </strong>
            {searchQuery && <span> • Searching for "{searchQuery}"</span>}
            {roleFilter !== "All" && <span> • Role: {roleFilter}</span>}
            {departmentFilter !== "All" && (
              <span> • Dept: {departmentFilter}</span>
            )}
            {statusFilter !== "All" && <span> • Status: {statusFilter}</span>}
          </div>
        </div>
        {filteredUsers.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            {users.length === 0 ? (
              <p>No users found in the system.</p>
            ) : (
              <div>
                <p style={{ marginBottom: "16px" }}>
                  No users match your current filters.
                </p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>
                        {user.firstName} {user.lastName}
                      </strong>
                     
                    </td>
                    <td>{user.email}</td>
                    <td>{user.department}</td>
                    <td>
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: "500",
                          background:
                            user.role === "Admin"
                              ? "#fee2e2"
                              : user.role === "AssetManager"
                              ? "#dbeafe"
                              : user.role === "DepartmentHead"
                              ? "#fef3c7"
                              : "#f3f4f6",
                          color:
                            user.role === "Admin"
                              ? "#991b1b"
                              : user.role === "AssetManager"
                              ? "#1e40af"
                              : user.role === "DepartmentHead"
                              ? "#92400e"
                              : "#374151",
                        }}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          user.isActive ? "status-approved" : "status-rejected"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div>{new Date(user.createdAt).toLocaleDateString()}</div>
                      <div style={{ fontSize: "11px", color: "#6b7280" }}>
                        {new Date(user.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className={`btn ${
                            user.isActive ? "btn-secondary" : "btn-success"
                          }`}
                          onClick={() =>
                            handleStatusChange(user.id, !user.isActive)
                          }
                          style={{ fontSize: "12px" }}
                        >
                          {user.isActive ? "Deactivate" : "Activate"}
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
      {showAddUser && (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onUserAdded={() => {
            loadUsers();
            setShowAddUser(false);
          }}
        />
      )}
    </div>
  );
}
function AssetFormModal({ title, asset = null, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    assetType: asset?.assetType || "",
    availableQuantity: asset?.availableQuantity || 0,
    totalQuantity: asset?.totalQuantity || 0,
    status: asset?.status || 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (asset) {
      setFormData({
        assetType: asset.assetType || "",
        availableQuantity: asset.availableQuantity || 0,
        totalQuantity: asset.totalQuantity || 0,
        status: asset.status || 1,
      });
    }
  }, [asset]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.assetType.trim()) {
      setError("Asset Type is required");
      return;
    }
    const totalQty = parseInt(formData.totalQuantity);
    const availableQty = parseInt(formData.availableQuantity);
    if (isNaN(totalQty) || totalQty <= 0) {
      setError("Total Quantity must be a valid number greater than 0");
      return;
    }
    if (isNaN(availableQty) || availableQty < 0) {
      setError("Available Quantity must be a valid number (0 or greater)");
      return;
    }
    if (availableQty > totalQty) {
      setError("Available Quantity cannot exceed Total Quantity");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const submitData = {
        assetType: formData.assetType.trim(),
        totalQuantity: totalQty,
        availableQuantity: availableQty,
        status: parseInt(formData.status),
      };
      console.log("Submitting asset data:", submitData);
      await onSubmit(submitData);
    } catch (err) {
      console.error("Form submission error:", err);
      setError(err.message || "Failed to save asset");
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let processedValue = value;
    if (type === "number") {
      processedValue = value === "" ? "" : value;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: processedValue,
    }));
    if (error) setError("");
  };
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        {error && (
          <div
            style={{
              backgroundColor: "#fee2e2",
              color: "#dc2626",
              padding: "12px",
              borderRadius: "6px",
              marginBottom: "16px",
              border: "1px solid #fca5a5",
            }}
          >
            <strong>Error:</strong> {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="assetType">
              Asset Type *
            </label>
            <input
              type="text"
              id="assetType"
              name="assetType"
              className="form-input"
              value={formData.assetType}
              onChange={handleChange}
              required
              disabled={loading}
              placeholder="e.g., Laptop, Monitor, Software License"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="totalQuantity">
              Total Quantity *
            </label>
            <input
              type="number"
              id="totalQuantity"
              name="totalQuantity"
              className="form-input"
              value={formData.totalQuantity}
              onChange={handleChange}
              required
              disabled={loading}
              min="1"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="availableQuantity">
              Available Quantity *
            </label>
            <input
              type="number"
              id="availableQuantity"
              name="availableQuantity"
              className="form-input"
              value={formData.availableQuantity}
              onChange={handleChange}
              required
              disabled={loading}
              min="0"
            />
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Saving..." : asset ? "Update Asset" : "Add Asset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
function AddUserModal({ onClose, onUserAdded }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    department: "",
    role: "Employee",
  });
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const departments = [
    "IT",
    "HR",
    "Finance",
    "Marketing",
    "Sales",
    "Operations",
  ];
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.register(formData);
      showToast(
        "User created successfully! Password reset email sent.",
        "success"
      );
      onUserAdded();
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Add New User</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
            }}
          >
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                name="firstName"
                className="form-input"
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                name="lastName"
                className="form-input"
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              name="email"
              className="form-input"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Temporary Password *</label>
            <input
              type="password"
              name="password"
              className="form-input"
              value={formData.password}
              onChange={handleChange}
              required
              pattern="^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
              placeholder="User will be asked to reset this password"
            />
            <p style={{ color: 'red', fontSize: '14px', marginTop: '8px' }}>
  *Password must be at least 8 characters long and include at least one letter, one number, and one special character (@, $, !, %, *, ?, &).
</p>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
            }}
          >
            <div className="form-group">
              <label className="form-label">Department *</label>
              <select
                name="department"
                className="form-select"
                value={formData.department}
                onChange={handleChange}
                required
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select
                name="role"
                className="form-select"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="Employee">Employee</option>
                <option value="AssetManager">Asset Manager</option>
                <option value="DepartmentHead">Department Head</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("All");
  const [entityFilter, setEntityFilter] = useState("All");
  const [dateRangeFilter, setDateRangeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [actions, setActions] = useState([]);
  const [entities, setEntities] = useState([]);
  useEffect(() => {
    loadAuditLogs();
  }, []);
  const loadAuditLogs = async () => {
    try {
      const data = await adminService.getAuditLogs();
      setLogs(data.slice(0, 100)); 
      const uniqueActions = [
        ...new Set(data.map((l) => l.action).filter(Boolean)),
      ];
      const uniqueEntities = [
        ...new Set(data.map((l) => l.entityName).filter(Boolean)),
      ];
      setActions(uniqueActions);
      setEntities(uniqueEntities);
    } catch (error) {
      console.error("Failed to load audit logs:", error);
    } finally {
      setLoading(false);
    }
  };
  const getFilteredAndSortedLogs = () => {
    let filtered = logs;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          (log.action && log.action.toLowerCase().includes(query)) ||
          (log.entityName && log.entityName.toLowerCase().includes(query)) ||
          (log.userId && log.userId.toString().includes(query)) ||
          (log.entityId && log.entityId.toString().includes(query))
      );
    }
    if (actionFilter !== "All") {
      filtered = filtered.filter((log) => log.action === actionFilter);
    }
    if (entityFilter !== "All") {
      filtered = filtered.filter((log) => log.entityName === entityFilter);
    }
    if (dateRangeFilter !== "All") {
      const now = new Date();
      filtered = filtered.filter((log) => {
        const logDate = new Date(log.timestamp);
        const daysDiff = (now - logDate) / (1000 * 60 * 60 * 24);
        switch (dateRangeFilter) {
          case "Today":
            return daysDiff < 1;
          case "This Week":
            return daysDiff <= 7;
          case "This Month":
            return daysDiff <= 30;
          case "Older":
            return daysDiff > 30;
          default:
            return true;
        }
      });
    }
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.timestamp) - new Date(a.timestamp);
        case "oldest":
          return new Date(a.timestamp) - new Date(b.timestamp);
        case "action":
          return (a.action || "").localeCompare(b.action || "");
        case "user":
          return (a.userId || "")
            .toString()
            .localeCompare((b.userId || "").toString());
        case "entity":
          return (a.entityName || "").localeCompare(b.entityName || "");
        default:
          return 0;
      }
    });
    return filtered;
  };
  const clearFilters = () => {
    setSearchQuery("");
    setActionFilter("All");
    setEntityFilter("All");
    setDateRangeFilter("All");
    setSortBy("newest");
  };
  if (loading) {
    return <div className="loading">Loading audit logs...</div>;
  }
  const filteredLogs = getFilteredAndSortedLogs();
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Audit Logs</h2>
      </div>
      <div className="card">
        <div
          style={{
            background: "#f8fafc",
            padding: "20px",
            borderRadius: "8px",
            marginBottom: "20px",
            border: "1px solid #e2e8f0",
          }}
        >
          <h4 style={{ marginTop: 0, marginBottom: "16px", color: "#374151" }}>
            Audit Log Search & Filtering
          </h4>
          <div style={{ marginBottom: "16px" }}>
            <input
              type="text"
              placeholder="Search by Action, Entity, User ID, or Entity ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #d1d5db",
                borderRadius: "6px",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "12px",
              alignItems: "end",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Action Type
              </label>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="All">All Actions</option>
                {actions.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Entity Type
              </label>
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px",
                  border: "1px solid #d1d5db",
                  borderRadius: "4px",
                  fontSize: "13px",
                  background: "white",
                }}
              >
                <option value="All">All Entities</option>
                {entities.map((entity) => (
                  <option key={entity} value={entity}>
                    {entity}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
                Time Period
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
                  background: "white",
                }}
              >
                <option value="All">All Time</option>
                <option value="Today">Today</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="Older">Older than 30 days</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "4px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#374151",
                }}
              >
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
                  background: "white",
                }}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="action">By Action</option>
                <option value="user">By User</option>
                <option value="entity">By Entity</option>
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
                height: "fit-content",
              }}
            >
              Clear All
            </button>
          </div>
          <div
            style={{ marginTop: "12px", fontSize: "13px", color: "#6b7280" }}
          >
            <strong>
              Showing {filteredLogs.length} of {logs.length} audit logs
            </strong>
            {searchQuery && <span> • Searching for "{searchQuery}"</span>}
            {actionFilter !== "All" && <span> • Action: {actionFilter}</span>}
            {entityFilter !== "All" && <span> • Entity: {entityFilter}</span>}
            {dateRangeFilter !== "All" && <span> • {dateRangeFilter}</span>}
          </div>
        </div>
        {filteredLogs.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            {logs.length === 0 ? (
              <p>No audit logs available.</p>
            ) : (
              <div>
                <p style={{ marginBottom: "16px" }}>
                  No logs match your current filters.
                </p>
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User ID</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Entity ID</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr key={index}>
                    <td>
                      <div>{new Date(log.timestamp).toLocaleDateString()}</div>
                      <div style={{ fontSize: "11px", color: "#6b7280" }}>
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </div>
                    </td>
                    <td>
                      <strong>{log.userId}</strong>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          fontWeight: "500",
                          background: log.action.includes("CREATE")
                            ? "#d1fae5"
                            : log.action.includes("UPDATE")
                            ? "#dbeafe"
                            : log.action.includes("DELETE")
                            ? "#fee2e2"
                            : "#f3f4f6",
                          color: log.action.includes("CREATE")
                            ? "#065f46"
                            : log.action.includes("UPDATE")
                            ? "#1e40af"
                            : log.action.includes("DELETE")
                            ? "#991b1b"
                            : "#374151",
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td>{log.entityName || "-"}</td>
                    <td>{log.entityId || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
function SystemAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    loadAnalytics();
  }, []);
  const loadAnalytics = async () => {
    try {
      const data = await adminService.getAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error("Failed to load analytics:", error);
    } finally {
      setLoading(false);
    }
  };
  if (loading) {
    return <div className="loading">Loading analytics...</div>;
  }
  if (!analytics) {
    return <div>Failed to load analytics data.</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">System Analytics</h2>
      </div>
      <div className="card">
        <h3>Asset Request Status Distribution</h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "16px",
            marginTop: "16px",
          }}
        >
          <div
            style={{
              textAlign: "center",
              padding: "16px",
              backgroundColor: "#fef3c7",
              borderRadius: "6px",
            }}
          >
            <div
              style={{ fontSize: "24px", fontWeight: "bold", color: "#92400e" }}
            >
              {analytics.requestsByStatus.pending}
            </div>
            <div style={{ fontSize: "14px", color: "#92400e" }}>Pending</div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px",
              backgroundColor: "#d1fae5",
              borderRadius: "6px",
            }}
          >
            <div
              style={{ fontSize: "24px", fontWeight: "bold", color: "#065f46" }}
            >
              {analytics.requestsByStatus.approved}
            </div>
            <div style={{ fontSize: "14px", color: "#065f46" }}>Approved</div>
          </div>
          <div
            style={{
              textAlign: "center",
              padding: "16px",
              backgroundColor: "#fee2e2",
              borderRadius: "6px",
            }}
          >
            <div
              style={{ fontSize: "24px", fontWeight: "bold", color: "#991b1b" }}
            >
              {analytics.requestsByStatus.rejected}
            </div>
            <div style={{ fontSize: "14px", color: "#991b1b" }}>Rejected</div>
          </div>
        </div>
      </div>
      <div className="card">
        <h3>Department-wise Single Asset Demand</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Department</th>
              <th>Total Requests</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            {analytics.requestsByDepartment.map((dept, index) => {
              const total = analytics.requestsByDepartment.reduce(
                (sum, d) => sum + d.count,
                0
              );
              const percentage = ((dept.count / total) * 100).toFixed(1);
              return (
                <tr key={index}>
                  <td>{dept.department}</td>
                  <td>{dept.count}</td>
                  <td>{percentage}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3>Approval Turnaround Time</h3>
        <div style={{ display: "grid", gap: "16px" }}>
          <div>
            <p>
              <strong>Average Processing Time:</strong>{" "}
              {analytics.turnaroundTime.averageDays} days
            </p>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Average Days</th>
              </tr>
            </thead>
            <tbody>
              {analytics.turnaroundTime.breakdown.map((item, index) => (
                <tr key={index}>
                  <td>{item.role}</td>
                  <td>{item.avgDays} days</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
function Reports() {
  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    format: "PDF",
  });
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      showToast("End date must be after start date", "error");
      return;
    }
    if (new Date(formData.endDate) > new Date()) {
      showToast("End date cannot be in the future", "error");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post("/admin/export-report", formData, {
        responseType: "blob",
      });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const extension =
        formData.format.toLowerCase() === "pdf" ? "pdf" : "xlsx";
      const fileName = `SingleAssetRequestReport_${formData.startDate}_${formData.endDate}.${extension}`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showToast(
        `${formData.format} report downloaded successfully!`,
        "success"
      );
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to generate report",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  const maxDate = new Date().toISOString().split("T")[0];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Export Single Asset Reports</h2>
        <p className="page-subtitle">
          Generate and download comprehensive single asset request reports
        </p>
      </div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "20px",
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="startDate">
                Start Date *
              </label>
              <input
                type="date"
                id="startDate"
                name="startDate"
                className="form-input"
                value={formData.startDate}
                onChange={handleChange}
                required
                max={maxDate}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="endDate">
                End Date *
              </label>
              <input
                type="date"
                id="endDate"
                name="endDate"
                className="form-input"
                value={formData.endDate}
                onChange={handleChange}
                required
                max={maxDate}
                min={formData.startDate}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="format">
              Report Format *
            </label>
            <select
              id="format"
              name="format"
              className="form-select"
              value={formData.format}
              onChange={handleChange}
              required
              style={{ maxWidth: "200px" }}
            >
              <option value="PDF">PDF</option>
              <option value="Excel">Excel (XLSX)</option>
            </select>
          </div>
          <div style={{ marginTop: "30px" }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !formData.startDate || !formData.endDate}
              style={{ minWidth: "150px" }}
            >
              {loading ? "Generating..." : `Export ${formData.format}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default AdminDashboard;
