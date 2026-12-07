class DemolicniArena {
    constructor(canvas, onWinnerCallback) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.onWinner = onWinnerCallback;
        this.cars = [];
        this.particles = [];
        this.exhaustParticles = [];
        this.wrecks = [];
        this.signs = [];
        this.roadOffset = 0;
        this.nextSignTimer = 45;
        this.isRunning = false;
        this.animationId = null;
        this.speedMultiplier = 1;
        this.soundEnabled = true;
        this.audioCtx = null;

        this.roadTop = 85;
        this.roadBottom = canvas.height - 55;
        const laneHeight = (this.roadBottom - this.roadTop) / 4;
        this.lanes = [
            this.roadTop + laneHeight * 0.5,
            this.roadTop + laneHeight * 1.5,
            this.roadTop + laneHeight * 2.5,
            this.roadTop + laneHeight * 3.5
        ];

        this.dostupneZnacky = [
            { exit: 'EXIT 32', name: 'DOBŘÍŠ\nPŘÍBRAM', dist: '', type: 'double' },
            { exit: 'EXIT 41', name: 'PŘÍBRAM', dist: '500 m', type: 'single' },
            { exit: 'EXIT 24', name: 'MALÁ HRAŠTICE', dist: '500 m', type: 'single' },
            { exit: 'EXIT 32', name: 'STARÁ HUŤ', dist: '500 m', type: 'single' }
        ];

        // --- NAČTENÍ TVÝCH KONKRÉTNÍCH PNG OBRÁZKŮ Z KOŘENOVÉ SLOŽKY ---
        this.images = {};
        this.loadSprites();
    }

    loadSprites() {
        const sprites = {
            'smart': 'smart.png',
            'audi_a3': 'audia3.png',
            'fabia_2006': 'modrafabia.png',
            'fabia_2011': 'oranzovafabia.png', // Pokud nemáš, použije se záložní grafika
            'bus_conecto': 'conecto.png',
            'yeti': 'yeti.png',
            'octavia_sportline': 'octavia4.png',
            'scala': 'scala.png',
            'polo_2006': 'polo.png',
            'truck': 'truck.png',
            'generic_car': 'generic_car.png',
            'wreck': 'wreck.png'
        };

        for (const [key, src] of Object.entries(sprites)) {
            const img = new Image();
            img.src = src;
            img.onload = () => {
                // Překreslí scénu hned, jakmile se obrázek načte
                if (!this.isRunning) this.vykresliScenu();
            };
            this.images[key] = img;
        }
    }

    playSound(type) {
        if (!this.soundEnabled) return;
        try {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);

            const now = this.audioCtx.currentTime;
            if (type === 'crash') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(115, now);
                osc.frequency.exponentialRampToValueAtTime(24, now + 0.3);
                gain.gain.setValueAtTime(0.28, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
            } else if (type === 'horn') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(135, now);
                gain.gain.setValueAtTime(0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
                osc.start(now);
                osc.stop(now + 0.4);
            } else if (type === 'win') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(440, now);
                osc.frequency.setValueAtTime(554, now + 0.12);
                osc.frequency.setValueAtTime(659, now + 0.24);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
                osc.start(now);
                osc.stop(now + 0.6);
            }
        } catch (e) {}
    }

    urciVozidloProStudenta(jmeno) {
        const norm = jmeno.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        if (norm.includes('lenka ruzickova')) {
            return { model: 'smart', label: 'Smart ForTwo', color: '#f472b6', length: 52, width: 32, hp: 3 };
        }
        if (norm.includes('bretislav slanina')) {
            return { model: 'audi_a3', label: 'Audi A3 Sportback (2010)', color: '#cbd5e1', length: 74, width: 34, hp: 3 };
        }
        if (norm.includes('matej marsik') || norm.includes('david jelinek')) {
            return { model: 'fabia_2006', label: 'Škoda Fabia (2006)', color: '#1d4ed8', length: 68, width: 33, hp: 3 };
        }
        if (norm.includes('matyas sochor')) {
            return { model: 'fabia_2011', label: 'Škoda Fabia (2011)', color: '#f97316', length: 68, width: 33, hp: 3 };
        }
        if (norm.includes('vaclav urban') || norm.includes('vasek urban')) {
            return { model: 'bus_conecto', label: 'MB-Conecto LF II. gen', color: '#dc2626', length: 150, width: 40, hp: 3 };
        }
        if (norm.includes('ondrej slovak')) {
            return { model: 'yeti', label: 'Škoda Yeti', color: '#7dd3fc', length: 72, width: 36, hp: 3 };
        }
        if (norm.includes('michal bartos')) {
            return { model: 'octavia_sportline', label: 'Škoda Octavia 4 Sedan Sportline', color: '#475569', length: 82, width: 34, hp: 3 };
        }
        if (norm.includes('oliver chan')) {
            return { model: 'scala', label: 'Škoda Scala', color: '#f8fafc', length: 75, width: 33, hp: 3 };
        }
        if (norm.includes('barbora pauknerova')) {
            return { model: 'polo_2006', label: 'VW Polo (2006)', color: '#4c1d95', length: 66, width: 32, hp: 3 };
        }

        const nahodnyTyp = Math.random();
        if (nahodnyTyp < 0.35) {
            return { model: 'truck', label: 'Kamion s návěsem', color: '#facc15', length: 155, width: 38, hp: 4 };
        } else {
            const barvy = ['#22c55e', '#facc15', '#06b6d4', '#e11d48'];
            return { model: 'generic_car', label: 'Osobní auto', color: barvy[Math.floor(Math.random() * barvy.length)], length: 70, width: 33, hp: 3 };
        }
    }

    pripravAuta(aktivniStudenti) {
        this.stop();
        this.wrecks = [];
        this.particles = [];
        this.exhaustParticles = [];
        this.signs = [{ x: 580, ...this.dostupneZnacky[0] }];

        this.cars = aktivniStudenti.map((student, idx) => {
            const spec = this.urciVozidloProStudenta(student.name);
            const laneIndex = idx % 4;
            const startX = 95 + (Math.floor(idx / 4) * 155) + (Math.random() * 35 - 17);
            return {
                id: student.id,
                name: student.name,
                spec: spec,
                x: Math.min(startX, this.canvas.width - 110),
                y: this.lanes[laneIndex],
                targetLane: laneIndex,
                vx: (Math.random() - 0.5) * 2,
                vy: 0,
                tilt: 0,
                hp: spec.hp,
                maxHp: spec.hp,
                flashTimer: 0,
                laneChangeCooldown: 20 + Math.random() * 55
            };
        });
        this.vykresliScenu();
    }

    spustLosovani(aktivniStudenti, speedMultiplier) {
        if (aktivniStudenti.length === 0) return;
        this.speedMultiplier = speedMultiplier;
        this.pripravAuta(aktivniStudenti);

        if (aktivniStudenti.length === 1) {
            this.playSound('win');
            this.onWinner(aktivniStudenti[0]);
            return;
        }

        this.isRunning = true;
        const loop = () => {
            if (!this.isRunning) return;
            this.aktualizujFyziku();
            this.vykresliScenu();
            this.animationId = requestAnimationFrame(loop);
        };
        this.animationId = requestAnimationFrame(loop);
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    vytvorExplozi(x, y, color, count = 22) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.2 + Math.random() * 6.0;
            this.particles.push({
                x, y,
                vx: Math.cos(ang) * spd - 3,
                vy: Math.sin(ang) * spd,
                life: 1.0,
                color: color
            });
        }
    }

    aktualizujFyziku() {
        const dt = this.speedMultiplier;
        const highwaySpeed = 7.8 * dt;

        this.roadOffset = (this.roadOffset + highwaySpeed) % 80;

        this.nextSignTimer -= dt;
        if (this.nextSignTimer <= 0) {
            const randSign = this.dostupneZnacky[Math.floor(Math.random() * this.dostupneZnacky.length)];
            this.signs.push({
                x: this.canvas.width + 130,
                ...randSign
            });
            this.nextSignTimer = 165 + Math.random() * 90;
        }

        for (let i = this.signs.length - 1; i >= 0; i--) {
            this.signs[i].x -= highwaySpeed;
            if (this.signs[i].x < -180) {
                this.signs.splice(i, 1);
            }
        }

        for (let i = this.wrecks.length - 1; i >= 0; i--) {
            this.wrecks[i].x -= highwaySpeed * 0.88;
            if (this.wrecks[i].x < -170) {
                this.wrecks.splice(i, 1);
            }
        }

        for (const car of this.cars) {
            car.laneChangeCooldown -= dt;
            if (car.flashTimer > 0) car.flashTimer -= dt;

            if (Math.random() < 0.45 * dt) {
                this.exhaustParticles.push({
                    x: car.x - car.spec.length / 2 - 2,
                    y: car.y + (Math.random() * 8 - 4),
                    vx: -highwaySpeed * 0.65 - Math.random() * 2,
                    vy: (Math.random() - 0.5) * 0.8,
                    size: 3 + Math.random() * 4,
                    life: 0.55
                });
            }

            if (car.laneChangeCooldown <= 0) {
                if (this.cars.length > 1 && Math.random() < 0.74) {
                    const cil = this.cars[Math.floor(Math.random() * this.cars.length)];
                    if (cil.id !== car.id) {
                        car.targetLane = cil.targetLane;
                        car.vx += (cil.x - car.x) * 0.03;
                    }
                } else {
                    car.targetLane = Math.floor(Math.random() * 4);
                }
                car.laneChangeCooldown = 35 + Math.random() * 55;
            }

            const targetY = this.lanes[car.targetLane];
            const dy = targetY - car.y;
            car.vy = dy * 0.11;
            car.y += car.vy * dt;

            car.tilt = Math.max(-0.24, Math.min(0.24, car.vy * 0.045));

            car.vx += (Math.random() - 0.5) * 0.45 * dt;
            car.vx *= 0.94;
            car.x += car.vx * dt;

            const halfLen = car.spec.length / 2;
            if (car.x < halfLen + 20) { car.x = halfLen + 20; car.vx = Math.abs(car.vx) + 1.2; }
            if (car.x > this.canvas.width - halfLen - 20) { car.x = this.canvas.width - halfLen - 20; car.vx = -Math.abs(car.vx) - 1.2; }
        }

        for (let i = 0; i < this.cars.length; i++) {
            for (let j = i + 1; j < this.cars.length; j++) {
                const c1 = this.cars[i];
                const c2 = this.cars[j];

                const dx = c2.x - c1.x;
                const dy = c2.y - c1.y;
                const minDistX = (c1.spec.length + c2.spec.length) * 0.47;
                const minDistY = (c1.spec.width + c2.spec.width) * 0.46;

                if (Math.abs(dx) < minDistX && Math.abs(dy) < minDistY) {
                    const mass1 = c1.spec.length;
                    const mass2 = c2.spec.length;
                    const totalMass = mass1 + mass2;

                    const pushX = (dx >= 0 ? 1 : -1) * 3.5;
                    const pushY = (dy >= 0 ? 1 : -1) * 12.0;

                    c1.vx -= pushX * (mass2 / totalMass);
                    c2.vx += pushX * (mass1 / totalMass);

                    c1.y -= pushY * (mass2 / totalMass);
                    c2.y += pushY * (mass1 / totalMass);

                    c1.y = Math.max(this.roadTop + 15, Math.min(this.roadBottom - 15, c1.y));
                    c2.y = Math.max(this.roadTop + 15, Math.min(this.roadBottom - 15, c2.y));

                    c1.targetLane = Math.floor(Math.random() * 4);
                    c2.targetLane = Math.floor(Math.random() * 4);

                    if (c1.flashTimer <= 0 && c2.flashTimer <= 0) {
                        const sanceC1Prezije = mass1 / totalMass;
                        const obet = Math.random() > sanceC1Prezije ? c1 : c2;
                        const utocnik = obet === c1 ? c2 : c1;

                        obet.hp -= 1;
                        obet.flashTimer = 18;
                        utocnik.flashTimer = 7;

                        if (utocnik.spec.model === 'bus_conecto' || utocnik.spec.model === 'truck') {
                            this.playSound('horn');
                        } else {
                            this.playSound('crash');
                        }

                        this.vytvorExplozi((c1.x + c2.x) / 2, (c1.y + c2.y) / 2, '#fbbf24', 16);
                        this.vytvorExplozi((c1.x + c2.x) / 2, (c1.y + c2.y) / 2, '#ef4444', 8);
                    }
                }
            }
        }

        for (let i = this.cars.length - 1; i >= 0; i--) {
            if (this.cars[i].hp <= 0) {
                const znicene = this.cars[i];
                this.vytvorExplozi(znicene.x, znicene.y, '#f87171', 45);
                this.vytvorExplozi(znicene.x, znicene.y, '#000000', 30);
                this.playSound('crash');
                this.wrecks.push({
                    x: znicene.x,
                    y: znicene.y,
                    tilt: (Math.random() - 0.5) * 0.7,
                    name: znicene.name,
                    spec: znicene.spec
                });
                this.cars.splice(i, 1);
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= 0.038 * dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.exhaustParticles.length - 1; i >= 0; i--) {
            const ep = this.exhaustParticles[i];
            ep.x += ep.vx;
            ep.y += ep.vy;
            ep.size += 0.25 * dt;
            ep.life -= 0.025 * dt;
            if (ep.life <= 0) this.exhaustParticles.splice(i, 1);
        }

        if (this.cars.length === 1) {
            const vitez = this.cars[0];
            vitez.tilt = 0;
            this.vykresliScenu();
            this.stop();
            this.playSound('win');
            setTimeout(() => {
                this.onWinner({ id: vitez.id, name: vitez.name, carLabel: vitez.spec.label });
            }, 500);
        }
    }

    nakresliDalnici(ctx) {
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, w, h);

        const roadGrad = ctx.createLinearGradient(0, this.roadTop, 0, this.roadBottom);
        roadGrad.addColorStop(0, '#27272a');
        roadGrad.addColorStop(0.5, '#33363b');
        roadGrad.addColorStop(1, '#27272a');
        ctx.fillStyle = roadGrad;
        ctx.fillRect(0, this.roadTop, w, this.roadBottom - this.roadTop);

        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(0, this.roadTop + 4, w, 3.5);
        ctx.fillRect(0, this.roadBottom - 7.5, w, 3.5);

        [this.roadTop - 18, this.roadBottom + 4].forEach(guardY => {
            ctx.fillStyle = '#71717a';
            ctx.fillRect(0, guardY, w, 12);
            ctx.fillStyle = '#a1a1aa';
            ctx.fillRect(0, guardY + 2, w, 3);
            ctx.fillStyle = '#3f3f46';
            ctx.fillRect(0, guardY + 7, w, 3);

            for (let x = -this.roadOffset; x < w; x += 40) {
                ctx.fillStyle = '#27272a';
                ctx.fillRect(x, guardY - 2, 6, 16);
                ctx.fillStyle = '#e4e4e7';
                ctx.fillRect(x + 1, guardY + 3, 4, 6);
            }
        });

        const laneHeight = (this.roadBottom - this.roadTop) / 4;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        for (let lane = 1; lane <= 3; lane++) {
            const lineY = this.roadTop + lane * laneHeight - 2;
            for (let x = -this.roadOffset; x < w; x += 80) {
                ctx.fillRect(x, lineY, 44, 4);
            }
        }
    }

    nakresliDopravniZnacky(ctx) {
        for (const sign of this.signs) {
            ctx.save();
            const boxW = 135;
            const boxH = 62;
            const x = sign.x;
            const y = 8;

            ctx.fillStyle = '#52525b';
            ctx.fillRect(x + 14, y + boxH, 4, 15);
            ctx.fillRect(x + boxW - 18, y + boxH, 4, 15);

            ctx.fillStyle = '#1e3a8a';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(x, y, boxW, boxH, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#facc15';
            ctx.font = 'bold 11px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(sign.exit, x + boxW / 2, y + 14);

            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + 18);
            ctx.lineTo(x + boxW - 6, y + 18);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            if (sign.type === 'double') {
                const lines = sign.name.split('\n');
                ctx.font = 'bold 14px "Segoe UI", sans-serif';
                ctx.fillText(lines[0], x + boxW / 2, y + 35);
                ctx.fillText(lines[1], x + boxW / 2, y + 53);
            } else {
                ctx.font = 'bold 13px "Segoe UI", sans-serif';
                ctx.fillText(sign.name, x + boxW / 2, y + 36);
                ctx.font = '11px "Segoe UI", sans-serif';
                ctx.fillStyle = '#cbd5e1';
                ctx.fillText(`${sign.dist} ↗`, x + boxW / 2, y + 52);
            }
            ctx.restore();
        }
    }

    nakresliVozidlo(ctx, car, isWreck = false) {
        const { model, color, length: L, width: W } = car.spec;
        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.rotate(car.tilt);

        const carImg = this.images[model];
        const hasLoadedImage = carImg && carImg.complete && carImg.naturalWidth !== 0;

        if (hasLoadedImage) {
            // Automatický přepočet rozměrů podle skutečného poměru stran tvého PNG obrázku
            const aspect = carImg.naturalWidth / carImg.naturalHeight;
            let drawW = L * 1.15; // Mírně zvětšeno, aby vynikly detaily
            let drawH = drawW / aspect;

            // Ochrana, aby moc vysoký obrázek nepřesahoval jízdní pruh
            const maxH = W * 1.45;
            if (drawH > maxH) {
                drawH = maxH;
                drawW = drawH * aspect;
            }

            // Pokud jde o vrak, ztmavíme obrázek pomocí CSS filtru na canvasu
            if (isWreck) {
                ctx.filter = 'grayscale(100%) brightness(35%) contrast(130%)';
            } else if (car.flashTimer > 0) {
                // Krátké bliknutí při nárazu
                ctx.filter = 'brightness(160%) sepia(60%) hue-rotate(-50deg)';
            }

            ctx.drawImage(carImg, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = 'none';
        } else {
            // Záložní kresba pro auta, ke kterým PNG soubor neexistuje (např. oranžová Fabia nebo kamion)
            ctx.fillStyle = isWreck ? '#3f3f46' : (car.flashTimer > 0 ? '#fca5a5' : (color || '#3b82f6'));
            ctx.beginPath();
            ctx.roundRect(-L / 2, -W / 2, L, W, 7);
            ctx.fill();

            ctx.fillStyle = isWreck ? '#18181b' : '#1e293b';
            ctx.beginPath();
            ctx.roundRect(L / 2 - 22, -W / 2 + 4, 11, W - 8, 2);
            ctx.fill();
        }

        ctx.restore();

        // Jmenovka řidiče a ukazatel životů
        ctx.save();
        ctx.textAlign = 'center';
        if (isWreck) {
            ctx.font = 'bold 11px "Segoe UI", sans-serif';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`💥 ${car.name}`, car.x, car.y - W / 2 - 10);
        } else {
            ctx.font = 'bold 11.5px "Segoe UI", sans-serif';
            const labelText = car.name;
            const textW = ctx.measureText(labelText).width;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.beginPath();
            ctx.roundRect(car.x - textW / 2 - 5, car.y - W / 2 - 25, textW + 10, 16, 4);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.fillText(labelText, car.x, car.y - W / 2 - 13);

            const barWidth = 6.5;
            const totalW = car.maxHp * (barWidth + 2);
            for (let i = 0; i < car.maxHp; i++) {
                ctx.fillStyle = i < car.hp ? '#4ade80' : '#ef4444';
                ctx.fillRect(car.x - totalW / 2 + i * (barWidth + 2), car.y + W / 2 + 6, barWidth, 3);
            }
        }
        ctx.restore();
    }

    vykresliScenu() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.nakresliDalnici(ctx);
        this.nakresliDopravniZnacky(ctx);

        for (const ep of this.exhaustParticles) {
            ctx.globalAlpha = Math.max(0, ep.life * 0.45);
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(ep.x, ep.y, ep.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        for (const wreck of this.wrecks) {
            this.nakresliVozidlo(ctx, wreck, true);
        }

        for (const car of this.cars) {
            this.nakresliVozidlo(ctx, car, false);
        }

        for (const p of this.particles) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        if (this.cars.length === 0 && this.wrecks.length === 0) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(120, this.canvas.height / 2 - 22, this.canvas.width - 240, 44);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 16px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Přidejte studenty vlevo, aby mohli vyjet na dálnici D4!', this.canvas.width / 2, this.canvas.height / 2 + 6);
        }
    }
}