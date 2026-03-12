/**
 * MindCare AI Pro - Unified Logic v7.0
 * Neural Core + BI Analytics + Assistant AI + 3D Simulation + Immersive Cabinet
 * Statut Voix : FIXÉ
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. TELEMETRIE HAUTE PRECISION (HORLOGE)
    // ==========================================
    const updateTelemetry = () => {
        const timeEl = document.getElementById('liveTime');
        const dateEl = document.getElementById('liveDate');
        if (timeEl && dateEl) {
            const now = new Date();
            timeEl.innerText = now.toLocaleTimeString('fr-FR', { hour12: false });
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear()).slice(-2);
            dateEl.innerText = `${day} . ${month} . ${year}`;
        }
    };
    setInterval(updateTelemetry, 1000);
    updateTelemetry();

    // ==========================================
    // 2. DÉBLOQUAGE AUDIO (Indispensable pour Chrome/Edge)
    // ==========================================
    const unlockAudio = () => {
        const silentMsg = new SpeechSynthesisUtterance(" ");
        window.speechSynthesis.speak(silentMsg);
        console.log("Moteur audio Sentinel activé.");
        window.removeEventListener('click', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);

    // ==========================================
    // 3. SYNTHÈSE VOCALE (L'IA PARLE)
    // ==========================================
    window.sentinelSpeak = (text) => {
        if (!text) return;
        window.speechSynthesis.cancel(); // Stoppe la parole en cours pour éviter les bugs

        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'fr-FR';
        msg.rate = 0.95; // Vitesse naturelle
        msg.pitch = 1.0;

        // Force la recherche de voix françaises sur Chrome
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
            const frVoice = voices.find(v => v.lang.startsWith('fr'));
            if (frVoice) msg.voice = frVoice;
        }
        
        window.speechSynthesis.speak(msg);
    };

    // ==========================================
    // 4. LOGIQUE DE PREDICTION (XGBOOST)
    // ==========================================
    const predForm = document.getElementById('predictionForm');
    const resultBox = document.getElementById('aiResultBox');
    const helpBtn = document.getElementById('helpBtn');

    if (predForm) {
        predForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const btn = document.getElementById('submitPrediction');
            if (!btn) return;

            btn.disabled = true;
            btn.innerHTML = '<span>SCAN EN COURS...</span> <i class="fas fa-sync fa-spin"></i>';

            const formData = new FormData(this);
            try {
                const response = await fetch('/predict/', { 
                    method: 'POST',
                    body: formData,
                    headers: { 'X-CSRFToken': getCookie('csrftoken') }
                });

                const data = await response.json();

                if (data.result !== undefined && resultBox) {
                    resultBox.classList.remove('hidden');
                    resultBox.style.display = 'block';
                    document.getElementById('riskPercent').innerText = data.probability + "%";

                    const circle = document.getElementById('riskCircle');
                    if (circle) {
                        const offset = 390 - (390 * data.probability) / 100;
                        circle.style.strokeDashoffset = offset;
                    }

                    // Enregistrer pour l'assistant
                    window.latestScan = {
                        probability: data.probability,
                        cgpa: document.getElementsByName('cgpa')[0]?.value || "N/A",
                        sleep: document.getElementsByName('sleep_duration')[0]?.value || "N/A"
                    };

                    if (data.result === 1) {
                        if (typeof update3DState === 'function') update3DState('risk');
                        if (typeof updateCabinetMood === 'function') updateCabinetMood('risk');
                        if (helpBtn) helpBtn.classList.remove('hidden');
                        
                        setTimeout(() => {
                            if(document.getElementById('aiSentinel')?.classList.contains('sentinel-collapsed')) toggleSentinel();
                            sendToSentinel("Analyse mon score de risque élevé et donne-moi un conseil.");
                        }, 2000);
                    } else {
                        if (typeof update3DState === 'function') update3DState('safe');
                        if (typeof updateCabinetMood === 'function') updateCabinetMood('safe');
                        if (helpBtn) helpBtn.classList.add('hidden');
                    }
                    resultBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            } catch (err) { console.error("Erreur Moteur IA"); }
            finally {
                btn.disabled = false;
                btn.innerHTML = 'INITIALISER LE SCAN <i class="fas fa-bolt-lightning"></i>';
            }
        });
    }

    // ==========================================
    // 5. COMMUNICATION ASSISTANT (GEMINI)
    // ==========================================
    const sentinel = document.getElementById('aiSentinel');
    const sentinelChat = document.getElementById('sentinelChat');
    const sentinelInput = document.getElementById('sentinelInput');

    window.toggleSentinel = function() {
        if (!sentinel) return;
        sentinel.classList.toggle('sentinel-expanded');
        sentinel.classList.toggle('sentinel-collapsed');
        const icon = document.getElementById('sentinelIcon');
        if(icon) { icon.classList.toggle('fa-expand-alt'); icon.classList.toggle('fa-compress-alt'); }
    };

    window.sendToSentinel = async function(msg) {
        const message = msg || sentinelInput?.value;
        if (!message) return;

        // Mise à jour de l'UI selon la page (Dashboard ou Cabinet)
        const psySpeech = document.getElementById('psySpeech'); 
        if (psySpeech) {
            psySpeech.innerText = "... Analyse en cours ...";
        } else if (sentinelChat) {
            sentinelChat.innerHTML += `<div class="user-bubble" style="background:var(--primary); color:white; align-self:flex-end; padding:10px; border-radius:10px; margin-bottom:10px;">${message}</div>`;
            sentinelChat.scrollTop = sentinelChat.scrollHeight;
        }
        
        if (sentinelInput) sentinelInput.value = '';

        const formData = new URLSearchParams();
        formData.append('message', message);
        if (window.latestScan) {
            formData.append('risk_score', window.latestScan.probability);
            formData.append('cgpa', window.latestScan.cgpa || "");
            formData.append('sleep', window.latestScan.sleep || "");
        }

        try {
            const response = await fetch('/ai-sentinel-chat/', {
                method: 'POST',
                body: formData,
                headers: { 'X-CSRFToken': getCookie('csrftoken') }
            });
            const data = await response.json();
            
            if (data.reply) {
                if (psySpeech) {
                    psySpeech.innerText = data.reply;
                } else if (sentinelChat) {
                    sentinelChat.innerHTML += `<div class="ai-bubble" style="background:rgba(255,255,255,0.05); color:#ddd; align-self:flex-start; padding:10px; border-radius:10px; margin-bottom:10px;">${data.reply}</div>`;
                    sentinelChat.scrollTop = sentinelChat.scrollHeight;
                }
                sentinelSpeak(data.reply); // L'IA PARLE ICI
            }
        } catch (err) { console.error("Sentinel Offline"); }
    };

    // Events pour l'assistant
    const micBtn = document.getElementById('sentinelMic');
    if (micBtn) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.lang = 'fr-FR';
            micBtn.onclick = () => { recognition.start(); micBtn.style.color = '#ef4444'; };
            recognition.onresult = (event) => {
                const text = event.results[0][0].transcript;
                if(sentinelInput) sentinelInput.value = text;
                micBtn.style.color = '#94a3b8';
                sendToSentinel(text);
            };
        }
    }

    const sendBtn = document.getElementById('sentinelSend');
    if(sendBtn) sendBtn.onclick = () => sendToSentinel();
    if(sentinelInput) sentinelInput.onkeypress = (e) => { if(e.key === 'Enter') sendToSentinel(); };

    // Initialisation 3D
    if (document.getElementById('brain-3d-container')) init3DSimulation();
    if (document.getElementById('world-container')) initCabinet();
});

// ==========================================
// 6. MOTEURS 3D (THREE.JS)
// ==========================================
let scene, camera, renderer, particles;

function init3DSimulation() {
    const container = document.getElementById('brain-3d-container');
    if (!container) return;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 0, 180);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const geo = new THREE.BufferGeometry();
    const pos = [];
    for (let i = 0; i < 6000; i++) {
        pos.push(THREE.MathUtils.randFloatSpread(160), THREE.MathUtils.randFloatSpread(160), THREE.MathUtils.randFloatSpread(160));
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    particles = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x6366f1, size: 1.5, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending }));
    scene.add(particles);

    function animate() {
        requestAnimationFrame(animate);
        particles.rotation.y += 0.0015;
        particles.scale.x = particles.scale.y = particles.scale.z = 1 + Math.sin(Date.now() * 0.001) * 0.03;
        renderer.render(scene, camera);
    }
    animate();
}

function update3DState(status) {
    if (!particles) return;
    particles.material.color.setHex(status === 'risk' ? 0xef4444 : 0x10b981);
    const sync = document.getElementById('sync-val');
    if(sync) { sync.innerText = status === 'risk' ? "CRITICAL" : "STABLE"; sync.style.color = (status === 'risk' ? "#ef4444" : "#10b981"); }
}

// Logic Cabinet 3D (Simplifié pour compatibilité)
let roomLight, cabinetSentinel;
function initCabinet() {
    const container = document.getElementById('world-container');
    if (!container) return;
    const scene3d = new THREE.Scene();
    const render3d = new THREE.WebGLRenderer({ antialias: true });
    render3d.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(render3d.domElement);
    const cam3d = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    cam3d.position.set(0, 1.4, 4);
    roomLight = new THREE.PointLight(0x6366f1, 2, 10);
    roomLight.position.set(0, 3, 2);
    scene3d.add(roomLight);
    cabinetSentinel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0x6366f1, wireframe: true }));
    cabinetSentinel.position.set(1.5, 1.3, 1);
    scene3d.add(cabinetSentinel);
    function anim() { requestAnimationFrame(anim); cabinetSentinel.rotation.y += 0.01; render3d.render(scene3d, cam3d); }
    anim();
}

function updateCabinetMood(status) {
    if (roomLight) roomLight.color.setHex(status === 'risk' ? 0xef4444 : 0x10b981);
    if (cabinetSentinel) cabinetSentinel.material.color.setHex(status === 'risk' ? 0xef4444 : 0x10b981);
}

// ==========================================
// 7. UTILITAIRES (CSRF & CARTE)
// ==========================================
function getCookie(name) {
    let v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
    return v ? v[2] : null;
}

function initTunisiaMap(mapData) {
    const mapEl = document.getElementById('tunisia-map');
    if (!mapEl) return;
    mapEl.innerHTML = '';
    try {
        new jsVectorMap({
            selector: "#tunisia-map", map: "world", backgroundColor: "transparent",
            focusOn: { regions: ['TN'], animate: true },
            visualizeData: { scale: ['#10b981', '#fbbf24', '#ef4444'], values: mapData },
            regionStyle: { initial: { fill: '#1e293b', stroke: 'rgba(255,255,255,0.05)' }, hover: { fill: '#6366f1' } }
        });
    } catch (e) { console.log("Erreur Carte"); }
}
// --- TREND CHART INITIALIZATION ---
const trendBox = document.querySelector("#trendChart");
if (trendBox) {
    const historyData = JSON.parse('{{ history_data|safe }}');
    const historyLabels = JSON.parse('{{ history_labels|safe }}');

    new ApexCharts(trendBox, {
        series: [{ name: 'Risque', data: historyData.length ? historyData : [20, 30, 25, 40] }],
        chart: { type: 'area', height: 150, toolbar: {show: false}, background: 'transparent' },
        colors: ['#6366f1'],
        stroke: { curve: 'smooth', width: 2 },
        fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0 } },
        xaxis: { categories: historyLabels.length ? historyLabels : ['J-3', 'J-2', 'J-1', 'Aujourd\'hui'], labels: {show: false} },
        yaxis: { max: 100, show: false },
        theme: { mode: 'dark' },
        grid: { show: false }
    }).render();
}
document.addEventListener('DOMContentLoaded', () => {
    // Navbar scroll effect
    window.addEventListener('scroll', () => {
        const nav = document.querySelector('.navbar');
        if (window.scrollY > 50) nav.classList.add('scrolled');
        else nav.classList.remove('scrolled');
    });

    // Reveal on scroll logic
    const observerOptions = { threshold: 0.15 };
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.reveal').forEach(el => {
        el.style.opacity = "0";
        el.style.transform = "translateY(30px)";
        el.style.transition = "1s cubic-bezier(0.2, 0.8, 0.2, 1)";
        observer.observe(el);
    });
});
document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. REVEAL ON SCROLL ENGINE ---
    const reveal = () => {
        const reveals = document.querySelectorAll('.reveal');
        for (let i = 0; i < reveals.length; i++) {
            const windowHeight = window.innerHeight;
            const elementTop = reveals[i].getBoundingClientRect().top;
            const elementVisible = 150;
            if (elementTop < windowHeight - elementVisible) {
                reveals[i].classList.add('active');
            }
        }
    };

    // Listen for scroll
    window.addEventListener('scroll', reveal);
    // Trigger once on load
    reveal();

    // --- 2. TELEMETRY CLOCK (If IDs exist) ---
    const updateClock = () => {
        const t = document.getElementById('liveTime');
        if (t) t.innerText = new Date().toLocaleTimeString('en-GB');
    };
    setInterval(updateClock, 1000);
});

// Add this to your style.css to support the reveal logic
// .reveal.active { opacity: 1 !important; transform: translateY(0) !important; }