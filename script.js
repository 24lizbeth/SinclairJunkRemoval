/* ============================================================
   SINCLAIR JUNK REMOVAL | Shared website behavior
   Replace the placeholders below before publishing.
   ============================================================ */

const SITE_CONFIG = {
    formspreeEndpoint: 'https://formspree.io/f/YOUR_FORM_ID',
    recaptchaSiteKey: 'YOUR_RECAPTCHA_SITE_KEY',
    googleReviewsUrl: '', // Paste the Google Business Profile review URL.
    facebookUrl: '',
    instagramUrl: ''
};

/* 01. Transparent navigation and mobile menu. */
const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const serviceMenu = document.querySelector('.dropdown');
const serviceToggle = document.querySelector('.dropdown-toggle');

function updateHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 25);
}

function closeMobileMenu() {
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    header.classList.remove('menu-open');
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
menuToggle.addEventListener('click', () => {
    const open = mobileMenu.hidden;
    if (open) {
        mobileMenu.hidden = false;
        menuToggle.setAttribute('aria-expanded', 'true');
        header.classList.add('menu-open');
    } else {
        closeMobileMenu();
    }
});
mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
});
window.matchMedia('(min-width: 781px)').addEventListener('change', closeMobileMenu);

function setServiceMenu(open) {
    serviceMenu.classList.toggle('is-open', open);
    serviceMenu.classList.toggle('is-closed', !open);
    serviceToggle.setAttribute('aria-expanded', String(open));
}
serviceToggle.addEventListener('click', () => {
    setServiceMenu(serviceToggle.getAttribute('aria-expanded') !== 'true');
});
serviceMenu.addEventListener('mouseenter', () => setServiceMenu(true));
serviceMenu.addEventListener('mouseleave', () => setServiceMenu(false));
serviceMenu.addEventListener('focusout', (event) => {
    if (!serviceMenu.contains(event.relatedTarget)) setServiceMenu(false);
});
serviceMenu.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && event.target === serviceToggle) {
        event.preventDefault();
        setServiceMenu(true);
        serviceMenu.querySelector('.dropdown-panel a').focus();
    }
});
document.addEventListener('click', (event) => {
    if (!serviceMenu.contains(event.target)) setServiceMenu(false);
});
document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!mobileMenu.hidden) {
        closeMobileMenu();
        menuToggle.focus();
    }
    if (serviceMenu.contains(document.activeElement)) serviceToggle.focus();
    setServiceMenu(false);
});

/* 02. Marquee controls and external link configuration. */
document.querySelectorAll('.marquee-toggle').forEach((button) => {
    button.addEventListener('click', () => {
        const paused = button.closest('.promise-strip').classList.toggle('is-paused');
        button.textContent = paused ? 'Play' : 'Pause';
        button.setAttribute('aria-pressed', String(paused));
    });
});

document.querySelectorAll('[data-external]').forEach((link) => {
    const url = SITE_CONFIG[link.dataset.external];
    if (url) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    } else {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            const notice = link.closest('[data-link-group]')?.querySelector('[data-link-status]');
            if (notice) notice.textContent = 'This link is not available yet.';
        });
    }
});

document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = new Date().getFullYear();
});

/* 03. Formspree and Google reCAPTCHA v2.
   Set up the same custom CAPTCHA keys in Formspree's dashboard.
   Never put the CAPTCHA secret key in this public file.
*/
const form = document.querySelector('.intake-form');
const captchaReady = SITE_CONFIG.recaptchaSiteKey && !SITE_CONFIG.recaptchaSiteKey.startsWith('YOUR_');
const endpointReady = SITE_CONFIG.formspreeEndpoint && !SITE_CONFIG.formspreeEndpoint.includes('YOUR_FORM_ID');
let captchaWidget = null;

if (form) {
    form.action = SITE_CONFIG.formspreeEndpoint;
    const captchaSlot = form.querySelector('.captcha-slot');
    const status = form.querySelector('.form-status');
    const submitButton = form.querySelector('button[type="submit"]');
    const initialLabel = submitButton.textContent;

    function setStatus(message, state = '') {
        status.textContent = message;
        status.dataset.state = state;
    }

    if (captchaReady) {
        captchaSlot.innerHTML = '<div class="g-recaptcha" id="recaptcha-widget"></div>';
        window.sinclairCaptchaLoaded = () => {
            captchaWidget = window.grecaptcha.render('recaptcha-widget', {
                sitekey: SITE_CONFIG.recaptchaSiteKey,
                theme: 'dark'
            });
        };
        const captchaScript = document.createElement('script');
        captchaScript.src = 'https://www.google.com/recaptcha/api.js?onload=sinclairCaptchaLoaded&render=explicit';
        captchaScript.async = true;
        captchaScript.defer = true;
        captchaScript.onerror = () => setStatus('Verification could not load. Please call us instead.', 'error');
        document.head.appendChild(captchaScript);
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatus('');
        const selected = form.querySelectorAll('input[name="service"]:checked');
        if (!selected.length) {
            setStatus('Please select at least one service.', 'error');
            form.querySelector('input[name="service"]').focus();
            return;
        }
        if (!endpointReady || !captchaReady) {
            setStatus('Online requests are not enabled yet. Please call (830) 235-6718 to request an estimate.', 'error');
            return;
        }
        const token = captchaWidget !== null && window.grecaptcha
            ? window.grecaptcha.getResponse(captchaWidget) : '';
        if (!token) {
            setStatus('Please complete the reCAPTCHA verification.', 'error');
            return;
        }
        const data = new FormData(form);
        data.set('g-recaptcha-response', token);
        // FormData repeats checkbox names; join selections for readable email notifications.
        data.set('service', Array.from(selected, (checkbox) => checkbox.value).join(', '));
        submitButton.disabled = true;
        submitButton.textContent = 'Sending request…';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: data,
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) throw new Error('Submission failed');
            form.reset();
            setStatus('Thank you! Your request has been sent. We will contact you to discuss the project.', 'success');
        } catch (error) {
            setStatus('We could not send your request. Please try again or call (830) 235-6718.', 'error');
        } finally {
            if (captchaWidget !== null && window.grecaptcha) window.grecaptcha.reset(captchaWidget);
            submitButton.disabled = false;
            submitButton.textContent = initialLabel;
        }
    });
}
