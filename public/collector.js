const API_BASE_URL = 'http://localhost:5000/api';

const authSection = document.getElementById('auth-section');
const collectorDashboardSection = document.getElementById('collector-dashboard-section');
const collectorLoginForm = document.getElementById('collector-login-form');
const collectorSignupForm = document.getElementById('collector-signup-form');
const toggleCollectorAuthFormBtn = document.getElementById('toggle-collector-auth-form');
const collectorLogoutBtn = document.getElementById('collector-logout-btn');
const collectorUsernameSpan = document.getElementById('collector-username');
const householdsListDiv = document.getElementById('households-list');
const recentReportsListDiv = document.getElementById('recent-reports-list');
const formheading = document.getElementById('form-heading');

// Utility function to set authorization header
const getAuthHeaders = () => {
  const token = localStorage.getItem('collectorToken');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

// Function to update UI based on authentication status
const updateCollectorUI = () => {
  if (localStorage.getItem('collectorToken') && localStorage.getItem('collectorRole') === 'collector') {
    authSection.style.display = 'none';
    collectorDashboardSection.style.display = 'block';
    collectorUsernameSpan.textContent = localStorage.getItem('collectorUsername');
    fetchDashboardData();
  } else {
    authSection.style.display = 'block';
    collectorDashboardSection.style.display = 'none';
  }
};

// Toggle between login and signup forms
toggleCollectorAuthFormBtn.addEventListener('click', () => {
  if (collectorLoginForm.style.display === 'none') {
    formheading.textContent ='Collector Login'
    collectorLoginForm.style.display = 'flex';
    collectorSignupForm.style.display = 'none';
    toggleCollectorAuthFormBtn.textContent = 'Switch to Register';
  } else {
    formheading.textContent ='Collector Sign-Up'
    collectorLoginForm.style.display = 'none';
    collectorSignupForm.style.display = 'flex';
    toggleCollectorAuthFormBtn.textContent = 'Switch to Login';
  }
});

// Collector Signup
collectorSignupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('collector-signup-username').value;
  const email = document.getElementById('collector-signup-email').value;
  const password = document.getElementById('collector-signup-password').value;

  try {
    await axios.post(`${API_BASE_URL}/auth/signup`, {
      username,
      email,
      password,
      role: 'collector',
    });
    alert('Collector registration successful! Please log in.');
    collectorLoginForm.style.display = 'flex';
    collectorSignupForm.style.display = 'none';
    toggleCollectorAuthFormBtn.textContent = 'Switch to Register';
  } catch (error) {
    alert(error.response.data.message || 'Registration failed');
  }
});

// Collector Login
collectorLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('collector-email').value;
  const password = document.getElementById('collector-password').value;

  try {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
    });

    if (res.data.role !== 'collector') {
      alert('Access Denied: Only collectors can log in here.');
      return;
    }

    localStorage.setItem('collectorToken', res.data.token);
    localStorage.setItem('collectorId', res.data._id);
    localStorage.setItem('collectorUsername', res.data.username);
    localStorage.setItem('collectorRole', res.data.role);
    updateCollectorUI();
  } catch (error) {
    alert(error.response.data.message || 'Login failed');
  }
});

// Collector Logout
collectorLogoutBtn.addEventListener('click', () => {
  localStorage.removeItem('collectorToken');
  localStorage.removeItem('collectorId');
  localStorage.removeItem('collectorUsername');
  localStorage.removeItem('collectorRole');
  updateCollectorUI();
});

// Fetch Dashboard Data (Households and Reports)
const fetchDashboardData = async () => {
  try {
    const res = await axios.get(`${API_BASE_URL}/dashboard/collector`, getAuthHeaders());
    console.log('Dashboard data received:', res.data);
    renderHouseholds(res.data.households);
    renderReports(res.data.recentReports);
  } catch (error) {
    console.error('Error fetching collector dashboard data:', error);
    alert(error.response.data.message || 'Failed to fetch dashboard data');
  }
};

// Render Households
const renderHouseholds = (households) => {
  householdsListDiv.innerHTML = '';
  if (households.length === 0) {
    householdsListDiv.innerHTML = '<p>No assigned households.</p>';
    return;
  }

  households.forEach(household => {
    const householdDiv = document.createElement('div');
    householdDiv.classList.add('household-item');

    const latestCompliance = household.latestCompliance;
    const getRatingText = (rating) => {
      const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
      return ratingMap[rating] || 'N/A';
    };
    const complianceDisplay = latestCompliance 
      ? `Collected: ${latestCompliance.collected ? '✅ Yes' : '❌ No'}, Rating: ${latestCompliance.rating !== undefined ? getRatingText(latestCompliance.rating) : 'N/A'} at ${new Date(latestCompliance.verifiedAt).toLocaleString()}`
      : 'Not yet collected';

    householdDiv.innerHTML = `
      <p><strong>Address:</strong> ${household.address} (ID: ${household._id})</p>
      <p><strong>Citizen:</strong> ${household.citizen ? household.citizen.username : 'N/A'}</p>
      <p><strong>Last Collection:</strong> ${complianceDisplay}</p>
      <div class="collection-controls">
        <button class="confirm-collection-btn" data-id="${household._id}">Confirm Collection</button>
        <div class="rating-dropdown" id="rating-${household._id}" style="display: none;">
          <label for="rating-select-${household._id}">Segregation Quality:</label>
          <select id="rating-select-${household._id}" name="rating-${household._id}">
            <option value="">Select Rating</option>
            <option value="5">Perfect (5 points)</option>
            <option value="4">Good (4 points)</option>
            <option value="3">Moderate (3 points)</option>
            <option value="2">Poor (2 points)</option>
            <option value="1">Very Poor (1 point)</option>
            <option value="0">None (0 points)</option>
          </select>
        </div>
        <input type="file" id="photo-${household._id}" accept="image/*" style="display: none;">
        <button class="submit-rating-btn" data-id="${household._id}" style="display: none;">Submit Rating & Photo</button>
        <button class="mark-not-collected-btn" data-id="${household._id}">Mark Not Collected</button>
      </div>
    `;
    householdsListDiv.appendChild(householdDiv);
  });

  // Event Listeners for new buttons
  document.querySelectorAll('.confirm-collection-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const householdId = e.target.dataset.id;
      document.getElementById(`rating-${householdId}`).style.display = 'flex';
      document.getElementById(`photo-${householdId}`).style.display = 'block';
      document.querySelector(`.submit-rating-btn[data-id="${householdId}"]`).style.display = 'block';
      e.target.style.display = 'none'; // Hide confirm collection button
      document.querySelector(`.mark-not-collected-btn[data-id="${householdId}"]`).style.display = 'none'; // Hide mark not collected button
    });
  });

  document.querySelectorAll('.submit-rating-btn').forEach(button => {
    button.addEventListener('click', async (e) => {
      const householdId = e.target.dataset.id;
      const ratingSelect = document.getElementById(`rating-select-${householdId}`);
      const rating = ratingSelect.value;
      const photoFile = document.getElementById(`photo-${householdId}`).files[0];

      console.log('Submit button clicked for household:', householdId);
      console.log('Selected rating:', rating);
      console.log('Photo file:', photoFile);

      if (rating === '' || rating === null || rating === undefined) {
        alert('Please select a segregation quality rating.');
        return;
      }

      console.log('Calling markCollection with:', { householdId, collected: true, rating, photoFile });
      await markCollection(householdId, true, rating, photoFile);
    });
  });

  document.querySelectorAll('.mark-not-collected-btn').forEach(button => {
    button.addEventListener('click', (e) => markCollection(e.target.dataset.id, false));
  });

  // Add rating dropdown interactivity
  document.querySelectorAll('.rating-dropdown select').forEach(select => {
    select.addEventListener('change', (e) => {
      const householdId = e.target.name.split('-')[1];
      const rating = e.target.value;
      const ratingText = e.target.options[e.target.selectedIndex].text;
      console.log(`Selected rating ${rating} (${ratingText}) for household ${householdId}`);
    });
  });
};

// Mark Collection (updated to handle rating and collected status)
const markCollection = async (householdId, collected, rating = null, photoFile = null) => {
  try {
    const formData = new FormData();
    formData.append('householdId', householdId);
    formData.append('collected', collected);
    if (collected && rating !== null && rating !== undefined) {
      formData.append('rating', rating);
    }
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    const response = await axios.post(`${API_BASE_URL}/collector/verify`, formData, {
      ...getAuthHeaders(),
      headers: {
        ...getAuthHeaders().headers,
        'Content-Type': 'multipart/form-data',
      },
    });
    console.log('Collection submission response:', response.data);
    alert(`Household ${householdId} collection status updated!`);
    await fetchDashboardData(); // Refresh data
  } catch (error) {
    alert(error.response.data.message || 'Failed to update collection status');
  }
};

// Render Recent Reports
const renderReports = (reports) => {
  recentReportsListDiv.innerHTML = '';
  if (reports.length === 0) {
    recentReportsListDiv.innerHTML = '<p>No recent pending waste reports.</p>';
    return;
  }

  reports.forEach(report => {
    const reportDiv = document.createElement('div');
    reportDiv.classList.add('report-item');
    reportDiv.innerHTML = `
      <p><strong>User:</strong> ${report.user.username}</p>
      <p><strong>Description:</strong> ${report.description}</p>
      <p><strong>Location:</strong> Lat ${report.location.coordinates[1]}, Lon ${report.location.coordinates[0]}</p>
      <p><strong>Status:</strong> ${report.status}</p>
      <img src="${API_BASE_URL.replace('/api', '')}${report.photo}" alt="Waste Report Photo" />
    `;
    recentReportsListDiv.appendChild(reportDiv);
  });
};

// Initial UI update
updateCollectorUI();
