const clientId = "u_" + Math.random().toString(36).slice(2, 9);
const channel = new BroadcastChannel("netpulse_audio_bus");

let audioCtx = null;
let activeNodes = [];

function unlockAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function stopSounds() {
  activeNodes.forEach((node) => {
    try { node.stop(); } catch (_) {}
    try { node.disconnect(); } catch (_) {}
  });
  activeNodes = [];
}

function playSound(name) {
  if (name === "stop") {
    stopSounds();
    return;
  }

  const ctx = unlockAudio();
  const now = ctx.currentTime;

  if (name === "horn") {
    [440, 554.37, 659.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.06, now + 0.5);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.76);
      activeNodes.push(osc);
    });
  } else if (name === "siren") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(960, now + 0.45);
    osc.frequency.linearRampToValueAtTime(520, now + 0.9);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.94);
    activeNodes.push(osc);
  } else if (name === "buzz") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145, now);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
    activeNodes.push(osc);
  } else if (name === "boom") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.8);
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.84);
    activeNodes.push(osc);
  } else if (name === "chirp") {
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.14;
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
      activeNodes.push(osc);
    }
  }
}

function triggerSound(soundName) {
  unlockAudio();

  const playSelf = document.getElementById("playSelf")?.checked;
  if (playSelf) {
    playSound(soundName);
  }

  channel.postMessage({
    type: "sound",
    name: soundName,
    sender: clientId
  });
}

channel.onmessage = (event) => {
  const msg = event.data;
  if (!msg || msg.type !== "sound" || msg.sender === clientId) return;
  playSound(msg.name);
};

// Modal & Admin Controls
const modal = document.getElementById("modal");
const settingsBtn = document.getElementById("settingsBtn");
const closeBtn = document.getElementById("closeBtn");
const adminBtn = document.getElementById("adminBtn");
const adminPanel = document.getElementById("adminPanel");

if (settingsBtn && modal) {
  settingsBtn.onclick = () => modal.classList.add("open");
}

if (closeBtn && modal) {
  closeBtn.onclick = () => modal.classList.remove("open");
}

if (adminBtn && adminPanel) {
  adminBtn.onclick = () => {
    const pw = prompt("Admin password:");
    if (pw === "toaster127") {
      adminPanel.classList.add("show");
    } else if (pw !== null) {
      alert("Wrong password");
    }
  };
}

document.querySelectorAll(".fx-btn").forEach((btn) => {
  btn.onclick = () => triggerSound(btn.dataset.sound);
});

// Speed Test Button
const testBtn = document.getElementById("testBtn");
if (testBtn) {
  testBtn.onclick = () => {
    unlockAudio();
    const status = document.getElementById("status");
    const speed = document.getElementById("speed");
    if (status) status.textContent = "Mbps — Testing Wi-Fi...";
    setTimeout(() => {
      if (speed) speed.textContent = (Math.random() * 120 + 150).toFixed(1);
      if (status) status.textContent = "Mbps — Connection good";
    }, 550);
  };
}
