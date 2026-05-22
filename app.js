const appShell = document.querySelector(".app-shell");
const chatList = document.querySelector("#chatList");
const messagesEl = document.querySelector("#messages");
const activeName = document.querySelector("#activeName");
const activeStatus = document.querySelector("#activeStatus");
const activeAvatar = document.querySelector("#activeAvatar");
const composer = document.querySelector("#composer");
const messageInput = document.querySelector("#messageInput");
const chatSearch = document.querySelector("#chatSearch");
const themeToggle = document.querySelector("#themeToggle");
const clearChat = document.querySelector("#clearChat");
const backButton = document.querySelector("#backButton");
const quickReply = document.querySelector("#quickReply");
const newContactButton = document.querySelector("#newContactButton");
const contactForm = document.querySelector("#contactForm");
const contactName = document.querySelector("#contactName");
const contactNumber = document.querySelector("#contactNumber");
const cancelContact = document.querySelector("#cancelContact");

const STORAGE_KEY = "pulse-chat-data";
const ACTIVE_CHAT_KEY = "pulse-chat-active";
let serverMode = false;

const botReplies = [
  "Got it. I am on the same page.",
  "That sounds good. What should we decide next?",
  "Nice. I can help shape that into a plan.",
  "I like the direction. Send me one more detail.",
  "Understood. Let us keep it moving.",
];

const defaultChats = [
  {
    id: "maya",
    name: "Maya Chen",
    phone: "+1 555 0101",
    status: "Online",
    color: "#0f7b7c",
    messages: [
      { from: "received", text: "Morning! Did you see the launch notes?", at: "9:12 AM" },
      { from: "sent", text: "Yes. The dashboard updates look ready.", at: "9:14 AM" },
    ],
  },
  {
    id: "team",
    name: "Product Team",
    phone: "Group chat",
    status: "4 members active",
    color: "#6f5fdd",
    messages: [
      { from: "received", text: "Design review is moved to 3 PM.", at: "8:47 AM" },
      { from: "sent", text: "Perfect, I will bring the prototype.", at: "8:50 AM" },
    ],
  },
  {
    id: "devon",
    name: "Devon Lee",
    phone: "+1 555 0102",
    status: "Last seen 20m ago",
    color: "#c04f31",
    messages: [
      { from: "received", text: "Can you check the copy on the invite?", at: "Yesterday" },
    ],
  },
  {
    id: "support",
    name: "Support Desk",
    phone: "+1 555 0103",
    status: "Usually replies in minutes",
    color: "#2774ae",
    messages: [
      { from: "received", text: "Your workspace backup has completed.", at: "Mon" },
    ],
  },
];

let chats = loadChats();
let activeChatId = localStorage.getItem(ACTIVE_CHAT_KEY) || chats[0].id;
let typingTimer;

function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) && saved.length ? saved : defaultChats;
  } catch {
    return defaultChats;
  }
}

function saveChats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  localStorage.setItem(ACTIVE_CHAT_KEY, activeChatId);
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
}

function applyServerState(state) {
  if (!Array.isArray(state.chats) || !state.chats.length) return;
  chats = state.chats;
  if (!chats.some((chat) => chat.id === activeChatId)) activeChatId = chats[0].id;
  saveChats();
  renderChatList();
  renderMessages();
}

async function syncFromServer() {
  try {
    const state = await apiRequest("/api/state");
    serverMode = true;
    applyServerState(state);
    connectLiveUpdates();
  } catch {
    serverMode = false;
  }
}

function connectLiveUpdates() {
  if (!("EventSource" in window)) return;
  const events = new EventSource("/api/events");
  events.onmessage = (event) => {
    applyServerState(JSON.parse(event.data));
  };
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function currentTime() {
  return new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" }).format(new Date());
}

function getActiveChat() {
  return chats.find((chat) => chat.id === activeChatId) || chats[0];
}

function renderChatList() {
  const query = chatSearch.value.trim().toLowerCase();
  const visibleChats = chats.filter((chat) => {
    const phone = chat.phone || "";
    return chat.name.toLowerCase().includes(query) || phone.toLowerCase().includes(query);
  });

  chatList.innerHTML = visibleChats
    .map((chat) => {
      const lastMessage = chat.messages.at(-1);
      return `
        <button class="chat-item ${chat.id === activeChatId ? "active" : ""}" type="button" data-chat-id="${chat.id}">
          <span class="avatar" style="background:${chat.color}">${initials(chat.name)}</span>
          <span class="chat-meta">
            <strong>${chat.name}</strong>
            <span class="message-preview">${chat.phone ? `${escapeHtml(chat.phone)} - ` : ""}${lastMessage ? escapeHtml(lastMessage.text) : "No messages yet"}</span>
          </span>
          <span class="chat-time">${lastMessage ? lastMessage.at : ""}</span>
        </button>
      `;
    })
    .join("");

  if (!visibleChats.length) {
    chatList.innerHTML = `<div class="empty-state">No chats found</div>`;
  }
}

function renderMessages() {
  const chat = getActiveChat();
  activeChatId = chat.id;
  activeName.textContent = chat.name;
  activeStatus.textContent = chat.phone ? `${chat.phone} - ${chat.status}` : chat.status;
  activeAvatar.textContent = initials(chat.name);
  activeAvatar.style.background = chat.color;

  messagesEl.innerHTML = chat.messages.length
    ? chat.messages
        .map(
          (message) => `
            <article class="message ${message.from}">
              <div class="bubble">${escapeHtml(message.text)}</div>
              <time>${message.at}</time>
            </article>
          `,
        )
        .join("")
    : `<div class="empty-state">Start the conversation</div>`;

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function setActiveChat(chatId) {
  activeChatId = chatId;
  saveChats();
  appShell.classList.add("chat-open");
  renderChatList();
  renderMessages();
  messageInput.focus();
}

async function addMessage(from, text) {
  const chat = getActiveChat();
  chat.messages.push({ from, text, at: currentTime() });
  saveChats();
  renderChatList();
  renderMessages();

  if (serverMode && from === "sent") {
    try {
      await apiRequest("/api/messages", {
        method: "POST",
        body: JSON.stringify({ chatId: chat.id, text }),
      });
    } catch {
      serverMode = false;
    }
  }
}

function showTypingThenReply() {
  window.clearTimeout(typingTimer);
  const typing = document.createElement("article");
  typing.className = "message received typing";
  typing.innerHTML = `<div class="bubble">...</div>`;
  messagesEl.append(typing);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  typingTimer = window.setTimeout(() => {
    typing.remove();
    const reply = botReplies[Math.floor(Math.random() * botReplies.length)];
    addMessage("received", reply);
  }, 850);
}

function autosizeInput() {
  messageInput.style.height = "auto";
  messageInput.style.height = `${messageInput.scrollHeight}px`;
}

chatList.addEventListener("click", (event) => {
  const item = event.target.closest(".chat-item");
  if (item) setActiveChat(item.dataset.chatId);
});

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  addMessage("sent", text);
  messageInput.value = "";
  autosizeInput();
});

messageInput.addEventListener("input", autosizeInput);

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    composer.requestSubmit();
  }
});

chatSearch.addEventListener("input", renderChatList);

themeToggle.addEventListener("click", () => {
  document.documentElement.classList.toggle("dark");
});

clearChat.addEventListener("click", async () => {
  const chat = getActiveChat();
  chat.messages = [];
  saveChats();
  renderChatList();
  renderMessages();

  if (serverMode) {
    try {
      await apiRequest("/api/clear", {
        method: "POST",
        body: JSON.stringify({ chatId: chat.id }),
      });
    } catch {
      serverMode = false;
    }
  }
});

backButton.addEventListener("click", () => {
  appShell.classList.remove("chat-open");
});

quickReply.addEventListener("click", () => {
  messageInput.value = "Sounds good, let us do it.";
  autosizeInput();
  messageInput.focus();
});

newContactButton.addEventListener("click", () => {
  contactForm.hidden = !contactForm.hidden;
  if (!contactForm.hidden) contactName.focus();
});

cancelContact.addEventListener("click", () => {
  contactForm.reset();
  contactForm.hidden = true;
});

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = contactName.value.trim();
  const phone = contactNumber.value.trim();
  if (!name || !phone) return;

  let newChat = {
    id: `friend-${Date.now()}`,
    name,
    phone,
    status: "Saved contact",
    color: "#0f7b7c",
    messages: [{ from: "received", text: `Contact saved: ${phone}`, at: currentTime() }],
  };

  if (serverMode) {
    try {
      newChat = await apiRequest("/api/contacts", {
        method: "POST",
        body: JSON.stringify({ name, phone }),
      });
    } catch {
      serverMode = false;
    }
  }

  if (!chats.some((chat) => chat.id === newChat.id)) chats.unshift(newChat);
  contactForm.reset();
  contactForm.hidden = true;
  setActiveChat(newChat.id);
});

renderChatList();
renderMessages();
syncFromServer();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Chrome blocks service workers on file pages. Use localhost or HTTPS to install.
    });
  });
}
