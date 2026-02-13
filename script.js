document.addEventListener('DOMContentLoaded', () => {
    // === EmailJS configuration (replace with your IDs) ===
    const EMAILJS_USER_ID = 'kVpZiHj1UgwpTApN_';
    const EMAILJS_SERVICE_ID = 'service_p7uytdd';
    const EMAILJS_TEMPLATE_ID = 'template_contact_ja';
    // Helper: ensure EmailJS SDK is loaded (returns Promise)
    function ensureEmailJSSDK() {
        return new Promise((resolve, reject) => {
            if (window.emailjs) return resolve(window.emailjs);
            // If script tag already present, wait for load
            const existing = document.querySelector('script[src*="cdn.emailjs.com"]');
            if (existing) {
                if (existing.dataset.loaded === 'true' && window.emailjs) return resolve(window.emailjs);
                existing.addEventListener('load', () => resolve(window.emailjs));
                existing.addEventListener('error', () => reject(new Error('EmailJS SDK failed to load')));
                return;
            }
            // Otherwise inject the SDK script dynamically
            const s = document.createElement('script');
            s.src = 'https://cdn.emailjs.com/sdk/3.2/email.min.js';
            s.async = true;
            s.addEventListener('load', () => { s.dataset.loaded = 'true'; resolve(window.emailjs); });
            s.addEventListener('error', () => reject(new Error('EmailJS SDK failed to load')));
            document.head.appendChild(s);
        });
    }
    // Smooth scroll for anchor links (skip links that open the modal)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            if (this.classList.contains('open-form-btn')) return;
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // Mobile menu toggle
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    if (mobileBtn && mobileNav) {
        mobileBtn.addEventListener('click', () => {
            mobileBtn.classList.toggle('active');
            mobileNav.classList.toggle('active');
            const expanded = mobileNav.classList.contains('active');
            mobileNav.setAttribute('aria-hidden', String(!expanded));
        });
        // Close mobile nav when a link is clicked
        mobileNav.querySelectorAll('a').forEach(a => {
            a.addEventListener('click', () => {
                mobileBtn.classList.remove('active');
                mobileNav.classList.remove('active');
                mobileNav.setAttribute('aria-hidden', 'true');
            });
        });
    }

    // Modal form
    const contactModal = document.getElementById('contactModal');
    const modalClose = document.getElementById('modalClose');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalCancel = document.getElementById('modalCancel');
    const openButtons = document.querySelectorAll('.open-form-btn');
    const form = document.getElementById('contactForm');
    const formSuccess = document.getElementById('formSuccess');

    function openModal() {
        if (!contactModal) return;
        contactModal.setAttribute('aria-hidden', 'false');
        contactModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        const first = form.querySelector('input, textarea, select');
        if (first) first.focus();
    }

    function closeModal() {
        if (!contactModal) return;
        contactModal.setAttribute('aria-hidden', 'true');
        contactModal.classList.remove('active');
        document.body.style.overflow = '';
        formSuccess.hidden = true;
        form.reset();
    }

    openButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            openModal();
        });
    });

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalOverlay) modalOverlay.addEventListener('click', closeModal);
    if (modalCancel) modalCancel.addEventListener('click', closeModal);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && contactModal && contactModal.classList.contains('active')) {
            closeModal();
        }
    });

    // Form submit: try EmailJS if configured, otherwise fallback to simulated send
    if (form) {
        console.log('[debug] contactForm element found');
        form.addEventListener('submit', async (e) => {
            console.log('[debug] submit handler start');
            e.preventDefault();
            const name = form.name.value.trim();
            const email = form.email.value.trim();
            if (!name) { alert('お名前を入力してください。'); form.name.focus(); return; }
            if (!email) { alert('メールアドレスを入力してください。'); form.email.focus(); return; }

            const idsConfigured = EMAILJS_SERVICE_ID.indexOf('REPLACE') === -1 && EMAILJS_TEMPLATE_ID.indexOf('REPLACE') === -1 && EMAILJS_USER_ID.indexOf('REPLACE') === -1;

            // If EmailJS IDs are not configured, show demo fallback
            if (!idsConfigured) {
                formSuccess.hidden = false;
                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = true);
                setTimeout(() => {
                    Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = false);
                    alert('（デモ送信）EmailJSは未設定です。\nscript.js の EMAILJS_USER_ID / EMAILJS_SERVICE_ID / EMAILJS_TEMPLATE_ID を設定してください。');
                }, 1200);
                return;
            }

            // Prepare params
            const params = {
                to_email: (form.querySelector('input[name="to_email"]') || {}).value || 'kabumtr0205@gmail.com',
                from_name: name,
                from_email: email,
                phone: (form.phone && form.phone.value) ? form.phone.value.trim() : '',
                contact_method: (form.contactMethod && form.contactMethod.value) ? form.contactMethod.value : '',
                message: (form.message && form.message.value) ? form.message.value.trim() : '',
                subject: `【無料相談】 ${name}`,
                site: window.location.hostname || ''
            };

            // Try to load SDK and send
            try {
                await ensureEmailJSSDK();
                try { emailjs.init(EMAILJS_USER_ID); } catch (e) { /* ignore */ }

                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = true);
                console.log('[debug] EmailJS send start', { service: EMAILJS_SERVICE_ID, template: EMAILJS_TEMPLATE_ID, params });
                await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, params);
                console.log('[debug] EmailJS send success');
                formSuccess.hidden = false;
            } catch (err) {
                console.error('EmailJS send error or SDK load failed:', err);
                // Try to extract useful info from the error
                let details = '';
                try {
                    if (err && (err.status || err.statusCode)) details += `ステータス: ${err.status || err.statusCode}\n`;
                    if (err && err.text) details += `レスポンス: ${err.text}\n`;
                    if (!details && err && err.message) details += `メッセージ: ${err.message}\n`;
                    if (!details && typeof err === 'object') details += JSON.stringify(err);
                } catch (e) {
                    details = String(err);
                }
                alert('送信に失敗しました。後で再度お試しください。\n' + details + '\n\n※EmailJSテンプレートIDやサービスID、テンプレート変数が正しいか確認してください。');
            } finally {
                Array.from(form.querySelectorAll('input, textarea, select, button')).forEach(el => el.disabled = false);
            }
        });
        // Also attach a document-level submit listener to help debug cases where the form's handler isn't firing
        document.addEventListener('submit', (ev) => {
            if (ev.target && ev.target.id === 'contactForm') {
                console.log('[debug] document captured contactForm submit event');
            }
        }, true);
    }
});
