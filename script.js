// DOM Elements
const initBtn = document.getElementById('initialize-btn');
const usernameInput = document.getElementById('username-input');
const userSetup = document.querySelector('.user-setup');
const connectionPanel = document.getElementById('connection-panel');
const myIdDisplay = document.getElementById('my-id-display');
const copyIdBtn = document.getElementById('copy-id-btn');
const peerIdInput = document.getElementById('peer-id-input');
const connectBtn = document.getElementById('connect-btn');
const chatTitle = document.getElementById('chat-title');
const chatSubtitle = document.getElementById('chat-subtitle');
const inputArea = document.getElementById('input-area');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const chatForm = document.getElementById('chat-form');
const messagesContainer = document.getElementById('messages-container');

let myUsername = '';
let peer = null;
let currentConnection = null;
let peerUsername = 'Friend';

// Initialize Peer
initBtn.addEventListener('click', () => {
    const name = usernameInput.value.trim();
    if (name) {
        myUsername = name;
        userSetup.style.display = 'none';
        connectionPanel.style.display = 'block';

        addSystemMessage(`Initializing connection...`);

        peer = new Peer(); // Free public PeerServer

        peer.on('open', (id) => {
            myIdDisplay.textContent = id;
            addSystemMessage(`Ready! Share your ID to receive connections or enter a friend's ID to connect.`);
        });

        // Handle incoming connections
        peer.on('connection', (conn) => {
            if (currentConnection) {
                // already connected to someone else, reject
                conn.close();
                return;
            }
            setupConnection(conn);
        });

        peer.on('error', (err) => {
            addSystemMessage(`Error: ${err.type}`);
        });
    }
});

// Allow enter to initialize
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        initBtn.click();
    }
});

// Allow enter to connect
peerIdInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        connectBtn.click();
    }
});

copyIdBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(myIdDisplay.textContent).then(() => {
        const originalText = copyIdBtn.textContent;
        copyIdBtn.textContent = 'Copied!';
        setTimeout(() => copyIdBtn.textContent = originalText, 2000);
    });
});

// Connect to a peer
connectBtn.addEventListener('click', () => {
    const targetId = peerIdInput.value.trim();
    if (targetId && peer) {
        addSystemMessage(`Connecting to ${targetId}...`);
        const conn = peer.connect(targetId);
        setupConnection(conn);
    }
});

function setupConnection(conn) {
    currentConnection = conn;

    conn.on('open', () => {
        // Send our username first
        conn.send({ type: 'init', username: myUsername });

        // UI Updates for connection established
        chatTitle.textContent = `Connected`;
        chatSubtitle.textContent = `Secure P2P Chat`;

        inputArea.style.opacity = '1';
        inputArea.style.pointerEvents = 'auto';
        messageInput.disabled = false;
        sendBtn.disabled = false;

        addSystemMessage(`Connected to peer!`);
    });

    conn.on('data', (data) => {
        if (data.type === 'init') {
            peerUsername = data.username || 'Friend';
            chatTitle.textContent = peerUsername;
            addSystemMessage(`${peerUsername} joined the chat`);
        } else if (data.type === 'msg') {
            addMessage(peerUsername, data.text, data.time, false);
        }
    });

    conn.on('close', () => {
        addSystemMessage(`Connection closed.`);
        resetChatUI();
    });
}

function resetChatUI() {
    currentConnection = null;
    chatTitle.textContent = 'Not Connected';
    chatSubtitle.textContent = 'Waiting for connection...';
    inputArea.style.opacity = '0.5';
    inputArea.style.pointerEvents = 'none';
    messageInput.disabled = true;
    sendBtn.disabled = true;
    peerUsername = 'Friend';
}

// Send message
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (messageInput.value.trim() && currentConnection && currentConnection.open) {
        const msgText = messageInput.value.trim();
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        addMessage(myUsername, msgText, time, true);

        currentConnection.send({
            type: 'msg',
            text: msgText,
            time: time
        });

        messageInput.value = '';
    }
});

// Helpers
function addMessage(user, text, time, isMine) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    msgDiv.classList.add(isMine ? 'message-user' : 'message-other');

    msgDiv.innerHTML = `
        <div class="message-sender">${user}</div>
        <div class="message-bubble">
            ${escapeHTML(text)}
            <span class="message-time">${time}</span>
        </div>
    `;

    messagesContainer.appendChild(msgDiv);
    scrollToBottom();
}

function addSystemMessage(text) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', 'system-message');
    msgDiv.innerHTML = `<span>${escapeHTML(text)}</span>`;

    messagesContainer.appendChild(msgDiv);
    scrollToBottom();
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag])
    );
}
