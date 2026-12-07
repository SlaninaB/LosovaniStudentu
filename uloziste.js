const Uloziste = {
    KEYS: {
        STUDENTS: 'smart_derby_students',
        HISTORY: 'smart_derby_history',
        THEME: 'smart_derby_theme'
    },

    nactiStudenty() {
        const data = localStorage.getItem(this.KEYS.STUDENTS);
        return data ? JSON.parse(data) : [];
    },

    ulozStudenty(studenti) {
        localStorage.setItem(this.KEYS.STUDENTS, JSON.stringify(studenti));
    },

    nactiHistorii() {
        const data = localStorage.getItem(this.KEYS.HISTORY);
        return data ? JSON.parse(data) : [];
    },

    ulozHistorii(historie) {
        localStorage.setItem(this.KEYS.HISTORY, JSON.stringify(historie));
    },

    nactiTema() {
        return localStorage.getItem(this.KEYS.THEME) || 'light';
    },

    ulozTema(tema) {
        localStorage.setItem(this.KEYS.THEME, tema);
    },

    vymazVse() {
        localStorage.removeItem(this.KEYS.STUDENTS);
        localStorage.removeItem(this.KEYS.HISTORY);
    }
};