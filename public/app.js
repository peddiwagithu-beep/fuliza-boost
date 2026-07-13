// ══════════════════════════════════════════
// CONFIGURATION
// ══════════════════════════════════════════
const API_BASE_URL = window.location.origin;
const PROTECTED_ROUTES = ['packages', 'payment', 'success'];

const PACKAGES = [
  { id: 1, boost_amount: 1000,  fee: 50,   label: 'KSH 1,000' },
  { id: 2, boost_amount: 2000,  fee: 100,  label: 'KSH 2,000' },
  { id: 3, boost_amount: 5000,  fee: 250,  label: 'KSH 5,000',  tag: 'Popular' },
  { id: 4, boost_amount: 10000, fee: 500,  label: 'KSH 10,000' },
  { id: 5, boost_amount: 20000, fee: 1000, label: 'KSH 20,000' },
  { id: 6, boost_amount: 40000, fee: 3000, label: 'KSH 40,000' },
  { id: 7, boost_amount: 80000, fee: 7500, label: 'KSH 80,000', tag: 'Best Value' },
];

// ══════════════════════════════════════════
// STATE
// ══════════════════════════════════════════
let selectedPkg = null;
let stkTimer = null;
let stkSeconds = 60;
let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

// ══════════════════════════════════════════
// UTILITIES
// ══════════════════════════════════════════
function fmt(n) { return 'KSH ' + n.toLocaleString(); }
function fmtDate(d) { return new Date(d).toLocaleDateString('en-KE'); }
function normalizePhone(phone) {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('254')) return cleaned;
  if (cleaned.startsWith('0')) return '254' + cleaned.slice(1);
  return '254' + cleaned;
}
function isValidPhone(val) {
  const cleaned = val.replace(/\D/g, '');
  return /^(07|01)\d{8}$/.test(cleaned) || /^254(7|1)\d{8}$/.test(cleaned);
}
function showToast(msg, type = '') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
function clearFieldErr(inputId, errId) {
  document.getElementById(inputId)?.classList.remove('error');
  const e = document.getElementById(errId);
  if (e) e.classList.remove('show');
}
function showFieldErr(inputId, errId, msg) {
  const input = document.getElementById(inputId);
  const err = document.getElementById(errId);
  if (input) input.classList.add('error');
  if (err) { if (msg) err.textContent = msg; err.classList.add('show'); }
  return false;
}
function togglePwd(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
  else { inp.type = 'password'; btn.textContent = '👁'; }
}

// ══════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════
function navigate(page) {
  if (PROTECTED_ROUTES.includes(page) && !currentUser) {
    showToast('Please login to continue', 'error');
    page = 'login';
  }
  
  document.querySelectorAll('.page, .auth-page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('page-' + page);
  if (el) el.classList.add('active');
  
  window.scrollTo(0, 0);
  
  if (page === 'packages') renderPackages();
  if (page === 'payment') renderPayment();
  if (page === 'landing') renderLandingNav();
}

function heroCTAClick() {
  if (currentUser) navigate('packages');
  else navigate('register');
}

function renderLandingNav() {
  const nav = document.getElementById('landingAuthNav');
  if (!nav) return;
  if (currentUser) {
    nav.innerHTML = `<button class="header-back" onclick="navigate('landing')">🏠 Home</button>`;
  } else {
    nav.innerHTML = `
      <button class="header-back" onclick="navigate('login')">🔑 Login</button>
      <button class="header-back" onclick="navigate('register')">👤 Register</button>`;
  }
}

// ══════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════
async function doRegister() {
  const first    = document.getElementById('regFirst').value.trim();
  const last     = document.getElementById('regLast').value.trim();
  const phone    = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;

  let valid = true;
  if (!first) valid = showFieldErr('regFirst', 'regFirstErr', 'First name required');
  if (!last)  valid = showFieldErr('regLast',  'regLastErr',  'Last name required') && valid;
  if (!phone) {
    valid = showFieldErr('regPhone', 'regPhoneErr', 'Phone required') && valid;
  } else if (!isValidPhone(phone)) {
    valid = showFieldErr('regPhone', 'regPhoneErr', 'Valid Kenyan phone required') && valid;
  }
  if (!password || password.length < 6) {
    valid = showFieldErr('regPassword', 'regPwdErr', 'Min 6 characters') && valid;
  }
  if (!valid) return;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ firstName: first, lastName: last, phone, password })
    });
    
    const data = await response.json();
    if (!response.ok) {
      showToast(data.error || 'Registration failed', 'error');
      return;
    }

    currentUser = data.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    localStorage.setItem('token', data.token);
    showToast('Account created!', 'success');
    navigate('landing');
  } catch (error) {
    showToast('Registration failed: ' + error.message, 'error');
  }
}

async function doLogin() {
  const phone    = document.getElementById('loginPhone').value.trim();
  const password = document.getElementById('loginPassword').value;

  let valid = true;
  if (!phone)    valid = showFieldErr('loginPhone',    'loginPhoneErr', 'Phone required');
  if (!password) valid = showFieldErr('loginPassword', 'loginPwdErr',   'Password required') && valid;
  if (!valid) return;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, password })
    });
    
    const data = await response.json();
    if (!response.ok) {
      showToast(data.error || 'Login failed', 'error');
      return;
    }

    currentUser = data.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    localStorage.setItem('token', data.token);
    showToast('Login successful!', 'success');
    navigate('landing');
  } catch (error) {
    showToast('Login failed: ' + error.message, 'error');
  }
}

// ══════════════════════════════════════════
// PACKAGES
// ══════════════════════════════════════════
function renderPackages() {
  const grid = document.getElementById('packagesGrid');
  grid.innerHTML = PACKAGES.map(p => `
    <div class="pkg-card ${selectedPkg && selectedPkg.id === p.id ? 'selected' : ''}"
         onclick="selectPkg(${p.id})" id="pkg-${p.id}">
      ${p.tag ? `<div class="pkg-badge-pop">${p.tag}</div>` : ''}
      <div class="pkg-check">✓</div>
      <div class="pkg-boost">${fmt(p.boost_amount)}</div>
      <div class="pkg-fee">Fee: ${fmt(p.fee)}</div>
    </div>
  `).join('');
  updateSummary();
}

function selectPkg(id) {
  selectedPkg = PACKAGES.find(p => p.id === id);
  document.querySelectorAll('.pkg-card').forEach(c => c.classList.remove('selected'));
  const card = document.getElementById('pkg-' + id);
  card.classList.add('selected');
  updateSummary();
}

function updateSummary() {
  const box  = document.getElementById('summaryBox');
  const btn  = document.getElementById('proceedBtn');
  if (selectedPkg) {
    box.style.display = 'block';
    btn.style.display = 'flex';
    document.getElementById('sumBoost').textContent = fmt(selectedPkg.boost_amount);
    document.getElementById('sumFee').textContent   = fmt(selectedPkg.fee);
    document.getElementById('sumTotal').textContent = fmt(selectedPkg.fee);
  } else {
    box.style.display = 'none';
    btn.style.display = 'none';
  }
}

function validatePhoneInput() {
  const val   = document.getElementById('phoneInput').value;
  const errEl = document.getElementById('phoneError');
  const input = document.getElementById('phoneInput');
  if (val && !isValidPhone(val)) {
    input.classList.add('error'); errEl.classList.add('show');
  } else {
    input.classList.remove('error'); errEl.classList.remove('show');
  }
}

function proceedToPayment() {
  const phone = document.getElementById('phoneInput').value.trim();
  if (!phone) {
    document.getElementById('phoneError').classList.add('show');
    document.getElementById('phoneInput').classList.add('error');
    return;
  }
  if (!isValidPhone(phone)) {
    document.getElementById('phoneError').classList.add('show');
    document.getElementById('phoneInput').classList.add('error');
    return;
  }
  if (!selectedPkg) { showToast('Select a package', 'error'); return; }
  
  sessionStorage.setItem('selectedPkg', JSON.stringify(selectedPkg));
  sessionStorage.setItem('phone', phone);
  navigate('payment');
}

// ══════════════════════════════════════════
// PAYMENT
// ══════════════════════════════════════════
function renderPayment() {
  const pkg   = JSON.parse(sessionStorage.getItem('selectedPkg') || 'null');
  const phone = sessionStorage.getItem('phone') || '';
  if (!pkg || !phone) { navigate('packages'); return; }
  
  document.getElementById('payBoost').textContent = fmt(pkg.boost_amount);
  document.getElementById('payFee').textContent   = fmt(pkg.fee);
  document.getElementById('payPhone').textContent = phone;
  document.getElementById('payTotal').textContent = fmt(pkg.fee);
}

async function initiatePayment() {
  const pkg   = JSON.parse(sessionStorage.getItem('selectedPkg') || 'null');
  const phone = sessionStorage.getItem('phone') || '';
  if (!pkg || !phone) { navigate('packages'); return; }

  const payBtn = document.querySelector('#page-payment .btn-primary');
  if (payBtn) { payBtn.textContent = '⏳ Sending…'; payBtn.disabled = true; }

  try {
    const response = await fetch(`${API_BASE_URL}/payment/stk-push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: normalizePhone(phone),
        amount: pkg.fee,
        accountReference: 'FULIZA BOOST',
        transactionDesc: 'Fuliza Limit Boost'
      })
    });
    
    if (!response.ok) throw new Error('Payment request failed');
    
    document.getElementById('stkAmount').textContent = fmt(pkg.fee);
    document.getElementById('stkPhone').textContent  = 'Phone: ' + phone;
    document.getElementById('stkStep1').style.display = 'block';
    document.getElementById('stkStep2').style.display = 'none';
    document.getElementById('stkOverlay').classList.add('show');
    
    stkSeconds = 60;
    document.getElementById('stkCountdown').textContent = stkSeconds;
    clearInterval(stkTimer);
    stkTimer = setInterval(() => {
      stkSeconds--;
      document.getElementById('stkCountdown').textContent = stkSeconds;
      if (stkSeconds <= 0) { clearInterval(stkTimer); cancelStk(); }
    }, 1000);
  } catch (error) {
    showToast('Payment failed: ' + error.message, 'error');
  } finally {
    if (payBtn) { payBtn.textContent = 'Pay with M-Pesa 📱'; payBtn.disabled = false; }
  }
}

function confirmPayment() {
  clearInterval(stkTimer);
  document.getElementById('stkStep1').style.display = 'none';
  document.getElementById('stkStep2').style.display = 'block';
  
  let progress = 0;
  const fill  = document.getElementById('stkProgressFill');
  const label = document.getElementById('stkProgressLabel');
  const steps = ['Processing payment…', 'Verifying…', 'Boosting limit…', 'Almost done…'];
  let stepIdx = 0;
  
  const interval = setInterval(() => {
    progress += Math.random() * 18 + 8;
    if (progress > 100) progress = 100;
    fill.style.width = progress + '%';
    if (stepIdx < steps.length - 1 && progress > (stepIdx + 1) * 25) {
      stepIdx++;
      label.textContent = steps[stepIdx];
    }
    if (progress >= 100) { clearInterval(interval); setTimeout(completePayment, 600); }
  }, 400);
}

function cancelStk() {
  clearInterval(stkTimer);
  document.getElementById('stkOverlay').classList.remove('show');
  showToast('Payment cancelled', 'error');
}

function completePayment() {
  const pkg   = JSON.parse(sessionStorage.getItem('selectedPkg') || 'null');
  const phone = sessionStorage.getItem('phone') || '';
  if (!pkg) return;
  
  const ref = 'FLZ' + Date.now().toString(36).toUpperCase().slice(-6);
  const tx = {
    reference_number: ref,
    phone_number: normalizePhone(phone),
    boost_amount: pkg.boost_amount,
    fee: pkg.fee,
    new_limit: pkg.boost_amount,
    status: 'completed',
    created_at: new Date().toISOString()
  };
  
  const history = JSON.parse(localStorage.getItem('txHistory') || '[]');
  history.unshift(tx);
  localStorage.setItem('txHistory', JSON.stringify(history));
  sessionStorage.setItem('lastTx', JSON.stringify(tx));
  
  document.getElementById('stkOverlay').classList.remove('show');
  navigate('success');
  renderSuccess(tx);
}

// ══════════════════════════════════════════
// SUCCESS
// ══════════════════════════════════════════
function renderSuccess(tx) {
  if (!tx) tx = JSON.parse(sessionStorage.getItem('lastTx') || 'null');
  if (!tx) { navigate('landing'); return; }
  
  document.getElementById('successAmount').textContent = fmt(tx.new_limit);
  document.getElementById('sucRef').textContent        = tx.reference_number;
  document.getElementById('sucDate').textContent       = fmtDate(tx.created_at);
  document.getElementById('sucBoost').textContent      = '+' + fmt(tx.boost_amount);
  document.getElementById('sucFee').textContent        = fmt(tx.fee);
  document.getElementById('sucPhone').textContent      = tx.phone_number;
}

function shareSuccess() {
  const tx  = JSON.parse(sessionStorage.getItem('lastTx') || 'null');
  const msg = tx
    ? `I just boosted my Fuliza limit by ${fmt(tx.boost_amount)}! Ref: ${tx.reference_number}`
    : 'Check out FulizaBoost!';
  
  if (navigator.share) {
    navigator.share({ title: 'FulizaBoost', text: msg }).catch(() => {});
  } else {
    navigator.clipboard.writeText(msg).then(() => showToast('Copied!', 'success'));
  }
}

// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════
renderLandingNav();
renderPackages();
