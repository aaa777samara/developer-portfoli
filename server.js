require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Resend } = require('resend');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Инициализация Resend
const resend = new Resend(process.env.RESEND_API_KEY);

// Инициализация OpenAI (проверяем наличие ключа)
let openai = null;
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'OpenAITestKey001') {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
} else {
  console.warn('⚠️ OpenAI API key не задан или используется тестовый. AI-функции будут заглушкой.');
}

// Вспомогательная функция отправки письма
async function sendEmail(to, subject, html) {
  try {
    const data = await resend.emails.send({
      from: 'onboarding@resend.dev', // или ваш подтверждённый домен
      to: to,
      subject: subject,
      html: html,
    });
    return { success: true, data };
  } catch (error) {
    console.error('Resend error:', error);
    return { success: false, error: error.message };
  }
}

// Маршрут для отправки формы
app.post('/api/contact', async (req, res) => {
  const { name, phone, email, message } = req.body;

  // Простая валидация
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: 'Заполните имя, email и комментарий' });
  }

  // Письмо владельцу
  const ownerHtml = `
    <h2>Новое сообщение с сайта</h2>
    <p><strong>Имя:</strong> ${name}</p>
    <p><strong>Телефон:</strong> ${phone || 'не указан'}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Комментарий:</strong><br>${message}</p>
  `;

  // Письмо пользователю
  const userHtml = `
    <h2>Спасибо за обращение, ${name}!</h2>
    <p>Я получил ваше сообщение и отвечу в ближайшее время.</p>
    <p><strong>Ваше сообщение:</strong><br>${message}</p>
    <p>С уважением,<br>Ваш разработчик</p>
  `;

  // Отправляем два письма параллельно
  const [ownerResult, userResult] = await Promise.all([
    sendEmail(process.env.OWNER_EMAIL, 'Новое сообщение с лендинга', ownerHtml),
    sendEmail(email, 'Копия вашего сообщения', userHtml)
  ]);

  if (ownerResult.success && userResult.success) {
    return res.json({ success: true, message: 'Сообщение отправлено' });
  } else {
    return res.status(500).json({ 
      success: false, 
      message: 'Ошибка при отправке писем. Попробуйте позже.',
      details: { owner: ownerResult.error, user: userResult.error }
    });
  }
});

// AI-маршрут (генерация совета или улучшение текста)
app.post('/api/ai-assist', async (req, res) => {
  const { text } = req.body;
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Нет текста для обработки' });
  }

  // Если OpenAI не инициализирован – возвращаем заглушку
  if (!openai) {
    return res.json({ 
      success: true, 
      suggestion: `[ДЕМО] Вы написали: "${text}". Для реальной AI-помощи укажите действующий OpenAI API ключ.` 
    });
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: 'Ты помощник разработчика. Помоги улучшить текст сообщения для обратной связи.' },
        { role: 'user', content: `Улучши этот текст: "${text}"` }
      ],
      max_tokens: 150,
      temperature: 0.7,
    });
    const suggestion = completion.choices[0].message.content;
    res.json({ success: true, suggestion });
  } catch (error) {
    console.error('OpenAI error:', error);
    res.status(500).json({ success: false, message: 'Ошибка AI-сервиса' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});