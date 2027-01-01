const CLAUSE_DATA = {
  '4.2': {
    page: 'Page 4 of 18',
    confidence: '97% Verified',
    severity: 'High Risk',
    severityClass: 'high',
    ref: '[Page 4, §4.2]',
    title: 'Unilateral Auto-Renewal & Extended Notice',
    impact:
      'Automatically renews for 12 months ($420,000+ commitment) unless written notice is sent 90 days prior — leaving only 18 days before lock-in.',
    action:
      'Issue protective non-renewal notice immediately to preserve leverage, then counter for mutual opt-in or 30-day notice.',
    delta: 'Opt-in → 12-mo',
  },
  '7.1': {
    page: 'Page 7 of 18',
    confidence: '92% Verified',
    severity: 'Medium Risk',
    severityClass: 'medium',
    ref: '[Page 7, §7.1]',
    title: 'Termination Notice Tripled (30d → 90d)',
    impact:
      'Termination for convenience now requires 90 days written notice with no prorated refund guarantee for prepaid quarterly cloud capacity.',
    action:
      'Add pro-rata refund of prepaid unused fees upon termination for material breach or convenience after month 6.',
    delta: '30d → 90d',
  },
  '9.4': {
    page: 'Page 9 of 18',
    confidence: '94% Verified',
    severity: 'High Risk',
    severityClass: 'high',
    ref: '[Page 9, §9.4]',
    title: 'Asymmetric Liability Cap & Narrow Carve-Outs',
    impact:
      'General liability is capped at 12 months fees paid, folding data security and confidentiality claims down from the prior 24-month super-cap.',
    action:
      'Restore a 24-month super-cap for confidentiality and data security incidents to align with procurement policy.',
    delta: '24m → 12m',
  },
};

function setActiveClause(clauseKey) {
  const data = CLAUSE_DATA[clauseKey];
  if (!data) return;

  document.querySelectorAll('.clause-tab').forEach((btn) => {
    const isActive = btn.getAttribute('data-clause') === clauseKey;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  document.querySelectorAll('.doc-section').forEach((sec) => {
    sec.classList.toggle('active', sec.getAttribute('data-doc') === clauseKey);
  });

  const severityEl = document.getElementById('flagSeverity');
  severityEl.textContent = data.severity;
  severityEl.className = `flag-severity ${data.severityClass}`;

  document.getElementById('docPageLabel').textContent = data.page;
  document.getElementById('flagConfidence').textContent = data.confidence;
  document.getElementById('flagRef').textContent = data.ref;
  document.getElementById('flagTitle').textContent = data.title;
  document.getElementById('flagImpact').textContent = data.impact;
  document.getElementById('flagAction').textContent = data.action;
  document.getElementById('flagDelta').textContent = data.delta;
}

document.querySelectorAll('.clause-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveClause(btn.getAttribute('data-clause'));
  });
});

document.querySelectorAll('.doc-section').forEach((sec) => {
  sec.addEventListener('click', () => {
    setActiveClause(sec.getAttribute('data-doc'));
  });
});

// ROI Exposure Estimator
const countInput = document.getElementById('contractCount');
const avgInput = document.getElementById('avgValue');

function updateRoi() {
  const count = Number(countInput.value);
  const avg = Number(avgInput.value);
  const total = count * avg;
  const savings = Math.round(total * 0.05);

  document.getElementById('contractCountVal').textContent = count.toLocaleString();
  document.getElementById('avgValueVal').textContent = `$${avg.toLocaleString()}`;
  document.getElementById('totalPortfolio').textContent =
    total >= 1_000_000
      ? `$${(total / 1_000_000).toFixed(1)}M`
      : `$${Math.round(total / 1000)}K`;
  document.getElementById('savingsEstimate').textContent = `$${savings.toLocaleString()}`;
}

countInput.addEventListener('input', updateRoi);
avgInput.addEventListener('input', updateRoi);
updateRoi();

// Pricing Billing Toggle
document.querySelectorAll('.toggle-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.getAttribute('data-billing');
    document.querySelectorAll('.toggle-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    document.querySelectorAll('[data-annual][data-monthly]').forEach((priceEl) => {
      priceEl.textContent = priceEl.getAttribute(`data-${mode}`);
    });
  });
});

// Demo Request Modal
const modal = document.getElementById('demoModal');
const form = document.getElementById('demoForm');
const successBox = document.getElementById('demoSuccess');

function openModal() {
  form.hidden = false;
  successBox.hidden = true;
  document.getElementById('nameError').textContent = '';
  document.getElementById('emailError').textContent = '';
  modal.hidden = false;
  document.getElementById('fullName').focus();
}

function closeModal() {
  modal.hidden = true;
}

document.querySelectorAll('[data-open-demo]').forEach((btn) => {
  btn.addEventListener('click', openModal);
});

document.getElementById('closeDemo').addEventListener('click', closeModal);
document.getElementById('doneDemo').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('fullName').value.trim();
  const email = document.getElementById('workEmail').value.trim();
  const nameErr = document.getElementById('nameError');
  const emailErr = document.getElementById('emailError');

  nameErr.textContent = '';
  emailErr.textContent = '';

  let valid = true;
  if (name.length < 2) {
    nameErr.textContent = 'Enter your full name.';
    valid = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.textContent = 'Enter a valid work email address.';
    valid = false;
  }
  if (!valid) return;

  form.hidden = true;
  successBox.hidden = false;
  document.getElementById('demoSuccessText').textContent =
    `Thanks, ${name}. We sent walkthrough times to ${email}.`;
  form.reset();
});
