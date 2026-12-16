
const API = "https://api.telegram.org";

const DEFAULTS = {
  lang: "ru",
  digits: true,
  underscore: true,
  digitCount: 2,
  length: 12,
  generated: 0
};

const TEXT = {
  ru: {
    title: "USHuntBot",
    subtitle: "Генератор Telegram username",
    generate: "Сгенерировать username",
    settings: "Настройки",
    language: "Язык",
    help: "Помощь",
    home: "Главное меню",
    back: "Назад",
    again: "Ещё вариант",
    result: "Ваш новый username",
    generated: "Сгенерировано за сеанс",
    filters: "ФИЛЬТРЫ",
    digits: "Цифры",
    underscore: "Нижнее подчёркивание",
    digitCount: "Количество цифр",
    length: "Длина username",
    enabled: "Включено",
    disabled: "Выключено",
    on: "✓",
    off: "✕",
    languageTitle: "Выберите язык",
    russian: "Русский",
    english: "English",
    helpText: "Настраивайте длину и символы username. Генератор создаёт варианты, но не проверяет их доступность в Telegram.",
    impossible: "Невозможно создать username с такими настройками. Уменьшите количество цифр или увеличьте длину.",
    note: "Доступность username не проверена."
  },
  en: {
    title: "USHuntBot",
    subtitle: "Telegram username generator",
    generate: "Generate username",
    settings: "Settings",
    language: "Language",
    help: "Help",
    home: "Main menu",
    back: "Back",
    again: "Another username",
    result: "Your new username",
    generated: "Generated this session",
    filters: "FILTERS",
    digits: "Numbers",
    underscore: "Underscore",
    digitCount: "Number of digits",
    length: "Username length",
    enabled: "Enabled",
    disabled: "Disabled",
    on: "✓",
    off: "✕",
    languageTitle: "Choose language",
    russian: "Русский",
    english: "English",
    helpText: "Adjust username length and characters. The generator creates ideas but does not check Telegram availability.",
    impossible: "Cannot generate a username with these settings. Reduce the number of digits or increase the length.",
    note: "Username availability has not been checked."
  }
};

async function tg(env, method, data) {
  const response = await fetch(`${API}/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  return response.json();
}

function stateFrom(data) {
  const p = data.split("|");
  if (p.length !== 7) return { ...DEFAULTS };

  return {
    lang: p[1] === "en" ? "en" : "ru",
    digits: p[2] === "1",
    underscore: p[3] === "1",
    digitCount: Math.max(0, Math.min(9, Number(p[4]) || 0)),
    length: Math.max(5, Math.min(32, Number(p[5]) || 12)),
    generated: Math.max(0, Number(p[6]) || 0)
  };
}

function pack(action, s) {
  return [
    action,
    s.lang,
    s.digits ? 1 : 0,
    s.underscore ? 1 : 0,
    s.digitCount,
    s.length,
    s.generated
  ].join("|");
}

function button(label, action, s) {
  return { text: label, callback_data: pack(action, s) };
}

function keyboard(rows) {
  return { inline_keyboard: rows };
}

function mainKeyboard(s) {
  const t = TEXT[s.lang];
  return keyboard([
    [button(t.generate, "gen", s)],
    [button(t.settings, "settings", s)],
    [
      button(t.language, "language", s),
      button(t.help, "help", s)
    ]
  ]);
}

function settingsKeyboard(s) {
  const t = TEXT[s.lang];
  const mark = (v) => v ? t.on : t.off;

  return keyboard([
    [button(`${mark(s.digits)} ${t.digits}`, "digits", s)],
    [button(`${mark(s.underscore)} ${t.underscore}`, "underscore", s)],
    [
      button("−", "digitminus", s),
      { text: `${t.digitCount} ${s.digits ? s.digitCount : "—"}`, callback_data: pack("settings", s) },
      button("+", "digitplus", s)
    ],
    [
      button("−", "lenminus", s),
      { text: `${t.length} ${s.length}`, callback_data: pack("settings", s) },
      button("+", "lenplus", s)
    ],
    [button(t.back, "home", s)]
  ]);
}

function languageKeyboard(s) {
  const t = TEXT[s.lang];
  return keyboard([
    [button(t.russian, "ru", s)],
    [button(t.english, "en", s)],
    [button(t.back, "home", s)]
  ]);
}

function generateUsername(s) {
  const count = s.digits ? s.digitCount : 0;
  const underscoreCount = s.underscore ? 1 : 0;

  if (count + underscoreCount > s.length - 2) {
    return null;
  }

  const chars = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const result = Array(s.length).fill("");

  result[0] = chars[Math.floor(Math.random() * chars.length)];

  const positions = [];
  for (let i = 1; i < s.length; i++) positions.push(i);

  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  const digitPositions = positions.slice(0, count);
  const used = new Set(digitPositions);

  for (const pos of digitPositions) {
    result[pos] = numbers[Math.floor(Math.random() * numbers.length)];
  }

  if (underscoreCount) {
    const available = positions.filter(pos =>
      !used.has(pos) &&
      pos !== s.length - 1 &&
      result[pos - 1] !== "_"
    );

    if (available.length) {
      const pos = available[Math.floor(Math.random() * available.length)];
      result[pos] = "_";
      used.add(pos);
    }
  }

  for (let i = 1; i < result.length; i++) {
    if (!result[i]) {
      result[i] = chars[Math.floor(Math.random() * chars.length)];
    }
  }

  return "@" + result.join("");
}

async function show(env, chatId, messageId, text, replyMarkup) {
  const data = {
    chat_id: chatId,
    message_id: messageId,
    text,
    reply_markup: replyMarkup
  };

  const result = await tg(env, "editMessageText", data);

  if (!result.ok && !String(result.description).includes("message is not modified")) {
    throw new Error(result.description || "Telegram edit failed");
  }
}

async function handleCallback(query, env) {
  const [action] = query.data.split("|");
  const s = stateFrom(query.data);
  const t = TEXT[s.lang];
  const chatId = query.message.chat.id;
  const messageId = query.message.message_id;

  await tg(env, "answerCallbackQuery", {
    callback_query_id: query.id
  });

  if (action === "home") {
    await show(env, chatId, messageId,
      `${t.title}\n\n${t.subtitle}\n\nВыберите действие:`,
      mainKeyboard(s));
    return;
  }

  if (action === "settings") {
    await show(env, chatId, messageId,
      `${t.title}\n\n${t.filters}\n\n${t.digits}: ${s.digits ? t.enabled : t.disabled}\n${t.underscore}: ${s.underscore ? t.enabled : t.disabled}\n${t.digitCount}: ${s.digits ? s.digitCount : "—"}\n${t.length}: ${s.length}`,
      settingsKeyboard(s));
    return;
  }

  if (action === "digits") s.digits = !s.digits;
  if (action === "underscore") s.underscore = !s.underscore;
  if (action === "digitplus") s.digitCount = Math.min(9, s.digitCount + 1);
  if (action === "digitminus") s.digitCount = Math.max(0, s.digitCount - 1);
  if (action === "lenplus") s.length = Math.min(32, s.length + 1);
  if (action === "lenminus") s.length = Math.max(5, s.length - 1);

  if (["digits", "underscore", "digitplus", "digitminus", "lenplus", "lenminus"].includes(action)) {
    await show(env, chatId, messageId,
      `${t.title}\n\n${t.filters}\n\n${t.digits}: ${s.digits ? t.enabled : t.disabled}\n${t.underscore}: ${s.underscore ? t.enabled : t.disabled}\n${t.digitCount}: ${s.digits ? s.digitCount : "—"}\n${t.length}: ${s.length}`,
      settingsKeyboard(s));
    return;
  }

  if (action === "language") {
    await show(env, chatId, messageId, t.languageTitle, languageKeyboard(s));
    return;
  }

  if (action === "ru" || action === "en") {
    s.lang = action;
    const nt = TEXT[s.lang];
    await show(env, chatId, messageId,
      `${nt.title}\n\n${nt.subtitle}\n\n${nt.languageTitle}`,
      mainKeyboard(s));
    return;
  }

  if (action === "help") {
    await show(env, chatId, messageId,
      `${t.title}\n\n${t.helpText}`,
      keyboard([[button(t.back, "home", s)]]));
    return;
  }

  if (action === "gen") {
    const username = generateUsername(s);

    if (!username) {
      await show(env, chatId, messageId,
        `${t.title}\n\n${t.impossible}`,
        keyboard([
          [button(t.settings, "settings", s)],
          [button(t.home, "home", s)]
        ]));
      return;
    }

    s.generated += 1;

    await show(env, chatId, messageId,
      `${t.title}\n\n${t.result}:\n\n${username}\n\n${t.note}\n\n${t.generated}: ${s.generated}`,
      keyboard([
        [button(t.again, "gen", s)],
        [button(t.settings, "settings", s)],
        [button(t.home, "home", s)]
      ]));
  }
}

async function handleUpdate(update, env) {
  if (update.callback_query) {
    await handleCallback(update.callback_query, env);
    return;
  }

  if (!update.message) return;

  const chatId = update.message.chat.id;
  const text = update.message.text || "";

  if (text === "/start" || text === "/menu") {
    const s = { ...DEFAULTS };
    await tg(env, "sendMessage", {
      chat_id: chatId,
      text: `${TEXT.ru.title}\n\n${TEXT.ru.subtitle}\n\nВыберите действие:`,
      reply_markup: mainKeyboard(s)
    });
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response("USHuntBot is running.");
    }

    if (!env.BOT_TOKEN) {
      return new Response("BOT_TOKEN is missing", { status: 500 });
    }

    if (
      env.BOT_WEBHOOK_SECRET &&
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.BOT_WEBHOOK_SECRET
    ) {
      return new Response("Unauthorized", { status: 401 });
    }

    try {
      const update = await request.json();
      await handleUpdate(update, env);
      return new Response("OK");
    } catch (error) {
      return new Response("Internal error", { status: 500 });
    }
  }
};
