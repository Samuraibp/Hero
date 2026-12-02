const KEY = 'rpg_inventory_save_v1', MAX_INV = 20;
const TYPES = ['Weapon', 'Helmet', 'Armor', 'Boots', 'Ring', 'Potion'];
const SLOTS = ['Weapon', 'Helmet', 'Armor', 'Boots', 'Ring'];
const RAR = ['Common', 'Rare', 'Epic', 'Legendary'];
const ICON = { Weapon: '⚔️', Helmet: '🪖', Armor: '🛡️', Boots: '🥾', Ring: '💍', Potion: '🧪' };
const RU = { hp: 'HP', attack: 'Attack', defense: 'Defense' };
const CLASSES = {
    Warrior: { hp: 200, attack: 20, defense: 30 },
    Assassin: { hp: 120, attack: 40, defense: 10 },
    Mage: { hp: 100, attack: 50, defense: 5 }
};

const CATALOG = [
    ['w1', 'Ржавый меч', 'Weapon', 'Common', { attack: 5 }, 20, 'Старый, но всё ещё острый.'],
    ['w2', 'Стальной клинок', 'Weapon', 'Rare', { attack: 12 }, 120, 'Надёжное оружие стражников.'],
    ['w3', 'Пламенный кинжал', 'Weapon', 'Epic', { attack: 22 }, 400, 'Лезвие пылает при каждом ударе.'],
    ['w4', 'Экскалибур', 'Weapon', 'Legendary', { attack: 40, defense: 5 }, 1500, 'Меч королей, выбирающий владельца.'],
    ['h1', 'Кожаный капюшон', 'Helmet', 'Common', { defense: 3 }, 15, 'Защищает от дождя и случайных стрел.'],
    ['h2', 'Рыцарский шлем', 'Helmet', 'Rare', { defense: 8, hp: 10 }, 110, 'Тяжёлый стальной шлем.'],
    ['h3', 'Корона мудреца', 'Helmet', 'Epic', { attack: 10, defense: 6, hp: 20 }, 420, 'Шепчет древние заклинания.'],
    ['a1', 'Кожаная куртка', 'Armor', 'Common', { defense: 5 }, 25, 'Лёгкая и удобная.'],
    ['a2', 'Кольчуга', 'Armor', 'Rare', { defense: 14, hp: 20 }, 150, 'Тысячи стальных колец.'],
    ['a3', 'Мантия архимага', 'Armor', 'Epic', { attack: 15, defense: 8, hp: 30 }, 450, 'Ткань, сотканная из звёздного света.'],
    ['a4', 'Доспех дракона', 'Armor', 'Legendary', { defense: 40, hp: 100 }, 1600, 'Чешуя древнего дракона.'],
    ['b1', 'Сандалии', 'Boots', 'Common', { defense: 1 }, 10, 'Лучше, чем босиком.'],
    ['b2', 'Сапоги скорохода', 'Boots', 'Rare', { defense: 4, attack: 4 }, 100, 'Ноги сами несут вперёд.'],
    ['b3', 'Сапоги теней', 'Boots', 'Epic', { defense: 6, attack: 10 }, 380, 'Не оставляют следов.'],
    ['r1', 'Медное кольцо', 'Ring', 'Common', { hp: 10 }, 12, 'Простое украшение.'],
    ['r2', 'Кольцо силы', 'Ring', 'Rare', { attack: 10 }, 130, 'Наполняет руки мощью.'],
    ['r3', 'Кольцо вампира', 'Ring', 'Epic', { attack: 12, hp: 40 }, 430, 'Жаждет чужой крови.'],
    ['r4', 'Кольцо Вечности', 'Ring', 'Legendary', { attack: 25, defense: 15, hp: 80 }, 1700, 'Время не властно над владельцем.'],
    ['p1', 'Малое зелье', 'Potion', 'Common', { hp: 30 }, 10, 'Восстанавливает 30 HP.'],
    ['p2', 'Большое зелье', 'Potion', 'Rare', { hp: 80 }, 60, 'Восстанавливает 80 HP.'],
    ['p3', 'Эликсир жизни', 'Potion', 'Epic', { hp: 200 }, 250, 'Восстанавливает 200 HP.']
].map(([cid, name, type, rarity, stats, cost, desc]) => ({ cid, name, type, rarity, stats, cost, desc }));
const WEIGHTS = { Common: 60, Rare: 25, Epic: 11, Legendary: 4 };

let uid = 0;
const newItem = c => ({
    id: c.cid + '-' + Date.now().toString(36) + (uid++).toString(36),
    name: c.name, type: c.type, rarity: c.rarity, stats: { ...c.stats }, cost: c.cost, desc: c.desc
});

class Player {
    constructor(d) {
        this.name = d.name; this.cls = d.cls; this.level = d.level ?? 1; this.gold = d.gold ?? 500;
        this.inventory = d.inventory || [];
        this.equipment = Object.assign({ Weapon: null, Helmet: null, Armor: null, Boots: null, Ring: null }, d.equipment || {});
        this.hp = d.hp ?? null;
        if (this.hp === null || this.hp > this.stats.hp) this.hp = this.stats.hp;
    }
    static create(name, cls) { return new Player({ name, cls }); }
    static from(d) { return new Player({ ...d.character, inventory: d.inventory, equipment: d.equipment }); }
    get stats() {
        const s = { ...CLASSES[this.cls] };
        for (const it of Object.values(this.equipment))
            if (it) for (const k in it.stats) s[k] = (s[k] || 0) + it.stats[k];
        return s;
    }
    toJSON() {
        return {
            version: 1,
            character: { name: this.name, cls: this.cls, level: this.level, gold: this.gold, hp: this.hp },
            inventory: this.inventory, equipment: this.equipment
        };
    }
}

let P = null, sel = null, chosenClass = 'Warrior';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function msg(t, bad) { const m = $('#msg'); m.textContent = t; m.className = bad ? 'bad' : ''; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { msg('Не удалось сохранить в localStorage', true); } }
function statsText(st) { return Object.entries(st).map(([k, v]) => `+${v} ${RU[k] || k}`).join(', ') || '—'; }

function validate(d) {
    const ok = (c, m) => { if (!c) throw new Error(m); };
    const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
    ok(isObj(d), 'корень должен быть объектом');
    ok(isObj(d.character), 'нет объекта character');
    const c = d.character;
    ok(typeof c.name === 'string' && c.name.trim(), 'не указано имя персонажа');
    ok(c.cls in CLASSES, 'неизвестный класс');
    ok(Number.isFinite(c.level) && c.level >= 1, 'некорректный уровень');
    ok(Number.isFinite(c.gold) && c.gold >= 0, 'некорректное золото');
    ok(c.hp === undefined || Number.isFinite(c.hp), 'некорректное HP');
    ok(Array.isArray(d.inventory), 'inventory должен быть массивом');
    ok(d.inventory.length <= MAX_INV, 'в инвентаре больше ' + MAX_INV + ' предметов');
    ok(isObj(d.equipment), 'нет объекта equipment');
    const ids = new Set();
    const item = (it, where) => {
        ok(isObj(it), 'предмет не объект: ' + where);
        ok(typeof it.id === 'string' && it.id, 'у предмета нет ID: ' + where);
        ok(!ids.has(it.id), 'предмет ' + it.id + ' встречается дважды');
        ids.add(it.id);
        ok(typeof it.name === 'string', 'нет названия у ' + it.id);
        ok(TYPES.includes(it.type), 'неверный тип у ' + it.id);
        ok(RAR.includes(it.rarity), 'неверная редкость у ' + it.id);
        ok(isObj(it.stats) && Object.values(it.stats).every(Number.isFinite), 'неверные характеристики у ' + it.id);
        ok(Number.isFinite(it.cost) && it.cost >= 0, 'неверная стоимость у ' + it.id);
        ok(typeof it.desc === 'string', 'нет описания у ' + it.id);
    };
    d.inventory.forEach((it, i) => item(it, 'inventory[' + i + ']'));
    for (const [slot, it] of Object.entries(d.equipment)) {
        ok(SLOTS.includes(slot), 'неизвестный слот ' + slot);
        if (it !== null) { item(it, slot); ok(it.type === slot, 'предмет ' + it.id + ' не подходит к слоту ' + slot); }
    }
}
function tryApply(text) {
    try {
        const d = JSON.parse(text);
        validate(d);
        const np = Player.from(d); // текущий P не затрагивается до успешной проверки
        P = np; sel = null; save(); render();
        msg('Сохранение успешно загружено ✔');
    } catch (e) {
        msg('Ошибка импорта: ' + e.message + '. Текущее сохранение не изменено.', true);
    }
}
function load() {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return;
        const d = JSON.parse(raw); validate(d); P = Player.from(d);
    } catch (e) { P = null; msg('Сохранение повреждено, создайте нового персонажа', true); }
}

function find(id) {
    const i = P.inventory.findIndex(x => x.id === id);
    if (i >= 0) return { item: P.inventory[i], where: 'inv', i };
    for (const s of SLOTS) if (P.equipment[s] && P.equipment[s].id === id) return { item: P.equipment[s], where: 'eq', slot: s };
    return null;
}
function clampHp() { P.hp = Math.min(P.hp, P.stats.hp); }
function addItem(c) {
    if (P.inventory.length >= MAX_INV) { msg('Инвентарь полон (' + MAX_INV + ')', true); return null; }
    const it = newItem(c); P.inventory.push(it); sel = it.id; return it;
}
const actions = {
    chest() {
        const total = CATALOG.reduce((s, c) => s + WEIGHTS[c.rarity], 0);
        let r = Math.random() * total, pick = CATALOG[0];
        for (const c of CATALOG) { r -= WEIGHTS[c.rarity]; if (r < 0) { pick = c; break; } }
        const it = addItem(pick); if (it) msg('Из сундука выпало: ' + it.name + ' (' + it.rarity + ')');
    },
    add() { const c = CATALOG.find(x => x.cid === $('#addSel').value); const it = addItem(c); if (it) msg('Добавлено: ' + it.name); },
    equip(id) {
        const f = find(id); if (!f || f.where !== 'inv' || !SLOTS.includes(f.item.type)) return;
        const old = P.equipment[f.item.type];
        P.equipment[f.item.type] = f.item;
        if (old) P.inventory[f.i] = old; else P.inventory.splice(f.i, 1); // предмет живёт только в одном месте
        clampHp(); msg(old ? 'Заменено: ' + old.name + ' → ' + f.item.name : 'Экипировано: ' + f.item.name);
    },
    unequip(id) {
        const f = find(id); if (!f || f.where !== 'eq') return;
        if (P.inventory.length >= MAX_INV) return msg('Нет места в инвентаре', true);
        P.equipment[f.slot] = null; P.inventory.push(f.item); clampHp(); msg('Снято: ' + f.item.name);
    },
    use(id) {
        const f = find(id); if (!f || f.where !== 'inv' || f.item.type !== 'Potion') return;
        const max = P.stats.hp, before = P.hp;
        P.hp = Math.min(max, P.hp + (f.item.stats.hp || 0));
        P.inventory.splice(f.i, 1); sel = null; msg('Выпито: ' + f.item.name + ' (+' + (P.hp - before) + ' HP)');
    },
    del(id) {
        const f = find(id); if (!f || f.where !== 'inv') return;
        P.inventory.splice(f.i, 1); sel = null; msg('Удалено: ' + f.item.name);
    },
    export() {
        const blob = new Blob([JSON.stringify(P, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'rpg-save-' + P.name.replace(/\W+/g, '_') + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        msg('Экспорт запущен. Если файл не скачался — скопируйте JSON из редактора ниже.');
        return true;
    },
    applyJson() { tryApply($('#json').value); return true; },
    reset() {
        const b = $('#resetBtn');
        if (b.dataset.sure) { localStorage.removeItem(KEY); P = null; sel = null; delete b.dataset.sure; render(); return true; }
        b.dataset.sure = 1; b.textContent = 'Точно? Нажмите ещё раз'; return true;
    }
};

function cardHtml(it, extra) {
    return `<div class="${extra} ${it.rarity} ${sel === it.id ? 'sel' : ''}" data-sel="${esc(it.id)}">
    <div class="ico">${ICON[it.type]}</div><div class="tc-${it.rarity}"><b>${esc(it.name)}</b></div><div class="muted">${it.type}</div></div>`;
}
function renderInv() {
    const q = $('#q').value.trim().toLowerCase(), t = $('#fType').value, r = $('#fRar').value, s = $('#sort').value;
    let list = P.inventory.filter(it => (!q || it.name.toLowerCase().includes(q)) && (!t || it.type === t) && (!r || it.rarity === r));
    const cmp = {
        name: (a, b) => a.name.localeCompare(b.name, 'ru'), rarity: (a, b) => RAR.indexOf(b.rarity) - RAR.indexOf(a.rarity),
        cost: (a, b) => b.cost - a.cost, type: (a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type)
    }[s];
    if (cmp) list = [...list].sort(cmp);
    $('#grid').innerHTML = list.map(it => cardHtml(it, 'card')).join('') || '<p class="muted">Ничего не найдено</p>';
    $('#cap').textContent = `(${P.inventory.length}/${MAX_INV})`;
}
function render() {
    $('#create').hidden = !!P; $('#game').hidden = !P;
    if (!P) return renderCreate();
    const st = P.stats;
    $('#hero').innerHTML = `<h2>${esc(P.name)}</h2>
    <div>${esc(P.cls)} · Уровень ${P.level}</div><div class="gold">💰 ${P.gold} золота</div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.round(100 * P.hp / st.hp)}%"></i></div>
    <div class="stats"><span>❤️ HP: ${P.hp}/${st.hp}</span><span>⚔️ Attack: ${st.attack}</span><span>🛡️ Defense: ${st.defense}</span></div>`;
    $('#slots').innerHTML = SLOTS.map(s => {
        const it = P.equipment[s];
        return it ? cardHtml(it, 'slot') : `<div class="slot empty">${ICON[s]}<br>${s}</div>`;
    }).join('');
    renderInv(); renderDetail();
    if (document.activeElement !== $('#json')) $('#json').value = JSON.stringify(P, null, 2);
    const b = $('#resetBtn'); if (!b.dataset.sure) b.textContent = 'Новый персонаж';
}
function renderDetail() {
    const f = sel && find(sel), d = $('#detail');
    if (!f) { d.innerHTML = '<h2>Информация о предмете</h2><p class="muted">Выберите предмет в инвентаре или в слоте экипировки.</p>'; return; }
    const it = f.item;
    const btns = f.where === 'inv'
        ? (it.type === 'Potion' ? `<button class="primary" data-act="use" data-id="${esc(it.id)}">Использовать</button>`
            : `<button class="primary" data-act="equip" data-id="${esc(it.id)}">${P.equipment[it.type] ? 'Заменить' : 'Надеть'}</button>`)
        + `<button data-act="del" data-id="${esc(it.id)}">Удалить</button>`
        : `<button class="primary" data-act="unequip" data-id="${esc(it.id)}">Снять</button>`;
    d.innerHTML = `<h2 class="tc-${it.rarity}">${ICON[it.type]} ${esc(it.name)}</h2>
    <div>Тип: <b>${it.type}</b> · Редкость: <b class="tc-${it.rarity}">${it.rarity}</b></div>
    <div>Характеристики: ${statsText(it.stats)}</div><div>Стоимость: <span class="gold">${it.cost}</span></div>
    <div class="muted">${esc(it.desc)}</div><div class="muted" style="font-size:12px">ID: ${esc(it.id)} · ${f.where === 'eq' ? 'надето' : 'в инвентаре'}</div>
    <div class="row">${btns}</div>`;
}
function renderCreate() {
    $('#classes').innerHTML = Object.entries(CLASSES).map(([n, s]) =>
        `<div class="cls ${n === chosenClass ? 'on' : ''}" data-cls="${n}"><h3>${n}</h3>❤️ ${s.hp} HP<br>⚔️ ${s.attack} Attack<br>🛡️ ${s.defense} Defense</div>`).join('');
}

$('#fType').innerHTML += TYPES.map(t => `<option>${t}</option>`).join('');
$('#fRar').innerHTML += RAR.map(t => `<option>${t}</option>`).join('');
$('#addSel').innerHTML = CATALOG.map(c => `<option value="${c.cid}">${c.name} (${c.rarity})</option>`).join('');
['q', 'fType', 'fRar', 'sort'].forEach(id => $('#' + id).addEventListener('input', () => P && renderInv()));
document.addEventListener('click', e => {
    const cls = e.target.closest('[data-cls]'); if (cls) { chosenClass = cls.dataset.cls; renderCreate(); return; }
    const s = e.target.closest('[data-sel]'); if (s) { sel = s.dataset.sel; render(); return; }
    if (e.target.id === 'startBtn') {
        const name = $('#cname').value.trim();
        if (!name) return msg('Введите имя героя', true);
        P = Player.create(name, chosenClass); save(); msg('Добро пожаловать, ' + name + '!'); render(); return;
    }
    const b = e.target.closest('[data-act]'); if (!b || !P) return;
    const keep = actions[b.dataset.act](b.dataset.id);
    if (keep !== true || b.dataset.act === 'export') save();
    if (b.dataset.act !== 'applyJson' && b.dataset.act !== 'reset') render();
});
document.querySelectorAll('.importFile').forEach(inp => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    try { tryApply(await f.text()); } catch (e) { msg('Не удалось прочитать файл', true); }
    inp.value = '';
}));
load(); render();