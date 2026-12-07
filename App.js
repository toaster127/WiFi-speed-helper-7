const clientId = "u_" + Math.random().toString(36).slice(2, 9);
const localChannel = new BroadcastChannel("netpulse_audio_bus");

let socket = null;
let audioCtx = null;
let nodes = [];

function unlockAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function stopSounds() {
  nodes.forEach((n) => {
    try { n.stop(); } catch (_) {}
    try { n.disconnect(); } catch (_) {}
  });
  nodes = [];
}

function playSound(name) {
  if (name === "stop") {
    stopSounds();
    return;
  }

  const ctx = unlockAudio();
  const t = ctx.currentTime;

  if (name === "horn") {
    [440, 554.37, 659.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 1.06, t + 0.5);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.76);
      nodes.push(osc);
    });
  } else if (name === "siren") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.linearRampToValueAtTime(960, t + 0.45);
    osc.frequency.linearRampToValueAtTime(520, t + 0.9);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.94);
    nodes.push(osc);
  } else if (name === "buzz") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, t);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.46);
    nodes.push(osc);
  } else if (name === "boom") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.8);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.82);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.84);
    nodes.push(osc);
  } else if (name === "chirp") {
    for (let i = 0; i < 3; i++) {
      const start = t + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(4100, start);
      osc.frequency.exponentialRampToValueAtTime(3400, start + 0.08);
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.1);
      nodes.push(osc);
    }
  }
}

function handleIncoming(msg) {
  if (!msg || msg.type !== "sound" || msg.sender === clientId) return;
  playSound(msg.name);
}

localChannel.onmessage = (e) => handleIncoming(e.data);

function connectSocket(url) {
  const stateEl = document.getElementById("connState");
  const dotEl = document.getElementById("statusDot");
  if (!url) return;

  if (socket) socket.close();
  stateEl.textContent = "Connecting...";

  socket = new WebSocket(url);
  socket.onopen = () => {
    stateEl.textContent = "Connected — broadcasting to other devices";
    dotEl.classList.add("live");
  };
  socket.onclose = () => {
    stateEl.textContent = "Disconnected";
    dotEl.classList.remove("live");
  };
  socket.onerror = () => {
    stateEl.textContent = "Connection failed";
    dotEl.classList.remove("live");
  };
  socket.onmessage = (event) => {
    try {
      handleIncoming(JSON.parse(event.data));
    } catch (_) {}
  };
}

function sendToOthers(soundName) {
  unlockAudio();
  const playSelf = document.getElementById("playSelf").checked;
  if (playSelf) {
    playSound(soundName);
  }

  const payload = { type: "sound", name: soundName, sender: clientId };
  localChannel.postMessage(payload);

  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

// UI Events
const modal = document.getElementById("modal");
document.getElementById("settingsBtn").onclick = () => modal.classList.add("open");
document.getElementById("closeBtn").onclick = () => modal.classList.remove("open");

document.getElementById("adminBtn").onclick = () => {
  const pw = prompt("Admin password:");
  if (pw === "toaster127") {
    document.getElementById("adminPanel").classList.add("show");
  } else if (pw !== null) {
    alert("Wrong password");
  }
};

document.getElementById("connectBtn").onclick = () => {
  connectSocket(document.getElementById("wsUrl").value.trim());
};

document.querySelectorAll(".fx-btn").forEach((btn) => {
  btn.onclick = () => sendToOthers(btn.dataset.sound);
});

document.getElementById("testBtn").onclick = () => {
  unlockAudio();
  const status = document.getElementById("status");
  const speed = document.getElementById("speed");
  status.textContent = "Mbps — Testing Wi-Fi...";
  setTimeout(() => {
    speed.textContent = (Math.random() * 120 + 150).toFixed(1);
    status.textContent = "Mbps — Connection good";
  }, 550);
};
