
document.addEventListener("DOMContentLoaded", function () {

  console.log("ORBIT: JAVASCRIPT INICIADO");
  
  // ELEMENTOS

  const video = document.getElementById("videoPlayer");
  const rightVideo = document.getElementById("rightEyeVideo");
  const videoUpload = document.getElementById("videoUpload");
  const placeholder = document.getElementById("placeholder");
  const floatingScreen = document.getElementById("floatingScreen");
  const videoArea = document.querySelector(".video-area");

  const playButton = document.getElementById("playButton");
  const closeButton = document.getElementById("closeButton");
  const sizeSlider = document.getElementById("sizeSlider");

  const eyeShiftSlider = document.getElementById("eyeShiftSlider");
  const eyeShiftValue = document.getElementById("eyeShiftValue");
  const resetEyeSlider = document.getElementById("resetEyeSlider");

  const brightnessSlider = document.getElementById("brightnessSlider");
  const brightnessValue = document.getElementById("brightnessValue");
  const resetBrightness = document.getElementById("resetBrightness");

  const vrButton = document.getElementById("vrButton");
  const exitVrButton = document.getElementById("exitVrButton");

  const immersiveButton = document.getElementById("immersiveButton");
  const showControlsButton = document.getElementById("showControlsButton");
  const hideControlsButton = document.getElementById("hideControlsButton");

  const trackingButton = document.getElementById("trackingButton");
  const trackingStatus = document.getElementById("trackingStatus");
  const yawValue = document.getElementById("yawValue");
  const pitchValue = document.getElementById("pitchValue");
  const rollValue = document.getElementById("rollValue");

  const clock = document.getElementById("clock");


  // CONFIGURAÇÕES

  const DEFAULT_ALIGNMENT = 30;
  const DEFAULT_BRIGHTNESS = 100;
  const HIDE_DELAY = 5000;

  let currentAlignment = DEFAULT_ALIGNMENT;
  let currentBrightness = DEFAULT_BRIGHTNESS;

  let videoURL = null;
  let isSynchronizing = false;

  let immersiveTimer = null;
  let immersiveActive = false;

  let trackingActive = false;
  let receivedOrientation = false;
  let receivedMotion = false;
  let trackingTimeout = null;

  // REFERÊNCIA DA CABEÇA

  let referenceYaw = null;
  let referencePitch = null;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;


  // ALINHAMENTO

  function updateAlignment(value) {
    currentAlignment = Number(value);
    eyeShiftSlider.value = currentAlignment;
    eyeShiftValue.textContent = currentAlignment + " px";

    videoArea.style.setProperty(
      "--orbit-convergence",
      currentAlignment + "px"
    );
  }

  eyeShiftSlider.addEventListener("input", function () {
    updateAlignment(this.value);
  });

  resetEyeSlider.addEventListener("click", function () {
    updateAlignment(DEFAULT_ALIGNMENT);
  });

  updateAlignment(DEFAULT_ALIGNMENT);


  // BRILHO

  function updateBrightness(value) {
    currentBrightness = Number(value);
    brightnessSlider.value = currentBrightness;
    brightnessValue.textContent = currentBrightness + "%";

    const filterValue = "brightness(" + currentBrightness / 100 + ")";

    video.style.filter = filterValue;
    rightVideo.style.filter = filterValue;
  }

  brightnessSlider.addEventListener("input", function () {
    updateBrightness(this.value);
  });

  resetBrightness.addEventListener("click", function () {
    updateBrightness(DEFAULT_BRIGHTNESS);
  });

  updateBrightness(DEFAULT_BRIGHTNESS);


  // CARREGAR VÍDEO

  videoUpload.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;

    if (videoURL) URL.revokeObjectURL(videoURL);

    videoURL = URL.createObjectURL(file);

    video.src = videoURL;
    rightVideo.src = videoURL;

    video.load();
    rightVideo.load();

    video.currentTime = 0;
    rightVideo.currentTime = 0;

    placeholder.style.display = "none";
  });


  // PLAY E PAUSE

  async function playVideos() {
    try {
      await Promise.all([video.play(), rightVideo.play()]);
    } catch (error) {
      console.log("Erro ao reproduzir:", error);
    }
  }

  function pauseVideos() {
    video.pause();
    rightVideo.pause();
  }

  playButton.addEventListener("click", function () {
    if (video.paused) {
      playVideos();
    } else {
      pauseVideos();
    }
  });


  // SINCRONIZAÇÃO

  video.addEventListener("play", function () {
    if (!isSynchronizing) {
      isSynchronizing = true;
      rightVideo.play().catch(function () {});
      isSynchronizing = false;
    }
  });

  video.addEventListener("pause", function () {
    if (!isSynchronizing) {
      isSynchronizing = true;
      rightVideo.pause();
      isSynchronizing = false;
    }
  });

  video.addEventListener("seeking", function () {
    if (!isSynchronizing && video.readyState > 0) {
      isSynchronizing = true;
      rightVideo.currentTime = video.currentTime;
      isSynchronizing = false;
    }
  });

  video.addEventListener("timeupdate", function () {
    if (
      !isSynchronizing &&
      Math.abs(video.currentTime - rightVideo.currentTime) > 0.15
    ) {
      isSynchronizing = true;
      rightVideo.currentTime = video.currentTime;
      isSynchronizing = false;
    }
  });


  // TAMANHO DA TELA

  sizeSlider.addEventListener("input", function () {
    floatingScreen.style.width = this.value + "%";
  });


  // FECHAR TELA

  closeButton.addEventListener("click", function () {
    pauseVideos();

    video.removeAttribute("src");
    rightVideo.removeAttribute("src");

    video.load();
    rightVideo.load();

    if (videoURL) {
      URL.revokeObjectURL(videoURL);
      videoURL = null;
    }

    placeholder.style.display = "flex";
    videoUpload.value = "";
  });


  // MODO VR

  vrButton.addEventListener("click", function () {
    if (!video.src) {
      alert("Carregue um vídeo antes de entrar no modo VR.");
      return;
    }

    document.body.classList.add("vr-mode");
    updateAlignment(currentAlignment);
    updateBrightness(currentBrightness);
  });

  exitVrButton.addEventListener("click", function () {
    disableImmersive();
    document.body.classList.remove("vr-mode");

    if (trackingActive) {
      stopTracking();
    } else {
      resetHeadPosition();
    }
  });


  // MODO IMERSIVO

  function showControls() {
    document.body.classList.add("controls-open");

    clearTimeout(immersiveTimer);

    immersiveTimer = setTimeout(function () {
      hideControls();
    }, HIDE_DELAY);
  }

  function hideControls() {
    document.body.classList.remove("controls-open");
    clearTimeout(immersiveTimer);
  }

  function enableImmersive() {
    immersiveActive = true;
    document.body.classList.add("immersive-mode");
    showControls();
  }

  function disableImmersive() {
    immersiveActive = false;
    clearTimeout(immersiveTimer);

    document.body.classList.remove("immersive-mode");
    document.body.classList.remove("controls-open");
  }

  immersiveButton.addEventListener("click", function () {
    if (!document.body.classList.contains("vr-mode")) {
      alert("Entre no modo VR antes de ativar o modo imersivo.");
      return;
    }

    enableImmersive();
  });

  showControlsButton.addEventListener("click", function () {
    if (immersiveActive) showControls();
  });

  hideControlsButton.addEventListener("click", function () {
    if (immersiveActive) hideControls();
  });


  
  // HEAD TRACKING COM ORIENTAÇÃO 3D

  let referenceQuaternion = null;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  const DEG_TO_RAD = Math.PI / 180;

  function multiplyQuaternion(a, b) {
    return {
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z
    };
  }

  function inverseQuaternion(q) {
    return {
      x: -q.x,
      y: -q.y,
      z: -q.z,
      w: q.w
    };
  }

  function quaternionFromDevice(alpha, beta, gamma, screenAngle) {
    const x = beta * DEG_TO_RAD;
    const y = alpha * DEG_TO_RAD;
    const z = -gamma * DEG_TO_RAD;

    const c1 = Math.cos(x / 2);
    const c2 = Math.cos(y / 2);
    const c3 = Math.cos(z / 2);

    const s1 = Math.sin(x / 2);
    const s2 = Math.sin(y / 2);
    const s3 = Math.sin(z / 2);

    let q = {
      x: s1 * c2 * c3 + c1 * s2 * s3,
      y: c1 * s2 * c3 - s1 * c2 * s3,
      z: c1 * c2 * s3 - s1 * s2 * c3,
      w: c1 * c2 * c3 + s1 * s2 * s3
    };

    const screenRadians = -screenAngle * DEG_TO_RAD;

    const screenRotation = {
      x: 0,
      y: 0,
      z: Math.sin(screenRadians / 2),
      w: Math.cos(screenRadians / 2)
    };

    q = multiplyQuaternion(q, screenRotation);

    const cameraCorrection = {
      x: Math.sin(-Math.PI / 4),
      y: 0,
      z: 0,
      w: Math.cos(-Math.PI / 4)
    };

    q = multiplyQuaternion(q, cameraCorrection);

    return q;
  }

  function quaternionToAngles(q) {
    const sinPitch = 2 * (q.w * q.x - q.y * q.z);

    const pitch = Math.asin(
      Math.max(-1, Math.min(1, sinPitch))
    );

    const yaw = Math.atan2(
      2 * (q.w * q.y + q.x * q.z),
      1 - 2 * (q.x * q.x + q.y * q.y)
    );

    const roll = Math.atan2(
      2 * (q.w * q.z + q.x * q.y),
      1 - 2 * (q.x * q.x + q.z * q.z)
    );

    return {
      yaw: yaw / DEG_TO_RAD,
      pitch: pitch / DEG_TO_RAD,
      roll: roll / DEG_TO_RAD
    };
  }

  function resetHeadPosition() {
    referenceQuaternion = null;

    targetX = 0;
    targetY = 0;
    currentX = 0;
    currentY = 0;

    floatingScreen.style.left = "0px";
    floatingScreen.style.top = "0px";
  }


  // MOVIMENTAÇÃO DA TELA VIRTUAL

  function updateVirtualScreen(yaw, pitch) {
    if (!document.body.classList.contains("vr-mode")) return;

    const horizontalScale = window.innerWidth / 70;
    const verticalScale = window.innerHeight / 70;

    targetX = -yaw * horizontalScale;
    targetY = pitch * verticalScale;

    targetX = Math.max(
      -window.innerWidth * 1.2,
      Math.min(window.innerWidth * 1.2, targetX)
    );

    targetY = Math.max(
      -window.innerHeight * 1.2,
      Math.min(window.innerHeight * 1.2, targetY)
    );
  }


  // ANIMAÇÃO DA TELA

  function animateVirtualScreen() {
    if (
      trackingActive &&
      document.body.classList.contains("vr-mode")
    ) {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;

      floatingScreen.style.left = currentX.toFixed(1) + "px";
      floatingScreen.style.top = currentY.toFixed(1) + "px";
    }

    requestAnimationFrame(animateVirtualScreen);
  }

  requestAnimationFrame(animateVirtualScreen);


  // LEITURA DA ORIENTAÇÃO

  function updateOrientation(event) {
    if (!trackingActive) return;

    if (
      event.alpha === null ||
      event.beta === null ||
      event.gamma === null
    ) return;

    const screenAngle =
      screen.orientation?.angle ??
      window.orientation ??
      0;

    const currentQuaternion = quaternionFromDevice(
      event.alpha,
      event.beta,
      event.gamma,
      screenAngle
    );

    if (referenceQuaternion === null) {
      referenceQuaternion = currentQuaternion;

      receivedOrientation = true;
      trackingStatus.textContent = "ORIENTAÇÃO ATIVA";

      return;
    }

    const relativeQuaternion = multiplyQuaternion(
      inverseQuaternion(referenceQuaternion),
      currentQuaternion
    );

    const angles = quaternionToAngles(relativeQuaternion);

    receivedOrientation = true;

    yawValue.textContent =
      Math.round(angles.yaw) + "°";

    pitchValue.textContent =
      Math.round(angles.pitch) + "°";

    rollValue.textContent =
      Math.round(angles.roll) + "°";

    trackingStatus.textContent = "ORIENTAÇÃO ATIVA";

    updateVirtualScreen(
      angles.yaw,
      angles.pitch
    );
  }


  // LEITURA DO MOVIMENTO

  function updateMotion(event) {
    if (!trackingActive) return;

    const acceleration =
      event.accelerationIncludingGravity ||
      event.acceleration;

    if (!acceleration) return;

    const x = acceleration.x;
    const y = acceleration.y;
    const z = acceleration.z;

    if (x === null && y === null && z === null) return;

    receivedMotion = true;

    if (!receivedOrientation) {
      trackingStatus.textContent = "MOVIMENTO DETECTADO";
    }
  }


  // DESATIVAR RASTREAMENTO

  function stopTracking() {
    window.removeEventListener(
      "deviceorientation",
      updateOrientation
    );

    window.removeEventListener(
      "devicemotion",
      updateMotion
    );

    clearTimeout(trackingTimeout);

    trackingActive = false;

    resetHeadPosition();

    trackingButton.textContent = "ATIVAR RASTREAMENTO";
    trackingStatus.textContent = "RASTREAMENTO DESATIVADO";
  }


  // ATIVAR RASTREAMENTO

  async function startTracking() {
    if (!window.isSecureContext) {
      trackingStatus.textContent = "HTTPS NECESSÁRIO";
      return;
    }

    if (
      !("DeviceOrientationEvent" in window) &&
      !("DeviceMotionEvent" in window)
    ) {
      trackingStatus.textContent = "SENSORES NÃO SUPORTADOS";
      return;
    }

    try {
      if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
      ) {
        const permission =
          await DeviceOrientationEvent.requestPermission();

        if (permission !== "granted") {
          trackingStatus.textContent = "PERMISSÃO NEGADA";
          return;
        }
      }

      if (
        typeof DeviceMotionEvent !== "undefined" &&
        typeof DeviceMotionEvent.requestPermission === "function"
      ) {
        const permission =
          await DeviceMotionEvent.requestPermission();

        if (permission !== "granted") {
          trackingStatus.textContent =
            "PERMISSÃO DE MOVIMENTO NEGADA";
          return;
        }
      }

      trackingActive = true;
      receivedOrientation = false;
      receivedMotion = false;

      resetHeadPosition();

      yawValue.textContent = "--";
      pitchValue.textContent = "--";
      rollValue.textContent = "--";

      trackingButton.textContent = "DESATIVAR RASTREAMENTO";
      trackingStatus.textContent = "TESTANDO SENSORES...";

      window.addEventListener(
        "deviceorientation",
        updateOrientation
      );

      window.addEventListener(
        "devicemotion",
        updateMotion
      );

      trackingTimeout = setTimeout(function () {
        if (!trackingActive) return;

        if (receivedOrientation) {
          trackingStatus.textContent = "ORIENTAÇÃO ATIVA";
        } else if (receivedMotion) {
          trackingStatus.textContent =
            "MOVIMENTO OK - ORIENTAÇÃO BLOQUEADA";
        } else {
          const insideFrame = window.self !== window.top;

          trackingStatus.textContent = insideFrame
            ? "SEM DADOS - ORBIT EM IFRAME"
            : "SEM DADOS - EVENTOS BLOQUEADOS";

          console.log("Diagnóstico ORBIT:", {
            secureContext: window.isSecureContext,
            insideFrame: insideFrame,
            orientationSupported: "DeviceOrientationEvent" in window,
            motionSupported: "DeviceMotionEvent" in window,
            visibility: document.visibilityState
          });
        }
      }, 5000);

    } catch (error) {
      trackingStatus.textContent = "ERRO: " + error.name;
      console.log("Erro nos sensores:", error);
    }
  }


  trackingButton.addEventListener("click", function () {
    if (trackingActive) {
      stopTracking();
    } else {
      startTracking();
    }
  });



  // RELÓGIO

  function updateClock() {
    const now = new Date();

    clock.textContent = now.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  updateClock();
  setInterval(updateClock, 1000);

});
