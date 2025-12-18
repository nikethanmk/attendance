import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, set, onValue, push, remove, update } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDB0cRciyEc9gtcy0iOPOX3A1FF59BSXNY",
    authDomain: "nikethan-online-attendance.firebaseapp.com",
    databaseURL: "https://nikethan-online-attendance-default-rtdb.firebaseio.com",
    projectId: "nikethan-online-attendance",
    storageBucket: "nikethan-online-attendance.firebasestorage.app",
    messagingSenderId: "285441973098",
    appId: "1:285441973098:web:ff750a3ae753efd262a313",
    measurementId: "G-66X0CGWCTC"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const sections = {
    'cse-a': { name: 'CSE-A', icon: '💻', subjects: ['Data Structures', 'OS','OOPJ','DBMS','Python'] },
    'cse-b': { name: 'CSE-B', icon: '💻', subjects: ['Data Structures', 'OS','OOPJ','DBMS','Python'] },
    'cse-c': { name: 'CSE-C', icon: '💻', subjects: ['Data Structures', 'OS','OOPJ','DBMS','Python'] },
    'ai':    { name: 'AI',    icon: '🤖', subjects: ['ML', 'DL'] },
    'aiml':  { name: 'AIML',  icon: '🧠', subjects: ['ML', 'CV'] },
    'ds':    { name: 'DS',    icon: '📊', subjects: ['Analytics', 'Big Data'] }
};

let globalData = {};
let globalPhones = {};
let currentSection = '';
let currentSubject = '';

// Real-time Database Listeners
onValue(ref(db, 'students'), (snap) => {
    globalData = snap.val() || {};
    if (!document.getElementById('adminPage').classList.contains('hidden')) renderAdminTable();
    if (!document.getElementById('attendancePage').classList.contains('hidden')) renderAttendance();
    if (!document.getElementById('sectionPage').classList.contains('hidden')) renderSectionGrid();
});

onValue(ref(db, 'phones'), (snap) => {
    globalPhones = snap.val() || {};
    if (!document.getElementById('adminPage').classList.contains('hidden')) loadPhoneForInput();
});

// Auth Logic
window.handleLogin = (e) => {
    e.preventDefault();
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;
    if(u === 'admin' && p === 'admin123') {
        showPage('admin');
        setupAdminUI();
    } else {
        showPage('section');
        renderSectionGrid();
    }
};

// Admin Logic
window.setupAdminUI = () => {
    const sels = [document.getElementById('adminSecSelect'), document.getElementById('phoneSecSelect')];
    sels.forEach(s => {
        s.innerHTML = '';
        Object.entries(sections).forEach(([k, v]) => s.innerHTML += `<option value="${k}">${v.name}</option>`);
    });
    renderAdminTable();
};

window.renderAdminTable = () => {
    const sec = document.getElementById('adminSecSelect').value;
    const body = document.getElementById('adminTableBody');
    body.innerHTML = '';
    const students = globalData[sec] || {};
    Object.entries(students).forEach(([id, s]) => {
        body.innerHTML += `<tr><td>${s.roll}</td><td>${s.name}</td><td><button class="delete-btn" onclick="deleteStudent('${sec}', '${id}')">🗑 Delete</button></td></tr>`;
    });
};

window.handleAddStudent = (e) => {
    e.preventDefault();
    const sec = document.getElementById('adminSecSelect').value;
    const r = document.getElementById('newRoll').value;
    const n = document.getElementById('newName').value;
    if(r && n) {
        push(ref(db, `students/${sec}`), { roll: r, name: n, status: 'absent' });
        document.getElementById('newRoll').value = '';
        document.getElementById('newName').value = '';
    }
};

window.handleUpdatePhone = (e) => {
    e.preventDefault();
    const sec = document.getElementById('phoneSecSelect').value;
    const ph = document.getElementById('newPhone').value;
    
    if(!ph) return alert("Please enter a phone number");

    // Saves to phones/cse-a, phones/cse-b, etc.
    set(ref(db, `phones/${sec}`), ph)
        .then(() => alert(`Phone number for ${sections[sec].name} updated successfully!`))
        .catch((error) => console.error("Data could not be saved." + error));
};

window.deleteStudent = (sec, id) => {
    if(confirm("Delete student?")) remove(ref(db, `students/${sec}/${id}`));
};

window.loadPhoneForInput = () => {
    const sec = document.getElementById('phoneSecSelect').value;
    // Look up the specific number for the selected section
    const existingPhone = globalPhones[sec] || ""; 
    document.getElementById('newPhone').value = existingPhone;
};

// Attendance Logic
window.renderSectionGrid = () => {
    const grid = document.getElementById('sectionGrid');
    grid.innerHTML = '';
    Object.entries(sections).forEach(([key, val]) => {
        const count = globalData[key] ? Object.keys(globalData[key]).length : 0;
        grid.innerHTML += `<div class="section-card" onclick="selectSection('${key}')">
            <div class="section-icon">${val.icon}</div>
            <div class="section-name">${val.name}</div>
            <div style="margin-top:10px; opacity:0.7">${count} Students</div>
        </div>`;
    });
};

window.selectSection = (key) => {
    currentSection = key;
    document.getElementById('displaySecName').innerText = sections[key].name;
    const grid = document.getElementById('subjectGrid');
    grid.innerHTML = '';
    sections[key].subjects.forEach(sub => {
        grid.innerHTML += `<div class="section-card" onclick="startAttendance('${sub}')">
            <div class="section-icon">📚</div>
            <div class="section-name">${sub}</div>
        </div>`;
    });
    showPage('subject');
};

window.startAttendance = (sub) => {
    currentSubject = sub;
    document.getElementById('attTitle').innerText = sections[currentSection].name;
    document.getElementById('attSubtitle').innerText = sub;
    
    // Set all students to 'present' when starting attendance
    const students = globalData[currentSection] || {};
    Object.keys(students).forEach(id => {
        update(ref(db, `students/${currentSection}/${id}`), { status: 'present' });
    });
    
    showPage('attendance');
    renderAttendance();
    updateTime();
};

window.renderAttendance = () => {
    const body = document.getElementById('studentTable');
    body.innerHTML = '';
    const students = globalData[currentSection] || {};
    Object.entries(students).forEach(([id, s]) => {
        body.innerHTML += `<tr>
            <td><strong>${s.roll}</strong></td>
            <td>${s.name}</td>
            <td><span class="status-badge status-${s.status}" onclick="toggleStatus('${id}')">${s.status}</span></td>
        </tr>`;
    });
    updateStats();
};

window.toggleStatus = (id) => {
    const current = globalData[currentSection][id].status;
    const next = current === 'present' ? 'absent' : 'present';
    update(ref(db, `students/${currentSection}/${id}`), { status: next });
};

window.submitAttendance = () => {
    // Get the specific phone for this section from our global object
    const sectionPhone = globalPhones[currentSection];
    
    if (!sectionPhone) {
        alert("No phone number found for this section. Please contact Admin.");
        return;
    }

    const students = Object.values(globalData[currentSection] || {});
    const pCount = students.filter(s => s.status === 'present').length;
    const aList = students.filter(s => s.status === 'absent').map(s => `• ${s.roll} - ${s.name}`).join('\n');
    
    const msg = `*Attendance Report*\n------------------\n*Section:* ${sections[currentSection].name}\n*Subject:* ${currentSubject}\n*Date:* ${new Date().toLocaleDateString()}\n\n*Summary:*\nTotal: ${students.length}\nPresent: ${pCount}\nAbsent: ${students.length - pCount}\n\n*Absentees:*\n${aList || 'None'}`;
    
    // Opens WhatsApp with the specific section's phone number
    window.open(`https://wa.me/${sectionPhone}?text=${encodeURIComponent(msg)}`, '_blank');
};

// Page Navigation
function showPage(id) {
    document.querySelectorAll('[id$="Page"]').forEach(p => p.classList.add('hidden'));
    document.getElementById(id + 'Page').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.showPage = showPage;

window.goBack = function(currentPage) {
    if (currentPage === 'attendance') {
        showPage('subject');
    } else if (currentPage === 'subject') {
        showPage('section');
        renderSectionGrid();
    } else if (currentPage === 'admin' || currentPage === 'section') {
        logout();
    }
};

window.logout = () => {
    currentSection = null;
    currentSubject = null;
    showPage('login');
};

// Helper Functions
function updateStats() {
    const s = Object.values(globalData[currentSection] || {});
    const p = s.filter(x => x.status === 'present').length;
    document.getElementById('statsPanel').innerHTML = `
        <div class="stat-item"><span class="stat-number">${s.length}</span>Total</div>
        <div class="stat-item"><span class="stat-number" style="color:var(--success)">${p}</span>Present</div>
        <div class="stat-item"><span class="stat-number" style="color:var(--danger)">${s.length - p}</span>Absent</div>
    `;
}

function updateTime() {
    const d = new Date();
    document.getElementById('attDateTime').innerText = d.toLocaleDateString() + ' | ' + d.toLocaleTimeString();
}

// Event Listeners
document.getElementById('loginForm').onsubmit = handleLogin;
document.getElementById('adminAddForm').onsubmit = handleAddStudent;
document.getElementById('adminPhoneForm').onsubmit = handleUpdatePhone;
setInterval(updateTime, 1000);