
const API = "https://api.telegram.org";

async function telegram(env, method, data) {
  const response = await fetch(`${API}/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  return response.json();
}

function menu() {
  return {
    inline_keyboard: [
      [{ text: "Generate username", callback_data: "generate" }],
      [{ text: "Rules and help", callback_data: "help" }]
    ]
  };
}

function generateUsername() {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const chars = letters + "0123456789_";
  const length = 5 + Math.floor(Math.random() * 8);

  let name = letters[Math.floor(Math.random() * letters.length)];

  for (let i = 1; i < length; i++) {
    name += chars[Math.floor(Math.random() * chars.length)];
  }

  if (name.endsWith("_")) {
    name = name.slice(0, -1) + "7";
  }

  return "@" + name;
}

async function handleUpdate(update, env) {
  if (update.message) {
    const chatId = update.message.chat.id;
    const text = update.message.text || "";

    if (text === "/start") {
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text:
          "USHuntBot\n\n" +
          "Telegram username generator.\n\n" +
          "Generate ideas for your next username.",
        reply_markup: menu()
      });
    } else {
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text: "Use the buttons below to generate a username.",
        reply_markup: menu()
      });
    }
  }

  if (update.callback_query) {
    const query = update.callback_query;
    const chatId = query.message.chat.id;

    await telegram(env, "answerCallbackQuery", {
      callback_query_id: query.id
    });

    if (query.data === "generate") {
      const username = generateUsername();

      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text:
          "Your generated username:\n\n" +
          username +
          "\n\nThis is only a generated idea. Availability is not verified.",
        reply_markup: menu()
      });
    }

    if (query.data === "help") {
      await telegram(env, "sendMessage", {
        chat_id: chatId,
        text:
          "Username rules:\n" +
          "• 5–32 characters\n" +
          "• Latin letters, numbers and underscores\n" +
          "• Availability is not checked yet.",
        reply_markup: menu()
      });
    }
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response("USHuntBot is running.");
    }

    if (!env.BOT_TOKEN) {
      return new Response("Bot token is not configured.", { status: 500 });
    }

    if (
      env.BOT_WEBHOOK_SECRET &&
      request.headers.get("X-Telegram-Bot-Api-Secret-Token") !==
        env.BOT_WEBHOOK_SECRET
    ) {
      return new Response("Unauthorized", { status: 401 });
    }

    try {
      const update = await request.json();
      await handleUpdate(update, env);
      return new Response("OK");
    } catch (error) {
      return new Response("Error", { status: 500 });
    }
  }
};
