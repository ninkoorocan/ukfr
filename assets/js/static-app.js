/*
   Клиентское приложение статической версии сайта ООО УК «Фрегат»
   (размещение на GitHub Pages: без серверного PHP).
   Реализует на стороне браузера:
   - сессию личного кабинета (localStorage);
   - вход, регистрацию, восстановление пароля;
   - обратную связь и запись на приём (сохранение в localStorage);
   - вывод обращений и записей в кабинете;
   - флеш-сообщения и переключение кнопки входа в шапке.
   Демонстрационные данные отмечены на сайте как (пример).
*/
(function () {
    'use strict';

    var doc = document;

    /* ---------- Демонстрационные данные (пример) ---------- */
    var DEMO_PROFILE = {
        fio: 'Иванов Пётр Сергеевич',
        email: 'demo@fregat.local',
        phone: '+7 (913) 000-00-00',
        created: '15.09.2026',
        demo: true
    };
    var DEMO_PASSWORD = 'Fregat2026!';

    /* Порядок как в кабинете: от новых к старым */
    var MESSAGES_SEED = [
        { date: '14.12.2026', subject: 'Благоустройство двора',
          body: 'Спасибо за установку детской площадки! Просьба добавить урну рядом с качелями.' },
        { date: '20.11.2026', subject: 'Протечка кровли',
          body: 'После дождя появились следы протечки на потолке в углу комнаты. Прошу осмотреть кровлю и составить акт осмотра.' }
    ];
    var APPOINTMENTS_SEED = [
        { date: '15.01.2027', topic: 'Вопрос по текущему ремонту кровли',
          comment: 'Удобно во второй половине дня.' }
    ];

    /* ---------- Хранилище ---------- */
    function load(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) { return fallback; }
    }
    function save(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* нет доступа */ }
    }
    function getSession() { return load('fregat-static-session', null); }
    function setSession(value) { save('fregat-static-session', value); }
    function clearSession() {
        try { localStorage.removeItem('fregat-static-session'); } catch (e) { /* нет доступа */ }
    }
    function getUsers() { return load('fregat-static-users', []); }
    function saveUsers(list) { save('fregat-static-users', list); }
    function getMessages() { return load('fregat-static-messages', []); }
    function saveMessages(list) { save('fregat-static-messages', list); }
    function getAppointments() { return load('fregat-static-appointments', []); }
    function saveAppointments(list) { save('fregat-static-appointments', list); }

    /* ---------- Служебные функции ---------- */
    function todayDmy() {
        var d = new Date();
        var p = function (n) { return (n < 10 ? '0' : '') + n; };
        return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
    }
    function truncate(text, length) {
        text = String(text || '').trim();
        return text.length <= length ? text : text.slice(0, length) + '…';
    }
    function escapeHtml(text) {
        var div = doc.createElement('div');
        div.textContent = String(text == null ? '' : text);
        return div.innerHTML;
    }

    /* ---------- Флеш-сообщения ---------- */
    function flashStack() {
        var stack = doc.querySelector('.flash-stack');
        if (!stack) {
            var main = doc.getElementById('main');
            stack = doc.createElement('div');
            stack.className = 'flash-stack';
            if (main) { main.insertBefore(stack, main.firstChild); }
        }
        return stack;
    }
    function showFlash(type, message) {
        var item = doc.createElement('div');
        item.className = 'flash-item ' + type;
        item.textContent = message;
        flashStack().appendChild(item);
        window.setTimeout(function () {
            item.style.transition = 'opacity .5s ease';
            item.style.opacity = '0';
            window.setTimeout(function () { if (item.parentNode) { item.remove(); } }, 550);
        }, 6000);
    }
    function takePendingFlash() {
        try {
            var raw = sessionStorage.getItem('fregat-static-flash');
            if (!raw) { return null; }
            sessionStorage.removeItem('fregat-static-flash');
            return JSON.parse(raw);
        } catch (e) { return null; }
    }
    function setPendingFlash(type, message) {
        try {
            sessionStorage.setItem('fregat-static-flash', JSON.stringify({ type: type, message: message }));
        } catch (e) { /* нет доступа */ }
    }

    /* ---------- Шапка: кнопка входа / кабинета ---------- */
    function updateAuthLinks() {
        var session = getSession();
        doc.querySelectorAll('a[data-auth-link]').forEach(function (a) {
            if (session) {
                a.textContent = 'Личный кабинет';
                a.setAttribute('href', 'cabinet.html');
            } else {
                a.textContent = 'Войти';
                a.setAttribute('href', 'login.html');
            }
        });
    }

    /* ---------- Выход ---------- */
    doc.addEventListener('click', function (event) {
        var link = event.target.closest ? event.target.closest('a[data-static-logout]') : null;
        if (!link) { return; }
        event.preventDefault();
        clearSession();
        setPendingFlash('info', 'Вы вышли из личного кабинета.');
        window.location.replace(link.getAttribute('href') || 'index.html');
    });

    /* ---------- Личный кабинет ---------- */
    function renderCabinet() {
        var session = getSession();
        if (!session) {
            window.location.replace('login.html');
            return;
        }
        doc.querySelectorAll('[data-profile]').forEach(function (cell) {
            var key = cell.getAttribute('data-profile');
            if (key === 'phone') {
                cell.textContent = session.phone ? session.phone : 'не указан';
            } else if (key === 'created') {
                cell.textContent = session.created;
            } else {
                cell.textContent = session[key] || '';
            }
        });

        var messagesBody = doc.getElementById('messagesBody');
        if (messagesBody) {
            var stored = getMessages().filter(function (m) { return m.email === session.email; });
            var rows = session.demo ? stored.concat(MESSAGES_SEED) : stored;
            if (rows.length === 0) {
                messagesBody.innerHTML = '<tr><td colspan="3" class="text-muted">Обращений пока нет. '
                    + 'Отправьте первое сообщение через форму '
                    + '<a href="feedback.html">обратной связи</a>.</td></tr>';
            } else {
                messagesBody.innerHTML = rows.map(function (m) {
                    return '<tr><td class="text-nowrap">' + escapeHtml(m.date) + '</td>'
                        + '<td class="fw-semibold">' + escapeHtml(m.subject) + '</td>'
                        + '<td>' + escapeHtml(truncate(m.body, 90)) + '</td></tr>';
                }).join('');
            }
        }

        var appointmentsBody = doc.getElementById('appointmentsBody');
        if (appointmentsBody) {
            var storedAppointments = getAppointments().filter(function (a) { return a.email === session.email; });
            var appointmentRows = session.demo ? storedAppointments.concat(APPOINTMENTS_SEED) : storedAppointments;
            if (appointmentRows.length === 0) {
                appointmentsBody.innerHTML = '<tr><td colspan="4" class="text-muted">Записей на приём нет. '
                    + 'Выберите удобную дату на странице '
                    + '<a href="appointment.html">записи на приём</a>.</td></tr>';
            } else {
                appointmentsBody.innerHTML = appointmentRows.map(function (a) {
                    return '<tr><td class="text-nowrap">' + escapeHtml(a.date) + '</td>'
                        + '<td class="fw-semibold">' + escapeHtml(a.topic) + '</td>'
                        + '<td>' + escapeHtml(truncate(a.comment, 60)) + '</td>'
                        + '<td><span class="status-pill">Принята</span></td></tr>';
                }).join('');
            }
        }
    }

    /* ---------- Формы ---------- */
    function bindForms() {
        doc.querySelectorAll('form[data-static-form]').forEach(function (form) {
            form.addEventListener('submit', function (event) {
                if (!form.checkValidity()) {
                    event.preventDefault();
                    form.classList.add('was-validated');
                    return;
                }
                event.preventDefault();
                var kind = form.getAttribute('data-static-form');
                if (kind === 'login') { handleLogin(form); }
                else if (kind === 'register') { handleRegister(form); }
                else if (kind === 'restore') { handleRestore(form); }
                else if (kind === 'feedback') { handleFeedback(form); }
                else if (kind === 'appointment') { handleAppointment(form); }
            });
        });
    }

    function handleLogin(form) {
        var email = (form.querySelector('#email') || {}).value || '';
        var password = (form.querySelector('#password') || {}).value || '';
        email = email.trim().toLowerCase();
        if (email === DEMO_PROFILE.email && password === DEMO_PASSWORD) {
            setSession(DEMO_PROFILE);
        } else {
            var found = null;
            getUsers().forEach(function (u) {
                if (u.email.toLowerCase() === email && u.password === password) { found = u; }
            });
            if (!found) {
                showFlash('danger', 'Неверный адрес электронной почты или пароль.');
                return;
            }
            setSession({
                fio: found.fio, email: found.email, phone: found.phone,
                created: found.created, demo: false
            });
        }
        setPendingFlash('success', 'Вы вошли в личный кабинет. Добро пожаловать!');
        window.location.replace('cabinet.html');
    }

    function handleRegister(form) {
        var fio = (form.querySelector('#fio') || {}).value || '';
        var email = ((form.querySelector('#email') || {}).value || '').trim().toLowerCase();
        var phone = ((form.querySelector('#phone') || {}).value || '').trim();
        var password = (form.querySelector('#password') || {}).value || '';
        var confirm = (form.querySelector('#password_confirm') || {}).value || '';
        var agreement = form.querySelector('#agreement') && form.querySelector('#agreement').checked;

        if (fio.trim().length < 3) { showFlash('danger', 'Укажите фамилию, имя и отчество полностью.'); return; }
        if (password.length < 8) { showFlash('danger', 'Пароль должен содержать не менее 8 символов.'); return; }
        if (password !== confirm) { showFlash('danger', 'Пароли не совпадают.'); return; }
        if (!agreement) { showFlash('danger', 'Требуется согласие на обработку персональных данных.'); return; }

        var users = getUsers();
        if (email === DEMO_PROFILE.email || users.some(function (u) { return u.email.toLowerCase() === email; })) {
            showFlash('danger', 'Пользователь с таким адресом электронной почты уже зарегистрирован.');
            return;
        }
        users.push({ fio: fio.trim(), email: email, phone: phone, password: password, created: todayDmy() });
        saveUsers(users);
        setSession({ fio: fio.trim(), email: email, phone: phone, created: todayDmy(), demo: false });
        setPendingFlash('success', 'Личный кабинет создан. Добро пожаловать!');
        window.location.replace('cabinet.html');
    }

    function handleRestore(form) {
        var email = ((form.querySelector('#email') || {}).value || '').trim();
        form.style.display = 'none';
        showFlash('success', 'Инструкция по восстановлению пароля отправлена на адрес ' + email
            + '. Если письмо не пришло, обратитесь в офис управляющей компании по телефону +7 (391) 288-30-90.');
    }

    function handleFeedback(form) {
        var name = ((form.querySelector('#name') || {}).value || '').trim();
        var email = ((form.querySelector('#email') || {}).value || '').trim();
        var subject = ((form.querySelector('#subject') || {}).value || '').trim();
        var body = ((form.querySelector('#body') || {}).value || '').trim();
        if (subject.length < 3) { showFlash('danger', 'Укажите тему обращения.'); return; }
        if (body.length < 10) { showFlash('danger', 'Опишите обращение подробнее (не менее 10 символов).'); return; }

        var messages = getMessages();
        messages.unshift({ date: todayDmy(), subject: subject, body: body, email: email, name: name });
        saveMessages(messages);
        showFlash('success', 'Обращение зарегистрировано. Ответ будет направлен на адрес ' + email + '.');
        form.reset();
        form.classList.remove('was-validated');
    }

    function handleAppointment(form) {
        var name = ((form.querySelector('#name') || {}).value || '').trim();
        var phone = ((form.querySelector('#phone') || {}).value || '').trim();
        var date = (form.querySelector('#preferred_date') || {}).value || '';
        var topic = ((form.querySelector('#topic') || {}).value || '').trim();
        var comment = ((form.querySelector('#comment') || {}).value || '').trim();
        if (topic.length < 3) { showFlash('danger', 'Укажите тему приёма.'); return; }

        var dateParts = date.split('-');
        var dateDmy = dateParts.length === 3
            ? dateParts[2] + '.' + dateParts[1] + '.' + dateParts[0]
            : date;

        var appointments = getAppointments();
        appointments.unshift({ date: dateDmy, topic: topic, comment: comment, email: getSession() ? getSession().email : '', name: name, phone: phone });
        saveAppointments(appointments);
        showFlash('success', 'Заявка на приём принята. Сотрудник свяжется с вами для подтверждения времени.');
        form.reset();
        form.classList.remove('was-validated');
    }

    /* ---------- Предзаполнение форм из профиля ---------- */
    function prefillForms() {
        var session = getSession();
        if (!session) { return; }
        ['name', 'email', 'phone'].forEach(function (id) {
            var input = doc.getElementById(id);
            if (input && !input.value) {
                input.value = session[id === 'name' ? 'fio' : id] || '';
            }
        });
    }

    /* ---------- Запуск ---------- */
    doc.addEventListener('DOMContentLoaded', function () {
        updateAuthLinks();
        bindForms();
        var pending = takePendingFlash();
        if (pending) { showFlash(pending.type, pending.message); }

        var page = doc.body.getAttribute('data-static-page') || '';
        if (page === 'cabinet') { renderCabinet(); }
        if (page === 'feedback' || page === 'appointment') { prefillForms(); }
    });
})();
