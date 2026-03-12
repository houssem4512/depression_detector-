/**
 * MindCare Virtual Cabinet Engine
 * Three.js Implementation
 */

let scene, camera, renderer, sentinelOrb, desk;

function initCabinet() {
    const container = document.getElementById('cabinet-canvas');
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    scene.fog = new THREE.Fog(0x020617, 10, 500);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.6, 5); // Taille humaine, assis

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    // Lumières
    const ambientLight = new THREE.AmbientLight(0x404040, 2);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x6366f1, 5, 50);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);

    // Création du Sol (Grille Tech)
    const grid = new THREE.GridHelper(100, 50, 0x6366f1, 0x1e293b);
    grid.position.y = 0;
    scene.add(grid);

    // Création du Bureau Futuriste
    const deskGeo = new THREE.BoxGeometry(4, 0.1, 1.5);
    const deskMat = new THREE.MeshPhongMaterial({ color: 0x1e293b, shininess: 100 });
    desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.set(0, 0.8, 3);
    scene.add(desk);

    // L'Assistant Sentinel (Sphère Physique)
    const orbGeo = new THREE.SphereGeometry(0.3, 32, 32);
    const orbMat = new THREE.MeshStandardMaterial({ 
        color: 0x6366f1, 
        emissive: 0x6366f1, 
        emissiveIntensity: 2,
        transparent: true,
        opacity: 0.8 
    });
    sentinelOrb = new THREE.Mesh(orbGeo, orbMat);
    sentinelOrb.position.set(2.5, 1.8, 2);
    scene.add(sentinelOrb);

    // Animation de flottement du Sentinel
    function animate() {
        requestAnimationFrame(animate);
        
        const time = Date.now() * 0.002;
        sentinelOrb.position.y = 1.8 + Math.sin(time) * 0.1;
        sentinelOrb.rotation.y += 0.01;

        // Effet de souris pour bouger légèrement la caméra
        camera.position.x += (mouseX - camera.position.x) * 0.05;
        camera.position.y += (-(mouseY - 1.6) - camera.position.y) * 0.05;
        camera.lookAt(0, 1.6, 0);

        renderer.render(scene, camera);
    }

    let mouseX = 0, mouseY = 0;
    window.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX - window.innerWidth / 2) / 1000;
        mouseY = (e.clientY - window.innerHeight / 2) / 1000;
    });

    animate();
}

function resetView() { camera.position.set(0, 1.6, 5); }
function toggleHUD() {
    const hud = document.getElementById('mainHUD');
    hud.style.display = (hud.style.display === 'none') ? 'flex' : 'none';
}

// Changer la couleur du Sentinel selon l'état
function updateSentinelVisual(status) {
    if (status === 'risk') sentinelOrb.material.color.setHex(0xef4444);
    else sentinelOrb.material.color.setHex(0x10b981);
}

window.addEventListener('load', initCabinet);
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});