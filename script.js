// Ждём загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactForm');
    const aiBtn = document.getElementById('aiAssistBtn');
    const submitBtn = document.getElementById('submitBtn');
    const messageField = document.getElementById('message');
    const formStatus = document.getElementById('formStatus');

    // Функция показа статуса
    function showStatus(message, type) {
        formStatus.textContent = message;
        formStatus.className = `form-status ${type}`;
        setTimeout(() => {
            if (formStatus.className.includes('success') || formStatus.className.includes('error')) {
                formStatus.style.display = 'none';
                formStatus.className = 'form-status';
                formStatus.textContent = '';
            }
        }, 5000);
    }

    // Валидация на клиенте
    function validateForm() {
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const message = messageField.value.trim();
        let isValid = true;

        // Сброс ошибок
        document.querySelectorAll('.error-message').forEach(el => el.style.display = 'none');

        if (!name) {
            document.querySelector('[data-for="name"]').textContent = 'Введите имя';
            document.querySelector('[data-for="name"]').style.display = 'block';
            isValid = false;
        }
        if (!email) {
            document.querySelector('[data-for="email"]').textContent = 'Введите email';
            document.querySelector('[data-for="email"]').style.display = 'block';
            isValid = false;
        } else if (!/^\S+@\S+\.\S+$/.test(email)) {
            document.querySelector('[data-for="email"]').textContent = 'Некорректный email';
            document.querySelector('[data-for="email"]').style.display = 'block';
            isValid = false;
        }
        if (!message) {
            document.querySelector('[data-for="message"]').textContent = 'Введите сообщение';
            document.querySelector('[data-for="message"]').style.display = 'block';
            isValid = false;
        }
        return isValid;
    }

    // Отправка формы
    async function submitForm(event) {
        event.preventDefault();
        if (!validateForm()) return;

        const formData = {
            name: document.getElementById('name').value.trim(),
            phone: document.getElementById('phone').value.trim(),
            email: document.getElementById('email').value.trim(),
            message: messageField.value.trim()
        };

        // UI состояние загрузки
        submitBtn.disabled = true;
        aiBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        formStatus.style.display = 'none';

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await response.json();
            if (response.ok && data.success) {
                showStatus('Сообщение отправлено! Скоро свяжусь с вами.', 'success');
                form.reset();
            } else {
                showStatus(data.message || 'Ошибка отправки. Попробуйте позже.', 'error');
            }
        } catch (error) {
            showStatus('Ошибка сети. Проверьте соединение.', 'error');
        } finally {
            submitBtn.disabled = false;
            aiBtn.disabled = false;
            submitBtn.textContent = 'Отправить сообщение';
        }
    }

    // AI-помощник (улучшение текста)
    async function aiAssist() {
        const text = messageField.value.trim();
        if (!text) {
            showStatus('Сначала напишите комментарий для улучшения', 'error');
            return;
        }

        aiBtn.disabled = true;
        aiBtn.textContent = 'AI думает...';

        try {
            const response = await fetch('/api/ai-assist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });
            const data = await response.json();
            if (response.ok && data.success) {
                // Показываем предложение и предлагаем заменить
                const newText = data.suggestion;
                if (confirm(`AI предлагает улучшенный текст:\n\n${newText}\n\nЗаменить?`)) {
                    messageField.value = newText;
                }
                showStatus('AI-помощь получена', 'success');
            } else {
                showStatus(data.message || 'Ошибка AI-сервиса', 'error');
            }
        } catch (error) {
            showStatus('Ошибка при обращении к AI', 'error');
        } finally {
            aiBtn.disabled = false;
            aiBtn.textContent = '✨ AI-помощник (улучшить текст)';
        }
    }

    form.addEventListener('submit', submitForm);
    aiBtn.addEventListener('click', aiAssist);
});