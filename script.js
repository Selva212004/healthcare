// Global State Management
const state = {
    user: null,
    appointments: [],
    doctors: [],
    patients: [],
    queue: [],
    chatHistory: [],
    botConversation: []
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    loadUserFromStorage();
    if (state.user) {
        showMainContent();
        loadDashboard();
    } else {
        showAuthContainer();
    }
}

function setupEventListeners() {
    document.getElementById('hamburger').addEventListener('click', toggleMobileMenu);
}

// ===========================
// AUTHENTICATION MODULE
// ===========================

function toggleAuthForms() {
    document.getElementById('registerForm').classList.toggle('hidden');
    document.getElementById('loginForm').classList.toggle('hidden');
}

function register() {
    const role = document.querySelector('input[name="role"]:checked').value;
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const phone = document.getElementById('regPhone').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    // Validation
    if (!name || !email || !phone || !password || !confirmPassword) {
        alert('Please fill all fields');
        return;
    }

    if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
    }

    if (password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
    }

    // Create user object
    const user = {
        id: generatePatientId(),
        name,
        email,
        phone,
        role,
        password: hashPassword(password),
        createdAt: new Date().toISOString()
    };

    // Store user
    state.user = user;
    saveUserToStorage(user);

    // Initialize role-based data
    if (role === 'patient') {
        state.user.medicalHistory = '';
        state.user.prescriptions = [];
        state.user.labReports = [];
    }

    alert('Account created successfully!');
    showMainContent();
    loadDashboard();
}

function login() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        alert('Please fill all fields');
        return;
    }

    // Check if user exists (in real app, this would be server-side)
    const user = {
        id: generatePatientId(),
        name: email.split('@')[0],
        email,
        phone: '0000000000',
        role: 'patient',
        createdAt: new Date().toISOString()
    };

    state.user = user;
    saveUserToStorage(user);

    alert('Logged in successfully!');
    showMainContent();
    loadDashboard();
}

function logout() {
    state.user = null;
    localStorage.removeItem('healthhub_user');
    location.reload();
}

function saveUserToStorage(user) {
    localStorage.setItem('healthhub_user', JSON.stringify(user));
}

function loadUserFromStorage() {
    const user = localStorage.getItem('healthhub_user');
    if (user) {
        state.user = JSON.parse(user);
    }
}

// ===========================
// UI NAVIGATION
// ===========================

function showAuthContainer() {
    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('mainContent').classList.add('hidden');
}

function showMainContent() {
    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('mainContent').classList.remove('hidden');
    showSection('home');
}

function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => section.classList.remove('active'));

    // Show selected section
    const selectedSection = document.getElementById(sectionName + 'Section');
    if (selectedSection) {
        selectedSection.classList.add('active');
    }

    // Load section-specific data
    if (sectionName === 'dashboard') {
        loadDashboard();
    } else if (sectionName === 'appointments') {
        loadAppointments();
    } else if (sectionName === 'phr') {
        loadPHR();
    } else if (sectionName === 'telemedicine') {
        loadTelemedicine();
    }
}

function toggleMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    navMenu.classList.toggle('active');
}

// ===========================
// DASHBOARD MODULE
// ===========================

function loadDashboard() {
    if (state.user.role === 'admin') {
        loadAdminDashboard();
    } else if (state.user.role === 'doctor') {
        loadDoctorDashboard();
    } else {
        loadPatientDashboard();
    }
}

function loadPatientDashboard() {
    const dashboardContent = document.getElementById('dashboardContent');
    document.getElementById('adminPanel').classList.add('hidden');

    const appointmentCount = state.appointments.filter(apt => apt.patientId === state.user.id).length;
    const completedCount = state.appointments.filter(apt => apt.patientId === state.user.id && apt.status === 'Completed').length;

    dashboardContent.innerHTML = `
        <div class="dashboard-card">
            <h3>Welcome, ${state.user.name}!</h3>
            <p>Patient ID: <strong>${state.user.id}</strong></p>
        </div>
        <div class="dashboard-card">
            <h3>My Appointments</h3>
            <p class="stat">${appointmentCount}</p>
            <p style="font-size: 0.875rem; color: var(--text-light);">Total bookings</p>
        </div>
        <div class="dashboard-card">
            <h3>Completed Consultations</h3>
            <p class="stat">${completedCount}</p>
            <p style="font-size: 0.875rem; color: var(--text-light);">Finished appointments</p>
        </div>
        <div class="dashboard-card">
            <h3>Quick Actions</h3>
            <button onclick="showSection('appointments')" class="btn btn-primary" style="margin-top: 1rem;">Book Appointment</button>
        </div>
    `;
}

function loadDoctorDashboard() {
    const dashboardContent = document.getElementById('dashboardContent');
    document.getElementById('adminPanel').classList.add('hidden');

    const myAppointments = state.appointments.filter(apt => apt.doctorId === state.user.id);
    const pendingAppointments = myAppointments.filter(apt => apt.status === 'Booked').length;

    dashboardContent.innerHTML = `
        <div class="dashboard-card">
            <h3>Welcome, Dr. ${state.user.name}!</h3>
            <p>Doctor ID: <strong>${state.user.id}</strong></p>
        </div>
        <div class="dashboard-card">
            <h3>Today's Appointments</h3>
            <p class="stat">${pendingAppointments}</p>
            <p style="font-size: 0.875rem; color: var(--text-light);">Pending appointments</p>
        </div>
        <div class="dashboard-card">
            <h3>Total Consultations</h3>
            <p class="stat">${myAppointments.length}</p>
            <p style="font-size: 0.875rem; color: var(--text-light);">All time</p>
        </div>
    `;
}

function loadAdminDashboard() {
    document.getElementById('adminPanel').classList.remove('hidden');
    const dashboardContent = document.getElementById('dashboardContent');

    dashboardContent.innerHTML = `
        <div class="dashboard-card">
            <h3>Welcome, Admin ${state.user.name}!</h3>
            <p>System Administrator</p>
        </div>
    `;

    // Update admin stats
    document.getElementById('totalUsers').textContent = state.patients.length + state.doctors.length;
    document.getElementById('activeAppointments').textContent = state.appointments.filter(apt => apt.status === 'Booked').length;
    document.getElementById('totalDoctors').textContent = state.doctors.length;
    document.getElementById('completedConsultations').textContent = state.appointments.filter(apt => apt.status === 'Completed').length;

    loadDoctorsList();
}

function loadDoctorsList() {
    const doctorsList = document.getElementById('doctorsList');
    if (state.doctors.length === 0) {
        doctorsList.innerHTML = '<p class="no-data">No doctors added yet</p>';
        return;
    }

    doctorsList.innerHTML = state.doctors.map(doctor => `
        <div class="list-item">
            <div class="list-item-info">
                <h4>${doctor.name}</h4>
                <p>${doctor.specialty} | ${doctor.email}</p>
            </div>
            <button onclick="removeDoctor('${doctor.id}')" class="btn btn-danger btn-small">Remove</button>
        </div>
    `).join('');
}

function addDoctor() {
    const name = document.getElementById('doctorName').value;
    const email = document.getElementById('doctorEmail').value;
    const specialty = document.getElementById('doctorSpecialty').value;

    if (!name || !email || !specialty) {
        alert('Please fill all fields');
        return;
    }

    const doctor = {
        id: generatePatientId(),
        name,
        email,
        specialty,
        role: 'doctor'
    };

    state.doctors.push(doctor);
    alert('Doctor added successfully!');

    // Clear form
    document.getElementById('doctorName').value = '';
    document.getElementById('doctorEmail').value = '';
    document.getElementById('doctorSpecialty').value = '';

    loadDoctorsList();
    updateDoctorSelect();
}

function removeDoctor(doctorId) {
    state.doctors = state.doctors.filter(d => d.id !== doctorId);
    loadDoctorsList();
    updateDoctorSelect();
}

// ===========================
// APPOINTMENTS MODULE
// ===========================

function loadAppointments() {
    if (state.user.role === 'patient') {
        document.getElementById('bookingContainer').classList.remove('hidden');
    } else {
        document.getElementById('bookingContainer').classList.add('hidden');
    }

    updateDoctorSelect();
    displayAppointments();
    displayQueue();
}

function updateDoctorSelect() {
    const doctorSelect = document.getElementById('doctorSelect');
    if (state.doctors.length === 0) {
        doctorSelect.innerHTML = '<option>No doctors available</option>';
        return;
    }

    doctorSelect.innerHTML = '<option>Select a Doctor</option>' +
        state.doctors.map(doctor => `<option value="${doctor.id}">${doctor.name} - ${doctor.specialty}</option>`).join('');
}

function bookAppointment() {
    const doctorId = document.getElementById('doctorSelect').value;
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const reason = document.getElementById('appointmentReason').value;

    if (!doctorId || doctorId === 'Select a Doctor' || !date || !time || !reason) {
        alert('Please fill all fields');
        return;
    }

    const appointment = {
        id: generatePatientId(),
        patientId: state.user.id,
        patientName: state.user.name,
        doctorId,
        doctorName: state.doctors.find(d => d.id === doctorId).name,
        date,
        time,
        reason,
        status: 'Booked',
        token: 'TKN-' + Math.floor(Math.random() * 9000) + 1000,
        createdAt: new Date().toISOString()
    };

    state.appointments.push(appointment);
    alert('Appointment booked successfully! Your token: ' + appointment.token);

    // Clear form
    document.getElementById('appointmentDate').value = '';
    document.getElementById('appointmentTime').value = '';
    document.getElementById('appointmentReason').value = '';

    displayAppointments();
    displayQueue();
}

function displayAppointments() {
    const appointmentsList = document.getElementById('appointmentsList');
    let userAppointments = state.appointments;

    if (state.user.role === 'patient') {
        userAppointments = state.appointments.filter(apt => apt.patientId === state.user.id);
    } else if (state.user.role === 'doctor') {
        userAppointments = state.appointments.filter(apt => apt.doctorId === state.user.id);
    }

    if (userAppointments.length === 0) {
        appointmentsList.innerHTML = '<p class="no-data">No appointments</p>';
        return;
    }

    appointmentsList.innerHTML = userAppointments.map(apt => `
        <div class="list-item">
            <div class="list-item-info">
                <h4>${state.user.role === 'patient' ? 'Dr. ' + apt.doctorName : apt.patientName}</h4>
                <p>${apt.date} at ${apt.time}</p>
                <p style="font-size: 0.75rem; color: var(--text-light);">Token: ${apt.token}</p>
            </div>
            <div class="list-item-actions">
                <span class="status-badge badge-${apt.status.toLowerCase()}">${apt.status}</span>
                ${apt.status === 'Booked' ? `<button onclick="cancelAppointment('${apt.id}')" class="btn btn-danger btn-small">Cancel</button>` : ''}
            </div>
        </div>
    `).join('');
}

function displayQueue() {
    const queueStatus = document.getElementById('queueStatus');
    const bookedApts = state.appointments.filter(apt => apt.status === 'Booked');

    if (bookedApts.length === 0) {
        queueStatus.innerHTML = '<p class="no-queue">No active queue</p>';
        return;
    }

    let userQueuePosition = null;
    if (state.user.role === 'patient') {
        userQueuePosition = bookedApts.findIndex(apt => apt.patientId === state.user.id);
    }

    queueStatus.innerHTML = `
        <div style="margin-bottom: 1rem;">
            <p><strong>Queue Status:</strong></p>
            <p>Total waiting: <strong>${bookedApts.length}</strong> patients</p>
            ${userQueuePosition !== -1 && userQueuePosition !== null ? `<p style="color: var(--success); margin-top: 0.5rem;">Your Position: <strong>${userQueuePosition + 1}</strong></p>` : ''}
            <p style="margin-top: 0.5rem; color: var(--text-light); font-size: 0.875rem;">Estimated wait time: ${bookedApts.length * 15} minutes</p>
        </div>
    `;

    if (state.user.role === 'doctor') {
        const myQueue = bookedApts.filter(apt => apt.doctorId === state.user.id);
        queueStatus.innerHTML += `
            <div style="margin-top: 1.5rem; border-top: 1px solid var(--border); padding-top: 1rem;">
                <p><strong>Your Queue:</strong> ${myQueue.length} patients</p>
                ${myQueue.map((apt, idx) => `
                    <div style="background: white; padding: 0.75rem; margin-top: 0.5rem; border-radius: 5px;">
                        <p><strong>${idx + 1}. ${apt.patientName}</strong></p>
                        <p style="font-size: 0.875rem; color: var(--text-light);">${apt.time}</p>
                        <button onclick="updateAppointmentStatus('${apt.id}', 'Completed')" class="btn btn-small" style="background: var(--success); color: white; margin-top: 0.5rem;">Next</button>
                    </div>
                `).join('')}
            </div>
        `;
    }
}

function cancelAppointment(appointmentId) {
    const apt = state.appointments.find(a => a.id === appointmentId);
    if (confirm(`Cancel appointment with Dr. ${apt.doctorName}?`)) {
        apt.status = 'Cancelled';
        displayAppointments();
        displayQueue();
    }
}

function updateAppointmentStatus(appointmentId, status) {
    const apt = state.appointments.find(a => a.id === appointmentId);
    if (apt) {
        apt.status = status;
        displayAppointments();
        displayQueue();
    }
}

// ===========================
// PHR (Personal Health Record) MODULE
// ===========================

function loadPHR() {
    if (state.user.role !== 'patient') {
        document.getElementById('phrSection').innerHTML = '<div class="container"><p>Only patients can access health records.</p></div>';
        return;
    }

    displayPatientInfo();
    displayMedicalHistory();
    displayPrescriptions();
    displayLabReports();
}

function displayPatientInfo() {
    document.getElementById('patientId').textContent = state.user.id;
    document.getElementById('patientName').textContent = state.user.name;
    document.getElementById('patientEmail').textContent = state.user.email;
    document.getElementById('patientPhone').textContent = state.user.phone;
}

function saveMedicalHistory() {
    const medicalHistory = document.getElementById('medicalHistory').value;
    if (!medicalHistory) {
        alert('Please enter medical history');
        return;
    }

    state.user.medicalHistory = medicalHistory;
    saveUserToStorage(state.user);
    alert('Medical history saved successfully!');
    displayMedicalHistory();
}

function displayMedicalHistory() {
    const historyDisplay = document.getElementById('historyDisplay');
    const medicalHistory = document.getElementById('medicalHistory');

    if (state.user.medicalHistory) {
        medicalHistory.value = state.user.medicalHistory;
        historyDisplay.textContent = state.user.medicalHistory;
    } else {
        historyDisplay.innerHTML = '<p class="no-data">No medical history recorded</p>';
    }
}

function displayPrescriptions() {
    const prescriptionsList = document.getElementById('prescriptionsList');
    const userPrescriptions = state.user.prescriptions || [];

    if (userPrescriptions.length === 0) {
        prescriptionsList.innerHTML = '<p class="no-data">No prescriptions</p>';
        return;
    }

    prescriptionsList.innerHTML = userPrescriptions.map(rx => `
        <div class="list-item">
            <div class="list-item-info">
                <h4>${rx.medicine}</h4>
                <p>Dosage: ${rx.dosage}</p>
                <p style="font-size: 0.875rem; color: var(--text-light);">Prescribed: ${rx.date}</p>
            </div>
        </div>
    `).join('');
}

function uploadLabReport() {
    const file = document.getElementById('labReportFile').files[0];
    if (!file) {
        alert('Please select a file');
        return;
    }

    const report = {
        id: generatePatientId(),
        filename: file.name,
        size: (file.size / 1024).toFixed(2) + ' KB',
        uploadDate: new Date().toLocaleDateString()
    };

    if (!state.user.labReports) {
        state.user.labReports = [];
    }

    state.user.labReports.push(report);
    saveUserToStorage(state.user);
    alert('Lab report uploaded successfully!');

    document.getElementById('labReportFile').value = '';
    displayLabReports();
}

function displayLabReports() {
    const labReportsList = document.getElementById('labReportsList');
    const labReports = state.user.labReports || [];

    if (labReports.length === 0) {
        labReportsList.innerHTML = '<p class="no-data">No lab reports</p>';
        return;
    }

    labReportsList.innerHTML = labReports.map(report => `
        <div class="list-item">
            <div class="list-item-info">
                <h4>${report.filename}</h4>
                <p style="font-size: 0.875rem; color: var(--text-light);">${report.size} | Uploaded: ${report.uploadDate}</p>
            </div>
            <button onclick="downloadLabReport('${report.id}')" class="btn btn-small" style="background: var(--primary); color: white;">Download</button>
        </div>
    `).join('');
}

function downloadLabReport(reportId) {
    alert('Downloading report...');
}

// ===========================
// TELEMEDICINE MODULE
// ===========================

function loadTelemedicine() {
    displayConsultations();
}

function displayConsultations() {
    const queueStatus = document.getElementById('queueStatus');
    if (queueStatus) {
        displayQueue();
    }
}

function startVideoCall() {
    const callStatus = document.getElementById('callStatus');
    callStatus.textContent = 'Connected - Call in Progress';
    callStatus.classList.add('active');

    document.getElementById('startCallBtn').classList.add('hidden');
    document.getElementById('endCallBtn').classList.remove('hidden');

    const videoContainer = document.querySelector('.video-placeholder');
    videoContainer.innerHTML = '<p style="color: var(--success);">✓ Video Call Active</p><p id="callDuration">Call Duration: 00:00</p>';

    // Simulate call duration
    let seconds = 0;
    const interval = setInterval(() => {
        seconds++;
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        const durationEl = document.getElementById('callDuration');
        if (durationEl) {
            durationEl.textContent = `Call Duration: ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        } else {
            clearInterval(interval);
        }
    }, 1000);
}

function endVideoCall() {
    const callStatus = document.getElementById('callStatus');
    callStatus.textContent = 'Call Ended';
    callStatus.classList.remove('active');

    document.getElementById('startCallBtn').classList.remove('hidden');
    document.getElementById('endCallBtn').classList.add('hidden');

    const videoContainer = document.querySelector('.video-placeholder');
    videoContainer.innerHTML = '<p>📹 Video Call Window</p><p id="callStatus" class="">Call Ended</p>';
}

function sendMessage() {
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();

    if (!message) return;

    const chatBox = document.getElementById('chatBox');
    const messageEl = document.createElement('div');
    messageEl.className = 'chat-message user';
    messageEl.textContent = message;
    chatBox.appendChild(messageEl);

    chatInput.value = '';
    chatBox.scrollTop = chatBox.scrollHeight;

    // Simulate doctor response
    setTimeout(() => {
        const responseEl = document.createElement('div');
        responseEl.className = 'chat-message doctor';
        responseEl.textContent = 'Thanks for your message. I\'m reviewing your information.';
        chatBox.appendChild(responseEl);
        chatBox.scrollTop = chatBox.scrollHeight;
    }, 1000);
}

// ===========================
// AI CHATBOT MODULE
// ===========================

const botResponses = {
    'hello': 'Hi! How can I help you with your health today?',
    'appointment': 'To book an appointment, go to the Appointments section and select a doctor, date, and time.',
    'medical record': 'You can view your medical records in the Medical Records section.',
    'queue': 'Your current queue position is shown in the Appointments section.',
    'video call': 'To start a video consultation, go to the Video Consultation section.',
    'prescription': 'Your prescriptions are listed in your Personal Health Record.',
    'default': 'I\'m here to help! You can ask me about appointments, medical records, queue status, or video consultations.'
};

function toggleChatbot() {
    const chatbotContainer = document.getElementById('chatbotContainer');
    chatbotContainer.classList.toggle('hidden');
}

function sendBotMessage() {
    const botInput = document.getElementById('botInput');
    const message = botInput.value.trim().toLowerCase();

    if (!message) return;

    const botMessages = document.getElementById('botMessages');

    // Display user message
    const userMsgEl = document.createElement('div');
    userMsgEl.className = 'user-message';
    userMsgEl.textContent = botInput.value;
    botMessages.appendChild(userMsgEl);

    botInput.value = '';
    botMessages.scrollTop = botMessages.scrollHeight;

    // Generate bot response
    setTimeout(() => {
        let response = botResponses['default'];
        for (const keyword in botResponses) {
            if (message.includes(keyword)) {
                response = botResponses[keyword];
                break;
            }
        }

        const botMsgEl = document.createElement('div');
        botMsgEl.className = 'bot-message';
        botMsgEl.textContent = response;
        botMessages.appendChild(botMsgEl);
        botMessages.scrollTop = botMessages.scrollHeight;
    }, 500);
}

// ===========================
// UTILITY FUNCTIONS
// ===========================

function generatePatientId() {
    return 'PT' + Date.now() + Math.random().toString(36).substr(2, 9);
}

function hashPassword(password) {
    // Simple hash for demo purposes (use bcrypt in production)
    return btoa(password);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Keyboard shortcuts
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && document.getElementById('chatInput') === document.activeElement) {
        sendMessage();
    }
    if (e.key === 'Enter' && document.getElementById('botInput') === document.activeElement) {
        sendBotMessage();
    }
});
