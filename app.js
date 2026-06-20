// Data Structure from PRD
// Event: id, title, period, region, field, startYear, endYear, description, createdAt
// Analysis properties will be attached to the event object
// Causes: longTermCauses, shortTermCauses, triggerCause
// Development: timeline (array of {id, year, title, content})
// Results: politicalResult, socialResult, economicResult, culturalResult, internationalResult
// Significance: significance, influence, limitation, controversy
// Figures: keyFigures, keyConcepts

let events = [];
let currentEditingId = null;
let currentDetailId = null;

// DOM Elements
const eventGrid = document.getElementById('eventGrid');
const addEventBtn = document.getElementById('addEventBtn');
const eventModal = document.getElementById('eventModal');
const detailModal = document.getElementById('detailModal');
const eventForm = document.getElementById('eventForm');
const closeEventModal = document.getElementById('closeEventModal');
const cancelEventBtn = document.getElementById('cancelEventBtn');
const closeDetailModal = document.getElementById('closeDetailModal');

// Init
document.addEventListener('DOMContentLoaded', () => {
    loadEvents();
    renderEvents();
    setupEventListeners();
});

function loadEvents() {
    const stored = localStorage.getItem('historyEvents');
    if (stored) {
        events = JSON.parse(stored);
    }
}

function saveEvents() {
    localStorage.setItem('historyEvents', JSON.stringify(events));
}

function setupEventListeners() {
    // Modals
    addEventBtn.addEventListener('click', () => {
        currentEditingId = null;
        eventForm.reset();
        document.getElementById('eventModalTitle').textContent = '새 사건 등록';
        openModal(eventModal);
    });

    closeEventModal.addEventListener('click', () => closeModal(eventModal));
    cancelEventBtn.addEventListener('click', () => closeModal(eventModal));
    closeDetailModal.addEventListener('click', () => {
        closeModal(detailModal);
        renderEvents(); // Re-render in case data was modified
    });

    // Form Submit
    eventForm.addEventListener('submit', handleEventSubmit);

    // Filters & Search
    document.getElementById('searchInput').addEventListener('input', renderEvents);
    document.getElementById('filterPeriod').addEventListener('change', renderEvents);
    document.getElementById('filterRegion').addEventListener('change', renderEvents);
    document.getElementById('filterField').addEventListener('change', renderEvents);
    document.getElementById('sortOrder').addEventListener('change', renderEvents);

    // Detail Modal Actions
    document.getElementById('editEventBtn').addEventListener('click', () => {
        const event = events.find(e => e.id === currentDetailId);
        if(event) {
            currentEditingId = event.id;
            populateEventForm(event);
            document.getElementById('eventModalTitle').textContent = '기본정보 수정';
            openModal(eventModal);
        }
    });

    document.getElementById('deleteEventBtn').addEventListener('click', () => {
        if(confirm('정말 이 사건을 삭제하시겠습니까? 관련 데이터가 모두 삭제됩니다.')) {
            events = events.filter(e => e.id !== currentDetailId);
            saveEvents();
            closeModal(detailModal);
            renderEvents();
            showToast('삭제되었습니다.');
        }
    });

    // Detail Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            const tabId = btn.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');

            if(tabId === 'tab-summary') {
                generateSummary();
            }
        });
    });

    // Save Analysis Sections
    document.querySelectorAll('.save-analysis-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const section = e.target.getAttribute('data-section');
            saveAnalysisSection(section);
        });
    });

    // Timeline
    document.getElementById('addTimelineBtn').addEventListener('click', addTimelineItem);
    
    // Copy Summary
    document.getElementById('copySummaryBtn').addEventListener('click', () => {
        const summaryText = document.getElementById('summaryOutput').innerText;
        navigator.clipboard.writeText(summaryText).then(() => showToast('요약문이 복사되었습니다.'));
    });
}

function handleEventSubmit(e) {
    e.preventDefault();
    
    const newEvent = {
        title: document.getElementById('eventTitle').value.trim(),
        period: document.getElementById('eventPeriod').value,
        region: document.getElementById('eventRegion').value,
        field: document.getElementById('eventField').value,
        startYear: document.getElementById('eventStartYear').value.trim(),
        endYear: document.getElementById('eventEndYear').value.trim(),
        description: document.getElementById('eventDescription').value.trim(),
        updatedAt: new Date().toISOString()
    };

    if (currentEditingId) {
        // Edit
        const index = events.findIndex(ev => ev.id === currentEditingId);
        if (index !== -1) {
            events[index] = { ...events[index], ...newEvent };
        }
        showToast('수정되었습니다.');
        
        // If detail modal is open, update its header
        if (currentDetailId === currentEditingId) {
            populateDetailHeader(events[index]);
        }
    } else {
        // Create
        newEvent.id = 'evt_' + Date.now();
        newEvent.createdAt = new Date().toISOString();
        // Initialize empty structures
        newEvent.timeline = [];
        events.push(newEvent);
        showToast('새 사건이 등록되었습니다.');
    }

    saveEvents();
    closeModal(eventModal);
    renderEvents();
}

function populateEventForm(event) {
    document.getElementById('eventTitle').value = event.title;
    document.getElementById('eventPeriod').value = event.period;
    document.getElementById('eventRegion').value = event.region;
    document.getElementById('eventField').value = event.field;
    document.getElementById('eventStartYear').value = event.startYear;
    document.getElementById('eventEndYear').value = event.endYear || '';
    document.getElementById('eventDescription').value = event.description || '';
}

function renderEvents() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const period = document.getElementById('filterPeriod').value;
    const region = document.getElementById('filterRegion').value;
    const field = document.getElementById('filterField').value;
    const sort = document.getElementById('sortOrder').value;

    let filtered = events.filter(e => {
        const matchSearch = e.title.toLowerCase().includes(search) || (e.description && e.description.toLowerCase().includes(search));
        const matchPeriod = period ? e.period === period : true;
        const matchRegion = region ? e.region === region : true;
        const matchField = field ? e.field === field : true;
        return matchSearch && matchPeriod && matchRegion && matchField;
    });

    filtered.sort((a, b) => {
        if (sort === 'recent') {
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        } else {
            // Extract numeric year roughly
            const getYear = (str) => {
                if (!str) return 0;
                let num = parseInt(str.replace(/[^0-9-]/g, ''));
                if(str.includes('기원전') || str.includes('BC')) num = -num;
                return isNaN(num) ? 0 : num;
            };
            const yA = getYear(a.startYear);
            const yB = getYear(b.startYear);
            return sort === 'yearAsc' ? yA - yB : yB - yA;
        }
    });

    eventGrid.innerHTML = '';

    if (filtered.length === 0) {
        eventGrid.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-folder-open"></i>
                <h3>등록된 역사 사건이 없습니다.</h3>
                <p>새 사건 등록 버튼을 눌러 분석을 시작해보세요!</p>
            </div>
        `;
        return;
    }

    filtered.forEach(e => {
        const yearStr = e.endYear ? `${e.startYear} ~ ${e.endYear}` : e.startYear;
        
        const card = document.createElement('div');
        card.className = 'event-card';
        card.innerHTML = `
            <div class="card-tags">
                <span class="tag"><i class="fa-solid fa-hourglass-half"></i> ${e.period}</span>
                <span class="tag"><i class="fa-solid fa-globe"></i> ${e.region}</span>
                <span class="tag"><i class="fa-solid fa-book"></i> ${e.field}</span>
            </div>
            <h3 class="card-title">${e.title}</h3>
            <div class="card-years"><i class="fa-regular fa-calendar"></i> ${yearStr}</div>
            <p class="card-desc">${e.description || '설명이 없습니다.'}</p>
        `;
        
        card.addEventListener('click', () => openDetailModal(e.id));
        eventGrid.appendChild(card);
    });
}

function openDetailModal(id) {
    const event = events.find(e => e.id === id);
    if (!event) return;
    
    currentDetailId = id;
    populateDetailHeader(event);
    
    // Reset tabs to first
    document.querySelectorAll('.tab-btn')[0].click();

    // Populate Fields
    document.getElementById('longTermCauses').value = event.longTermCauses || '';
    document.getElementById('shortTermCauses').value = event.shortTermCauses || '';
    document.getElementById('triggerCause').value = event.triggerCause || '';
    
    document.getElementById('politicalResult').value = event.politicalResult || '';
    document.getElementById('socialResult').value = event.socialResult || '';
    document.getElementById('economicResult').value = event.economicResult || '';
    document.getElementById('culturalResult').value = event.culturalResult || '';
    document.getElementById('internationalResult').value = event.internationalResult || '';
    
    document.getElementById('significance').value = event.significance || '';
    document.getElementById('influence').value = event.influence || '';
    document.getElementById('limitation').value = event.limitation || '';
    document.getElementById('controversy').value = event.controversy || '';
    
    document.getElementById('keyFigures').value = event.keyFigures || '';
    document.getElementById('keyConcepts').value = event.keyConcepts || '';

    renderTimeline();

    openModal(detailModal);
}

function populateDetailHeader(event) {
    document.getElementById('detailTitle').textContent = event.title;
    document.getElementById('detailDescription').textContent = event.description || '설명 없음';
    document.getElementById('detailYears').innerHTML = `<i class="fa-regular fa-calendar"></i> ${event.endYear ? event.startYear + ' ~ ' + event.endYear : event.startYear}`;
    
    document.getElementById('detailTags').innerHTML = `
        <span class="tag"><i class="fa-solid fa-hourglass-half"></i> ${event.period}</span>
        <span class="tag"><i class="fa-solid fa-globe"></i> ${event.region}</span>
        <span class="tag"><i class="fa-solid fa-book"></i> ${event.field}</span>
    `;
}

function saveAnalysisSection(section) {
    const eventIndex = events.findIndex(e => e.id === currentDetailId);
    if (eventIndex === -1) return;

    const event = events[eventIndex];

    if (section === 'causes') {
        event.longTermCauses = document.getElementById('longTermCauses').value;
        event.shortTermCauses = document.getElementById('shortTermCauses').value;
        event.triggerCause = document.getElementById('triggerCause').value;
    } else if (section === 'results') {
        event.politicalResult = document.getElementById('politicalResult').value;
        event.socialResult = document.getElementById('socialResult').value;
        event.economicResult = document.getElementById('economicResult').value;
        event.culturalResult = document.getElementById('culturalResult').value;
        event.internationalResult = document.getElementById('internationalResult').value;
    } else if (section === 'significance') {
        event.significance = document.getElementById('significance').value;
        event.influence = document.getElementById('influence').value;
        event.limitation = document.getElementById('limitation').value;
        event.controversy = document.getElementById('controversy').value;
    } else if (section === 'figures') {
        event.keyFigures = document.getElementById('keyFigures').value;
        event.keyConcepts = document.getElementById('keyConcepts').value;
    }

    saveEvents();
    showToast('저장되었습니다.');
}

// Timeline functionality
function addTimelineItem() {
    const year = document.getElementById('devYear').value.trim();
    const title = document.getElementById('devTitle').value.trim();
    const content = document.getElementById('devContent').value.trim();

    if(!year || !title) {
        alert('연도/날짜와 단계 제목을 입력해주세요.');
        return;
    }

    const eventIndex = events.findIndex(e => e.id === currentDetailId);
    if (eventIndex === -1) return;

    if(!events[eventIndex].timeline) events[eventIndex].timeline = [];
    
    events[eventIndex].timeline.push({
        id: 'tl_' + Date.now(),
        year,
        title,
        content
    });

    // Clear inputs
    document.getElementById('devYear').value = '';
    document.getElementById('devTitle').value = '';
    document.getElementById('devContent').value = '';

    saveEvents();
    renderTimeline();
    showToast('전개 과정이 추가되었습니다.');
}

// Expose to global scope for inline onclick handler
window.deleteTimelineItem = function(tlId) {
    const eventIndex = events.findIndex(e => e.id === currentDetailId);
    if (eventIndex === -1) return;

    events[eventIndex].timeline = events[eventIndex].timeline.filter(t => t.id !== tlId);
    saveEvents();
    renderTimeline();
};

function renderTimeline() {
    const event = events.find(e => e.id === currentDetailId);
    const container = document.getElementById('timelineList');
    container.innerHTML = '';

    if (!event || !event.timeline || event.timeline.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);">등록된 전개 과정이 없습니다.</p>';
        return;
    }

    // Sort timeline (simple string sort for now, might need custom logic for BC/AD)
    event.timeline.forEach(item => {
        const div = document.createElement('div');
        div.className = 'timeline-item';
        div.innerHTML = `
            <button class="timeline-delete" title="삭제" onclick="deleteTimelineItem('${item.id}')"><i class="fa-solid fa-times"></i></button>
            <div class="timeline-year">${item.year}</div>
            <div class="timeline-title">${item.title}</div>
            <div class="timeline-content">${item.content}</div>
        `;
        container.appendChild(div);
    });
}

// Summary Generation using PRD template
function generateSummary() {
    const event = events.find(e => e.id === currentDetailId);
    if(!event) return;

    const causeStr = event.triggerCause || event.shortTermCauses || event.longTermCauses || '(원인 내용 없음)';
    
    let devStr = '(전개 과정 없음)';
    if(event.timeline && event.timeline.length > 0) {
        devStr = event.timeline.map(t => `${t.year} ${t.title}`).join(', ') + ' 등의 과정';
    }

    const resultStr = event.politicalResult || event.socialResult || event.economicResult || '(결과 내용 없음)';
    const sigStr = event.significance || '(의의 내용 없음)';
    const limStr = event.limitation || '(한계 내용 없음)';

    const template = `이 사건은 ${event.period} ${event.region}에서 발생한 ${event.title}이다.
주요 원인은 ${causeStr}이며, 사건은 ${devStr}을 거쳐 진행되었다.
그 결과 ${resultStr}가 나타났고, 역사적으로 ${sigStr}라는 의미를 갖는다.
그러나 ${limStr}라는 점에서 비판적으로 살펴볼 필요도 있다.`;

    document.getElementById('summaryOutput').textContent = template;
}

// Utils
function openModal(modal) {
    modal.classList.add('show');
}

function closeModal(modal) {
    modal.classList.remove('show');
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
