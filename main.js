/* ==========================================================================
   ETHEREAL — main.js
   히어로 슬라이더 · 헤더 스크롤 · 스크롤 리빌 · 큐레이션 캐러셀
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initHeroSlider();
  initReveal();
  initCurationCarousel();
  initStoreFilter();
  initStoreMap();
  initJournalFilter();
  initModal();
  initCart();
  initJournalReadMore();
  initStudioInquiry();
  initSiteSearch();
  initMyPage();
});

/* ---------------------------------------------------------------------- */
/* 헤더: 스크롤에 따라 배경 전환                                             */
/* ---------------------------------------------------------------------- */
function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
  };
  update();
  window.addEventListener('scroll', update, { passive: true });

  const toggle = header.querySelector('.nav-toggle');
  const mobileNav = document.getElementById('mobileNav');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => {
      mobileNav.classList.toggle('is-open');
    });
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => mobileNav.classList.remove('is-open'));
    });
  }
}

/* ---------------------------------------------------------------------- */
/* 이미지 슬라이더: 5장의 이미지를 켄번즈 효과로 자동 전환 (페이지 내 여러 개 지원) */
/* ---------------------------------------------------------------------- */
function initHeroSlider() {
  document.querySelectorAll('[data-hero]').forEach(initSingleSlider);
}

function initSingleSlider(hero) {
  const slides = Array.from(hero.querySelectorAll('.hero-slide'));
  const dots = Array.from(hero.querySelectorAll('.hero-dot'));
  const countEl = hero.querySelector('.hero-count-current');
  const prevBtn = hero.querySelector('.hero-arrow.prev');
  const nextBtn = hero.querySelector('.hero-arrow.next');
  const burstEl = hero.querySelector('.hero-burst');
  const flashEl = hero.querySelector('.hero-flash');

  if (!slides.length) return;

  const DURATION = Number(hero.dataset.interval) || 6000;
  let current = 0;
  let timer = null;
  let isPaused = false;

  function render() {
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === current);
      dot.classList.toggle('is-done', i < current);
    });
    if (countEl) countEl.textContent = String(current + 1).padStart(2, '0');
    triggerBurst();
  }

  function triggerBurst() {
    if (!burstEl) return;
    burstEl.innerHTML = '';

    const originX = 50 + (Math.random() * 30 - 15);
    const originY = 42 + (Math.random() * 24 - 12);

    if (flashEl) {
      flashEl.style.setProperty('--sx', originX + '%');
      flashEl.style.setProperty('--sy', originY + '%');
      flashEl.style.animation = 'none';
      void flashEl.offsetWidth;
      flashEl.style.animation = '';
    }

    const sparkCount = 20;
    for (let i = 0; i < sparkCount; i++) {
      const spark = document.createElement('span');
      spark.className = 'spark';
      const angle = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.4;
      const distance = 70 + Math.random() * 160;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;
      const size = 4 + Math.random() * 6;
      const delay = Math.random() * 0.12;
      spark.style.setProperty('--sx', originX + '%');
      spark.style.setProperty('--sy', originY + '%');
      spark.style.setProperty('--tx', tx + 'px');
      spark.style.setProperty('--ty', ty + 'px');
      spark.style.setProperty('--size', size + 'px');
      spark.style.setProperty('--delay', delay + 's');
      burstEl.appendChild(spark);
    }

    setTimeout(() => {
      burstEl.innerHTML = '';
    }, 1400);
  }

  function goTo(index) {
    current = (index + slides.length) % slides.length;
    render();
    restart();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  function restart() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!isPaused) next();
    }, DURATION);
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));
  if (nextBtn) nextBtn.addEventListener('click', next);
  if (prevBtn) prevBtn.addEventListener('click', prev);

  hero.addEventListener('mouseenter', () => (isPaused = true));
  hero.addEventListener('mouseleave', () => (isPaused = false));

  render();
  restart();
}

/* ---------------------------------------------------------------------- */
/* 스크롤 리빌: 뷰포트에 들어오면 자연스럽게 페이드 업                          */
/* ---------------------------------------------------------------------- */
function initReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => observer.observe(el));

  document.querySelectorAll('.reveal-stagger').forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      child.style.setProperty('--i', i);
      child.classList.add('reveal');
      observer.observe(child);
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 큐레이션 캐러셀: 화살표로 상품 트랙을 스크롤                                */
/* ---------------------------------------------------------------------- */
function initCurationCarousel() {
  const track = document.querySelector('[data-product-track]');
  const prevBtn = document.querySelector('.curation-nav .prev');
  const nextBtn = document.querySelector('.curation-nav .next');
  if (!track || !prevBtn || !nextBtn) return;

  const scrollByCard = (dir) => {
    const card = track.querySelector('.product-card');
    const gap = parseFloat(getComputedStyle(track).columnGap || 32);
    const distance = card ? card.getBoundingClientRect().width + gap : 320;
    track.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  const updateButtons = () => {
    const maxScroll = track.scrollWidth - track.clientWidth - 2;
    prevBtn.disabled = track.scrollLeft <= 2;
    nextBtn.disabled = track.scrollLeft >= maxScroll;
  };

  prevBtn.addEventListener('click', () => scrollByCard(-1));
  nextBtn.addEventListener('click', () => scrollByCard(1));
  track.addEventListener('scroll', updateButtons, { passive: true });
  window.addEventListener('resize', updateButtons);

  updateButtons();
}

/* ---------------------------------------------------------------------- */
/* 스토어 로케이터: 지역 필터 (store.html)                                   */
/* ---------------------------------------------------------------------- */
function initStoreFilter() {
  const tabs = document.querySelectorAll('[data-store-filter]');
  const cards = document.querySelectorAll('[data-store-region]');
  if (!tabs.length || !cards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');

      const region = tab.dataset.storeFilter;
      cards.forEach((card) => {
        const match = region === 'all' || card.dataset.storeRegion === region;
        card.classList.toggle('is-hidden', !match);
      });

      const map = window.__etherealMap;
      const markers = window.__etherealMarkers;
      if (map && markers) {
        const visible = markers.filter((m) => region === 'all' || m.region === region);
        if (visible.length) {
          const group = visible.map((m) => m.marker.getLatLng());
          map.fitBounds(group, { padding: [60, 60], maxZoom: 13 });
        }
        markers.forEach((m) => {
          const match = region === 'all' || m.region === region;
          m.marker.setOpacity(match ? 1 : 0.25);
        });
      }
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 스토어 로케이터: Leaflet 지도 (store.html)                                */
/* ---------------------------------------------------------------------- */
function initStoreMap() {
  const mapEl = document.getElementById('store-map');
  if (!mapEl) return;

  if (typeof L === 'undefined') {
    mapEl.innerHTML = `
      <div class="map-fallback">
        <p>지도를 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 새로고침해주세요.</p>
        <ul>
          <li>청담 플래그십 — 서울 강남구 압구정로 452</li>
          <li>더현대 서울 — 서울 영등포구 여의대로 108</li>
          <li>롯데 에비뉴엘 잠실 — 서울 송파구 올림픽로 240</li>
          <li>신세계 센텀시티 — 부산 해운대구 센텀남대로 35</li>
          <li>제주 애월 쇼룸 — 제주 제주시 애월읍 애월로 129</li>
        </ul>
      </div>
    `;
    return;
  }

  const stores = [
    { name: '청담 플래그십', region: 'seoul', lat: 37.5240, lng: 127.0388 },
    { name: '더현대 서울', region: 'seoul', lat: 37.5254, lng: 126.9287 },
    { name: '롯데 에비뉴엘 잠실', region: 'seoul', lat: 37.5125, lng: 127.1025 },
    { name: '신세계 센텀시티', region: 'busan', lat: 35.1691, lng: 129.1305 },
    { name: '제주 애월 쇼룸', region: 'jeju', lat: 33.4625, lng: 126.3242 },
  ];

  const map = L.map('store-map', {
    scrollWheelZoom: true,
    zoomControl: false,
    minZoom: 6,
    maxZoom: 16,
  }).setView([36.4, 127.9], 7);

  L.control.zoom({ position: 'bottomright' }).addTo(map);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '지도 데이터 &copy; OpenStreetMap 기여자',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 19,
  }).addTo(map);

  // 배경 타일의 해역 표기(조선서해)를 가리고 정확한 한글 라벨(서해)을 덧표시
  L.marker([35.4, 123.9], {
    icon: L.divIcon({
      className: 'sea-label',
      html: '<span>서해</span>',
      iconSize: [96, 30],
    }),
    interactive: false,
    keyboard: false,
    zIndexOffset: 500,
  }).addTo(map);

  const goldIcon = L.divIcon({
    className: 'store-pin',
    html: '<span></span>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

  const markers = stores.map((store) => {
    const marker = L.marker([store.lat, store.lng], { icon: goldIcon })
      .addTo(map)
      .bindPopup(`<strong>${store.name}</strong>`);
    return { ...store, marker };
  });

  window.__etherealMap = map;
  window.__etherealMarkers = markers;

  const cards = document.querySelectorAll('[data-store-card]');
  cards.forEach((card) => {
    const idx = Number(card.dataset.storeCard);
    const target = markers[idx];
    if (!target) return;

    card.addEventListener('mouseenter', () => {
      cards.forEach((c) => c.classList.remove('is-active'));
      card.classList.add('is-active');
      map.panTo(target.marker.getLatLng());
      target.marker.openPopup();
      target.marker._icon?.classList.add('is-highlighted');
    });

    card.addEventListener('mouseleave', () => {
      card.classList.remove('is-active');
      target.marker._icon?.classList.remove('is-highlighted');
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 저널 카테고리 필터 (journal.html)                                        */
/* ---------------------------------------------------------------------- */
function initJournalFilter() {
  const tabs = document.querySelectorAll('[data-journal-filter]');
  const cards = document.querySelectorAll('[data-journal-category]');
  if (!tabs.length || !cards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');

      const category = tab.dataset.journalFilter;
      cards.forEach((card) => {
        const match = category === 'all' || card.dataset.journalCategory === category;
        card.classList.toggle('is-hidden', !match);
      });
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 공용 모달 (Quick View)                                                   */
/* ---------------------------------------------------------------------- */
function ensureModal() {
  let overlay = document.getElementById('siteModal');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'siteModal';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true">
      <button type="button" class="modal-close" aria-label="닫기">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
      </button>
      <div class="modal-body"></div>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function initModal() {
  const triggers = document.querySelectorAll('[data-modal-title]');
  if (!triggers.length) return;

  const overlay = ensureModal();
  const body = overlay.querySelector('.modal-body');
  const closeBtn = overlay.querySelector('.modal-close');

  function openModal(data) {
    const tagHtml = data.tag ? `<span class="modal-tag">${data.tag}</span><br>` : '';
    const eyebrowHtml = data.eyebrow ? `<p class="eyebrow">${data.eyebrow}</p>` : '';
    const metaHtml = data.meta ? `<p class="modal-meta">${data.meta}</p>` : '';
    const ctaHtml = data.ctaText
      ? `<a href="${data.ctaHref || '#'}" class="btn btn-solid modal-cta">${data.ctaText}</a>`
      : '';

    body.innerHTML = `
      ${eyebrowHtml}
      ${tagHtml}
      <h3>${data.title || ''}</h3>
      ${metaHtml}
      <div class="modal-text">${data.body || ''}</div>
      ${ctaHtml}
    `;

    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      openModal({
        eyebrow: trigger.dataset.modalEyebrow,
        tag: trigger.dataset.modalTag,
        title: trigger.dataset.modalTitle,
        meta: trigger.dataset.modalMeta,
        body: trigger.dataset.modalBody,
        ctaText: trigger.dataset.modalCtaText,
        ctaHref: trigger.dataset.modalCtaHref,
      });
    });
  });

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  window.__etherealOpenModal = openModal;
  window.__etherealCloseModal = closeModal;
}

/* ---------------------------------------------------------------------- */
/* 토스트 알림                                                              */
/* ---------------------------------------------------------------------- */
function ensureToastStack() {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  return stack;
}

function showToast(message) {
  const stack = ensureToastStack();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 6L9 17l-5-5"/></svg>
    <span>${message}</span>
  `;
  stack.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));

  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 450);
  }, 2400);
}

/* ---------------------------------------------------------------------- */
/* 장바구니: localStorage 기반 카트 (전 페이지 공유)                          */
/* ---------------------------------------------------------------------- */
const CART_KEY = 'etherealCart';

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  syncCartBadge();
}

function addToCart(item) {
  const cart = getCart();
  const existing = cart.find((c) => c.name === item.name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name: item.name, price: item.price, img: item.img, qty: 1 });
  }
  saveCart(cart);
}

function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

function syncCartBadge() {
  const cartBtn = document.querySelector('.header-icons [aria-label="장바구니"]');
  if (!cartBtn) return;

  let badge = cartBtn.querySelector('.cart-badge');
  if (!badge) {
    cartBtn.classList.add('icon-wrap');
    badge = document.createElement('span');
    badge.className = 'cart-badge';
    cartBtn.appendChild(badge);
  }

  const count = cartCount();
  badge.textContent = String(count);
  badge.classList.toggle('is-visible', count > 0);
}

function initCart() {
  syncCartBadge();

  const cartBtn = document.querySelector('.header-icons [aria-label="장바구니"]');
  if (cartBtn) {
    cartBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'checkout.html';
    });
  }

  const buttons = document.querySelectorAll('.product-quickadd');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const name = btn.dataset.productName || '상품';
      const price = Number(btn.dataset.productPrice) || 0;
      const img = btn.dataset.productImg || '';

      addToCart({ name, price, img });
      showToast(`${name}이(가) 장바구니에 담겼습니다`);
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 저널 카드 "자세히 보기" → 모달                                            */
/* ---------------------------------------------------------------------- */
function initJournalReadMore() {
  const buttons = document.querySelectorAll('.journal-read');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const card = btn.closest('.journal-card');
      if (!card) return;

      const category = card.querySelector('.journal-cat')?.textContent?.trim() || '';
      const title = card.querySelector('h3')?.textContent?.trim() || '';
      const date = card.querySelector('.journal-date')?.textContent?.trim() || '';
      const excerpt = card.querySelector('.journal-info p')?.textContent?.trim() || '';

      if (window.__etherealOpenModal) {
        window.__etherealOpenModal({
          eyebrow: '저널',
          tag: category,
          title,
          meta: date,
          body: excerpt + ' 전체 아티클은 준비 중입니다. 곧 만나보실 수 있어요.',
          ctaText: '목록으로 돌아가기',
          ctaHref: '#grid',
        });
      }
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 아카이브 스튜디오 "스튜디오 문의하기" → 문의 폼 모달                        */
/* ---------------------------------------------------------------------- */
function initStudioInquiry() {
  const btn = document.getElementById('studioInquiryBtn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    if (!window.__etherealOpenModal) return;
    window.__etherealOpenModal({
      eyebrow: '아카이브 스튜디오',
      title: '스튜디오에 문의하기',
      body: `협업 제안, 방문 상담, 프레스 문의 등 궁금하신 점을 남겨주시면 빠르게 회신드리겠습니다.
        <form id="studioInquiryForm" class="inquiry-form">
          <input type="text" name="name" placeholder="이름" required>
          <input type="email" name="email" placeholder="이메일 주소" required>
          <textarea name="message" rows="4" placeholder="문의 내용을 남겨주세요" required></textarea>
          <button type="submit" class="btn btn-solid">문의 보내기</button>
        </form>`,
    });
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'studioInquiryForm') {
      e.preventDefault();
      if (window.__etherealCloseModal) window.__etherealCloseModal();
      showToast('문의가 정상적으로 접수되었습니다');
    }
  });
}

/* ---------------------------------------------------------------------- */
/* 헤더 검색 아이콘 → 사이트 통합 검색                                       */
/* ---------------------------------------------------------------------- */
const SEARCH_INDEX = [
  { tag: '상품', title: '엘리멘탈 미스트 No. 1', excerpt: '82,000원', href: 'index.html#curation' },
  { tag: '상품', title: '보태니컬 밤', excerpt: '45,000원', href: 'index.html#curation' },
  { tag: '상품', title: '스컬프팅 리추얼 키트', excerpt: '68,000원', href: 'index.html#curation' },
  { tag: '상품', title: '나이트 리페어 컴플렉스', excerpt: '120,000원', href: 'index.html#curation' },
  { tag: '페이지', title: '브랜드 소개', excerpt: '아카이브 스튜디오', href: 'about.html' },
  { tag: '페이지', title: '스토어', excerpt: '전국 매장 안내', href: 'store.html' },
  { tag: '페이지', title: '저널', excerpt: '브랜드 저널', href: 'journal.html' },
  { tag: '페이지', title: '주문 / 결제', excerpt: '장바구니 결제', href: 'checkout.html' },
  { tag: '매장', title: '청담 플래그십', excerpt: '서울 강남구', href: 'store.html#locator' },
  { tag: '매장', title: '더현대 서울', excerpt: '서울 영등포구', href: 'store.html#locator' },
  { tag: '매장', title: '롯데 에비뉴엘 잠실', excerpt: '서울 송파구', href: 'store.html#locator' },
  { tag: '매장', title: '신세계 센텀시티', excerpt: '부산 해운대구', href: 'store.html#locator' },
  { tag: '매장', title: '제주 애월 쇼룸', excerpt: '제주 제주시', href: 'store.html#locator' },
  { tag: '저널', title: '레이어링의 순서가 결과를 바꾼다', excerpt: '뷰티 인사이트', href: 'journal.html#grid' },
  { tag: '저널', title: '그라스에서 온 편지', excerpt: '브랜드 스토리', href: 'journal.html#grid' },
  { tag: '저널', title: '비우는 루틴, 미니멀 스킨케어', excerpt: '라이프스타일', href: 'journal.html#grid' },
  { tag: '저널', title: '조향사 클레어와의 대화', excerpt: '인터뷰', href: 'journal.html#grid' },
  { tag: '저널', title: '성분표 읽는 법, 세 가지 원칙', excerpt: '뷰티 인사이트', href: 'journal.html#grid' },
  { tag: '저널', title: '지속가능한 패키지를 향한 여정', excerpt: '브랜드 스토리', href: 'journal.html#grid' },
];

function renderSearchResults(query) {
  const resultsEl = document.getElementById('siteSearchResults');
  if (!resultsEl) return;

  const q = query.trim().toLowerCase();
  if (!q) {
    resultsEl.innerHTML = '<p class="search-empty">검색어를 입력해보세요.</p>';
    return;
  }

  const matches = SEARCH_INDEX.filter(
    (item) => item.title.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q) || item.excerpt.toLowerCase().includes(q)
  ).slice(0, 10);

  if (!matches.length) {
    resultsEl.innerHTML = `<p class="search-empty">"${query}"에 대한 검색 결과가 없습니다.</p>`;
    return;
  }

  resultsEl.innerHTML = matches
    .map(
      (item) => `
      <a class="search-result-item" href="${item.href}">
        <span class="tag">${item.tag}</span>
        <span class="title">${item.title}</span>
        <span class="excerpt">${item.excerpt}</span>
      </a>`
    )
    .join('');
}

function initSiteSearch() {
  const triggers = document.querySelectorAll('.header-icons [aria-label="검색"]');
  if (!triggers.length) return;

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!window.__etherealOpenModal) return;
      window.__etherealOpenModal({
        eyebrow: '검색',
        title: '무엇을 찾고 계신가요?',
        body: `
          <div class="site-search">
            <input type="text" id="siteSearchInput" placeholder="상품, 매장, 저널 검색…" autocomplete="off">
            <div class="search-results" id="siteSearchResults">
              <p class="search-empty">검색어를 입력해보세요.</p>
            </div>
          </div>`,
      });

      const input = document.getElementById('siteSearchInput');
      if (input) {
        input.focus();
        input.addEventListener('input', () => renderSearchResults(input.value));
      }
    });
  });
}

/* ---------------------------------------------------------------------- */
/* 헤더 마이페이지 아이콘 → 로그인 / 계정 · 주문 내역                          */
/* ---------------------------------------------------------------------- */
const USER_KEY = 'etherealUser';
const ORDERS_KEY = 'etherealOrders';

function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function getOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function renderMyPageLogin() {
  if (!window.__etherealOpenModal) return;
  window.__etherealOpenModal({
    eyebrow: '마이페이지',
    title: '로그인 후 이용해주세요',
    body: `
      <p class="modal-text" style="margin-bottom:22px;">이메일과 이름을 입력하면 간단히 로그인됩니다. 주문 내역이 이 브라우저에 저장돼요.</p>
      <form id="mypageLoginForm" class="inquiry-form">
        <input type="text" name="name" placeholder="이름" required>
        <input type="email" name="email" placeholder="이메일 주소" required>
        <button type="submit" class="btn btn-solid">로그인 / 회원가입</button>
      </form>`,
  });
}

function renderMyPageAccount(user) {
  if (!window.__etherealOpenModal) return;
  const orders = getOrders();

  const ordersHtml = orders.length
    ? orders
        .slice()
        .reverse()
        .map(
          (o) => `
        <div class="mypage-order">
          <div class="row title">${o.orderNumber}</div>
          <div class="row"><span>주문 일시</span><span>${o.date}</span></div>
          <div class="row"><span>결제 수단</span><span>${o.payMethod}</span></div>
          <div class="row"><span>주문 상품</span><span>${o.itemSummary}</span></div>
          <div class="row"><span>결제 금액</span><span>${o.total}</span></div>
        </div>`
        )
        .join('')
    : '<div class="mypage-empty-orders">아직 주문 내역이 없습니다.</div>';

  window.__etherealOpenModal({
    eyebrow: '마이페이지',
    title: `${user.name}님, 안녕하세요`,
    body: `
      <p class="mypage-welcome"><strong>${user.email}</strong>로 로그인되어 있습니다.</p>
      <div class="mypage-orders">${ordersHtml}</div>
      <div class="mypage-actions">
        <button type="button" class="btn btn-solid" id="mypageLogoutBtn">로그아웃</button>
      </div>`,
  });
}

function initMyPage() {
  const triggers = document.querySelectorAll('.header-icons [aria-label="마이페이지"]');
  if (!triggers.length) return;

  triggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const user = getUser();
      if (user) {
        renderMyPageAccount(user);
      } else {
        renderMyPageLogin();
      }
    });
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'mypageLoginForm') {
      e.preventDefault();
      const formData = new FormData(e.target);
      const user = {
        name: formData.get('name')?.toString().trim() || '고객',
        email: formData.get('email')?.toString().trim() || '',
      };
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      if (window.__etherealCloseModal) window.__etherealCloseModal();
      showToast(`${user.name}님, 환영합니다`);
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'mypageLogoutBtn') {
      localStorage.removeItem(USER_KEY);
      if (window.__etherealCloseModal) window.__etherealCloseModal();
      showToast('로그아웃 되었습니다');
    }
  });
}
