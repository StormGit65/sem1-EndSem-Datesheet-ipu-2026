(function () {
  'use strict';

  const DATA = window.EXAMGRID_DATA;
  if (!DATA) return;

  const {
    SESSION_META,
    BTECH_BRANCHES,
    BATCH_OPTIONS,
    ICT_SEM1_BRANCHES,
    ENDSEM_DATESHEET,
    GGSIPU_EXAM_CENTRES,
  } = DATA;

  const VALID_SEMS = ['I', 'III', 'V', 'VII'];
  const VALID_TABS = ['datesheet', 'centres'];
  const AI_SPECIAL_BRANCHES = ['AIDS', 'AIML', 'IIOT'];

  const PROGRAMME_CATEGORIES = [
    'All Programmes',
    'B.Tech & Engineering',
    'Management & Commerce (BBA / MBA / B.Com / BMS)',
    'Computer Applications (BCA / MCA)',
    'Law (LLB / LLM)',
    'Journalism, Humanities & Education',
    'Pharmacy, Health & Sciences',
    'University Schools (USS Dwarka & East Campus)',
  ];

  const QUICK_COLLEGES = [
    { label: 'MAIT', college: 'Maharaja Agrasen Institute of Technology (148 & 964)', category: 'B.Tech & Engineering' },
    { label: 'BPIT', college: 'Bhagwan Parshuram Institute of Technology (208)', category: 'B.Tech & Engineering' },
    { label: 'MSIT', college: 'Maharaja Surajmal Institute of Technology (150 & 963)', category: 'B.Tech & Engineering' },
    { label: 'BVCOE', college: "Bharati Vidyapeeth's College of Engineering (115)", category: 'B.Tech & Engineering' },
    { label: 'ADGIPS (NIEC)', college: 'Dr. Akhilesh Das Gupta Institute of Professional Studies (Formerly NIEC) (156 & 962)', category: 'B.Tech & Engineering' },
    { label: 'VIPS', college: 'Vivekananda Institute of Professional Studies (177)', category: 'B.Tech & Engineering' },
    { label: 'GTBIT', college: 'Guru Tegh Bahadur Institute of Technology (132 & 768)', category: 'B.Tech & Engineering' },
  ];

  function formatCollegeOptionName(raw) {
    return raw.replace(/\s*\(\d[\d\s&,/]*\)\s*$/, '').trim();
  }

  function formatBranchOptionName(b) {
    const parts = b.label.split(' — ');
    if (parts.length === 2) return `${parts[1]} (${parts[0]})`;
    return b.label;
  }

  const fullDateFmt = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const shortDateFmt = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  function parseUtcDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }

  function formatExamDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    return fullDateFmt.format(parseUtcDate(iso));
  }

  function formatShortExamDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    return shortDateFmt.format(parseUtcDate(iso));
  }

  function computeGapLabel(prevIso, currIso) {
    if (!prevIso) return { text: 'First exam', kind: 'neutral' };
    if (prevIso === currIso) return { text: 'Same day', kind: 'amber' };
    const diffDays = Math.round((parseUtcDate(currIso) - parseUtcDate(prevIso)) / 86400000);
    const offDays = diffDays - 1;
    if (offDays <= 0) return { text: 'No gap (next day)', kind: 'amber' };
    if (offDays === 1) return { text: '1 day gap', kind: 'neutral' };
    return { text: `${offDays} days gap`, kind: 'blue' };
  }

  function getSessionTiming(sem) {
    return sem === 'I' || sem === 'III'
      ? { label: 'Morning', time: SESSION_META.morningTiming, ics: ['1000', '1300'] }
      : { label: 'Evening', time: SESSION_META.eveningTiming, ics: ['1400', '1700'] };
  }

  function isIctSem1(branchCode, batchId) {
    return batchId === '2026-27' && ICT_SEM1_BRANCHES.includes(branchCode);
  }

  function isAiSem1(branchCode, batchId) {
    return batchId === '2026-27' && AI_SPECIAL_BRANCHES.includes(branchCode);
  }

  function matchesPaper(entry, branchCode, batchId, includeOpenElectives, sem1Tracks) {
    if (!entry.batches.includes('ALL') && !entry.batches.includes(batchId)) {
      return false;
    }

    if (sem1Tracks && entry.semester === 'I') {
      if (isIctSem1(branchCode, batchId)) {
        if (sem1Tracks.physics === 'ICT-111T' && entry.code === 'ICT-109') return false;
        if (sem1Tracks.physics === 'ICT-109' && entry.code === 'ICT-111T') return false;
        if (sem1Tracks.core === 'ICT-103T' && entry.code === 'ICT-105T') return false;
        if (sem1Tracks.core === 'ICT-105T' && entry.code === 'ICT-103T') return false;
      } else if (!isAiSem1(branchCode, batchId)) {
        if (sem1Tracks.stdDec17 === 'ES-101' && entry.code === 'BS-103') return false;
        if (sem1Tracks.stdDec17 === 'BS-103' && entry.code === 'ES-101') return false;
        if (sem1Tracks.stdDec22 === 'BS-109' && entry.code === 'ES-107') return false;
        if (sem1Tracks.stdDec22 === 'ES-107' && entry.code === 'BS-109') return false;
      }
    }

    const branches = entry.branches;
    if (branches.includes(branchCode)) return true;

    if (branches.includes('OPEN_ELECTIVE')) {
      return includeOpenElectives;
    }

    if (branches.includes('ALL_EXCEPT_AI')) {
      return !AI_SPECIAL_BRANCHES.includes(branchCode);
    }

    if (branches.includes('ALL_EXCEPT_ICT_AI_2026')) {
      if (entry.semester === 'I' && batchId === '2026-27') {
        return !ICT_SEM1_BRANCHES.includes(branchCode) && !AI_SPECIAL_BRANCHES.includes(branchCode);
      }
      return true;
    }

    return false;
  }

  function formatBranchTags(branches) {
    if (branches.includes('ALL_EXCEPT_ICT_AI_2026')) return 'All non-ICT/AI (2026–27) & Reappear';
    if (branches.includes('ALL_EXCEPT_AI')) return 'All except AIDS/AIML/IIoT';
    if (branches.includes('OPEN_ELECTIVE')) return 'Open Elective';
    return branches.join(', ');
  }

  function el(tag, attrs, text) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null) continue;
        if (k === 'className') node.className = v;
        else node.setAttribute(k, String(v));
      }
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Initial State from URL
  const initialParams = new URLSearchParams(window.location.search);
  const initTab = VALID_TABS.includes(initialParams.get('tab')) ? initialParams.get('tab') : 'datesheet';
  const initSem = VALID_SEMS.includes(initialParams.get('sem')) ? initialParams.get('sem') : 'I';
  const initBranch = BTECH_BRANCHES.some((b) => b.code === initialParams.get('branch'))
    ? initialParams.get('branch')
    : 'CSE';
  const validBatches = BATCH_OPTIONS[initSem].map((b) => b.id);
  const initBatch = validBatches.includes(initialParams.get('batch'))
    ? initialParams.get('batch')
    : validBatches[0];
  const maitDefault = 'Maharaja Agrasen Institute of Technology (148 & 964)';

  const state = {
    activeTab: initTab,
    semester: initSem,
    branch: initBranch,
    batch: initBatch,
    paperQuery: '',
    viewMode: 'branch',
    selectedDate: '2026-12-17',
    includeOpenElectives: false,
    sem7Track: initialParams.get('track') || 'All',
    sem1Physics: initialParams.get('phy') === 'ICT-109' ? 'ICT-109' : 'ICT-111T',
    sem1Core: initialParams.get('core') === 'ICT-105T' ? 'ICT-105T' : 'ICT-103T',
    sem1StdDec17: initialParams.get('d17') === 'BS-103' ? 'BS-103' : 'ES-101',
    sem1StdDec22: initialParams.get('d22') === 'ES-107' ? 'ES-107' : 'BS-109',
    centreCategory: initialParams.get('cat') || 'B.Tech & Engineering',
    centreCollege: initialParams.get('mycol') || maitDefault,
    centreSearch: initialParams.get('q') || '',
  };

  function syncUrl() {
    try {
      const params = new URLSearchParams();
      params.set('tab', state.activeTab);
      params.set('sem', state.semester);
      params.set('branch', state.branch);
      params.set('batch', state.batch);
      if (state.sem7Track !== 'All') params.set('track', state.sem7Track);
      if (state.sem1Physics !== 'ICT-111T') params.set('phy', state.sem1Physics);
      if (state.sem1Core !== 'ICT-103T') params.set('core', state.sem1Core);
      if (state.sem1StdDec17 !== 'ES-101') params.set('d17', state.sem1StdDec17);
      if (state.sem1StdDec22 !== 'BS-109') params.set('d22', state.sem1StdDec22);
      if (state.centreCategory !== 'B.Tech & Engineering') params.set('cat', state.centreCategory);
      if (state.centreCollege) params.set('mycol', state.centreCollege);
      if (state.centreSearch.trim()) params.set('q', state.centreSearch.trim());
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    } catch {
      // Safe no-op on restricted file:// origins
    }
  }

  // DOM References
  const tabBtns = {
    datesheet: document.getElementById('tab-datesheet'),
    centres: document.getElementById('tab-centres'),
  };
  const panels = {
    datesheet: document.getElementById('panel-datesheet'),
    centres: document.getElementById('panel-centres'),
  };

  const semTabsEl = document.getElementById('semester-tabs');
  const toggleDateViewBtn = document.getElementById('toggle-date-view');
  const dsBranchView = document.getElementById('ds-branch-view');
  const dsDateView = document.getElementById('ds-date-view');
  const dsBranchSelect = document.getElementById('ds-branch-select');
  const dsBatchSelect = document.getElementById('ds-batch-select');
  const dsPaperSearch = document.getElementById('ds-paper-search');
  const sem1TrackBar = document.getElementById('sem1-track-bar');
  const trackEpBtn = document.getElementById('track-ep-btn');
  const trackEmBtn = document.getElementById('track-em-btn');
  const trackBeeBtn = document.getElementById('track-bee-btn');
  const trackDecoBtn = document.getElementById('track-deco-btn');
  const sem1StdTrackBar = document.getElementById('sem1-std-track-bar');
  const stdCBtn = document.getElementById('std-c-btn');
  const stdChemBtn = document.getElementById('std-chem-btn');
  const stdEvsBtn = document.getElementById('std-evs-btn');
  const stdEsBtn = document.getElementById('std-es-btn');
  const sem7ElectiveBar = document.getElementById('sem7-elective-bar');
  const sem7TrackPills = document.getElementById('sem7-track-pills');
  const toggleOpenElectivesBtn = document.getElementById('toggle-open-electives');

  const summaryBadgesEl = document.getElementById('summary-badges');
  const summaryCentreLine = document.getElementById('summary-centre-line');
  const exportIcsBtn = document.getElementById('export-ics-btn');
  const gotoCentreBtn = document.getElementById('goto-centre-btn');
  const dsEmptyState = document.getElementById('ds-empty-state');
  const dsEmptyText = document.getElementById('ds-empty-text');
  const dsTableWrap = document.getElementById('ds-table-wrap');
  const dsTableBody = document.getElementById('ds-table-body');
  const sem7GroupedList = document.getElementById('sem7-grouped-list');
  const datePillsEl = document.getElementById('date-pills');
  const dateTableBody = document.getElementById('date-table-body');

  const theoryShiftBadge = document.getElementById('theory-shift-badge');
  const centreProgSelect = document.getElementById('centre-programme-select');
  const centreCollegeSelect = document.getElementById('centre-college-select');
  const centreSearchInput = document.getElementById('centre-search-input');
  const quickInstitutesEl = document.getElementById('quick-institutes');
  const centreResultCount = document.getElementById('centre-result-count');
  const centresEmpty = document.getElementById('centres-empty');
  const centresEmptyText = document.getElementById('centres-empty-text');
  const centresGrid = document.getElementById('centres-grid');

  const shareLinkBtn = document.getElementById('share-link-btn');
  const shareLinkLabel = document.getElementById('share-link-label');

  function setActiveTab(tab) {
    state.activeTab = tab;
    VALID_TABS.forEach((t) => {
      tabBtns[t].setAttribute('aria-selected', String(t === tab));
      panels[t].classList.toggle('hidden', t !== tab);
    });
    syncUrl();
  }

  function renderSemesterTabs() {
    semTabsEl.innerHTML = '';
    const labels = { I: 'Sem I', III: 'Sem III', V: 'Sem V', VII: 'Sem VII' };
    VALID_SEMS.forEach((sem) => {
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'pill-btn',
          'aria-pressed': String(state.semester === sem),
        },
        labels[sem]
      );
      btn.addEventListener('click', () => {
        state.semester = sem;
        state.paperQuery = '';
        dsPaperSearch.value = '';
        const valid = BATCH_OPTIONS[sem].map((b) => b.id);
        if (!valid.includes(state.batch)) state.batch = valid[0];
        renderAll();
      });
      semTabsEl.appendChild(btn);
    });
  }

  function getFilteredBranchPapers() {
    const q = state.paperQuery.trim().toLowerCase();
    const tracks = {
      physics: state.sem1Physics,
      core: state.sem1Core,
      stdDec17: state.sem1StdDec17,
      stdDec22: state.sem1StdDec22,
    };
    return ENDSEM_DATESHEET.filter((entry) => {
      if (entry.semester !== state.semester) return false;
      if (!matchesPaper(entry, state.branch, state.batch, state.includeOpenElectives, tracks)) {
        return false;
      }
      if (state.semester === 'VII' && state.sem7Track !== 'All' && entry.track !== state.sem7Track) {
        return false;
      }
      if (q) {
        return (
          entry.code.toLowerCase().includes(q) ||
          entry.subject.toLowerCase().includes(q) ||
          entry.date.includes(q)
        );
      }
      return true;
    }).sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
  }

  function renderSem7Controls() {
    const isSem7 = state.semester === 'VII';
    sem7ElectiveBar.classList.toggle('hidden', !isSem7);
    if (!isSem7) return;

    const branchAll = ENDSEM_DATESHEET.filter(
      (e) =>
        e.semester === 'VII' &&
        matchesPaper(e, state.branch, state.batch, state.includeOpenElectives, null)
    );
    const availableTracks = ['All'];
    const trackOrder = ['Core', 'FSD', 'MLDA', 'Cyber Security', 'AIML Minor', 'VLSI', 'CADM', 'EV', 'Elective', 'Open Elective'];
    trackOrder.forEach((t) => {
      if (branchAll.some((e) => e.track === t)) availableTracks.push(t);
    });
    if (!availableTracks.includes(state.sem7Track)) state.sem7Track = 'All';

    sem7TrackPills.innerHTML = '';
    availableTracks.forEach((track) => {
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'chip',
          'aria-pressed': String(state.sem7Track === track),
        },
        track
      );
      btn.addEventListener('click', () => {
        state.sem7Track = track;
        renderDateSheet();
        syncUrl();
      });
      sem7TrackPills.appendChild(btn);
    });

    toggleOpenElectivesBtn.setAttribute('aria-pressed', String(state.includeOpenElectives));
  }

  function renderSem7Grouped(papers, timing) {
    sem7GroupedList.innerHTML = '';
    const byDate = new Map();
    papers.forEach((p) => {
      if (!byDate.has(p.date)) byDate.set(p.date, []);
      byDate.get(p.date).push(p);
    });

    let prevDate = null;
    for (const [date, dayPapers] of byDate.entries()) {
      const card = el('div', { className: 'sem7-card' });
      const gap = computeGapLabel(prevDate, date);
      prevDate = date;

      const head = el('div', { className: 'sem7-card-head' });
      const leftHead = el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap' });
      leftHead.appendChild(el('span', { className: 'tabular', style: 'font-weight:600;font-size:13px' }, formatExamDate(date)));
      const gapClass =
        gap.kind === 'blue' ? 'badge badge-blue tabular' : gap.kind === 'amber' ? 'badge badge-amber tabular' : 'badge tabular';
      leftHead.appendChild(el('span', { className: gapClass }, gap.text));
      head.appendChild(leftHead);

      const rightHead = el('span', { className: 'tabular', style: 'font-size:12px;color:var(--ink-mute)' }, `${timing.time} · ${dayPapers.length} ${dayPapers.length === 1 ? 'paper' : 'papers'}`);
      head.appendChild(rightHead);
      card.appendChild(head);

      const list = el('div', { className: 'sem7-paper-list' });
      dayPapers.forEach((p) => {
        const row = el('div', { className: 'sem7-paper-row' });
        row.appendChild(el('span', { style: 'font-weight:500' }, p.subject));

        const right = el('div', { className: 'sem7-paper-right' });
        if (p.track) {
          const trackCls = p.track === 'Core' ? 'badge badge-blue' : 'badge';
          right.appendChild(el('span', { className: trackCls }, p.track));
        }
        right.appendChild(el('span', { className: 'badge', translate: 'no', style: 'color:var(--ink-body)' }, p.code));
        row.appendChild(right);

        list.appendChild(row);
      });

      card.appendChild(list);
      sem7GroupedList.appendChild(card);
    }
  }

  function renderDateSheet() {
    toggleDateViewBtn.textContent = state.viewMode === 'branch' ? 'By Date' : 'By Branch';
    dsBranchView.classList.toggle('hidden', state.viewMode !== 'branch');
    dsDateView.classList.toggle('hidden', state.viewMode !== 'date');

    if (state.viewMode === 'branch') {
      dsBranchSelect.value = state.branch;
      const batches = BATCH_OPTIONS[state.semester];
      if (!batches.some((b) => b.id === state.batch)) state.batch = batches[0].id;
      dsBatchSelect.innerHTML = '';
      batches.forEach((b) => {
        const opt = el('option', { value: b.id }, b.label);
        if (b.id === state.batch) opt.selected = true;
        dsBatchSelect.appendChild(opt);
      });

      const showIctBar = state.semester === 'I' && isIctSem1(state.branch, state.batch);
      const showStdBar =
        state.semester === 'I' &&
        !isIctSem1(state.branch, state.batch) &&
        !isAiSem1(state.branch, state.batch);

      sem1TrackBar.classList.toggle('hidden', !showIctBar);
      trackEpBtn.setAttribute('aria-pressed', String(state.sem1Physics === 'ICT-111T'));
      trackEmBtn.setAttribute('aria-pressed', String(state.sem1Physics === 'ICT-109'));
      trackBeeBtn.setAttribute('aria-pressed', String(state.sem1Core === 'ICT-103T'));
      trackDecoBtn.setAttribute('aria-pressed', String(state.sem1Core === 'ICT-105T'));

      sem1StdTrackBar.classList.toggle('hidden', !showStdBar);
      stdCBtn.setAttribute('aria-pressed', String(state.sem1StdDec17 === 'ES-101'));
      stdChemBtn.setAttribute('aria-pressed', String(state.sem1StdDec17 === 'BS-103'));
      stdEvsBtn.setAttribute('aria-pressed', String(state.sem1StdDec22 === 'BS-109'));
      stdEsBtn.setAttribute('aria-pressed', String(state.sem1StdDec22 === 'ES-107'));

      renderSem7Controls();

      const papers = getFilteredBranchPapers();
      const timing = getSessionTiming(state.semester);

      summaryBadgesEl.innerHTML = '';
      summaryBadgesEl.appendChild(el('span', { className: 'badge badge-solid', translate: 'no' }, state.branch));
      summaryBadgesEl.appendChild(el('span', { className: 'badge badge-blue' }, `Sem ${state.semester}`));
      summaryBadgesEl.appendChild(el('span', { className: 'badge tabular' }, `${timing.label} · ${timing.time}`));
      summaryBadgesEl.appendChild(el('span', { className: 'badge tabular' }, `${papers.length} ${papers.length === 1 ? 'paper' : 'papers'}`));

      if (state.semester === 'I' && isIctSem1(state.branch, state.batch)) {
        summaryCentreLine.textContent =
          'Shared 1st Sem ICT schedule (CSE, IT, CSE-AI, CSE-DS, ECE) · Same across all GGSIPU colleges.';
      } else if (state.semester === 'I' && !isAiSem1(state.branch, state.batch)) {
        summaryCentreLine.textContent =
          'Shared 1st Sem schedule for non-ICT branches (CST, ITE, CSE-AIML, EEE, ME, CE, etc.) · Same across all GGSIPU colleges.';
      } else {
        summaryCentreLine.textContent =
          'Common GGSIPU B.Tech datesheet across all affiliated colleges (MAIT, MSIT, BPIT, BVCOE, VIPS, ADGIPS, GTBIT, etc.).';
      }

      exportIcsBtn.disabled = papers.length === 0;

      const useSem7Grouped = state.semester === 'VII';

      if (papers.length === 0) {
        dsEmptyState.classList.remove('hidden');
        dsTableWrap.classList.add('hidden');
        sem7GroupedList.classList.add('hidden');
        dsEmptyText.textContent = `No papers matched Sem ${state.semester} (${state.branch}, ${state.batch}).`;
      } else if (useSem7Grouped) {
        dsEmptyState.classList.add('hidden');
        dsTableWrap.classList.add('hidden');
        sem7GroupedList.classList.remove('hidden');
        renderSem7Grouped(papers, timing);
      } else {
        dsEmptyState.classList.add('hidden');
        sem7GroupedList.classList.add('hidden');
        dsTableWrap.classList.remove('hidden');
        dsTableBody.innerHTML = '';

        let prevDate = null;
        papers.forEach((p) => {
          const tr = document.createElement('tr');
          const gap = computeGapLabel(prevDate, p.date);
          prevDate = p.date;

          const tdDate = el('td', { className: 'tabular', style: 'white-space:nowrap;font-weight:500' }, formatExamDate(p.date));

          const tdGap = el('td', { style: 'white-space:nowrap' });
          const gapClass =
            gap.kind === 'blue'
              ? 'badge badge-blue tabular'
              : gap.kind === 'amber'
              ? 'badge badge-amber tabular'
              : 'badge tabular';
          tdGap.appendChild(el('span', { className: gapClass }, gap.text));

          const tdSubj = el('td');
          tdSubj.appendChild(el('div', { style: 'font-weight:500' }, p.subject));
          if (p.track) {
            tdSubj.appendChild(el('span', { className: 'badge badge-blue', style: 'margin-top:4px' }, p.track));
          } else if (p.note) {
            tdSubj.appendChild(el('span', { className: 'badge badge-blue', style: 'margin-top:4px' }, p.note));
          }

          const tdSession = el('td', { className: 'tabular', style: 'white-space:nowrap;color:var(--ink-body)' }, timing.time);

          const tdCode = el('td', { style: 'white-space:nowrap' });
          tdCode.appendChild(el('span', { className: 'badge', translate: 'no', style: 'color:var(--ink-body)' }, p.code));

          tr.appendChild(tdDate);
          tr.appendChild(tdGap);
          tr.appendChild(tdSubj);
          tr.appendChild(tdSession);
          tr.appendChild(tdCode);
          dsTableBody.appendChild(tr);
        });
      }
    } else {
      const semDates = [
        ...new Set(ENDSEM_DATESHEET.filter((e) => e.semester === state.semester).map((e) => e.date)),
      ].sort();
      if (!semDates.includes(state.selectedDate)) {
        state.selectedDate = semDates[0] || '2026-12-14';
      }

      datePillsEl.innerHTML = '';
      semDates.forEach((d) => {
        const btn = el(
          'button',
          {
            type: 'button',
            className: 'pill-btn tabular',
            'aria-pressed': String(state.selectedDate === d),
          },
          formatShortExamDate(d)
        );
        btn.addEventListener('click', () => {
          state.selectedDate = d;
          renderDateSheet();
        });
        datePillsEl.appendChild(btn);
      });

      const dayPapers = ENDSEM_DATESHEET.filter(
        (e) => e.semester === state.semester && e.date === state.selectedDate
      ).sort((a, b) => a.code.localeCompare(b.code));

      dateTableBody.innerHTML = '';
      dayPapers.forEach((p) => {
        const tr = document.createElement('tr');
        const isMyBranch = matchesPaper(p, state.branch, state.batch, true, null);
        if (isMyBranch) tr.className = 'row-hit';

        const tdSubj = el('td', { style: 'font-weight:500' }, p.subject);
        const tdBranches = el('td', { style: 'font-size:12px;color:var(--ink-body)' }, formatBranchTags(p.branches));
        const tdBatch = el('td', { className: 'tabular', style: 'white-space:nowrap;font-size:12px;color:var(--ink-mute)' }, p.batches.join(', '));
        const tdCode = el('td', { style: 'white-space:nowrap' });
        tdCode.appendChild(el('span', { className: 'badge', translate: 'no', style: 'color:var(--ink-body)' }, p.code));

        tr.appendChild(tdSubj);
        tr.appendChild(tdBranches);
        tr.appendChild(tdBatch);
        tr.appendChild(tdCode);
        dateTableBody.appendChild(tr);
      });
    }
  }

  function populateCentreCollegeDropdown() {
    const relevantAllocs = GGSIPU_EXAM_CENTRES.filter(
      (a) => state.centreCategory === 'All Programmes' || a.programmeCategory === state.centreCategory
    );
    const collegeSet = new Set();
    relevantAllocs.forEach((a) => {
      a.institutes.forEach((i) => collegeSet.add(i.raw));
    });
    const collegeList = [...collegeSet].sort((a, b) => a.localeCompare(b));

    centreCollegeSelect.innerHTML = '';
    centreCollegeSelect.appendChild(el('option', { value: '' }, 'All Colleges (Show all centres)'));
    collegeList.forEach((c) => {
      const opt = el('option', { value: c }, formatCollegeOptionName(c));
      if (c === state.centreCollege) opt.selected = true;
      centreCollegeSelect.appendChild(opt);
    });

    if (state.centreCollege && !collegeList.includes(state.centreCollege)) {
      state.centreCollege = '';
      centreCollegeSelect.value = '';
    }
  }

  function renderCentres() {
    const timing = getSessionTiming(state.semester);
    theoryShiftBadge.textContent = `Sem ${state.semester} · ${timing.time}`;

    quickInstitutesEl.innerHTML = '';
    QUICK_COLLEGES.forEach((item) => {
      const active = state.centreCollege === item.college && !state.centreSearch.trim();
      const btn = el(
        'button',
        {
          type: 'button',
          className: 'chip',
          'aria-pressed': String(active),
        },
        item.label
      );
      btn.addEventListener('click', () => {
        state.centreCategory = item.category;
        centreProgSelect.value = item.category;
        populateCentreCollegeDropdown();
        state.centreCollege = item.college;
        centreCollegeSelect.value = item.college;
        state.centreSearch = '';
        centreSearchInput.value = '';
        renderCentres();
        syncUrl();
      });
      quickInstitutesEl.appendChild(btn);
    });

    if (state.centreCollege || state.centreSearch.trim()) {
      const showAllBtn = el('button', { type: 'button', className: 'btn-ghost', style: 'height:30px' }, 'Show All');
      showAllBtn.addEventListener('click', () => {
        state.centreCollege = '';
        centreCollegeSelect.value = '';
        state.centreSearch = '';
        centreSearchInput.value = '';
        renderCentres();
        syncUrl();
      });
      quickInstitutesEl.appendChild(showAllBtn);
    }

    const q = state.centreSearch.trim().toLowerCase();
    const matches = GGSIPU_EXAM_CENTRES.filter((alloc) => {
      if (state.centreCategory !== 'All Programmes' && alloc.programmeCategory !== state.centreCategory) {
        return false;
      }
      if (q) {
        const matchesCentre =
          alloc.centreCode.toLowerCase().includes(q) ||
          alloc.centreName.toLowerCase().includes(q) ||
          alloc.centreAddress.toLowerCase().includes(q) ||
          alloc.programme.toLowerCase().includes(q);
        const matchesInst = alloc.institutes.some(
          (i) => i.raw.toLowerCase().includes(q) || i.codes.some((c) => c === q)
        );
        return matchesCentre || matchesInst;
      }
      if (state.centreCollege) {
        return alloc.institutes.some((i) => i.raw === state.centreCollege);
      }
      return true;
    });

    centreResultCount.textContent = `${matches.length} ${matches.length === 1 ? 'centre' : 'centres'}`;

    if (matches.length === 0) {
      centresEmpty.classList.remove('hidden');
      centresGrid.classList.add('hidden');
      centresEmptyText.textContent = `No exam centres matched “${state.centreSearch || state.centreCollege}”.`;
    } else {
      centresEmpty.classList.add('hidden');
      centresGrid.classList.remove('hidden');
      centresGrid.innerHTML = '';

      matches.forEach((alloc) => {
        const card = el('article', { className: 'centre-card' });
        const top = document.createElement('div');

        const head = el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px' });
        const badgeText =
          state.centreCollege && !q
            ? `Go Here · Centre ${alloc.centreCode}`
            : `Exam Centre ${alloc.centreCode}`;
        head.appendChild(el('span', { className: 'badge badge-blue', translate: 'no' }, badgeText));
        head.appendChild(el('span', { style: 'font-family:var(--font-mono);font-size:11px;color:var(--ink-mute)' }, alloc.programme));
        top.appendChild(head);

        top.appendChild(el('h2', { className: 'centre-title' }, alloc.centreName));

        const meta = el('div', { className: 'centre-meta' });
        meta.appendChild(el('div', null, alloc.centreAddress));
        if (alloc.centrePhone) meta.appendChild(el('div', { className: 'tabular' }, `Phone: ${alloc.centrePhone}`));
        top.appendChild(meta);

        const bottom = el('div', { style: 'padding-top:10px;border-top:1px solid var(--border-hairline)' });
        bottom.appendChild(
          el(
            'div',
            { style: 'font-family:var(--font-mono);font-size:11px;color:var(--ink-mute);margin-bottom:6px' },
            `STUDENTS FROM THESE COLLEGES WRITE HERE (${alloc.institutes.length})`
          )
        );
        const ul = el('ul', { className: 'inst-list' });
        alloc.institutes.forEach((instItem) => {
          const hit =
            (state.centreCollege && instItem.raw === state.centreCollege) ||
            (q && instItem.raw.toLowerCase().includes(q));
          ul.appendChild(el('li', { className: hit ? 'inst-hit' : '' }, formatCollegeOptionName(instItem.raw)));
        });
        bottom.appendChild(ul);

        card.appendChild(top);
        card.appendChild(bottom);
        centresGrid.appendChild(card);
      });
    }
  }

  function exportIcs() {
    const papers = getFilteredBranchPapers();
    if (!papers.length) return;
    const timing = getSessionTiming(state.semester);
    const [start, end] = timing.ics;

    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//End Sem Datesheet//GGSIPU//EN', 'CALSCALE:GREGORIAN'];
    papers.forEach((p, idx) => {
      const ymd = p.date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:ggsipu-${state.semester}-${state.branch}-${p.code}-${idx}@endsem-datesheet`);
      lines.push(`DTSTART;TZID=Asia/Kolkata:${ymd}T${start}00`);
      lines.push(`DTEND;TZID=Asia/Kolkata:${ymd}T${end}00`);
      lines.push(`SUMMARY:${p.code} ${p.subject} (Sem ${state.semester})`);
      lines.push('LOCATION:GGSIPU Allotted Exam Centre');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');

    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GGSIPU-Sem-${state.semester}-${state.branch}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderAll() {
    setActiveTab(state.activeTab);
    renderSemesterTabs();
    renderDateSheet();
    renderCentres();
  }

  // Tab Listeners + Keyboard Navigation
  VALID_TABS.forEach((tab, idx) => {
    tabBtns[tab].addEventListener('click', () => setActiveTab(tab));
    tabBtns[tab].addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        const next = VALID_TABS[(idx + 1) % VALID_TABS.length];
        setActiveTab(next);
        tabBtns[next].focus();
      } else if (e.key === 'ArrowLeft') {
        const prev = VALID_TABS[(idx - 1 + VALID_TABS.length) % VALID_TABS.length];
        setActiveTab(prev);
        tabBtns[prev].focus();
      }
    });
  });

  BTECH_BRANCHES.forEach((b) => {
    const opt = el('option', { value: b.code }, formatBranchOptionName(b));
    if (b.code === state.branch) opt.selected = true;
    dsBranchSelect.appendChild(opt);
  });

  PROGRAMME_CATEGORIES.forEach((c) => {
    const opt = el('option', { value: c }, c);
    if (c === state.centreCategory) opt.selected = true;
    centreProgSelect.appendChild(opt);
  });

  populateCentreCollegeDropdown();
  centreSearchInput.value = state.centreSearch;

  toggleDateViewBtn.addEventListener('click', () => {
    state.viewMode = state.viewMode === 'branch' ? 'date' : 'branch';
    renderDateSheet();
  });

  dsBranchSelect.addEventListener('change', (e) => {
    state.branch = e.target.value;
    renderAll();
  });

  dsBatchSelect.addEventListener('change', (e) => {
    state.batch = e.target.value;
    renderDateSheet();
    syncUrl();
  });

  dsPaperSearch.addEventListener('input', (e) => {
    state.paperQuery = e.target.value;
    renderDateSheet();
  });

  trackEpBtn.addEventListener('click', () => {
    state.sem1Physics = 'ICT-111T';
    renderDateSheet();
    syncUrl();
  });
  trackEmBtn.addEventListener('click', () => {
    state.sem1Physics = 'ICT-109';
    renderDateSheet();
    syncUrl();
  });
  trackBeeBtn.addEventListener('click', () => {
    state.sem1Core = 'ICT-103T';
    renderDateSheet();
    syncUrl();
  });
  trackDecoBtn.addEventListener('click', () => {
    state.sem1Core = 'ICT-105T';
    renderDateSheet();
    syncUrl();
  });

  stdCBtn.addEventListener('click', () => {
    state.sem1StdDec17 = 'ES-101';
    renderDateSheet();
    syncUrl();
  });
  stdChemBtn.addEventListener('click', () => {
    state.sem1StdDec17 = 'BS-103';
    renderDateSheet();
    syncUrl();
  });
  stdEvsBtn.addEventListener('click', () => {
    state.sem1StdDec22 = 'BS-109';
    renderDateSheet();
    syncUrl();
  });
  stdEsBtn.addEventListener('click', () => {
    state.sem1StdDec22 = 'ES-107';
    renderDateSheet();
    syncUrl();
  });

  toggleOpenElectivesBtn.addEventListener('click', () => {
    state.includeOpenElectives = !state.includeOpenElectives;
    renderDateSheet();
  });

  exportIcsBtn.addEventListener('click', exportIcs);

  gotoCentreBtn.addEventListener('click', () => {
    setActiveTab('centres');
    renderCentres();
  });

  centreProgSelect.addEventListener('change', (e) => {
    state.centreCategory = e.target.value;
    populateCentreCollegeDropdown();
    renderCentres();
    syncUrl();
  });

  centreCollegeSelect.addEventListener('change', (e) => {
    state.centreCollege = e.target.value;
    state.centreSearch = '';
    centreSearchInput.value = '';
    renderCentres();
    syncUrl();
  });

  centreSearchInput.addEventListener('input', (e) => {
    state.centreSearch = e.target.value;
    if (state.centreSearch.trim()) {
      state.centreCollege = '';
      centreCollegeSelect.value = '';
    }
    renderCentres();
    syncUrl();
  });

  shareLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      shareLinkLabel.textContent = 'Copied';
      window.setTimeout(() => {
        shareLinkLabel.textContent = 'Share';
      }, 1800);
    } catch {
      shareLinkLabel.textContent = 'Copy URL';
    }
  });

  renderAll();
})();
