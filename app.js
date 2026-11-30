(() => {
  const startBtn = document.getElementById("startBtn");
  const stopBtn = document.getElementById("stopBtn");
  const status = document.getElementById("status");
  const hint = document.getElementById("hint");
  const lightbar = document.querySelector(".lightbar");

  let audioContext = null;
  let oscillators = [];
  let master = null;
  let sweepTimer = null;
  let running = false;
  let step = 0;

  function setUI(active) {
    running = active;
    lightbar.classList.toggle("active", active);
    status.textContent = active ? "SIRENE ATIVADA" : "SIRENE DESLIGADA";
    hint.textContent = active ? "Toque em DESLIGAR para parar o som." : "A sirene está parada.";
    startBtn.disabled = active;
    stopBtn.disabled = !active;
  }

  async function startSiren() {
    if (running) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      status.textContent = "ÁUDIO NÃO SUPORTADO";
      hint.textContent = "Abra este site em um navegador atualizado.";
      return;
    }
    try {
      audioContext = audioContext || new AudioCtx();
      if (audioContext.state === "suspended") await audioContext.resume();

      master = audioContext.createGain();
      master.gain.value = 0.20;
      master.connect(audioContext.destination);

      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = "sawtooth";
      gain.gain.value = 0.12;
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      oscillators = [osc];

      step = 0;
      const sweep = () => {
        if (!audioContext || !running) return;
        const now = audioContext.currentTime;
        const high = step % 2 === 0;
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setValueAtTime(high ? 920 : 560, now);
        osc.frequency.linearRampToValueAtTime(high ? 560 : 920, now + 0.62);
        step++;
      };
      setUI(true);
      sweep();
      sweepTimer = window.setInterval(sweep, 620);
    } catch (e) {
      stopSiren();
      status.textContent = "NÃO FOI POSSÍVEL TOCAR";
      hint.textContent = "Toque novamente em INICIAR e verifique o volume do celular.";
    }
  }

  function stopSiren() {
    if (sweepTimer) {
      clearInterval(sweepTimer);
      sweepTimer = null;
    }
    oscillators.forEach(o => { try { o.stop(); } catch (_) {} });
    oscillators = [];
    if (master && audioContext) {
      try { master.gain.setTargetAtTime(0, audioContext.currentTime, 0.03); } catch (_) {}
      try { master.disconnect(); } catch (_) {}
      master = null;
    }
    setUI(false);
  }

  startBtn.addEventListener("click", startSiren);
  stopBtn.addEventListener("click", stopSiren);

  // Navegadores móveis normalmente bloqueiam áudio automático até um toque do usuário.
  // Tentamos iniciar ao carregar; se bloqueado, o botão de início permanece disponível.
  window.addEventListener("load", () => {
    hint.textContent = "Se o som não iniciar sozinho, toque em INICIAR para liberar o áudio.";
    startSiren();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) stopSiren();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
