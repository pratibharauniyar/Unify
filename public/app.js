const state = {
  notices: [],
  students: [],
  activeCategory: 'All',
};

const noticesGrid = document.getElementById('noticesGrid');
const toastEl = document.getElementById('toast');
const filterButtons = document.querySelectorAll('.filter-btn');
const refreshNoticesBtn = document.getElementById('refreshNoticesBtn');

// Coordinator Form Elements
const noticeForm = document.getElementById('noticeForm');
const noticeIdInput = document.getElementById('noticeId');
const noticeTitleInput = document.getElementById('noticeTitle');
const noticeCategoryInput = document.getElementById('noticeCategory');
const noticeSeatsInput = document.getElementById('noticeSeats');
const noticeClubInput = document.getElementById('noticeClub');
const noticeDateInput = document.getElementById('noticeDate');
const noticeDescriptionInput = document.getElementById('noticeDescription');
const noticeSubmitBtn = document.getElementById('noticeSubmitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const formModeBadge = document.getElementById('formModeBadge');

// Booking Modal Elements
const bookingModal = document.getElementById('bookingModal');
const openBookingModalBtn = document.getElementById('openBookingModalBtn');
const closeBookingModalBtn = document.getElementById('closeBookingModalBtn');
const bookPassForm = document.getElementById('bookPassForm');
const bookingNoticeSelect = document.getElementById('bookingNoticeSelect');
const bookingStudentSelect = document.getElementById('bookingStudentSelect');
const bookingPassType = document.getElementById('bookingPassType');
const bookingResultBox = document.getElementById('bookingResultBox');

// Quick Student Registration Elements
const toggleStudentFormBtn = document.getElementById('toggleStudentFormBtn');
const quickStudentForm = document.getElementById('quickStudentForm');
const cancelStudentFormBtn = document.getElementById('cancelStudentFormBtn');

// Pass Lookup Elements
const lookupPassForm = document.getElementById('lookupPassForm');
const lookupPassIdInput = document.getElementById('lookupPassId');
const passDetailsBox = document.getElementById('passDetailsBox');

let toastTimer = null;

function showToast(message, type = 'success') {
  toastEl.textContent = message;
  toastEl.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.className = 'toast hidden';
  }, 4500);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateString) {
  if (!dateString) return 'TBD';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'TBD';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

async function graphqlRequest(query, variables = {}) {
  const response = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  const payload = await response.json();
  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors[0].message);
  }
  return payload.data;
}

// Fetch Notices (All or by Category)
async function loadNotices(category = state.activeCategory) {
  state.activeCategory = category;
  const endpoint =
    category === 'All'
      ? '/api/notices'
      : `/api/notices/category/${encodeURIComponent(category)}`;

  try {
    const response = await fetch(endpoint);
    if (response.status === 404) {
      renderNotices([]);
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to load notices');
    }

    if (category === 'All') {
      state.notices = data;
    }
    renderNotices(data);
    populateBookingNotices();
  } catch (error) {
    showToast(error.message, 'error');
    noticesGrid.innerHTML = `<p class="empty-state">Unable to load notices right now.</p>`;
  }
}

function renderNotices(notices) {
  if (!notices || notices.length === 0) {
    noticesGrid.innerHTML = `
      <p class="empty-state">
        No notices found${state.activeCategory !== 'All' ? ` in ${escapeHtml(state.activeCategory)}` : ''}.
        Use the Coordinator Dashboard to create one!
      </p>`;
    return;
  }

  noticesGrid.innerHTML = notices
    .map((notice) => {
      const seats = Number(notice.availableSeats) || 0;
      const seatBadge =
        seats > 0
          ? `<span class="badge badge-seats">${seats} seats left</span>`
          : `<span class="badge badge-soldout">Sold Out</span>`;

      return `
        <article class="notice-card" data-id="${escapeHtml(notice._id)}">
          <div class="notice-card-top">
            <span class="badge badge-category">${escapeHtml(notice.category)}</span>
            ${seatBadge}
          </div>
          <h3 class="notice-title">${escapeHtml(notice.title)}</h3>
          <div class="notice-meta">
            <span><strong>Club:</strong> ${escapeHtml(notice.clubName)}</span>
            <span><strong>Date:</strong> ${escapeHtml(formatDate(notice.date))}</span>
          </div>
          <p class="notice-desc">${escapeHtml(notice.description)}</p>
          <div class="notice-actions">
            <button
              type="button"
              class="btn btn-primary btn-sm book-notice-btn"
              data-id="${escapeHtml(notice._id)}"
              ${seats <= 0 ? 'disabled' : ''}
            >
              Book Pass
            </button>
            <button
              type="button"
              class="btn btn-outline btn-sm edit-notice-btn"
              data-id="${escapeHtml(notice._id)}"
            >
              Edit
            </button>
            <button
              type="button"
              class="btn btn-danger btn-sm delete-notice-btn"
              data-id="${escapeHtml(notice._id)}"
            >
              Delete
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadStudents() {
  try {
    const response = await fetch('/api/students');
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to load students');
    }
    state.students = data;
    populateBookingStudents();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function populateBookingNotices(preselectId = '') {
  if (state.notices.length === 0) {
    bookingNoticeSelect.innerHTML = '<option value="">No events available</option>';
    return;
  }

  bookingNoticeSelect.innerHTML = state.notices
    .map((notice) => {
      const label = `${notice.title} (${notice.availableSeats} seats)`;
      return `<option value="${escapeHtml(notice._id)}">${escapeHtml(label)}</option>`;
    })
    .join('');

  if (preselectId) {
    bookingNoticeSelect.value = preselectId;
  }
}

function populateBookingStudents(preselectId = '') {
  if (state.students.length === 0) {
    bookingStudentSelect.innerHTML =
      '<option value="">No students yet — register one below</option>';
    return;
  }

  bookingStudentSelect.innerHTML = state.students
    .map(
      (student) =>
        `<option value="${escapeHtml(student._id)}">${escapeHtml(student.name)} (${escapeHtml(
          student.email
        )})</option>`
    )
    .join('');

  if (preselectId) {
    bookingStudentSelect.value = preselectId;
  }
}

function resetNoticeForm() {
  noticeForm.reset();
  noticeIdInput.value = '';
  noticeSubmitBtn.textContent = 'Add Notice';
  formModeBadge.textContent = 'Create Mode';
  cancelEditBtn.classList.add('hidden');
}

function startEditNotice(notice) {
  noticeIdInput.value = notice._id;
  noticeTitleInput.value = notice.title;
  noticeCategoryInput.value = notice.category;
  noticeSeatsInput.value = notice.availableSeats;
  noticeClubInput.value = notice.clubName;
  noticeDateInput.value = notice.date ? new Date(notice.date).toISOString().split('T')[0] : '';
  noticeDescriptionInput.value = notice.description;

  noticeSubmitBtn.textContent = 'Update Notice';
  formModeBadge.textContent = 'Editing';
  cancelEditBtn.classList.remove('hidden');
  noticeTitleInput.focus();
}

function openBookingModal(noticeId = '') {
  bookingResultBox.classList.add('hidden');
  bookingResultBox.innerHTML = '';
  populateBookingNotices(noticeId);
  populateBookingStudents();
  bookingModal.classList.remove('hidden');
}

function closeBookingModal() {
  bookingModal.classList.add('hidden');
}

// Category Filter Events
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    filterButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');
    loadNotices(button.dataset.category);
  });
});

refreshNoticesBtn.addEventListener('click', () => loadNotices(state.activeCategory));

// Coordinator Dashboard Create / Update Submit
noticeForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = noticeIdInput.value.trim();
  const payload = {
    title: noticeTitleInput.value.trim(),
    category: noticeCategoryInput.value,
    availableSeats: Number(noticeSeatsInput.value),
    clubName: noticeClubInput.value.trim(),
    date: noticeDateInput.value,
    description: noticeDescriptionInput.value.trim(),
  };

  try {
    const response = await fetch(id ? `/api/notices/${id}` : '/api/notices', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to save notice');
    }

    showToast(id ? 'Notice updated successfully!' : 'Notice created successfully!');
    resetNoticeForm();

    // Refresh full list so booking dropdown stays current too
    if (state.activeCategory !== 'All') {
      const allRes = await fetch('/api/notices');
      if (allRes.ok) state.notices = await allRes.json();
    }
    await loadNotices(state.activeCategory);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

cancelEditBtn.addEventListener('click', resetNoticeForm);

// Card Action Delegation (Book, Edit, Delete)
noticesGrid.addEventListener('click', async (event) => {
  const target = event.target.closest('button');
  if (!target) return;
  const id = target.dataset.id;
  if (!id) return;

  if (target.classList.contains('book-notice-btn')) {
    openBookingModal(id);
    return;
  }

  if (target.classList.contains('edit-notice-btn')) {
    try {
      const res = await fetch(`/api/notices/${id}`);
      const notice = await res.json();
      if (!res.ok) throw new Error(notice.message || 'Failed to load notice');
      startEditNotice(notice);
    } catch (error) {
      showToast(error.message, 'error');
    }
    return;
  }

  if (target.classList.contains('delete-notice-btn')) {
    if (!confirm('Delete this notice?')) return;
    try {
      const res = await fetch(`/api/notices/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete notice');
      showToast('Notice deleted.');
      if (noticeIdInput.value === id) resetNoticeForm();
      state.notices = state.notices.filter((n) => n._id !== id);
      await loadNotices(state.activeCategory);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }
});

// Modal Controls
openBookingModalBtn.addEventListener('click', () => openBookingModal());
closeBookingModalBtn.addEventListener('click', closeBookingModal);
bookingModal.addEventListener('click', (event) => {
  if (event.target === bookingModal) closeBookingModal();
});

// Quick Student Registration
toggleStudentFormBtn.addEventListener('click', () => {
  quickStudentForm.classList.toggle('hidden');
});

cancelStudentFormBtn.addEventListener('click', () => {
  quickStudentForm.classList.add('hidden');
});

quickStudentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = {
    name: document.getElementById('studentName').value.trim(),
    age: Number(document.getElementById('studentAge').value),
    email: document.getElementById('studentEmail').value.trim(),
    course: document.getElementById('studentCourse').value.trim(),
  };

  try {
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const student = await res.json();
    if (!res.ok) throw new Error(student.message || 'Failed to register student');

    quickStudentForm.reset();
    quickStudentForm.classList.add('hidden');
    await loadStudents();
    populateBookingStudents(student._id);
    showToast(`Student ${student.name} registered!`);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// GraphQL: Book Pass Mutation
bookPassForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const noticeId = bookingNoticeSelect.value;
  const studentId = bookingStudentSelect.value;
  const passType = bookingPassType.value;

  if (!noticeId || !studentId) {
    showToast('Please select both an event and a student.', 'error');
    return;
  }

  const mutation = `
    mutation BookPass($input: BookPassInput!) {
      bookPass(input: $input) {
        passId
        passType
        status
        notice {
          id
          title
          availableSeats
        }
        student {
          id
          name
          email
        }
      }
    }
  `;

  try {
    const data = await graphqlRequest(mutation, {
      input: { noticeId, studentId, passType },
    });
    const booking = data.bookPass;

    bookingResultBox.innerHTML = `
      <p><strong>Pass Confirmed!</strong></p>
      <p><strong>Pass ID:</strong> <code>${escapeHtml(booking.passId)}</code></p>
      <p><strong>Event:</strong> ${escapeHtml(booking.notice?.title)}</p>
      <p><strong>Student:</strong> ${escapeHtml(booking.student?.name)}</p>
      <p><strong>Tier:</strong> ${escapeHtml(booking.passType)} | <strong>Status:</strong> ${escapeHtml(booking.status)}</p>
    `;
    bookingResultBox.classList.remove('hidden');
    lookupPassIdInput.value = booking.passId;
    showToast(`Booked ${booking.passId}!`);

    // Refresh notices to reflect updated seat count
    const allRes = await fetch('/api/notices');
    if (allRes.ok) state.notices = await allRes.json();
    await loadNotices(state.activeCategory);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// GraphQL: Lookup Booking by Pass ID
async function lookupPass(passId) {
  const query = `
    query BookingByPassId($passId: String!) {
      bookingByPassId(passId: $passId) {
        passId
        passType
        status
        notice {
          title
          clubName
          date
          availableSeats
        }
        student {
          name
          email
          course
        }
      }
    }
  `;

  const data = await graphqlRequest(query, { passId });
  const booking = data.bookingByPassId;

  if (!booking) {
    passDetailsBox.innerHTML = `<p class="muted">No booking found for <code>${escapeHtml(passId)}</code>.</p>`;
    passDetailsBox.classList.remove('hidden');
    return;
  }

  const isCancelled = booking.status === 'CANCELLED';
  passDetailsBox.innerHTML = `
    <p><strong>Pass ID:</strong> <code>${escapeHtml(booking.passId)}</code></p>
    <p><strong>Status:</strong> ${escapeHtml(booking.status)} (${escapeHtml(booking.passType)})</p>
    <p><strong>Event:</strong> ${escapeHtml(booking.notice?.title)} (${escapeHtml(booking.notice?.clubName)})</p>
    <p><strong>Student:</strong> ${escapeHtml(booking.student?.name)} &mdash; ${escapeHtml(booking.student?.course)}</p>
    ${
      !isCancelled
        ? `<button type="button" id="cancelPassBtn" data-pass-id="${escapeHtml(booking.passId)}" class="btn btn-danger btn-sm btn-full">Cancel Pass</button>`
        : ''
    }
  `;
  passDetailsBox.classList.remove('hidden');
}

lookupPassForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const passId = lookupPassIdInput.value.trim();
  if (!passId) return;

  try {
    await lookupPass(passId);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// GraphQL: Cancel Pass Mutation
passDetailsBox.addEventListener('click', async (event) => {
  const btn = event.target.closest('#cancelPassBtn');
  if (!btn) return;
  const passId = btn.dataset.passId;

  const mutation = `
    mutation CancelPass($passId: String!) {
      cancelPass(passId: $passId) {
        passId
        status
        notice {
          id
          availableSeats
        }
      }
    }
  `;

  try {
    const data = await graphqlRequest(mutation, { passId });
    showToast(`Pass ${data.cancelPass.passId} cancelled. Seat restored!`);
    await lookupPass(passId);

    const allRes = await fetch('/api/notices');
    if (allRes.ok) state.notices = await allRes.json();
    await loadNotices(state.activeCategory);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Initial Boot
(async function init() {
  await Promise.all([loadNotices('All'), loadStudents()]);
})();
