// =====================
// LOW TIDE FINAL FRONTEND
// =====================

const chatInput = document.getElementById('chat-input');
const chatSend = document.getElementById('chat-send');
const chatMessages = document.getElementById('chat-messages');
const bottleMessages = document.getElementById('bottle-messages');
const throwBottle = document.getElementById('throw-bottle');
const pollsContainer = document.getElementById('polls-container');

let username = prompt("Enter your username:") || "Anonymous";

// ===== Admin setup =====
let isAdmin = false;
const adminPassword = "LowTideBoss123";
const passwordAttempt = prompt("Enter admin password (leave blank if normal user):");
if (passwordAttempt === adminPassword) {
    isAdmin = true;
    alert("Admin access granted 🚀");
    showAdminPanel();
}

function showAdminPanel() {
    const adminDiv = document.createElement("div");
    adminDiv.id = "admin-panel";
    adminDiv.innerHTML = `
        <h2>Admin Panel 🛡️</h2>
        <button id="clear-chat">Clear Chat</button>
        <button id="clear-bottles">Clear Bottles</button>
        <button id="clear-polls">Clear Polls</button>
    `;
    document.getElementById("app").prepend(adminDiv);

    document.getElementById("clear-chat").onclick = () => {
        chatMessages.innerHTML = "";
        broadcast({type: "admin-clear", target: "chat"});
    };
    document.getElementById("clear-bottles").onclick = () => {
        bottleMessages.innerHTML = "";
        broadcast({type: "admin-clear", target: "bottles"});
    };
    document.getElementById("clear-polls").onclick = () => {
        pollsContainer.innerHTML = "";
        broadcast({type: "admin-clear", target: "polls"});
    };
}

// ===== WebRTC P2P setup =====
let pc = new RTCPeerConnection();
let dc = pc.createDataChannel("lowtide");
dc.onopen = () => console.log("P2P Channel Open 🚀");
dc.onmessage = (e) => handleData(JSON.parse(e.data));

pc.ondatachannel = (event) => {
    dc = event.channel;
    dc.onmessage = (e) => handleData(JSON.parse(e.data));
};

// Minimal signaling (demo in-browser)
let roomState = [];
async function startConnection() {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    roomState.push({sdp: offer});
}
startConnection();

// ===== Chat =====
chatSend.onclick = () => {
    const msg = chatInput.value;
    if (!msg) return;
    displayChat(username, msg);
    broadcast({type: "chat", user: username, message: msg});
    chatInput.value = "";
};
function displayChat(user, msg) {
    const el = document.createElement('div');
    el.textContent = `${user}: ${msg}`;
    chatMessages.appendChild(el);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ===== Bottles =====
throwBottle.onclick = () => {
    const msg = prompt("Message in your bottle:");
    if (!msg) return;
    displayBottle(username, msg);
    broadcast({type: "bottle", user: username, message: msg});
};
function displayBottle(user, msg) {
    const el = document.createElement('div');
    el.textContent = `🧴 ${user}: ${msg}`;
    el.classList.add('bottle');
    el.style.left = Math.random() * (window.innerWidth - 100) + "px";
    bottleMessages.appendChild(el);
    setTimeout(() => el.remove(), 5000);
}

// ===== Polls =====
document.getElementById('create-poll').onclick = () => {
    const question = prompt("Poll Question?");
    if (!question) return;
    const options = prompt("Comma separated options?").split(",");
    const poll = {id: Date.now(), question, options: options.map(o => ({text: o, votes: 0}))};
    renderPoll(poll);
    broadcast({type: "poll", poll});
};
function renderPoll(poll) {
    const container = document.createElement('div');
    container.classList.add("poll");
    container.innerHTML = `<h3>${poll.question}</h3>`;
    poll.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.textContent = `${opt.text} (${opt.votes})`;
        btn.onclick = () => {
            opt.votes++;
            btn.textContent = `${opt.text} (${opt.votes})`;
            broadcast({type: "poll", poll});
        };
        container.appendChild(btn);
    });
    pollsContainer.appendChild(container);
}

// ===== Broadcast Helper =====
function broadcast(obj) {
    if (dc.readyState === "open") dc.send(JSON.stringify(obj));
}

// ===== Handle Incoming Data =====
function handleData(obj) {
    if (obj.type === "chat") displayChat(obj.user, obj.message);
    if (obj.type === "bottle") displayBottle(obj.user, obj.message);
    if (obj.type === "poll") renderPoll(obj.poll);

    if (obj.type === "admin-clear") {
        if (obj.target === "chat") chatMessages.innerHTML = "";
        if (obj.target === "bottles") bottleMessages.innerHTML = "";
        if (obj.target === "polls") pollsContainer.innerHTML = "";
    }
}
