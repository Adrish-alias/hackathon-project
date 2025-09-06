const API_BASE_URL = 'http://10.227.243.212:5000/api';

// --- DOM Element References ---
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const toggleAuthFormBtn = document.getElementById('toggle-auth-form');

const sidebar = document.getElementById('sidebar');
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
const closeSidebarBtn = document.getElementById('close-sidebar-btn');
const darkModeToggle = document.getElementById('dark-mode-toggle');

// Dashboard Content Sections
const pointsCentreSection = document.getElementById('points-centre-section');
const householdSection = document.getElementById('household-section');
const modulesSection = document.getElementById('modules-section');
const quizzesSection = document.getElementById('quizzes-section');
const leaderboardsSection = document.getElementById('leaderboards-section');
const faqSection = document.getElementById('faq-section');
const accountSection = document.getElementById('account-section');

const welcomeMessageDiv = document.getElementById('welcome-message');

// Points Centre Elements
const currentPointsDiv = document.getElementById('current-points');
const pointsHistoryListDiv = document.getElementById('points-history-list');

// Household Elements
const householdInfoDiv = document.getElementById('household-info');
const householdReportsListDiv = document.getElementById('household-reports-list');
const changeHouseholdBtn = document.getElementById('change-household-btn');
const changeHouseholdFormDiv = document.getElementById('change-household-form');
const newHouseholdIdInput = document.getElementById('new-household-id');
const submitChangeHouseholdBtn = document.getElementById('submit-change-household-btn');

// Modules Elements
const moduleProgressBar = document.getElementById('module-progress-bar');
const progressFill = document.getElementById('progress-fill');
const moduleProgressText = document.getElementById('module-progress-text');
const modulesListDiv = document.getElementById('modules-list');

// Quizzes Elements
const quizzesListDiv = document.getElementById('quizzes-list');

// Leaderboards Elements
const userRankDiv = document.getElementById('user-rank');
const leaderboardTableDiv = document.getElementById('leaderboard-table');

// FAQ Elements
const faqListDiv = document.getElementById('faq-content');

// Account Details Elements
const accountDetailsDiv = document.getElementById('account-info');

let currentUser = null; // Unused for now, but kept for future expansion

// --- Utility Functions ---
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  console.log('Current JWT Token:', token); // Debugging token
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
};

const getRatingText = (rating) => {
  const ratingMap = { 0: 'None', 1: 'Very Poor', 2: 'Poor', 3: 'Moderate', 4: 'Good', 5: 'Perfect' };
  return ratingMap[rating] || 'N/A';
};

const showSection = (sectionId) => {
  document.querySelectorAll('.dashboard-content').forEach(section => {
    section.style.display = 'none';
  });
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.style.display = 'block';
  }
  sidebar.classList.remove('open'); // Close sidebar after selection
  document.body.classList.remove('sidebar-open'); // Also remove sidebar-open class
};

// --- Data Fetching and Rendering Functions ---

// Function to fetch and display Points Centre Data
const fetchPointsCentreData = async () => {
  const householdId = localStorage.getItem('householdId');
  if (!householdId) {
    currentPointsDiv.innerHTML = '<p>Link a household to see your points.</p>';
    pointsHistoryListDiv.innerHTML = '<p>No points history available.</p>';
    return;
  }

  try {
    const pointsRes = await axios.get(`${API_BASE_URL}/points/${householdId}`, getAuthHeaders());
    const totalPoints = pointsRes.data.totalPoints || 0;
    currentPointsDiv.innerHTML = `<h3>Total Household Points: ${totalPoints}</h3>`;

    const historyRes = await axios.get(`${API_BASE_URL}/points/history/${householdId}`, getAuthHeaders());
    const pointsHistory = historyRes.data.history;

    pointsHistoryListDiv.innerHTML = '';
    if (pointsHistory.length === 0) {
      pointsHistoryListDiv.innerHTML = '<p>No points history available.</p>';
      return;
    }

    pointsHistory.forEach(entry => {
      const entryDiv = document.createElement('div');
      entryDiv.classList.add('points-entry');
      entryDiv.innerHTML = `
        <p><span>Type:</span> ${entry.type.replace(/_/g, ' ')}</p>
        <p><span>Points:</span> ${entry.points}</p>
        <p><span>Date:</span> ${new Date(entry.date).toLocaleString()}</p>
        ${entry.description ? `<p><span>Description:</span> ${entry.description}</p>` : ''}
      `;
      pointsHistoryListDiv.appendChild(entryDiv);
    });

  } catch (error) {
    currentPointsDiv.innerHTML = '<p>Error loading points data.</p>';
    pointsHistoryListDiv.innerHTML = '<p>Error loading points history.</p>';
    console.error('Error fetching points centre data:', error);
  }
};

// Function to fetch and display Household Data
const fetchHouseholdData = async () => {
  const householdId = localStorage.getItem('householdId');
  const userId = localStorage.getItem('_id');

  console.log('Frontend: Attempting to fetch household data.');
  console.log('Frontend: Current householdId from localStorage:', householdId);
  console.log('Frontend: Current userId from localStorage:', userId);

  if (!householdId) {
    householdInfoDiv.innerHTML = `<p>No household linked. Please link your Household ID.</p>`;
    householdReportsListDiv.innerHTML = '';
    return;
  }

  try {
    const householdRes = await axios.get(`${API_BASE_URL}/household/${householdId}`, getAuthHeaders());
    const household = householdRes.data;
    console.log('Frontend: Received household data:', household);
    
    const otherCitizens = household.citizen
      .filter(c => c._id !== userId)
      .map(c => c.username)
      .join(', ') || 'None';

    householdInfoDiv.innerHTML = `
      <p><strong>Linked Household:</strong> ${household.address} (ID: ${household._id})</p>
      <p><strong>Other Citizens in Household:</strong> ${otherCitizens}</p>
      <p><strong>Total Household Points:</strong> ${household.totalPoints || 0}</p>
    `;

    const reportsRes = await axios.get(`${API_BASE_URL}/household/${householdId}/reports`, getAuthHeaders());
    const reports = reportsRes.data;

    householdReportsListDiv.innerHTML = '';
    if (reports.length === 0) {
      householdReportsListDiv.innerHTML = '<p>No recent collection reports for this household.</p>';
    } else {
      reports.slice(0, 5).forEach(report => {
        const reportDiv = document.createElement('div');
        reportDiv.classList.add('report-item-citizen');
        reportDiv.innerHTML = `
          <p><span>Collected:</span> ${report.collected ? 'Yes' : 'No'}</p>
          <p><span>Rating:</span> ${report.rating !== undefined ? getRatingText(report.rating) : 'N/A'}</p>
          <p><span>Date:</span> ${new Date(report.verifiedAt).toLocaleString()}</p>
          ${report.photo ? `<img src="${API_BASE_URL.replace('/api', '')}${report.photo}" alt="Collection Photo" width="100">` : ''}
        `;
        householdReportsListDiv.appendChild(reportDiv);
      });
    }
  } catch (error) {
    householdInfoDiv.innerHTML = '<p>Error loading household details.</p>';
    householdReportsListDiv.innerHTML = '<p>Error loading collection reports.</p>';
    console.error('Error fetching household data:', error);
  }
};

// Function to fetch and display Modules Data
const fetchModulesData = async () => {
  // Clear previous content of progress elements, but not the module list, as it's static in HTML
  moduleProgressBar.value = 0;
  moduleProgressText.textContent = 'Progress: 0%';
  progressFill.style.width = '0%';

  const modulesConfig = [
    { id: 'mod1', title: 'Module 1: Waste Segregation Basics', points: 10, completedKey: 'trainingCompleted', videoSrc: 'https://www.w3schools.com/html/mov_bbb.mp4' },
    { id: 'mod2', title: 'Module 2: Composting at Home', points: 15, completedKey: 'module2Completed', videoSrc: 'https://www.w3schools.com/html/movie.mp4' },
    { id: 'mod3', title: 'Module 3: Recycling Best Practices', points: 10, completedKey: 'module3Completed', videoSrc: 'https://www.w3schools.com/tags/movie.mp4' },
  ];

  try {
    const userId = localStorage.getItem('_id');
    const householdId = localStorage.getItem('householdId');

    if (!userId || !householdId) {
      modulesListDiv.innerHTML = '<p>Please log in and link a household to view modules.</p>';
      return;
    }

    // Fetch actual training completion status from backend for mod1
    const trainingRes = await axios.get(`${API_BASE_URL}/training/${userId}`, getAuthHeaders());
    const isTrainingCompleted = trainingRes.data.completed;

    let completedModulesCount = 0;

    // Select all static module items from HTML
    const moduleItems = document.querySelectorAll('#modules-list .module-item');

    moduleItems.forEach((item, index) => {
      const module = modulesConfig[index];
      if (!module) return; // Safeguard if modulesConfig is shorter than HTML items

      const completeButton = item.querySelector('.complete-module-btn');
      const statusParagraph = item.querySelector('p:first-of-type'); // Assuming first p holds title and status
      const videoElement = item.querySelector('video');

      let currentModuleCompleted = false;

      if (module.id === 'mod1') {
        currentModuleCompleted = isTrainingCompleted;
      } else {
        // For other modules, simulate completion using localStorage
        currentModuleCompleted = localStorage.getItem(module.completedKey) === 'true';
      }

      if (currentModuleCompleted) {
        completedModulesCount++;
        if (statusParagraph) statusParagraph.innerHTML = `<h4>${module.title}</h4><p>Awards ${module.points} points ✅ Completed</p>`;
        if (completeButton) {
          completeButton.textContent = 'Completed';
          completeButton.disabled = true;
        }
      } else {
        if (statusParagraph) statusParagraph.innerHTML = `<h4>${module.title}</h4><p>Awards ${module.points} points ❌ Not Completed</p>`;
        if (completeButton) {
          completeButton.textContent = 'Mark Complete';
          completeButton.disabled = false;
          // Remove existing listener to prevent duplicates if function is called multiple times
          const oldListener = item.dataset.listener;
          if (oldListener) {
            completeButton.removeEventListener('click', window[oldListener]);
          }
          const newListenerName = `moduleCompleteListener_${module.id}`;
          window[newListenerName] = async (e) => {
            if (module.id === 'mod1') {
              try {
                await axios.post(`${API_BASE_URL}/training/complete`, { householdId: householdId }, getAuthHeaders());
                alert('Training module 1 completed successfully!');
                fetchModulesData(); // Refresh modules
                fetchPointsCentreData(); // Refresh points
              } catch (error) {
                alert(error.response.data.message || 'Failed to complete module');
                console.error('Error completing module 1:', error);
              }
            } else {
              // Simulate completion for other modules
              localStorage.setItem(module.completedKey, 'true');
              alert(`Module ${module.title} marked as completed!`);
              fetchModulesData(); // Refresh modules
              fetchPointsCentreData(); // Refresh points
            }
          };
          completeButton.addEventListener('click', window[newListenerName]);
          item.dataset.listener = newListenerName;
        }
      }

      // Ensure video source is correctly set if coming from config
      if (videoElement && module.videoSrc) {
        videoElement.src = module.videoSrc;
      }
    });

    const totalModules = modulesConfig.length;
    const progress = (completedModulesCount / totalModules) * 100;
    progressFill.style.width = `${progress}%`;
    moduleProgressBar.value = progress; // Update progress bar value for semantic element
    moduleProgressText.textContent = `Progress: ${completedModulesCount}/${totalModules} modules completed (${progress.toFixed(0)}%)`;

  } catch (error) {
    modulesListDiv.innerHTML = '<p>Error loading modules. Please try again later.</p>';
    console.error('Error fetching modules data:', error);
  }
};

// Function to fetch and display Quizzes
const fetchQuizzesData = async () => {
  const quizzesListDiv = document.getElementById('quizzes-list');
  quizzesListDiv.innerHTML = '<p>Loading quizzes...</p>';

  const quizzesConfig = [
    {
      id: 'quiz1',
      title: 'Quiz 1: Waste Segregation Knowledge',
      description: 'Test your knowledge on proper waste segregation.',
      questions: [
        {
          question: 'Which of these items should typically be put in the recycling bin?',
          options: ['Food scraps', 'Glass bottles', 'Used tissues', 'Plastic bags (non-recyclable in most areas)'],
          correctAnswer: 'Glass bottles'
        },
        {
          question: 'What is composting primarily used for?',
          options: ['Incinerating waste', 'Creating new plastic products', 'Enriching soil with organic matter', 'Storing hazardous materials'],
          correctAnswer: 'Enriching soil with organic matter'
        }
      ],
      points: 50,
      completedKey: 'quiz1Completed'
    },
    {
      id: 'quiz2',
      title: 'Quiz 2: Composting Practices',
      description: 'Deep dive into effective composting methods.',
      questions: [
        {
          question: 'Which material is considered a "green" in composting?',
          options: ['Dry leaves', 'Wood chips', 'Fruit and vegetable scraps', 'Newspaper'],
          correctAnswer: 'Fruit and vegetable scraps'
        },
        {
          question: 'What is the ideal moisture content for a compost pile?',
          options: ['Bone dry', 'Soaking wet', 'Like a wrung-out sponge', 'Sticky and muddy'],
          correctAnswer: 'Like a wrung-out sponge'
        }
      ],
      points: 75,
      completedKey: 'quiz2Completed'
    },
    {
      id: 'quiz3',
      title: 'Quiz 3: Recycling Advanced',
      description: 'Challenge your knowledge on advanced recycling techniques.',
      questions: [
        {
          question: 'Which type of plastic is generally NOT recyclable through curbside programs?',
          options: ['PET (Plastic #1)', 'HDPE (Plastic #2)', 'PVC (Plastic #3)', 'PP (Plastic #5)'],
          correctAnswer: 'PVC (Plastic #3)'
        },
        {
          question: 'What does the term "upcycling" mean?',
          options: ['Disposing of items in a landfill', 'Converting waste materials into new materials of lesser quality', 'Reusing discarded objects or materials in such a way as to create a product of higher quality or value', 'Burning waste for energy'],
          correctAnswer: 'Reusing discarded objects or materials in such a way as to create a product of higher quality or value'
        }
      ],
      points: 100,
      completedKey: 'quiz3Completed'
    }
  ];

  const householdId = localStorage.getItem('householdId');
  const userId = localStorage.getItem('_id');

  if (!householdId || !userId) {
    quizzesListDiv.innerHTML = '<p>Please link your household and log in to access quizzes.</p>';
    return;
  }

  quizzesListDiv.innerHTML = ''; // Clear loading message

  quizzesConfig.forEach(quiz => {
    const isCompleted = localStorage.getItem(quiz.completedKey) === 'true';

    const quizItemDiv = document.createElement('div');
    quizItemDiv.classList.add('quiz-item');
    quizItemDiv.innerHTML = `
      <h4>${quiz.title}</h4>
      <p>${quiz.description}</p>
      <form class="quiz-form" data-quiz-id="${quiz.id}">
        ${quiz.questions.map((q, qIndex) => `
          <div class="question-item">
            <p><strong>Question ${qIndex + 1}:</strong> ${q.question}</p>
            ${q.options.map((option, oIndex) => `
              <label><input type="radio" name="q${quiz.id}-${qIndex + 1}" value="${option}" ${isCompleted ? 'disabled' : ''}> ${option}</label><br>
            `).join('')}
          </div>
        `).join('')}
        <button type="submit" class="submit-quiz-btn" ${isCompleted ? 'disabled' : ''}>Submit Quiz</button>
      </form>
      <p class="quiz-status">Status: ${isCompleted ? 'Completed' : 'Pending'}</p>
      <p>Points: ${quiz.points}</p>
    `;
    quizzesListDiv.appendChild(quizItemDiv);

    if (!isCompleted) {
      const quizForm = quizItemDiv.querySelector(`.quiz-form[data-quiz-id="${quiz.id}"]`);
      quizForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitButton = quizForm.querySelector('.submit-quiz-btn');
        submitButton.disabled = true; // Disable to prevent multiple submissions

        let allCorrect = true;
        quiz.questions.forEach((q, qIndex) => {
          const selectedOption = quizForm.querySelector(`input[name="q${quiz.id}-${qIndex + 1}"]:checked`);
          if (!selectedOption || selectedOption.value !== q.correctAnswer) {
            allCorrect = false;
          }
        });

        if (allCorrect) {
          try {
            const res = await axios.post(`${API_BASE_URL}/points/update`, {
              householdId: householdId,
              type: 'quiz_completion',
              pointsAwarded: quiz.points // Pass points directly
            }, getAuthHeaders());

            if (res.status === 200) {
              localStorage.setItem(quiz.completedKey, 'true');
              alert(`Quiz "${quiz.title}" completed! You earned ${quiz.points} points!`);
              fetchQuizzesData(); // Re-render quizzes to update status
              fetchPointsCentreData(); // Update points display
            } else {
              alert(`Failed to complete quiz "${quiz.title}". Please try again.`);
              submitButton.disabled = false; // Re-enable if submission failed
            }
          } catch (error) {
            console.error('Error completing quiz:', error);
            alert(`Error completing quiz "${quiz.title}". Please try again.`);
            submitButton.disabled = false; // Re-enable if error
          }
        } else {
          alert('Incorrect answers. Please try again.');
          submitButton.disabled = false; // Re-enable for another attempt
        }
      });
    }
  });
};

// Function to fetch and render Leaderboard Data
const fetchLeaderboardData = async () => {
  // Clear previous content immediately to avoid "statically loading" message
  userRankDiv.innerHTML = '';
  leaderboardTableDiv.innerHTML = '<p>Loading leaderboard...</p>'; // Keep loading message while fetching

  try {
    console.log('Fetching leaderboard data...');
    const res = await axios.get(`${API_BASE_URL}/users/leaderboard`, getAuthHeaders());
    console.log('Leaderboard API response:', res.data);
    let leaderboard = res.data.leaderboard; // Use let for potential sorting/filtering
    const userHouseholdId = localStorage.getItem('householdId');

    leaderboardTableDiv.innerHTML = ''; // Clear loading message before rendering table

    if (leaderboard.length === 0) {
      leaderboardTableDiv.innerHTML = '<p>No leaderboard data available yet.</p>';
      userRankDiv.innerHTML = userHouseholdId ? '<p>Your household is not yet on the leaderboard.</p>' : '<p>Link a household to see your rank.</p>';
      return;
    }

    // Sort leaderboard: households with points first, then by totalPoints (desc), then unlinked at bottom
    leaderboard.sort((a, b) => {
      // Prioritize households with points over those with null household or zero points
      const pointsA = a.totalPoints || 0;
      const pointsB = b.totalPoints || 0;

      const hasHouseholdA = a.household !== null;
      const hasHouseholdB = b.household !== null;

      if (hasHouseholdA && !hasHouseholdB) return -1; // A has household, B doesn't
      if (!hasHouseholdA && hasHouseholdB) return 1; // B has household, A doesn't

      // If both have or don't have households, sort by points
      return pointsB - pointsA; // Descending order
    });


    const tableHTML = `
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Household Address</th>
            <th>Total Points</th>
          </tr>
        </thead>
        <tbody>
          ${leaderboard.map((entry, index) => {
            const isUserHousehold = entry.household && entry.household._id === userHouseholdId;
            const rowClass = isUserHousehold ? 'highlight-user-row' : '';
            return `
              <tr class="${rowClass}">
                <td>${index + 1}</td>
                <td>${entry.household ? entry.household.address : 'Unlinked Household'}</td>
                <td>${entry.totalPoints}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
    leaderboardTableDiv.innerHTML = tableHTML;

    // Update user's rank
    const userRankEntry = leaderboard.find(entry => entry.household && entry.household._id === userHouseholdId);
    if (userRankEntry) {
      const userRank = leaderboard.indexOf(userRankEntry) + 1;
      userRankDiv.innerHTML = `<p>Your Rank: <strong>${userRank}</strong> | Your Household Points: <strong>${userRankEntry.totalPoints}</strong></p>`;
    } else {
      userRankDiv.innerHTML = userHouseholdId ? '<p>Your household is not yet on the leaderboard, or has no points.</p>' : '<p>Link a household to see your rank.</p>';
    }

  } catch (error) {
    console.error('Error fetching leaderboard data:', error);
    leaderboardTableDiv.innerHTML = '<p>Error loading leaderboard. Please try again later.</p>';
    userRankDiv.innerHTML = userHouseholdId ? '<p>Could not fetch your household rank.</p>' : '<p>Link a household to see your rank.</p>';
  }
};

// Function to fetch and render FAQ section
const renderFaqSection = () => {
  const faqs = [
    { question: 'What is Smart Waste Management?', answer: 'Smart Waste Management uses technology like sensors and data analytics to optimize waste collection routes, monitor fill levels, and encourage proper waste segregation, leading to more efficient and sustainable waste disposal.' },
    { question: 'How can I earn points?', answer: 'You can earn points by completing training modules, passing quizzes, consistently segregating your waste correctly (verified by collectors), and reporting illegal dumping.' },
    { question: 'How do I link my household?', answer: 'After logging in, navigate to the "Household" section. There, you will find an option to enter your unique Household ID to link your account.' },
    { question: 'What happens if I don\'t segregate my waste properly?', answer: 'If your waste is not segregated correctly, the collector may rate your household poorly, which will result in fewer or no points being awarded for that collection. Consistent non-compliance may lead to further actions.' },
    { question: 'How do I report illegal dumping? (Not yet implemented)', answer: 'The "Report Waste" section in the citizen app will allow you to upload geo-tagged photos of illegal dumping or segregation issues, contributing to community cleanliness and earning you points.' },
  ];

  faqListDiv.innerHTML = '';
  faqs.forEach(faq => {
    const faqItemDiv = document.createElement('div');
    faqItemDiv.classList.add('faq-item');
    faqItemDiv.innerHTML = `
      <h3>${faq.question}</h3>
      <p>${faq.answer}</p>
    `;
    faqListDiv.appendChild(faqItemDiv);
  });
};

// Function to fetch and render Account Details
const fetchAccountDetails = async () => {
  accountDetailsDiv.innerHTML = '<p>Loading account details...</p>';

  const userId = localStorage.getItem('_id');
  const householdId = localStorage.getItem('householdId');

  if (!userId) {
    accountDetailsDiv.innerHTML = '<p>Please log in to view your account details.</p>';
    return;
  }

  try {
    // Fetch user details
    const userRes = await axios.get(`${API_BASE_URL}/users/${userId}`, getAuthHeaders());
    const user = userRes.data;

    // Fetch household details if linked
    let householdAddress = 'Not Linked';
    if (householdId) {
      const householdRes = await axios.get(`${API_BASE_URL}/household/${householdId}`, getAuthHeaders());
      if (householdRes.data.household && householdRes.data.household.address) {
        householdAddress = householdRes.data.household.address;
      }
    }

    accountDetailsDiv.innerHTML = `
      <p><strong>Username:</strong> ${user.username}</p>
      <p><strong>Email:</strong> ${user.email}</p>
      <p><strong>Role:</strong> ${user.role}</p>
      <p><strong>Linked Household:</strong> ${householdAddress}</p>
    `;

  } catch (error) {
    console.error('Error fetching account details:', error);
    accountDetailsDiv.innerHTML = '<p>Error loading account details. Please try again later.</p>';
  }
};

// --- Initial UI Setup and Event Listeners ---
const updateUI = () => {
  if (localStorage.getItem('token')) {
    authSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    welcomeMessageDiv.textContent = `Welcome, ${localStorage.getItem('username')}!`;
    showSection('points-centre-section'); // Default to Points Centre
    fetchDashboardData();
  } else {
    authSection.style.display = 'block';
    dashboardSection.style.display = 'none';
  }
};

const fetchDashboardData = async () => {
  fetchModulesData();
  fetchHouseholdData();
  fetchPointsCentreData();
};

// Dark Mode Toggle
darkModeToggle.addEventListener('click', (e) => {
  e.preventDefault();
  document.body.classList.toggle('dark-mode');
  document.body.classList.toggle('light-mode');
  const isDarkMode = document.body.classList.contains('dark-mode');
  localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  darkModeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i> Light Mode' : '<i class="fas fa-moon"></i> Dark Mode';
});

// Apply saved theme on load
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
  document.body.classList.add('dark-mode');
  document.body.classList.remove('light-mode');
  darkModeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
} else {
  document.body.classList.add('light-mode');
  document.body.classList.remove('dark-mode');
  darkModeToggle.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
}

// Sidebar toggle
sidebarToggleBtn.addEventListener('click', () => {
  sidebar.classList.add('open');
  document.body.classList.add('sidebar-open'); // Add class to body
});

closeSidebarBtn.addEventListener('click', () => {
  sidebar.classList.remove('open');
  document.body.classList.remove('sidebar-open'); // Remove class from body
});

// Event listeners for sidebar navigation
document.getElementById('nav-points-centre').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('points-centre-section');
  fetchPointsCentreData();
});
document.getElementById('nav-household').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('household-section');
  fetchHouseholdData();
});
document.getElementById('nav-modules').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('modules-section');
  fetchModulesData();
});
document.getElementById('nav-quizzes').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('quizzes-section');
  fetchQuizzesData();
});
document.getElementById('nav-leaderboards').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('leaderboards-section');
  fetchLeaderboardData();
});
document.getElementById('nav-faq').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('faq-section');
  renderFaqSection();
});
document.getElementById('nav-account').addEventListener('click', (e) => {
  e.preventDefault();
  showSection('account-section');
  fetchAccountDetails();
});

// Toggle between login and signup forms
toggleAuthFormBtn.addEventListener('click', () => {
  if (loginForm.style.display === 'none') {
    loginForm.style.display = 'flex';
    signupForm.style.display = 'none';
    toggleAuthFormBtn.textContent = 'Switch to Register';
  } else {
    loginForm.style.display = 'none';
    signupForm.style.display = 'flex';
    toggleAuthFormBtn.textContent = 'Switch to Login';
  }
});

// User Signup
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;
  try {
    await axios.post(`${API_BASE_URL}/auth/signup`, {
      username,
      email,
      password,
      role: 'citizen',
    });
    alert('Registration successful! Please log in.');
    loginForm.style.display = 'flex';
    signupForm.style.display = 'none';
    toggleAuthFormBtn.textContent = 'Switch to Register';
  } catch (error) {
    alert(error.response.data.message || 'Registration failed');
  }
});

// User Login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password,
    });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('_id', res.data._id);
    localStorage.setItem('username', res.data.username);
    localStorage.setItem('role', res.data.role);

    // After successful login, fetch the user's linked household
    try {
      const householdRes = await axios.get(`${API_BASE_URL}/citizen/my-household`, getAuthHeaders());
      if (householdRes.data.household) {
        localStorage.setItem('householdId', householdRes.data.household._id);
        localStorage.setItem('householdAddress', householdRes.data.household.address);
        console.log('Household data set in localStorage during login.', householdRes.data.household);
      }
    } catch (householdError) {
      console.warn('No household linked to this user or error fetching household during login:', householdError.response ? householdError.response.data.message : householdError.message);
      // It's okay if no household is linked yet, the user can link it later.
      localStorage.removeItem('householdId'); // Ensure no stale householdId if not linked
      localStorage.removeItem('householdAddress');
    }

    updateUI();
  } catch (error) {
    alert(error.response.data.message || 'Login failed');
  }
});

// User Logout
const navLogoutCitizen = document.getElementById('nav-logout-citizen');
if (navLogoutCitizen) {
  navLogoutCitizen.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('_id');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    localStorage.removeItem('householdId');
    localStorage.removeItem('householdAddress');
    updateUI();
  });
}

// Event listener for change household button
changeHouseholdBtn.addEventListener('click', () => {
  changeHouseholdFormDiv.style.display = changeHouseholdFormDiv.style.display === 'none' ? 'block' : 'none';
});

// Event listener for submitting new household ID
submitChangeHouseholdBtn.addEventListener('click', async () => {
  const newHouseholdId = newHouseholdIdInput.value.trim();
  if (!newHouseholdId) {
    alert('Please enter a household ID.');
    return;
  }

  try {
    const res = await axios.post(`${API_BASE_URL}/citizen/link-household`, { householdId: newHouseholdId }, getAuthHeaders());
    localStorage.setItem('householdId', res.data.household._id);
    localStorage.setItem('householdAddress', res.data.household.address);
    alert('Household linked successfully!');
    changeHouseholdFormDiv.style.display = 'none';
    newHouseholdIdInput.value = '';
    fetchHouseholdData(); // Refresh household data
    fetchPointsCentreData(); // Refresh points data
  } catch (error) {
    alert(error.response.data.message || 'Failed to link household');
    console.error('Error changing household:', error);
  }
});

// Initial UI update
updateUI();
