/**
 * MindCare AI Pro - Immersive Cabinet Engine v6.0
 * Sequential Diagnostic -> Seamless Gemini AI Assistant Transition
 */

const questions = [
    { field: "gender", text: "Bonjour. Je suis le Dr. Sentinel. Commençons par calibrer votre profil : êtes-vous un homme ou une femme ?" },
    { field: "age", text: "Parfait. Quel âge avez-vous ?" },
    { field: "cgpa", text: "Parlons de votre parcours académique. Quelle est votre moyenne actuelle ?" },
    { field: "sleep_duration", text: "La qualité du repos impacte directement les neurones. Combien d'heures dormez-vous par nuit ?" },
    { field: "academic_pressure", text: "Sur une échelle de 1 à 5, comment évaluez-vous la pression de vos études ?" },
    { field: "study_satisfaction", text: "Et votre satisfaction concernant vos études, sur 5 ?" },
    { field: "financial_stress", text: "Le stress financier est un facteur clé. Évaluez-le de 1 à 5." },
    { field: "family_history", text: "Avez-vous des antécédents familiaux de troubles dépressifs ?" },
    { field: "suicidal_thoughts", text: "Enfin, avez-vous ressenti des pensées sombres ou intrusives récemment ?" }
];

let currentStep = 0;
let collectedData = {};
let scene, camera, renderer, headPoints;
let isAssistantMode = false; // This starts as false and turns true after the result

// --- 1. THE 3D NEURAL HEAD ---
function init3D() {
    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 4.5);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const count = 4000;
    for (let i = 0; i < count; i++) {
        const phi = Math.acos(-1 + (2 * i) / count);
        const theta = Math.sqrt(count * Math.PI) * phi;
        const x = 1.3 * Math.cos(theta) * Math.sin(phi);
        const y = 1.7 * Math.sin(theta) * Math.sin(phi);
        const z = 1.3 * Math.cos(phi);
        vertices.push(x, y, z);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const material = new THREE.PointsMaterial({
        color: 0x6366f1,
        size: 0.025,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });

    headPoints = new THREE.Points(geometry, material);
    scene.add(headPoints);

    function animate() {
        requestAnimationFrame(animate);
        headPoints.rotation.y += 0.003;
        renderer.render(scene, camera);
    }
    animate();
}

// --- 2. THE DIALOGUE SYSTEM ---
function updatePsySpeech(text) {
    document.getElementById('psySpeech').innerText = text;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'fr-FR';
    speech.rate = 0.95;
    window.speechSynthesis.speak(speech);
}

// THIS FUNCTION HANDLES EVERYTHING
async function handleAction() {
    // IF SCAN IS DONE, REDIRECT TO GEMINI ASSISTANT
    if (isAssistantMode) {
        return handleSentinelAssistant(); 
    }

    const input = document.getElementById('userResp');
    if (!input.value) return;

    collectedData[questions[currentStep].field] = input.value;
    input.value = "";
    currentStep++;

    // Update HUD
    const progress = (currentStep / questions.length) * 100;
    document.getElementById('progressBar').style.width = `${progress}%`;
    document.getElementById('curStep').innerText = currentStep + 1;

    if (currentStep < questions.length) {
        updatePsySpeech(questions[currentStep].text);
    } else {
        updatePsySpeech("Séquençage terminé. Analyse des probabilités en cours...");
        runFinalDiagnostic();
    }
}

// --- 3. THE AI ENGINE SYNC ---
async function runFinalDiagnostic() {
    try {
        const formData = new FormData();
        for (let key in collectedData) {
            let val = collectedData[key].toLowerCase();
            if (val.includes("homme")) val = "1";
            if (val.includes("femme")) val = "0";
            if (val.includes("oui")) val = "1";
            if (val.includes("non")) val = "0";
            formData.append(key, val);
        }
        
        // Default values for missing fields to satisfy the XGBoost model
        const defaults = {"city": "Tunis", "work_study_hours": "6", "financial_stress": "3", "profession": "Student", "study_satisfaction": "3", "job_satisfaction": "3", "work_pressure": "2", "dietary_habits": "Moderate", "degree": "BSc"};
        for (let k in defaults) if (!formData.has(k)) formData.append(k, defaults[k]);

        const response = await fetch('/predict/', {
            method: 'POST',
            body: formData,
            headers: { 'X-CSRFToken': getCookie('csrftoken') }
        });
        const data = await response.json();

        // Reveal Neon Overlay for the result
        const overlay = document.getElementById('resultOverlay');
        const neonScore = document.getElementById('neonScore');
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
        
        let count = 0;
        const interval = setInterval(() => {
            if (count >= data.probability) clearInterval(interval);
            neonScore.innerText = Math.floor(count) + "%";
            count += (data.probability / 20);
        }, 50);

        // Change Head Color based on result
        const color = data.result === 1 ? 0xef4444 : 0x10b981;
        headPoints.material.color.setHex(color);

        setTimeout(() => {
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
                
                // --- THE CRITICAL SWITCH ---
                isAssistantMode = true; 
                updatePsySpeech(`Analyse terminée. Votre score de risque est de ${data.probability}%. Je reste à votre écoute. Vous pouvez me demander un conseil ou analyser ce résultat ensemble.`);
                document.getElementById('userResp').placeholder = "Parlez au Dr. Sentinel (Conseils, questions...)";
            }, 1000);
        }, 6000);

    } catch (e) {
        updatePsySpeech("Erreur de liaison neuronale. Veuillez rafraîchir la session.");
    }
}

// --- 4. THE SENTINEL ASSISTANT LOGIC (GEMINI) ---
async function handleSentinelAssistant() {
    const inputEl = document.getElementById('userResp');
    const msg = inputEl.value;
    if (!msg) return;

    inputEl.value = "";
    document.getElementById('psySpeech').innerText = "Sentinel réfléchit...";

    try {
        const response = await fetch('/ai-sentinel-chat/', {
            method: 'POST',
            body: JSON.stringify({ message: msg }),
            headers: { 
                'Content-Type': 'application/json', 
                'X-CSRFToken': getCookie('csrftoken') 
            }
        });
        const data = await response.json();
        
        // Sentinel speaks and updates the 3D dialogue box
        updatePsySpeech(data.reply);
        
    } catch (e) {
        updatePsySpeech("Désolé, ma connexion au noyau neural Gemini est instable.");
    }
}

function getCookie(name) {
    let v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
    return v ? v[2] : null;
}

document.addEventListener('DOMContentLoaded', () => {
    init3D();
    document.getElementById('sendBtn').onclick = handleAction;
    document.getElementById('userResp').onkeypress = (e) => { if(e.key === 'Enter') handleAction(); };
    
    // Greeting
    setTimeout(() => updatePsySpeech(questions[0].text), 2000);
});