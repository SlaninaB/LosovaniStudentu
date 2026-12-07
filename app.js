document.addEventListener('DOMContentLoaded', () => {
    let studenti = Uloziste.nactiStudenty();
    let historie = Uloziste.nactiHistorii();
    let aktualniVitez = null;

    const inputName = document.getElementById('student-name');
    const btnAdd = document.getElementById('btn-add');
    const bulkTextarea = document.getElementById('bulk-names');
    const btnBulkAdd = document.getElementById('btn-bulk-add');
    const btnLoadDemo = document.getElementById('btn-load-demo');
    const studentListEl = document.getElementById('student-list');
    const activeCountEl = document.getElementById('active-count');
    
    const canvas = document.getElementById('arena-canvas');
    const btnDraw = document.getElementById('btn-draw');
    const animSpeedSelect = document.getElementById('anim-speed');
    
    const winnerOverlay = document.getElementById('winner-overlay');
    const winnerNameEl = document.getElementById('winner-name');
    const winnerCarEl = document.getElementById('winner-car-info');
    const btnEliminateWinner = document.getElementById('btn-eliminate-winner');
    const btnCloseOverlay = document.getElementById('btn-close-overlay');
    
    const historyListEl = document.getElementById('history-list');
    const btnRestoreAll = document.getElementById('btn-restore-all');
    const btnResetAll = document.getElementById('btn-reset-all');
    
    const btnTheme = document.getElementById('btn-theme');
    const btnSound = document.getElementById('btn-sound');

    const arena = new DemolicniArena(canvas, (vitez) => {
        aktualniVitez = vitez;
        btnDraw.disabled = false;
        
        const cas = new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        historie.unshift({ name: vitez.name, car: vitez.carLabel || '', time: cas });
        Uloziste.ulozHistorii(historie);
        vykresliHistorii();

        winnerNameEl.textContent = vitez.name;
        if (winnerCarEl) {
            winnerCarEl.textContent = `Vůz: ${vitez.carLabel} — Všichni ostatní skončili ve svodidlech!`;
        }
        winnerOverlay.classList.remove('hidden');
    });

    if (Uloziste.nactiTema() === 'dark') {
        document.body.classList.add('dark-mode');
        btnTheme.textContent = '☀️ Světlý režim';
    }

    function ulozAAktualizuj() {
        Uloziste.ulozStudenty(studenti);
        vykresliStudenty();
        const aktivni = studenti.filter(s => !s.eliminated);
        arena.pripravAuta(aktivni);
    }

    function vykresliStudenty() {
        studentListEl.innerHTML = '';
        const aktivni = studenti.filter(s => !s.eliminated);
        activeCountEl.textContent = `${aktivni.length} / ${studenti.length}`;

        studenti.forEach(student => {
            const li = document.createElement('li');
            li.className = `student-item ${student.eliminated ? 'eliminated' : ''}`;
            
            const spec = arena.urciVozidloProStudenta(student.name);
            const infoDiv = document.createElement('div');
            infoDiv.innerHTML = `<strong>${student.name}</strong><br><small style="color: var(--text-muted)">${spec.label}</small>`;

            const actions = document.createElement('div');
            actions.className = 'student-actions';

            const btnToggle = document.createElement('button');
            btnToggle.className = 'btn-secondary btn-icon';
            btnToggle.title = student.eliminated ? 'Vrátit do losování' : 'Vyřadit z losování';
            btnToggle.textContent = student.eliminated ? '↩️' : '🚫';
            btnToggle.onclick = () => {
                student.eliminated = !student.eliminated;
                ulozAAktualizuj();
            };

            const btnDelete = document.createElement('button');
            btnDelete.className = 'btn-danger btn-icon';
            btnDelete.title = 'Smazat studenta';
            btnDelete.textContent = '✕';
            btnDelete.onclick = () => {
                studenti = studenti.filter(s => s.id !== student.id);
                ulozAAktualizuj();
            };

            actions.appendChild(btnToggle);
            actions.appendChild(btnDelete);
            li.appendChild(infoDiv);
            li.appendChild(actions);
            studentListEl.appendChild(li);
        });
    }

    function vykresliHistorii() {
        historyListEl.innerHTML = '';
        historie.forEach(zaznam => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${zaznam.name}</strong> <span class="history-time">${zaznam.car ? zaznam.car + ' • ' : ''}Vylosováno v ${zaznam.time}</span>`;
            historyListEl.appendChild(li);
        });
    }

    function pridejStudenta(jmeno) {
        const cisteJmeno = jmeno.trim();
        if (!cisteJmeno) return;
        studenti.push({
            id: Date.now() + Math.random(),
            name: cisteJmeno,
            eliminated: false
        });
    }

    btnAdd.addEventListener('click', () => {
        pridejStudenta(inputName.value);
        inputName.value = '';
        ulozAAktualizuj();
    });

    inputName.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') btnAdd.click();
    });

    btnBulkAdd.addEventListener('click', () => {
        const text = bulkTextarea.value;
        const jmena = text.split(/[\n,]+/);
        jmena.forEach(j => pridejStudenta(j));
        bulkTextarea.value = '';
        ulozAAktualizuj();
    });

    // Tlačítko pro rychlé načtení všech jmen se speciálními vozy + pár dalších
    btnLoadDemo.addEventListener('click', () => {
        const sestava = [
            'Lenka Růžičková',
            'Břetislav Slanina',
            'Matěj Maršík',
            'David Jelínek',
            'Matyáš Sochor',
            'Václav Urban',
            'Ondřej Slovák',
            'Michal Bartoš',
            'Oliver Chán',
            'Barbora Pauknerová',
            'Jan Novák',
            'Petr Svoboda'
        ];
        sestava.forEach(j => pridejStudenta(j));
        ulozAAktualizuj();
    });

    btnDraw.addEventListener('click', () => {
        const aktivni = studenti.filter(s => !s.eliminated);
        if (aktivni.length === 0) {
            alert('Na dálnici nejsou žádní aktivní studenti! Přidejte je nebo obnovte vyřazené.');
            return;
        }
        winnerOverlay.classList.add('hidden');
        btnDraw.disabled = true;
        const rychlost = parseFloat(animSpeedSelect.value);
        arena.spustLosovani(aktivni, rychlost);
    });

    btnEliminateWinner.addEventListener('click', () => {
        if (aktualniVitez) {
            const nalezeny = studenti.find(s => s.id === aktualniVitez.id);
            if (nalezeny) nalezeny.eliminated = true;
            ulozAAktualizuj();
        }
        winnerOverlay.classList.add('hidden');
    });

    btnCloseOverlay.addEventListener('click', () => {
        winnerOverlay.classList.add('hidden');
        const aktivni = studenti.filter(s => !s.eliminated);
        arena.pripravAuta(aktivni);
    });

    btnRestoreAll.addEventListener('click', () => {
        studenti.forEach(s => s.eliminated = false);
        ulozAAktualizuj();
    });

    btnResetAll.addEventListener('click', () => {
        if (confirm('Opravdu chcete smazat celý seznam studentů i historii losování?')) {
            arena.stop();
            studenti = [];
            historie = [];
            Uloziste.vymazVse();
            vykresliStudenty();
            vykresliHistorii();
            arena.pripravAuta([]);
            winnerOverlay.classList.add('hidden');
            btnDraw.disabled = false;
        }
    });

    btnTheme.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('dark-mode');
        Uloziste.ulozTema(isDark ? 'dark' : 'light');
        btnTheme.textContent = isDark ? '☀️ Světlý režim' : '🌙 Tmavý režim';
    });

    btnSound.addEventListener('click', () => {
        arena.soundEnabled = !arena.soundEnabled;
        btnSound.textContent = arena.soundEnabled ? '🔊 Zvuk: ZAP' : '🔇 Zvuk: VYP';
    });

    vykresliStudenty();
    vykresliHistorii();
    const aktivniNaStartu = studenti.filter(s => !s.eliminated);
    arena.pripravAuta(aktivniNaStartu);
});