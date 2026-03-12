/**
 * MindCare Pro - Realistic Cabinet Engine
 */
let scene, camera, renderer, sentinel, roomLight;

function initCabinet() {
    const container = document.getElementById('world-container');
    
    // 1. Scène et Brouillard pour la profondeur
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.Fog(0x000000, 1, 15);

    // 2. Caméra (Position assise face au bureau)
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.4, 4);

    // 3. Renderer Haute Qualité
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // 4. Lumières du Cabinet
    const ambient = new THREE.AmbientLight(0xffffff, 0.1);
    scene.add(ambient);

    roomLight = new THREE.PointLight(0x6366f1, 2, 10);
    roomLight.position.set(0, 3, 2);
    roomLight.castShadow = true;
    scene.add(roomLight);

    // Lumière chaude de bureau
    const lampLight = new THREE.SpotLight(0xffaa00, 1.5);
    lampLight.position.set(-2, 2, 2);
    lampLight.angle = Math.PI / 4;
    scene.add(lampLight);

    // 5. Création de la pièce (Murs et Sol)
    const floorGeo = new THREE.PlaneGeometry(20, 20);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1, metalness: 0.5 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 0.1), wallMat);
    backWall.position.z = -2;
    scene.add(backWall);

    // 6. Le Bureau (Desk)
    const deskGeo = new THREE.BoxGeometry(4, 0.1, 2);
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.position.set(0, 0.8, 1);
    desk.castShadow = true;
    scene.add(desk);

    // 7. L'IA Sentinel (Cube Technologique)
    const sentinelGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const sentinelMat = new THREE.MeshStandardMaterial({ 
        color: 0x6366f1, 
        emissive: 0x6366f1, 
        emissiveIntensity: 1,
        wireframe: true 
    });
    sentinel = new THREE.Mesh(sentinelGeo, sentinelMat);
    sentinel.position.set(1.5, 1.3, 1);
    scene.add(sentinel);

    // Animation loop
    function animate() {
        requestAnimationFrame(animate);
        
        const time = Date.now() * 0.001;
        
        // Mouvement lent du Sentinel
        sentinel.rotation.y += 0.01;
        sentinel.rotation.z += 0.005;
        sentinel.position.y = 1.3 + Math.sin(time) * 0.05;

        // Effet de caméra fluide (Parallaxe)
        camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.05;
        camera.lookAt(0, 1.2, 0);

        renderer.render(scene, camera);
    }

    let mouseX = 0;
    window.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX - window.innerWidth / 2) / window.innerWidth;
    });

    animate();
}

// Fonction pour changer l'ambiance selon le risque
function updateCabinetMood(status) {
    if (status === 'risk') {
        roomLight.color.setHex(0xef4444); // Rouge alerte
        sentinel.material.color.setHex(0xef4444);
    } else {
        roomLight.color.setHex(0x10b981); // Vert stable
        sentinel.material.color.setHex(0x10b981);
    }
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

initCabinet();