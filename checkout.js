/* ==========================================================================
   ETHEREAL — checkout.js
   장바구니 렌더링 · 배송 정보 검증 · 결제 수단 전환 · 쿠폰 · 결제 시뮬레이션
   (localStorage 기반 데모 결제 — 실제 카드사/PG 연동은 포함되어 있지 않습니다)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initCheckout();
});

const SHIPPING_FEE = 3000;
const FREE_SHIPPING_THRESHOLD = 100000;
const COUPONS = {
  ETHEREAL10: { label: '10% 할인', rate: 0.1 },
  WELCOME5000: { label: '5,000원 할인', flat: 5000 },
};

let appliedCoupon = null;
let currentPayMethod = 'card';

function won(n) {
  return `${Math.max(0, Math.round(n)).toLocaleString('ko-KR')}원`;
}

function initCheckout() {
  renderCartItems();
  bindPayMethodTabs();
  bindCoupon();
  bindCardInputFormatting();
  bindValidationListeners();
  bindPayButton();
  updateSummary();
}

/* ---------------------------------------------------------------------- */
/* 장바구니 렌더링                                                          */
/* ---------------------------------------------------------------------- */
function renderCartItems() {
  const listEl = document.getElementById('cartItemsList');
  const mainEl = document.getElementById('checkoutMain');
  const summaryEl = document.getElementById('checkoutSummary');
  const emptyEl = document.getElementById('checkoutEmptyState');
  if (!listEl) return;

  const cart = typeof getCart === 'function' ? getCart() : [];

  if (!cart.length) {
    mainEl.style.display = 'none';
    summaryEl.style.display = 'none';
    emptyEl.style.display = 'block';
    return;
  }

  mainEl.style.display = '';
  summaryEl.style.display = '';
  emptyEl.style.display = 'none';

  listEl.innerHTML = cart
    .map(
      (item, i) => `
    <div class="cart-item" data-index="${i}">
      <div class="cart-item-thumb">
        ${item.img ? `<img src="${item.img}" alt="${item.name}">` : ''}
      </div>
      <div class="cart-item-info">
        <h3>${item.name}</h3>
        <div class="cart-item-qty">
          <button type="button" data-qty-action="dec" aria-label="수량 줄이기">−</button>
          <span>${item.qty}</span>
          <button type="button" data-qty-action="inc" aria-label="수량 늘리기">+</button>
        </div>
      </div>
      <div class="cart-item-right">
        <span class="cart-item-price">${won(item.price * item.qty)}</span>
        <button type="button" class="cart-item-remove" data-qty-action="remove">삭제</button>
      </div>
    </div>
  `
    )
    .join('');

  listEl.querySelectorAll('[data-qty-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.cart-item');
      const index = Number(row.dataset.index);
      const action = btn.dataset.qtyAction;
      const cartNow = getCart();
      const item = cartNow[index];
      if (!item) return;

      if (action === 'inc') {
        item.qty += 1;
      } else if (action === 'dec') {
        item.qty -= 1;
        if (item.qty <= 0) cartNow.splice(index, 1);
      } else if (action === 'remove') {
        cartNow.splice(index, 1);
      }

      saveCart(cartNow);
      renderCartItems();
      updateSummary();
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 결제 수단 탭 전환                                                        */
/* ---------------------------------------------------------------------- */
function bindPayMethodTabs() {
  const tabs = document.querySelectorAll('.pay-method');
  const panels = {
    card: document.getElementById('payPanelCard'),
    kakao: document.getElementById('payPanelKakao'),
    bank: document.getElementById('payPanelBank'),
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      currentPayMethod = tab.dataset.payMethod;

      Object.entries(panels).forEach(([key, panel]) => {
        if (!panel) return;
        panel.classList.toggle('is-active', key === currentPayMethod);
      });

      validateForm();
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 쿠폰 적용                                                                */
/* ---------------------------------------------------------------------- */
function bindCoupon() {
  const btn = document.getElementById('couponApplyBtn');
  const input = document.getElementById('couponInput');
  const msg = document.getElementById('couponMessage');
  if (!btn || !input) return;

  btn.addEventListener('click', () => {
    const code = input.value.trim().toUpperCase();
    if (!code) {
      msg.textContent = '쿠폰 코드를 입력해주세요.';
      msg.style.color = 'var(--color-muted)';
      appliedCoupon = null;
      updateSummary();
      return;
    }

    const coupon = COUPONS[code];
    if (coupon) {
      appliedCoupon = coupon;
      msg.textContent = `"${code}" 쿠폰이 적용되었습니다 (${coupon.label})`;
      msg.style.color = 'var(--color-gold)';
    } else {
      appliedCoupon = null;
      msg.textContent = '유효하지 않은 쿠폰 코드입니다.';
      msg.style.color = '#b0492f';
    }
    updateSummary();
  });
}

/* ---------------------------------------------------------------------- */
/* 카드 입력 포맷팅 (번호 / 유효기간)                                        */
/* ---------------------------------------------------------------------- */
function bindCardInputFormatting() {
  const numberEl = document.getElementById('cardNumber');
  const expiryEl = document.getElementById('cardExpiry');
  const cvcEl = document.getElementById('cardCvc');

  if (numberEl) {
    numberEl.addEventListener('input', () => {
      const digits = numberEl.value.replace(/\D/g, '').slice(0, 16);
      numberEl.value = digits.replace(/(.{4})/g, '$1 ').trim();
    });
  }

  if (expiryEl) {
    expiryEl.addEventListener('input', () => {
      let digits = expiryEl.value.replace(/\D/g, '').slice(0, 4);
      if (digits.length >= 3) {
        digits = `${digits.slice(0, 2)}/${digits.slice(2)}`;
      }
      expiryEl.value = digits;
    });
  }

  if (cvcEl) {
    cvcEl.addEventListener('input', () => {
      cvcEl.value = cvcEl.value.replace(/\D/g, '').slice(0, 3);
    });
  }
}

/* ---------------------------------------------------------------------- */
/* 금액 요약 업데이트                                                       */
/* ---------------------------------------------------------------------- */
function updateSummary() {
  const cart = typeof getCart === 'function' ? getCart() : [];
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  let discount = 0;
  if (appliedCoupon) {
    discount = appliedCoupon.rate ? subtotal * appliedCoupon.rate : appliedCoupon.flat;
    discount = Math.min(discount, subtotal);
  }

  const total = subtotal + shipping - discount;

  const subtotalEl = document.getElementById('summarySubtotal');
  const shippingEl = document.getElementById('summaryShipping');
  const discountRowEl = document.getElementById('summaryDiscountRow');
  const discountEl = document.getElementById('summaryDiscount');
  const totalEl = document.getElementById('summaryTotal');

  if (subtotalEl) subtotalEl.textContent = won(subtotal);
  if (shippingEl) shippingEl.textContent = shipping === 0 ? '무료' : won(shipping);
  if (discountRowEl) discountRowEl.style.display = discount > 0 ? 'flex' : 'none';
  if (discountEl) discountEl.textContent = `−${won(discount)}`;
  if (totalEl) totalEl.textContent = won(total);

  validateForm();
}

/* ---------------------------------------------------------------------- */
/* 폼 검증                                                                  */
/* ---------------------------------------------------------------------- */
function setError(fieldId, message) {
  const el = document.querySelector(`[data-error-for="${fieldId}"]`);
  if (el) el.textContent = message || '';
}

function validateForm(showErrors) {
  const cart = typeof getCart === 'function' ? getCart() : [];
  const payButton = document.getElementById('payButton');
  if (!payButton) return false;

  if (!cart.length) {
    payButton.disabled = true;
    return false;
  }

  const name = document.getElementById('recvName');
  const phone = document.getElementById('recvPhone');
  const address = document.getElementById('recvAddress');
  const agreeTerms = document.getElementById('agreeTerms');
  const agreePrivacy = document.getElementById('agreePrivacy');

  let valid = true;

  const nameOk = !!name.value.trim();
  if (showErrors) setError('recvName', nameOk ? '' : '받는 분 이름을 입력해주세요.');
  valid = valid && nameOk;

  const phoneOk = /^[0-9-]{9,14}$/.test(phone.value.trim());
  if (showErrors) setError('recvPhone', phoneOk ? '' : '올바른 연락처를 입력해주세요.');
  valid = valid && phoneOk;

  const addressOk = !!address.value.trim();
  if (showErrors) setError('recvAddress', addressOk ? '' : '주소를 입력해주세요.');
  valid = valid && addressOk;

  if (currentPayMethod === 'card') {
    const cardNumber = document.getElementById('cardNumber');
    const cardExpiry = document.getElementById('cardExpiry');
    const cardCvc = document.getElementById('cardCvc');

    const numberOk = cardNumber.value.replace(/\D/g, '').length === 16;
    if (showErrors) setError('cardNumber', numberOk ? '' : '카드 번호 16자리를 입력해주세요.');
    valid = valid && numberOk;

    const expiryOk = /^\d{2}\/\d{2}$/.test(cardExpiry.value.trim());
    if (showErrors) setError('cardExpiry', expiryOk ? '' : 'MM/YY 형식으로 입력해주세요.');
    valid = valid && expiryOk;

    const cvcOk = /^\d{3}$/.test(cardCvc.value.trim());
    if (showErrors) setError('cardCvc', cvcOk ? '' : 'CVC 3자리를 입력해주세요.');
    valid = valid && cvcOk;
  }

  valid = valid && agreeTerms.checked && agreePrivacy.checked;

  payButton.disabled = !valid;
  return valid;
}

function bindValidationListeners() {
  const watchIds = [
    'recvName',
    'recvPhone',
    'recvAddress',
    'cardNumber',
    'cardExpiry',
    'cardCvc',
  ];
  watchIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => validateForm());
  });

  const agreeAll = document.getElementById('agreeAll');
  const agreeTerms = document.getElementById('agreeTerms');
  const agreePrivacy = document.getElementById('agreePrivacy');
  const agreeMarketing = document.getElementById('agreeMarketing');

  if (agreeAll) {
    agreeAll.addEventListener('change', () => {
      [agreeTerms, agreePrivacy, agreeMarketing].forEach((el) => {
        if (el) el.checked = agreeAll.checked;
      });
      validateForm();
    });
  }

  [agreeTerms, agreePrivacy, agreeMarketing].forEach((el) => {
    if (!el) return;
    el.addEventListener('change', () => {
      if (agreeAll) {
        agreeAll.checked = agreeTerms.checked && agreePrivacy.checked && agreeMarketing.checked;
      }
      validateForm();
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 결제하기 → 시뮬레이션 → 완료 화면                                         */
/* ---------------------------------------------------------------------- */
function bindPayButton() {
  const payButton = document.getElementById('payButton');
  if (!payButton) return;

  payButton.addEventListener('click', () => {
    const valid = validateForm(true);
    if (!valid) {
      showToast('입력 정보를 다시 확인해주세요');
      return;
    }

    const processing = document.getElementById('payProcessing');
    processing.classList.add('is-active');
    payButton.disabled = true;

    setTimeout(() => {
      processing.classList.remove('is-active');
      completeOrder();
    }, 1600);
  });
}

function completeOrder() {
  const payLabels = { card: '신용/체크카드', kakao: '카카오페이', bank: '무통장 입금' };
  const totalText = document.getElementById('summaryTotal').textContent;
  const receiverName = document.getElementById('recvName').value.trim();
  const cartNow = getCart();

  const orderNumber = `ETH-${Date.now().toString().slice(-8)}`;
  const orderDate = new Date().toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  document.getElementById('orderNumber').textContent = orderNumber;
  document.getElementById('orderDate').textContent = orderDate;
  document.getElementById('orderPayMethod').textContent = payLabels[currentPayMethod] || '—';
  document.getElementById('orderReceiver').textContent = receiverName;
  document.getElementById('orderTotal').textContent = totalText;

  // 마이페이지 주문 내역에 저장
  try {
    const itemSummary =
      cartNow.length > 1
        ? `${cartNow[0].name} 외 ${cartNow.length - 1}건`
        : cartNow[0]?.name || '';
    const orders = JSON.parse(localStorage.getItem('etherealOrders') || '[]');
    orders.push({
      orderNumber,
      date: orderDate,
      payMethod: payLabels[currentPayMethod] || '—',
      itemSummary,
      total: totalText,
    });
    localStorage.setItem('etherealOrders', JSON.stringify(orders));
  } catch (e) {
    /* localStorage 사용 불가 시 조용히 무시 */
  }

  // 장바구니 비우기
  saveCart([]);

  document.getElementById('checkoutForm').style.display = 'none';
  const success = document.getElementById('checkoutSuccess');
  success.classList.add('is-active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
