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
        this.roadworks = []; // Uzavírky / Práce na silnici
        this.roadOffset = 0;
        this.nextSignTimer = 45;
        this.nextRoadworkTimer = 110;
        this.isRunning = false;
        this.animationId = null;
        this.speedMultiplier = 1;
        this.soundEnabled = true;
        this.audioCtx = null;

        this.roadTop = 95;
        this.roadBottom = canvas.height - 55;
        this.laneHeight = (this.roadBottom - this.roadTop) / 4;
        this.lanes = [
            this.roadTop + this.laneHeight * 0.5,
            this.roadTop + this.laneHeight * 1.5,
            this.roadTop + this.laneHeight * 2.5,
            this.roadTop + this.laneHeight * 3.5
        ];

        this.dostupneZnacky = [
            { exit: 'EXIT 32', name: 'DOBŘÍŠ\nPŘÍBRAM', dist: '', type: 'double' },
            { exit: 'EXIT 41', name: 'PŘÍBRAM', dist: '500 m', type: 'single' },
            { exit: 'EXIT 24', name: 'MALÁ HRAŠTICE', dist: '500 m', type: 'single' },
            { exit: 'EXIT 32', name: 'STARÁ HUŤ', dist: '500 m', type: 'single' }
        ];

        this.images = {};
        this.loadSprites();
    }

    loadSprites() {
        const sprites = {
            'smart': 'smart.png',
            'audi_a3': 'audia3.png',
            'fabia_2006': 'modrafabia.png',
            'bus_conecto': 'conecto.png',
            'yeti': 'yeti.png',
            'octavia_sportline': 'octavia4.png',
            'scala': 'scala.png',
            'polo_2006': 'polo.png',
            'ford_fiesta': 'FordFiesta.png',
            'octavia_bezova': 'OctaviaBezova.png',
            'peugeot_206cc': 'Peugeot206cc.png',
            'peugeot_407cc': 'peugeot407cc.png',
            'octavia_cervena': 'OctaviaCervena.png',
            'seat': 'Seat.png',
            'kodiaq': 'Kodiaq.png',
            'renault_megane': 'RenaultMegane.png',
            'audi_a6': 'AudiA6.png',
            'kamiq': 'Kamiq.png',
            'peugeot_306': 'peugeot306.png',
            'mondeo': 'Mondeo.png',
            'iveco_crossway': 'IvecoCrossway.png'
        };

        for (const [key, src] of Object.entries(sprites)) {
            const img = new Image();
            img.src = src;
            img.onload = () => {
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

    shodujeSeJmeno(zadaneJmeno, krestni, prijmeni) {
        const clean = (str) => {
            return ' ' + str
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, ' ')
                .trim() + ' ';
        };

        const text = clean(zadaneJmeno);
        const k = clean(krestni);
        const p = clean(prijmeni);

        return text.includes(k) && text.includes(p);
    }

    urciVozidloProStudenta(jmeno) {
        if (this.shodujeSeJmeno(jmeno, 'Lenka', 'Ruzickova')) {
            return { model: 'smart', label: 'Smart ForTwo', color: '#f472b6', length: 56, width: 35, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Bretislav', 'Slanina')) {
            return { model: 'audi_a3', label: 'Audi A3 Sportback', color: '#cbd5e1', length: 80, width: 37, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matej', 'Marsik') || this.shodujeSeJmeno(jmeno, 'David', 'Jelinek')) {
            return { model: 'fabia_2006', label: 'Škoda Fabia (2006)', color: '#1d4ed8', length: 74, width: 36, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Vaclav', 'Urban') || this.shodujeSeJmeno(jmeno, 'Vasek', 'Urban')) {
            return { model: 'bus_conecto', label: 'MB-Conecto LF II. gen', color: '#dc2626', length: 165, width: 44, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Ondrej', 'Slovak')) {
            return { model: 'yeti', label: 'Škoda Yeti', color: '#7dd3fc', length: 78, width: 39, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Michal', 'Bartos')) {
            return { model: 'octavia_sportline', label: 'Škoda Octavia 4 Sportline', color: '#475569', length: 88, width: 37, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Oliver', 'Chan')) {
            return { model: 'scala', label: 'Škoda Scala', color: '#f8fafc', length: 82, width: 36, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Barbora', 'Pauknerova')) {
            return { model: 'polo_2006', label: 'VW Polo (2006)', color: '#4c1d95', length: 72, width: 35, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Karel', 'Cap')) {
            return { model: 'ford_fiesta', label: 'Ford Fiesta', color: '#3b82f6', length: 72, width: 35, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matous', 'Merka')) {
            return { model: 'octavia_bezova', label: 'Škoda Octavia (Béžová)', color: '#d6c7a9', length: 85, width: 37, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matyas', 'Sochor')) {
            return { model: 'peugeot_206cc', label: 'Peugeot 206 CC', color: '#f97316', length: 71, width: 35, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matyas', 'Prusa')) {
            return { model: 'peugeot_407cc', label: 'Peugeot 407 CC', color: '#64748b', length: 82, width: 37, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Marek', 'Novak')) {
            return { model: 'octavia_cervena', label: 'Škoda Octavia (Červená)', color: '#dc2626', length: 85, width: 37, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Jakub', 'Klejna')) {
            return { model: 'seat', label: 'Seat', color: '#e11d48', length: 78, width: 36, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Zdenek', 'Pilecky')) {
            return { model: 'kodiaq', label: 'Škoda Kodiaq', color: '#334155', length: 88, width: 40, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matej', 'Slanina')) {
            return { model: 'renault_megane', label: 'Renault Mégane', color: '#2563eb', length: 79, width: 36, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Mykhailo', 'Semenenko') || this.shodujeSeJmeno(jmeno, 'Maksym', 'Kaplun')) {
            return { model: 'audi_a6', label: 'Audi A6', color: '#1e293b', length: 90, width: 38, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Matyas', 'Dolansky')) {
            return { model: 'kamiq', label: 'Škoda Kamiq', color: '#0284c7', length: 78, width: 38, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Stepan', 'Chmelik')) {
            return { model: 'peugeot_306', label: 'Peugeot 306', color: '#16a34a', length: 74, width: 35, hp: 3 };
        }
        if (this.shodujeSeJmeno(jmeno, 'Michal', 'Hrdina')) {
            return { model: 'mondeo', label: 'Ford Mondeo', color: '#475569', length: 86, width: 37, hp: 3 };
        }

        return { model: 'iveco_crossway', label: 'Iveco Crossway', color: '#eab308', length: 165, width: 44, hp: 3 };
    }

    // Vytvoří novou uzavírku „Práce na silnici“ v krajním pruhu (0 nebo 3)
    vytvorUzavirku(startX) {
        const laneIndex = Math.random() < 0.5 ? 0 : 3; // Horní (levý) nebo spodní (pravý) pruh
        return {
            x: startX,
            y: this.lanes[laneIndex],
            laneIndex: laneIndex,
            length: 250,
            width: this.laneHeight - 14,
            blinkTimer: 0
        };
    }

    pripravAuta(aktivniStudenti) {
        this.stop();
        this.wrecks = [];
        this.particles = [];
        this.exhaustParticles = [];
        this.signs = [{ x: this.canvas.width - 220, ...this.dostupneZnacky[0] }];
        this.roadworks = [];
        this.nextRoadworkTimer = 180;

        const zamichani = [...aktivniStudenti];
        for (let i = zamichani.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [zamichani[i], zamichani[j]] = [zamichani[j], zamichani[i]];
        }

        const pocetSloupcu = Math.max(2, Math.ceil(zamichani.length / 3));
        const minX = 110;
        const maxX = this.canvas.width - 140;
        const krokX = pocetSloupcu > 1 ? (maxX - minX) / (pocetSloupcu - 1) : 0;

        const sloty = [];
        for (let col = 0; col < pocetSloupcu; col++) {
            for (let lane = 0; lane < 4; lane++) {
                sloty.push({
                    lane: lane,
                    x: minX + col * krokX + (Math.random() * 45 - 22)
                });
            }
        }

        for (let i = sloty.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [sloty[i], sloty[j]] = [sloty[j], sloty[i]];
        }

        this.cars = zamichani.map((student, idx) => {
            const spec = this.urciVozidloProStudenta(student.name);
            const slot = sloty[idx % sloty.length];
            const startX = Math.max(95, Math.min(slot.x, this.canvas.width - 120));

            return {
                id: student.id,
                name: student.name,
                spec: spec,
                x: startX,
                y: this.lanes[slot.lane],
                targetLane: slot.lane,
                targetX: startX,
                vx: (Math.random() - 0.5) * 2.5,
                vy: 0,
                tilt: 0,
                hp: spec.hp,
                maxHp: spec.hp,
                flashTimer: 0,
                laneChangeCooldown: 15 + Math.random() * 50,
                overtakeTimer: 20 + Math.random() * 45
            };
        });

        this.vykresliScenu();
    }

    spustLosovani(aktivniStudenti, speedMultiplier) {
        if (aktivniStudenti.length === 0) return;
        this.speedMultiplier = speedMultiplier;

        // Pokud auta nejsou připravená (nebo dojelo předchozí kolo a na trati zůstal jen 1 vítěz), připravíme nový rošt
        if (this.cars.length !== aktivniStudenti.length || this.wrecks.length > 0) {
            this.pripravAuta(aktivniStudenti);
        }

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
        const highwaySpeed = 8.2 * dt;

        this.roadOffset = (this.roadOffset + highwaySpeed) % 80;

        // Generování dálničních značek
        this.nextSignTimer -= dt;
        if (this.nextSignTimer <= 0) {
            const randSign = this.dostupneZnacky[Math.floor(Math.random() * this.dostupneZnacky.length)];
            this.signs.push({
                x: this.canvas.width + 130,
                ...randSign
            });
            this.nextSignTimer = 185 + Math.random() * 90;
        }

        for (let i = this.signs.length - 1; i >= 0; i--) {
            this.signs[i].x -= highwaySpeed;
            if (this.signs[i].x < -180) {
                this.signs.splice(i, 1);
            }
        }

        // Generování a pohyb uzavírek „Práce na silnici“
        this.nextRoadworkTimer -= dt;
        if (this.nextRoadworkTimer <= 0) {
            this.roadworks.push(this.vytvorUzavirku(this.canvas.width + 220));
            this.nextRoadworkTimer = 260 + Math.random() * 140;
        }

        for (let i = this.roadworks.length - 1; i >= 0; i--) {
            const rw = this.roadworks[i];
            rw.x -= highwaySpeed;
            rw.blinkTimer = (rw.blinkTimer + dt) % 24;
            if (rw.x + rw.length / 2 < -150) {
                this.roadworks.splice(i, 1);
            }
        }

        for (let i = this.wrecks.length - 1; i >= 0; i--) {
            this.wrecks[i].x -= highwaySpeed * 0.88;
            if (this.wrecks[i].x < -180) {
                this.wrecks.splice(i, 1);
            }
        }

        const isFinale = this.cars.length <= 4;

        for (const car of this.cars) {
            car.laneChangeCooldown -= dt;
            car.overtakeTimer -= dt;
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

            // Reakce na překážku „Práce na silnici“
            for (const rw of this.roadworks) {
                if (car.targetLane === rw.laneIndex && rw.x - car.x > -40 && rw.x - car.x < 340) {
                    car.targetLane = rw.laneIndex === 0 ? 1 : 2;
                    car.laneChangeCooldown = 25;
                }
            }

            // Logika předjíždění (extra aktivní na závěru při <= 4 autech)
            if (car.overtakeTimer <= 0 && this.cars.length > 1) {
                const souperi = this.cars.filter(c => c.id !== car.id);
                const souper = souperi[Math.floor(Math.random() * souperi.length)];

                if (car.x <= souper.x + 30) {
                    // Auto je vzadu -> vybočí do volného pruhu a předjede soupeře dopředu!
                    const volnePruhy = [0, 1, 2, 3].filter(l => l !== souper.targetLane);
                    car.targetLane = volnePruhy[Math.floor(Math.random() * volnePruhy.length)];
                    car.targetX = Math.min(this.canvas.width - 130, souper.x + 140 + Math.random() * 140);
                } else {
                    // Auto už vede -> buď drží tempo, nebo lehce zvolní a nechá se zase předjet
                    car.targetX = 180 + Math.random() * (this.canvas.width - 340);
                }

                car.overtakeTimer = isFinale
                    ? (30 + Math.random() * 35) // Na závěru se předjíždí velmi často
                    : (55 + Math.random() * 65);
            }

            // Změna pruhu pro souboje a taranování
            if (car.laneChangeCooldown <= 0) {
                if (this.cars.length > 1 && Math.random() < (isFinale ? 0.55 : 0.72)) {
                    const cil = this.cars[Math.floor(Math.random() * this.cars.length)];
                    if (cil.id !== car.id) {
                        car.targetLane = cil.targetLane;
                        car.targetX = cil.x;
                    }
                } else {
                    car.targetLane = Math.floor(Math.random() * 4);
                }
                car.laneChangeCooldown = isFinale ? (45 + Math.random() * 45) : (35 + Math.random() * 55);
            }

            // Plynulý pohyb mezi pruhy
            const targetY = this.lanes[car.targetLane];
            const dy = targetY - car.y;
            car.vy = dy * 0.11;
            car.y += car.vy * dt;

            car.tilt = Math.max(-0.24, Math.min(0.24, car.vy * 0.045));

            // Podélné zrychlování / brzdění při předjíždění směrem k targetX
            const dxTarget = car.targetX - car.x;
            const accel = Math.max(-0.35, Math.min(0.35, dxTarget * 0.0045));
            car.vx += (accel + (Math.random() - 0.5) * 0.25) * dt;
            car.vx *= 0.93;
            car.x += car.vx * dt;

            const halfLen = car.spec.length / 2;
            if (car.x < halfLen + 25) { car.x = halfLen + 25; car.vx = Math.abs(car.vx) + 1.2; }
            if (car.x > this.canvas.width - halfLen - 25) { car.x = this.canvas.width - halfLen - 25; car.vx = -Math.abs(car.vx) - 1.2; }

            // Kolize auta se stavbou „Práce na silnici“
            for (const rw of this.roadworks) {
                const dx = car.x - rw.x;
                const dyRw = car.y - rw.y;
                const hitX = (car.spec.length + rw.length) * 0.46;
                const hitY = (car.spec.width + rw.width) * 0.45;

                if (Math.abs(dx) < hitX && Math.abs(dyRw) < hitY) {
                    const safeLane = rw.laneIndex === 0 ? 1 : 2;
                    car.targetLane = safeLane;
                    car.y += (rw.laneIndex === 0 ? 18 : -18);
                    car.vx = -3.5;

                    if (car.flashTimer <= 0) {
                        car.hp -= 1;
                        car.flashTimer = 24;
                        this.playSound('crash');
                        this.vytvorExplozi(car.x + car.spec.length / 3, car.y, '#f97316', 18);
                        this.vytvorExplozi(car.x + car.spec.length / 3, car.y, '#ffffff', 10);
                    }
                }
            }
        }

        // Kolize mezi auty navzájem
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
                    const pushY = (dy >= 0 ? 1 : -1) * 14.0;

                    c1.vx -= pushX * (mass2 / totalMass);
                    c2.vx += pushX * (mass1 / totalMass);

                    c1.y -= pushY * (mass2 / totalMass);
                    c2.y += pushY * (mass1 / totalMass);

                    c1.y = Math.max(this.roadTop + 18, Math.min(this.roadBottom - 18, c1.y));
                    c2.y = Math.max(this.roadTop + 18, Math.min(this.roadBottom - 18, c2.y));

                    c1.targetLane = Math.floor(Math.random() * 4);
                    c2.targetLane = Math.floor(Math.random() * 4);

                    if (c1.flashTimer <= 0 && c2.flashTimer <= 0) {
                        const sanceC1Prezije = mass1 / totalMass;
                        const obet = Math.random() > sanceC1Prezije ? c1 : c2;
                        const utocnik = obet === c1 ? c2 : c1;

                        obet.hp -= 1;
                        obet.flashTimer = 18;
                        utocnik.flashTimer = 7;

                        if (utocnik.spec.model === 'bus_conecto' || utocnik.spec.model === 'iveco_crossway') {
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

    // Vykreslení jedné červenobílé vodicí desky (Z4) s blikajícím majákem
    nakresliVodiciDesku(ctx, x, y, isBlinking) {
        ctx.save();
        ctx.translate(x, y);

        // Podstavec
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-5, -13, 10, 26);

        // Červenobílá šikmá deska
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3.5, -11, 7, 22);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-3.5, -11, 7, 5);
        ctx.fillRect(-3.5, -2, 7, 5);
        ctx.fillRect(-3.5, 7, 7, 4);

        // Oranžový výstražný maják nahoře
        ctx.fillStyle = isBlinking ? '#facc15' : '#9a3412';
        ctx.beginPath();
        ctx.arc(0, -13, 3.5, 0, Math.PI * 2);
        ctx.fill();

        if (isBlinking) {
            ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
            ctx.beginPath();
            ctx.arc(0, -13, 9, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // Vykreslení celé uzavírky „Práce na silnici“ + cedule „Musíme to opravit ☹️“
    nakresliUzavirky(ctx) {
        for (const rw of this.roadworks) {
            ctx.save();
            const left = rw.x - rw.length / 2;
            const right = rw.x + rw.length / 2;
            const top = rw.y - rw.width / 2;
            const bottom = rw.y + rw.width / 2;
            const isBlink = rw.blinkTimer < 12;

            // 1. Vyfrézovaný tmavý asfalt na stavbě
            ctx.fillStyle = '#18181b';
            ctx.beginPath();
            ctx.roundRect(left + 25, top + 6, rw.length - 35, rw.width - 12, 6);
            ctx.fill();

            // Žluté dočasné stavební ohraničení
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([10, 6]);
            ctx.strokeRect(left + 25, top + 6, rw.length - 35, rw.width - 12);
            ctx.setLineDash([]);

            // 2. Stavební stroj (oranžový válec / bagr na stavbě)
            const machX = rw.x + 25;
            const machY = rw.y;
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.roundRect(machX - 22, machY - 13, 44, 26, 4);
            ctx.fill();
            ctx.fillStyle = '#1e293b'; // Kabina
            ctx.fillRect(machX - 6, machY - 10, 14, 20);
            ctx.fillStyle = '#52525b'; // Válec vpředu
            ctx.fillRect(machX + 20, machY - 15, 10, 30);

            // 3. Šikmá náběhová řada červenobílých vodicích znaků (svádí auta z pruhu)
            const pocetZkosenych = 5;
            for (let k = 0; k < pocetZkosenych; k++) {
                const ratio = k / (pocetZkosenych - 1);
                const zx = (left - 35) + ratio * 65;
                // V horním pruhu (0) se zkosení svažuje dolů, ve spodním (3) nahoru
                const zy = rw.laneIndex === 0
                    ? (top + 8) + ratio * (rw.width - 16)
                    : (bottom - 8) - ratio * (rw.width - 16);
                this.nakresliVodiciDesku(ctx, zx, zy, isBlink);
            }

            // 4. Podélná řada červenobílých vodicích znaků podél stavby
            const edgeY = rw.laneIndex === 0 ? bottom : top;
            for (let zx = left + 35; zx <= right; zx += 34) {
                this.nakresliVodiciDesku(ctx, zx, edgeY, isBlink);
            }

            // 5. Oranžová informační cedule „Musíme to opravit ☹️“
            const boardW = 168;
            const boardH = 54;
            const boardX = rw.x - boardW / 2 - 10;
            const boardY = rw.laneIndex === 0 ? top - 34 : bottom - 20;

            // Stín pod cedulí
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.roundRect(boardX + 3, boardY + 3, boardW, boardH, 6);
            ctx.fill();

            // Oranžový podklad dopravní tabule
            ctx.fillStyle = '#f97316';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(boardX, boardY, boardW, boardH, 6);
            ctx.fill();
            ctx.stroke();

            // Výstražný trojúhelník „Práce na silnici“ vlevo na ceduli
            const triX = boardX + 22;
            const triY = boardY + 27;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(triX, triY - 14);
            ctx.lineTo(triX + 14, triY + 11);
            ctx.lineTo(triX - 14, triY + 11);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Silueta kopáče v trojúhelníku
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.arc(triX - 2, triY - 1, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(triX - 4, triY + 2, 4, 6);
            ctx.fillRect(triX + 1, triY + 5, 6, 3);

            // Text „Musíme to opravit“ + smutný smajlík
            ctx.fillStyle = '#111827';
            ctx.font = 'bold 12.5px "Segoe UI", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('Musíme to opravit', boardX + 42, boardY + 23);

            // Nakreslený smutný smajlík ☹️
            const faceX = boardX + 98;
            const faceY = boardY + 40;
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(faceX, faceY, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Oči
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(faceX - 3, faceY - 2.5, 1.3, 0, Math.PI * 2);
            ctx.arc(faceX + 3, faceY - 2.5, 1.3, 0, Math.PI * 2);
            ctx.fill();

            // Smutná pusa
            ctx.beginPath();
            ctx.arc(faceX, faceY + 5.5, 4.2, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            ctx.restore();
        }
    }

    nakresliDopravniZnacky(ctx) {
        for (const sign of this.signs) {
            ctx.save();
            const boxW = 145;
            const boxH = 66;
            const x = sign.x;
            const y = 10;

            ctx.fillStyle = '#52525b';
            ctx.fillRect(x + 14, y + boxH, 4, 18);
            ctx.fillRect(x + boxW - 18, y + boxH, 4, 18);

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
            ctx.fillText(sign.exit, x + boxW / 2, y + 15);

            ctx.strokeStyle = 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + 20);
            ctx.lineTo(x + boxW - 6, y + 20);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            if (sign.type === 'double') {
                const lines = sign.name.split('\n');
                ctx.font = 'bold 15px "Segoe UI", sans-serif';
                ctx.fillText(lines[0], x + boxW / 2, y + 38);
                ctx.fillText(lines[1], x + boxW / 2, y + 56);
            } else {
                ctx.font = 'bold 14px "Segoe UI", sans-serif';
                ctx.fillText(sign.name, x + boxW / 2, y + 39);
                ctx.font = '11px "Segoe UI", sans-serif';
                ctx.fillStyle = '#cbd5e1';
                ctx.fillText(`${sign.dist} ↗`, x + boxW / 2, y + 55);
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
            const aspect = carImg.naturalWidth / carImg.naturalHeight;
            let drawW = L * 1.15;
            let drawH = drawW / aspect;

            const maxH = W * 1.45;
            if (drawH > maxH) {
                drawH = maxH;
                drawW = drawH * aspect;
            }

            if (isWreck) {
                ctx.filter = 'grayscale(100%) brightness(35%) contrast(130%)';
            } else if (car.flashTimer > 0) {
                ctx.filter = 'brightness(160%) sepia(60%) hue-rotate(-50deg)';
            }

            ctx.drawImage(carImg, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.filter = 'none';
        } else {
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

        ctx.save();
        ctx.textAlign = 'center';
        if (isWreck) {
            ctx.font = 'bold 11.5px "Segoe UI", sans-serif';
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText(`💥 ${car.name}`, car.x, car.y - W / 2 - 10);
        } else {
            ctx.font = 'bold 12px "Segoe UI", sans-serif';
            const labelText = car.name;
            const textW = ctx.measureText(labelText).width;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.beginPath();
            ctx.roundRect(car.x - textW / 2 - 5, car.y - W / 2 - 26, textW + 10, 17, 4);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.fillText(labelText, car.x, car.y - W / 2 - 13);

            const barWidth = 7;
            const totalW = car.maxHp * (barWidth + 2);
            for (let i = 0; i < car.maxHp; i++) {
                ctx.fillStyle = i < car.hp ? '#4ade80' : '#ef4444';
                ctx.fillRect(car.x - totalW / 2 + i * (barWidth + 2), car.y + W / 2 + 6, barWidth, 3.5);
            }
        }
        ctx.restore();
    }

    vykresliScenu() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.nakresliDalnici(ctx);
        this.nakresliDopravniZnacky(ctx);
        this.nakresliUzavirky(ctx);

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
            ctx.fillRect(240, this.canvas.height / 2 - 24, this.canvas.width - 480, 48);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 17px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Přidejte studenty vlevo, aby mohli vyjet na dálnici D4!', this.canvas.width / 2, this.canvas.height / 2 + 6);
        }
    }
}