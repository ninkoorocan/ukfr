/*
   Клиентские сценарии сайта ООО УК «Фрегат».
   - переключение светлой и тёмной темы (localStorage);
   - включение и отключение версии для слабовидящих;
   - клиентская валидация форм;
   - поиск по карточкам домов;
   - автоматическое скрытие флеш-сообщений;
   - плавные эффекты навигации при прокрутке.
*/
(function () {
    'use strict';

    var doc = document;
    var root = doc.documentElement;

    /* ---------- Тема оформления ---------- */
    function currentTheme() {
        return root.getAttribute('data-theme') || 'light';
    }

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        try { localStorage.setItem('fregat-theme', theme); } catch (e) { /* нет доступа */ }
        var btn = doc.getElementById('themeToggle');
        if (btn) { btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false'); }
    }

    var themeBtn = doc.getElementById('themeToggle');
    if (themeBtn) {
        themeBtn.setAttribute('aria-pressed', currentTheme() === 'dark' ? 'true' : 'false');
        themeBtn.addEventListener('click', function () {
            applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
        });
    }

    /* ---------- Версия для слабовидящих ---------- */
    function applyA11y(on) {
        if (on) {
            root.setAttribute('data-a11y', '1');
        } else {
            root.removeAttribute('data-a11y');
        }
        try { localStorage.setItem('fregat-a11y', on ? '1' : '0'); } catch (e) { /* нет доступа */ }
        var btn = doc.getElementById('a11yToggle');
        if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    }

    var a11yBtn = doc.getElementById('a11yToggle');
    if (a11yBtn) {
        a11yBtn.setAttribute('aria-pressed', root.getAttribute('data-a11y') === '1' ? 'true' : 'false');
        a11yBtn.addEventListener('click', function () {
            applyA11y(root.getAttribute('data-a11y') !== '1');
        });
    }

    /* ---------- Поиск по домам ---------- */
    var houseSearch = doc.getElementById('houseSearch');
    var houseList = doc.getElementById('houseList');
    if (houseSearch && houseList) {
        var cards = houseList.querySelectorAll('[data-house]');
        var counter = doc.getElementById('houseCounter');
        houseSearch.addEventListener('input', function () {
            var query = houseSearch.value.trim().toLowerCase();
            var visible = 0;
            cards.forEach(function (card) {
                var haystack = card.getAttribute('data-house').toLowerCase();
                var show = query === '' || haystack.indexOf(query) !== -1;
                card.closest('.col-sm-6, .col-md-4, .col-lg-3').style.display = show ? '' : 'none';
                if (show) { visible++; }
            });
            if (counter) {
                counter.textContent = visible;
            }
        });
    }

    /* ---------- Автозаполнение демонстрационного доступа ---------- */
    var demoFill = doc.getElementById('demoFill');
    if (demoFill) {
        demoFill.addEventListener('click', function () {
            var email = doc.getElementById('email');
            var password = doc.getElementById('password');
            if (email) { email.value = 'demo@fregat.local'; }
            if (password) { password.value = 'Fregat2026!'; }
            var form = demoFill.closest('form');
            if (form) {
                form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
            }
            if (password) { password.focus(); }
        });
    }

    /* ---------- Клиентская валидация форм ---------- */
    doc.querySelectorAll('form.needs-validate').forEach(function (form) {
        form.addEventListener('submit', function (event) {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });

    /* ---------- Автоскрытие флеш-сообщений ---------- */
    doc.querySelectorAll('.flash-item.auto-hide').forEach(function (item) {
        setTimeout(function () {
            item.style.transition = 'opacity .5s ease';
            item.style.opacity = '0';
            setTimeout(function () { item.remove(); }, 550);
        }, 6000);
    });

    /* ---------- Тень навигации при прокрутке ---------- */
    var nav = doc.querySelector('.glass-nav');
    if (nav) {
        window.addEventListener('scroll', function () {
            nav.classList.toggle('scrolled', window.scrollY > 8);
        }, { passive: true });
    }
})();
