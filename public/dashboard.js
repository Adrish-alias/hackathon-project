const API_BASE_URL = 'http://localhost:5000/api';

const loginformheading = document.getElementById('loginformheading');
const authSection = document.getElementById('auth-section');
const adminDashboardSection = document.getElementById('admin-dashboard-section');
const greenChampionDashboardSection = document.getElementById('green-champion-dashboard-section');
const dashboardLoginForm = document.getElementById('dashboard-login-form');
const dashboardSignupForm = document.getElementById('dashboard-signup-form');
const toggleDashboardAuthFormBtn = document.getElementById('toggle-dashboard-auth-form');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
const greenChampionLogoutBtn = document.getElementById('green-champion-logout-btn');
const adminUsernameSpan = document.getElementById('admin-username');
const greenChampionUsernameSpan = document.getElementById('green-champion-username');

const adminStatsDiv = document.getElementById('admin-stats');
const usersByRoleChartCtx = document.getElementById('usersByRoleChart').getContext('2d');
const reportsByStatusChartCtx = document.getElementById('reportsByStatusChart').getContext('2d');
const complianceRateChartCtx = document.getElementById('complianceRateChart').getContext('2d');
const allHouseholdsDataDiv = document.getElementById('all-households-data');

const pendingReportsListDiv = document.getElementById('pending-reports-list');
const recentComplianceListDiv = document.getElementById('recent-compliance-list');
const topCitizensListDiv = document.getElementById('top-citizens-list');

// Search elements
const reportSearchInput = document.getElementById('report-search-input');
const searchReportsBtn = document.getElementById('search-reports-btn');
const clearReportsSearchBtn = document.getElementById('clear-reports-search-btn');
const searchReportsResultsDiv = document.getElementById('search-reports-results');

const collectionSearchInput = document.getElementById('collection-search-input');
const searchCollectionsBtn = document.getElementById('search-collections-btn');
const clearCollectionsSearchBtn = document.getElementById('clear-collections-search-btn');
const searchCollectionsResultsDiv = document.getElementById('search-collections-results');

const collectorSearchInput = document.getElementById('collector-search-input');
const searchCollectorsBtn = document.getElementById('search-collectors-btn');
const clearCollectorsSearchBtn = document.getElementById('clear-collectors-search-btn');
const searchCollectorsResultsDiv = document.getElementById('search-collectors-results');

let currentDashboardUser = null;

// Utility function to set authorization header
const getAuthHeaders = () => {
  const token = localStorage.getItem('dashboardToken');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Function to update UI based on authentication status and role
const updateDashboardUI = () => {
  const token = localStorage.getItem('dashboardToken');
  const role = localStorage.getItem('dashboardRole');

  if (token && (role === 'admin' || role === 'green_champion')) {
    authSection.style.display = 'none';
    if (role === 'admin') {
      adminDashboardSection.style.display = 'block';
      greenChampionDashboardSection.style.display = 'none';
      adminUsernameSpan.textContent = localStorage.getItem('dashboardUsername');
    } else if (role === 'green_champion') {
      adminDashboardSection.style.display = 'none';
      greenChampionDashboardSection.style.display = 'block';
      greenChampionUsernameSpan.textContent = localStorage.getItem('dashboardUsername');
    }
    fetchDashboardData(role);
  } else {
    authSection.style.display = 'block';
    adminDashboardSection.style.display = 'none';
    greenChampionDashboardSection.style.display = 'none';
  }
};

// Toggle between login and signup forms
toggleDashboardAuthFormBtn.addEventListener('click', () => {
  if (dashboardLoginForm.style.display === 'none') {
    loginformheading.textContent = 'Login';
    dashboardLoginForm.style.display = 'flex';
    dashboardSignupForm.style.display = 'none';
    toggleDashboardAuthFormBtn.textContent = 'Switch to Register';
  } else {
    loginformheading.textContent = 'Sign-Up';
    dashboardLoginForm.style.display = 'none';
    dashboardSignupForm.style.display = 'flex';
    toggleDashboardAuthFormBtn.textContent = 'Switch to Login';
  }
});

// Dashboard Signup
dashboardSignupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('dashboard-signup-username').value;
  const email = document.getElementById('dashboard-signup-email').value;
  const password = document.getElementById('dashboard-signup-password').value;
  const role = document.getElementById('dashboard-signup-role').value;

  try {
    await axios.post(`${API_BASE_URL}/auth/signup`, {
      username,
      email,
      password,
      role,
    });
    alert('Registration successful! Please log in.');
    dashboardLoginForm.style.display = 'flex';
    dashboardSignupForm.style.display = 'none';
    toggleDashboardAuthFormBtn.textContent = 'Switch to Register';
  } catch (error) {
    alert(error.response.data.message || 'Registration failed');
  }
});

// Dashboard Login
dashboardLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('dashboard-email').value;
  const password = document.getElementById('dashboard-password').value;

  try {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
    });

    if (res.data.role !== 'admin' && res.data.role !== 'green_champion') {
      alert('Access Denied: Only Admins or Green Champions can log in here.');
      return;
    }

    localStorage.setItem('dashboardToken', res.data.token);
    localStorage.setItem('dashboardId', res.data._id);
    localStorage.setItem('dashboardUsername', res.data.username);
    localStorage.setItem('dashboardRole', res.data.role);
    updateDashboardUI();
  } catch (error) {
    alert(error.response.data.message || 'Login failed');
  }
});

// Dashboard Logout
adminLogoutBtn.addEventListener('click', () => {
  localStorage.removeItem('dashboardToken');
  localStorage.removeItem('dashboardId');
  localStorage.removeItem('dashboardUsername');
  localStorage.removeItem('dashboardRole');
  updateDashboardUI();
});

greenChampionLogoutBtn.addEventListener('click', () => {
  localStorage.removeItem('dashboardToken');
  localStorage.removeItem('dashboardId');
  localStorage.removeItem('dashboardUsername');
  localStorage.removeItem('dashboardRole');
  updateDashboardUI();
});

// Fetch Dashboard Data
const fetchDashboardData = async (role) => {
  try {
    const res = await axios.get(`${API_BASE_URL}/dashboard/${role}`, getAuthHeaders());
    if (role === 'admin') {
      renderAdminDashboard(res.data);
    } else if (role === 'green_champion') {
      renderGreenChampionDashboard(res.data);
    }
  } catch (error) {
    console.error(`Error fetching ${role} dashboard data:`, error);
    alert(error.response.data.message || `Failed to fetch ${role} dashboard data`);
  }
};

// Render Admin Dashboard
const renderAdminDashboard = (data) => {
  adminStatsDiv.innerHTML = `
    <div><strong>Total Users:</strong> ${data.totalUsers}</div>
    <div><strong>Total Waste Reports:</strong> ${data.totalReports}</div>
    <div><strong>Total Compliance Records:</strong> ${data.totalComplianceRecords}</div>
    <div><strong>Total Points Awarded:</strong> ${data.totalPoints}</div>
  `;

  // All Households Data
  renderAllHouseholdsData(data.allHouseholds);

  // Users by Role Chart
  new Chart(usersByRoleChartCtx, {
    type: 'pie',
    data: {
      labels: data.usersByRole.map(item => item._id),
      datasets: [{
        data: data.usersByRole.map(item => item.count),
        backgroundColor: ['#6f42c1', '#007bff', '#28a745', '#ffc107'],
      }],
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Users by Role'
        }
      }
    }
  });

  // Reports by Status Chart
  new Chart(reportsByStatusChartCtx, {
    type: 'bar',
    data: {
      labels: data.reportsByStatus.map(item => item._id),
      datasets: [{
        label: 'Number of Reports',
        data: data.reportsByStatus.map(item => item.count),
        backgroundColor: ['#007bff', '#28a745', '#dc3545'],
      }],
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Reports by Status'
        }
      },
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });

  // Compliance Rate Chart
  const compliantCount = data.complianceRate.find(item => item._id === true)?.count || 0;
  const nonCompliantCount = data.complianceRate.find(item => item._id === false)?.count || 0;
  new Chart(complianceRateChartCtx, {
    type: 'doughnut',
    data: {
      labels: ['Compliant', 'Non-Compliant'],
      datasets: [{
        data: [compliantCount, nonCompliantCount],
        backgroundColor: ['#28a745', '#dc3545'],
      }],
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Overall Compliance Rate'
        }
      }
    }
  });
};

// Render Green Champion Dashboard
const renderGreenChampionDashboard = (data) => {
  // Pending Waste Reports
  pendingReportsListDiv.innerHTML = '';
  if (data.pendingReports.length === 0) {
    pendingReportsListDiv.innerHTML = '<p>No pending waste reports.</p>';
  } else {
    data.pendingReports.forEach(report => {
      const reportDiv = document.createElement('div');
      reportDiv.classList.add('report-item');
      reportDiv.innerHTML = `
        <p><strong>User:</strong> ${report.user.username}</p>
        <p><strong>Description:</strong> ${report.description}</p>
        <p><strong>Location:</strong> Lat ${report.location.coordinates[1]}, Lon ${report.location.coordinates[0]}</p>
        <img src="${API_BASE_URL.replace('/api', '')}${report.photo}" alt="Waste Report Photo" />
        <button class="approve-report-btn" data-id="${report._id}">Approve</button>
        <button class="reject-report-btn" data-id="${report._id}">Reject</button>
      `;
      pendingReportsListDiv.appendChild(reportDiv);
    });

    document.querySelectorAll('.approve-report-btn').forEach(button => {
      button.addEventListener('click', (e) => approveReport(e.target.dataset.id));
    });
    // Note: Rejection logic is not implemented in backend yet, so this will just alert for now.
    document.querySelectorAll('.reject-report-btn').forEach(button => {
      button.addEventListener('click', (e) => alert(`Rejecting report ${e.target.dataset.id} (not implemented yet)`));
    });
  }

  // Recent Compliance Records
  recentComplianceListDiv.innerHTML = '';
  if (data.recentCompliance.length === 0) {
    recentComplianceListDiv.innerHTML = '<p>No recent compliance records.</p>';
  } else {
    data.recentCompliance.forEach(compliance => {
      const getRatingText = (rating) => {
        const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
        return ratingMap[rating] || 'N/A';
      };
      const complianceDiv = document.createElement('div');
      complianceDiv.classList.add('compliance-item');
      complianceDiv.innerHTML = `
        <p><strong>Household:</strong> ${compliance.household.address}</p>
        <p><strong>Collector:</strong> ${compliance.collector.username}</p>
        <p><strong>Collection Status:</strong> ${compliance.collected ? '✅ Collected' : '❌ Not Collected'}</p>
        <p><strong>Rating:</strong> ${compliance.rating !== undefined ? getRatingText(compliance.rating) : 'N/A'}</p>
        <p><strong>Verified At:</strong> ${new Date(compliance.verifiedAt).toLocaleString()}</p>
      `;
      recentComplianceListDiv.appendChild(complianceDiv);
    });
  }

  // Top Citizens (Leaderboard)
  topCitizensListDiv.innerHTML = '';
  if (data.topCitizens.length === 0) {
    topCitizensListDiv.innerHTML = '<p>No households on the leaderboard yet.</p>';
  } else {
    data.topCitizens.forEach((householdPoints, index) => {
      const citizenDiv = document.createElement('div');
      citizenDiv.classList.add('citizen-item');
      citizenDiv.innerHTML = `
        <p><strong>${index + 1}. Household: ${householdPoints.household.address}</strong> (Citizen: ${householdPoints.household.citizen ? householdPoints.household.citizen.username : 'N/A'}) - ${householdPoints.totalPoints} points</p>
      `;
      topCitizensListDiv.appendChild(citizenDiv);
    });
  }
};

// Approve Waste Report
const approveReport = async (reportId) => {
  try {
    await axios.put(`${API_BASE_URL}/report/${reportId}/approve`, {}, getAuthHeaders());
    alert('Waste report approved and points awarded!');
    updateDashboardUI(); // Refresh dashboard data
  } catch (error) {
    alert(error.response.data.message || 'Failed to approve report');
  }
};

// Render All Households Data
const renderAllHouseholdsData = (households) => {
  allHouseholdsDataDiv.innerHTML = ''; // Clear previous data
  if (households.length === 0) {
    allHouseholdsDataDiv.innerHTML = '<p>No households data available.</p>';
    return;
  }

  const table = document.createElement('table');
  table.classList.add('table', 'table-striped', 'table-bordered');
  table.innerHTML = `
    <thead>
      <tr>
        <th>ID</th>
        <th>Address</th>
        <th>Citizen</th>
        <th>Collector</th>
        <th>Total Points</th>
        <th>Last Collection</th>
        <th>All Reports</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
  `;

  households.forEach(household => {
    const latestCompliance = household.latestCompliance;
    const getRatingText = (rating) => {
      const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
      return ratingMap[rating] || 'N/A';
    };
    const complianceDisplay = latestCompliance 
      ? `Collected: ${latestCompliance.collected ? '✅ Yes' : '❌ No'}, Rating: ${latestCompliance.rating !== undefined ? getRatingText(latestCompliance.rating) : 'N/A'} at ${new Date(latestCompliance.verifiedAt).toLocaleString()}`
      : 'N/A';

    const reportsDetails = household.allReports.map(report => `
      <p>ID: ${report._id}</p>
      <p>Collected: ${report.collected ? 'Yes' : 'No'}</p>
      <p>Rating: ${report.rating !== undefined ? getRatingText(report.rating) : 'N/A'}</p>
      <p>Date: ${new Date(report.verifiedAt).toLocaleString()}</p>
      ${report.photo ? `<img src="${API_BASE_URL.replace('/api', '')}${report.photo}" alt="Report Photo" width="50">` : ''}
      <hr>
    `).join('');

    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${household._id}</td>
      <td>${household.address}</td>
      <td>${household.citizen ? household.citizen.username : 'N/A'}</td>
      <td>${household.collector ? household.collector.username : 'N/A'}</td>
      <td>${household.totalPoints}</td>
      <td>${complianceDisplay}</td>
      <td><div style="max-height: 150px; overflow-y: scroll; border: 1px solid #eee; padding: 5px;">${reportsDetails || 'No reports'}</div></td>
      <td>
        <button class="delete-household-btn" data-id="${household._id}">Delete</button>
      </td>
    `;
    table.querySelector('tbody').appendChild(row);
  });

  allHouseholdsDataDiv.appendChild(table);

  document.querySelectorAll('.delete-household-btn').forEach(button => {
    button.addEventListener('click', (e) => deleteHousehold(e.target.dataset.id));
  });
};

// Delete Household
const deleteHousehold = async (householdId) => {
  if (!confirm('Are you sure you want to delete this household and all associated data (points, compliance reports)?')) {
    return;
  }
  try {
    await axios.delete(`${API_BASE_URL}/household/${householdId}`, getAuthHeaders());
    alert('Household and associated data deleted successfully!');
    updateDashboardUI(); // Refresh dashboard data
  } catch (error) {
    alert(error.response.data.message || 'Failed to delete household');
  }
};

// Search functionality
const searchReports = async () => {
  const query = reportSearchInput.value.trim();
  if (!query) {
    alert('Please enter a search term');
    return;
  }

  try {
    const response = await axios.get(`${API_BASE_URL}/search/reports?q=${encodeURIComponent(query)}`, getAuthHeaders());
    renderSearchReportsResults(response.data.reports);
  } catch (error) {
    alert(error.response?.data?.message || 'Failed to search reports');
  }
};

const renderSearchReportsResults = (reports) => {
  searchReportsResultsDiv.innerHTML = '';
  
  if (reports.length === 0) {
    searchReportsResultsDiv.innerHTML = '<p>No reports found matching your search.</p>';
    return;
  }

  const resultsDiv = document.createElement('div');
  resultsDiv.classList.add('search-results');
  
  reports.forEach(report => {
    const reportDiv = document.createElement('div');
    reportDiv.classList.add('search-result-item');
    
    const getRatingText = (rating) => {
      const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
      return ratingMap[rating] || 'N/A';
    };
    
    reportDiv.innerHTML = `
      <h4>Report ID: ${report._id}</h4>
      <p><strong>Status:</strong> ${report.status}</p>
      <p><strong>Location:</strong> ${report.location}</p>
      <p><strong>Description:</strong> ${report.description}</p>
      <p><strong>Reported by:</strong> ${report.user ? report.user.username : 'N/A'} (${report.user ? report.user.email : 'N/A'})</p>
      <p><strong>Reported at:</strong> ${new Date(report.createdAt).toLocaleString()}</p>
      <p><strong>Approved by:</strong> ${report.approvedBy ? report.approvedBy.username : 'Pending'}</p>
      <p><strong>Approved at:</strong> ${report.approvedAt ? new Date(report.approvedAt).toLocaleString() : 'Not approved'}</p>
      ${report.photo ? `<img src="${API_BASE_URL.replace('/api', '')}${report.photo}" alt="Report Photo">` : ''}
    `;
    
    resultsDiv.appendChild(reportDiv);
  });
  
  searchReportsResultsDiv.appendChild(resultsDiv);
};

const searchCollections = async () => {
  const query = collectionSearchInput.value.trim();
  if (!query) {
    alert('Please enter a search term');
    return;
  }

  try {
    const response = await axios.get(`${API_BASE_URL}/search/collections?q=${encodeURIComponent(query)}`, getAuthHeaders());
    renderSearchCollectionsResults(response.data.collections);
  } catch (error) {
    alert(error.response?.data?.message || 'Failed to search collections');
  }
};

const renderSearchCollectionsResults = (collections) => {
  searchCollectionsResultsDiv.innerHTML = '';
  
  if (collections.length === 0) {
    searchCollectionsResultsDiv.innerHTML = '<p>No collection records found matching your search.</p>';
    return;
  }

  const table = document.createElement('table');
  table.innerHTML = `
    <thead>
      <tr>
        <th>Collection ID</th>
        <th>Household</th>
        <th>Collector</th>
        <th>Collected</th>
        <th>Rating</th>
        <th>Date & Time</th>
        <th>Photo</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

  const tbody = table.querySelector('tbody');
  
  collections.forEach(collection => {
    const getRatingText = (rating) => {
      const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
      return ratingMap[rating] || 'N/A';
    };
    
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${collection._id}</td>
      <td>${collection.household ? collection.household.address : 'N/A'}</td>
      <td>${collection.collector ? collection.collector.username : 'N/A'}</td>
      <td>${collection.collected ? '✅ Yes' : '❌ No'}</td>
      <td>${collection.rating !== undefined ? getRatingText(collection.rating) : 'N/A'}</td>
      <td>${new Date(collection.verifiedAt).toLocaleString()}</td>
      <td>${collection.photo ? `<img src="${API_BASE_URL.replace('/api', '')}${collection.photo}" alt="Collection Photo" width="50">` : 'No photo'}</td>
    `;
    tbody.appendChild(row);
  });
  
  searchCollectionsResultsDiv.appendChild(table);
};

const searchCollectors = async () => {
  const query = collectorSearchInput.value.trim();
  if (!query) {
    alert('Please enter a search term');
    return;
  }

  try {
    const response = await axios.get(`${API_BASE_URL}/search/collectors?q=${encodeURIComponent(query)}`, getAuthHeaders());
    renderSearchCollectorsResults(response.data.collectors);
  } catch (error) {
    alert(error.response?.data?.message || 'Failed to search collectors');
  }
};

const renderSearchCollectorsResults = (collectors) => {
  searchCollectorsResultsDiv.innerHTML = '';
  
  if (collectors.length === 0) {
    searchCollectorsResultsDiv.innerHTML = '<p>No collectors found matching your search.</p>';
    return;
  }

  const resultsDiv = document.createElement('div');
  resultsDiv.classList.add('search-results');
  
  collectors.forEach(collector => {
    const collectorDiv = document.createElement('div');
    collectorDiv.classList.add('search-result-item');
    
    const assignedHouseholdsList = collector.assignedHouseholds.map(h => 
      `<li>${h.address} (Citizen: ${h.citizen ? h.citizen.username : 'N/A'})</li>`
    ).join('');
    
    const recentCollectionsList = collector.collectionRecords.slice(0, 5).map(c => 
      `<li>${c.household ? c.household.address : 'N/A'} - ${c.collected ? 'Collected' : 'Not Collected'} - ${new Date(c.verifiedAt).toLocaleDateString()}</li>`
    ).join('');
    
    collectorDiv.innerHTML = `
      <h4>Collector: ${collector.username}</h4>
      <p><strong>Email:</strong> ${collector.email}</p>
      <p><strong>Total Collections:</strong> ${collector.totalCollections}</p>
      <p><strong>Successful Collections:</strong> ${collector.successfulCollections}</p>
      <p><strong>Average Rating:</strong> ${collector.averageRating}</p>
      <p><strong>Assigned Households (${collector.assignedHouseholds.length}):</strong></p>
      <ul>${assignedHouseholdsList || '<li>None</li>'}</ul>
      <p><strong>Recent Collections:</strong></p>
      <ul>${recentCollectionsList || '<li>None</li>'}</ul>
    `;
    
    resultsDiv.appendChild(collectorDiv);
  });
  
  searchCollectorsResultsDiv.appendChild(resultsDiv);
};

// Event listeners for search functionality
searchReportsBtn.addEventListener('click', searchReports);
clearReportsSearchBtn.addEventListener('click', () => {
  reportSearchInput.value = '';
  searchReportsResultsDiv.innerHTML = '';
});

searchCollectionsBtn.addEventListener('click', searchCollections);
clearCollectionsSearchBtn.addEventListener('click', () => {
  collectionSearchInput.value = '';
  searchCollectionsResultsDiv.innerHTML = '';
});

searchCollectorsBtn.addEventListener('click', searchCollectors);
clearCollectorsSearchBtn.addEventListener('click', () => {
  collectorSearchInput.value = '';
  searchCollectorsResultsDiv.innerHTML = '';
});

// Allow Enter key to trigger search
reportSearchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') searchReports();
});

collectionSearchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') searchCollections();
});

collectorSearchInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') searchCollectors();
});

// Initial UI update
updateDashboardUI();