/* ===== 裁示與交辦：共用程式（總入口＋追蹤看板都用這支） ===== */
// Apps Script 部署好之後，把網址貼在這裡；空白時自動用「示範模式」（資料只存在這支手機）
const OP_GAS = 'https://script.google.com/macros/s/AKfycby2Vhx81wA40Fib8R-VDzW40ogkVm6ruwxGGc6lG1pCMrioVmsS_6yd4aUo7vs_rXn4/exec';

// 這支程式自己的位置（各看板從別的資料夾載入時，用來找追蹤頁）
const OP_SELF = document.currentScript;
const OP_TRACK = new URL('decisions.html', OP_SELF && OP_SELF.src ? OP_SELF.src : location.href).href;
const OP_LS = { key: 'hubKey', name: 'hubName', role: 'hubRole', demo: 'hubDemoItems' };
const OP_DEMO = !OP_GAS || /[?&]demo/.test(location.search);
const OP_TYPES = [
  { v: '同意照辦', ic: '✅', c: '#3d8a5a', tip: '這樣很好，就照這樣辦' },
  { v: '請再研議', ic: '🔁', c: '#c8962e', tip: '方向再想想，下次再討論' },
  { v: '修改意見', ic: '📝', c: '#2f6c9e', tip: '大致可以，有幾點要調整' },
  { v: '交辦任務', ic: '📌', c: '#b5352b', tip: '請某人負責、什麼時候前完成' },
];
const OP_ROLES = ['點傳師', '區助理', '幹部', '其他'];

function opGet(k) { try { return localStorage.getItem(OP_LS[k]) || ''; } catch (e) { return ''; } }
function opSet(k, v) { try { localStorage.setItem(OP_LS[k], v); } catch (e) {} }
function opKey() {
  const h = (location.hash.match(/k=([^&]+)/) || [])[1] || '';
  if (h) opSet('key', h);
  return h || opGet('key');
}
function opEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function opNow() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/* ---- 示範模式的假資料 ---- */
function opDemoRows() {
  let rows; try { rows = JSON.parse(localStorage.getItem(OP_LS.demo)); } catch (e) {}
  if (rows) return rows;
  rows = [
    { 編號: 'demo1', 填寫時間: '2026/12/04 21:10', 看板: '全真 × 忠恕 青年道務共同規劃', 類型: '交辦任務', 身分: '點傳師', 稱呼: '（示範）王點傳師',
      內容: '各區青年窗口名單請在月底前整理出來，116 年第一季先辦一次聯合讀書會。', 負責人: '（示範）各區助理', 期限: '2026-12-31', 狀態: '處理中',
      處理紀錄: '2026/12/05 09:30 （示範）陳助理：【處理中】已發給各區，目前收到 3 區', 最後更新: '2026/12/05 09:30' },
    { 編號: 'demo2', 填寫時間: '2026/12/04 20:02', 看板: '116年新春團拜 工作看板', 類型: '同意照辦', 身分: '點傳師', 稱呼: '（示範）林點傳師',
      內容: '當天流程很清楚，就照這個版本走。', 負責人: '', 期限: '', 狀態: '完成', 處理紀錄: '2026/12/04 22:00 （示範）總幹事：【完成】收到，已通知各組', 最後更新: '2026/12/04 22:00' },
    { 編號: 'demo3', 填寫時間: '2026/12/03 18:40', 看板: '回饋看板（共融之夜 × 大會師）', 類型: '修改意見', 身分: '區助理', 稱呼: '（示範）李助理',
      內容: '報到動線大家反應比較擠，明年報到桌可以多開兩桌。', 負責人: '', 期限: '', 狀態: '還沒處理', 處理紀錄: '', 最後更新: '2026/12/03 18:40' },
  ];
  localStorage.setItem(OP_LS.demo, JSON.stringify(rows));
  return rows;
}

/* ---- 讀、寫 ---- */
async function opList(key) {
  if (OP_DEMO) return { ok: true, rows: opDemoRows(), now: opNow() };
  const r = await fetch(`${OP_GAS}?action=list&k=${encodeURIComponent(key)}&t=${Date.now()}`);
  return r.json();
}
async function opPost(body) {
  if (OP_DEMO) {
    const rows = opDemoRows(), t = opNow();
    if (body.action === 'add') {
      if (!rows.some(r => r.編號 === body.id)) rows.unshift({ 編號: body.id, 填寫時間: t, 看板: body.board, 類型: body.type, 身分: body.role, 稱呼: body.name,
        內容: body.text, 負責人: body.owner, 期限: body.due, 狀態: '還沒處理', 處理紀錄: '', 最後更新: t });
    } else {
      const r = rows.find(r => r.編號 === body.id);
      if (r) {
        const line = `${t} ${body.name || '（未留名）'}：${body.status ? '【' + body.status + '】' : ''}${body.note || ''}`;
        if (body.status) r.狀態 = body.status;
        r.處理紀錄 = r.處理紀錄 ? r.處理紀錄 + '\n' + line : line; r.最後更新 = t;
      }
    }
    localStorage.setItem(OP_LS.demo, JSON.stringify(rows));
    return { ok: true };
  }
  const r = await fetch(OP_GAS, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  return r.json();
}

/* ---- 表示意見的表單（從畫面下方滑出來） ---- */
(function () {
  const css = `
.opm{position:fixed;inset:0;background:#0007;z-index:50;display:flex;align-items:flex-end;justify-content:center}
.opm .box{background:#fff;width:100%;max-width:560px;max-height:94vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 16px 22px;font-size:17px;line-height:1.55;color:#2b2622}
@media(min-width:600px){.opm{align-items:center}.opm .box{border-radius:18px}}
.opm h3{margin:0 0 2px;font-size:21px}
.opm .sub{color:#7a6f63;font-size:15px;margin-bottom:10px}
.opm label.t{display:block;font-weight:700;margin:14px 0 6px}
.opm .row{display:flex;gap:8px;flex-wrap:wrap}
.opm .pill{font:inherit;font-size:16px;border:2px solid #e6dccb;background:#fff;border-radius:999px;padding:6px 14px;cursor:pointer;color:#2b2622}
.opm .pill.on{background:#2b2622;color:#fff;border-color:#2b2622}
.opm .types{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.opm .ty{font:inherit;text-align:left;border:2px solid #e6dccb;background:#fff;border-radius:12px;padding:9px 10px;cursor:pointer;color:#2b2622}
.opm .ty b{display:block;font-size:18px}
.opm .ty span{font-size:13px;color:#7a6f63;line-height:1.35;display:block}
.opm .ty.on{border-color:var(--tc);background:color-mix(in srgb,var(--tc) 10%,#fff)}
.opm input,.opm textarea,.opm select{width:100%;font:inherit;font-size:17px;padding:9px 11px;border:1.5px solid #d9ccb6;border-radius:10px;background:#fff;color:#2b2622}
.opm textarea{min-height:110px;resize:vertical}
.opm .hint{font-size:14px;color:#7a6f63;margin-top:4px}
.opm .btns{display:flex;gap:10px;margin-top:18px}
.opm .btns button{flex:1;font:inherit;font-size:18px;font-weight:700;border:none;border-radius:12px;padding:12px;cursor:pointer}
.opm .send{background:#b5352b;color:#fff}.opm .send:disabled{opacity:.5}
.opm .cancel{background:#eee6d8;color:#2b2622}
.opm .err{color:#b5352b;font-weight:700;margin-top:10px;display:none}
.opm .demo{background:#fff6d6;border:1px solid #e9cf7a;border-radius:10px;padding:6px 10px;font-size:14px;margin-bottom:8px}
.opfab{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:40;font:700 18px/1.2 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;border:none;border-radius:999px;padding:13px 20px;background:#b5352b;color:#fff;box-shadow:0 4px 14px #0005;cursor:pointer}
.opfab:hover{filter:brightness(1.08)}
.opfab small{display:block;font-size:12px;font-weight:400;opacity:.9;margin-top:2px;text-align:center}
.oppick-bar{position:fixed;left:0;right:0;top:0;z-index:45;background:#2b2622;color:#fff;padding:10px 12px calc(10px);display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:700 17px/1.4 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;box-shadow:0 3px 12px #0006}
.oppick-bar span{flex:1;min-width:180px}
.oppick-bar button{font:inherit;font-size:15px;border:none;border-radius:999px;padding:7px 13px;cursor:pointer}
.oppick-bar .all{background:#c8962e;color:#fff}.oppick-bar .no{background:#fff;color:#2b2622}
body.oppicking *{cursor:pointer!important}
.oppick-hl{outline:3px solid #f2b705!important;outline-offset:2px;background-color:#fff3b0!important;color:#2b2622!important;border-radius:6px}
.opm .done a{color:#2f6c9e;font-weight:700}
.opm .done{text-align:center;padding:24px 6px}.opm .done .big{font-size:56px}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

function opDue(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 打開表單。boards：可選的看板清單（board 沒給時讓人自己選） */
function openOpinionForm({ board = '', item = '', boards = [], onDone, onClose } = {}) {
  let key = opKey();
  const st = { type: '', role: opGet('role'), sending: false };
  const m = document.createElement('div');
  m.className = 'opm';
  const boardField = (board
    ? `<div class="sub">看板：<b>${opEsc(board)}</b></div>`
    : `<label class="t">哪一個看板？</label><select name="board">${['（整體／其他）'].concat(boards).map(b => `<option>${opEsc(b)}</option>`).join('')}</select>`)
    + `<label class="t">📍 關於哪一件事？</label><input name="item" value="${opEsc(item)}" placeholder="${board ? '空白＝整張看板' : '例如：交通組、報到動線（可以不填）'}">`
    + (item ? '<div class="hint">這是您剛剛點的地方，字可以自己改。</div>' : '');
  m.innerHTML = `<div class="box" role="dialog" aria-label="表示意見">
    <h3>✍️ 我要表示意見</h3>
    ${boardField}
    ${OP_DEMO ? '<div class="demo">🧪 目前是<b>示範模式</b>：送出的內容只存在這支手機，別人看不到。</div>' : ''}
    <label class="t">1. 您的身分</label>
    <div class="row" data-g="role">${OP_ROLES.map(r => `<button type="button" class="pill${st.role === r ? ' on' : ''}" data-v="${r}">${r}</button>`).join('')}</div>
    <label class="t">2. 您的稱呼</label>
    <input name="name" placeholder="例如：王點傳師、陳助理" value="${opEsc(opGet('name'))}">
    <label class="t">3. 您的意見是</label>
    <div class="types">${OP_TYPES.map(t => `<button type="button" class="ty" style="--tc:${t.c}" data-v="${t.v}"><b>${t.ic} ${t.v}</b><span>${t.tip}</span></button>`).join('')}</div>
    <div class="task" style="display:none">
      <label class="t">請誰負責？</label>
      <input name="owner" placeholder="例如：各區助理、總幹事、文宣組">
      <label class="t">什麼時候前完成？</label>
      <div class="row" style="margin-bottom:8px">
        <button type="button" class="pill" data-due="7">一週內</button>
        <button type="button" class="pill" data-due="14">兩週內</button>
        <button type="button" class="pill" data-due="30">一個月內</button>
      </div>
      <input name="due" type="date">
    </div>
    <label class="t">4. 想說的話</label>
    <textarea name="text" placeholder="寫下您的看法或指示"></textarea>
    <div class="hint">📱 不想打字？點手機鍵盤上的 🎤 麥克風，用說的就可以。</div>
    ${key ? '' : `<label class="t">🔒 密碼</label><input name="key" placeholder="輸入幹部密碼" autocomplete="off"><div class="hint">只有拿到密碼的人可以送出，輸入一次這支手機就會記住。</div>`}
    <div class="err"></div>
    <div class="btns"><button type="button" class="cancel">取消</button><button type="button" class="send">送出</button></div>
  </div>`;
  document.body.appendChild(m);
  const $ = q => m.querySelector(q);
  const close = () => { m.remove(); if (onClose) onClose(); };
  const err = t => { const e = $('.err'); e.textContent = t; e.style.display = t ? 'block' : 'none'; };

  m.addEventListener('click', e => {
    if (e.target === m) return close();
    const pill = e.target.closest('[data-g="role"] .pill');
    if (pill) { st.role = pill.dataset.v; m.querySelectorAll('[data-g="role"] .pill').forEach(p => p.classList.toggle('on', p === pill)); }
    const ty = e.target.closest('.ty');
    if (ty) {
      st.type = ty.dataset.v; m.querySelectorAll('.ty').forEach(p => p.classList.toggle('on', p === ty));
      $('.task').style.display = st.type === '交辦任務' ? 'block' : 'none';
    }
    const du = e.target.closest('[data-due]');
    if (du) { $('[name=due]').value = opDue(+du.dataset.due); m.querySelectorAll('[data-due]').forEach(p => p.classList.toggle('on', p === du)); }
  });
  $('.cancel').onclick = close;
  $('.send').onclick = async () => {
    const v = n => ($(`[name=${n}]`) || {}).value ? $(`[name=${n}]`).value.trim() : '';
    const body = {
      action: 'add', id: 'D' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      board: [board || v('board'), v('item').replace(/｜/g, '／')].filter(Boolean).join('｜'), type: st.type, role: st.role, name: v('name'),
      text: v('text'), owner: st.type === '交辦任務' ? v('owner') : '', due: st.type === '交辦任務' ? v('due') : '',
    };
    if (!body.role) return err('請先選您的身分');
    if (!body.name) return err('請留下您的稱呼，大家才知道是誰的意見');
    if (!body.type) return err('請選一種意見（同意照辦／請再研議／修改意見／交辦任務）');
    if (body.type === '交辦任務' && !body.owner) return err('交辦任務請寫「請誰負責」');
    if (body.type !== '同意照辦' && !body.text) return err('請寫下想說的話');
    if (!key) { key = v('key'); if (!key && !OP_DEMO) return err('請輸入密碼'); }
    err(''); const b = $('.send'); b.disabled = true; b.textContent = '送出中…';
    try {
      const r = await opPost(Object.assign({ k: key }, body));
      if (!r.ok) throw new Error(r.msg === 'key' ? '密碼不對，請再確認一次' : '沒有送成功，請再試一次');
      if (key) opSet('key', key);
      opSet('name', body.name); opSet('role', body.role);
      $('.box').innerHTML = `<div class="done"><div class="big">🙏</div><h3>已經收到了</h3>
        <p>您的意見會出現在<br><a href="${OP_TRACK}">📋 裁示與交辦追蹤</a><br>負責的人處理後，燈號會變色。</p>
        <div class="btns"><button type="button" class="send">好</button></div></div>`;
      $('.send').onclick = close;
      if (onDone) onDone();
    } catch (e) {
      err(e.message === 'Failed to fetch' ? '網路好像不通，請稍後再試' : e.message);
      b.disabled = false; b.textContent = '送出';
    }
  };
}

/* ---- 看板用：<script src="/quanzhen-youth-hub/opinion.js" data-board="看板名稱"></script>
        右下角出現「✍️ 表示意見」→ 點一下頁面上的某件事 → 表單自動帶入那件事 ---- */
// 依序找：一列表格 → 一條清單 → 燈號／數字卡／項目 → 卡片 → 標題 → 段落（太大的區塊不算）
const OP_PICK_ORDER = ['tr', 'li', '[class*="light"]', '[class*="kpi"]', '[class*="item"]', '[class*="card"]', 'h2,h3,h4', 'blockquote', 'p'];
function opClean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
function opCut(t, n) { t = opClean(t); return t.length > n ? t.slice(0, n) + '…' : t; }
function opText(el) { return opClean(el.innerText || el.textContent); }
function opPickTarget(el) {
  if (!el || !el.closest || el.closest('.opfab,.oppick-bar,.opm')) return null;
  for (const sel of OP_PICK_ORDER) {
    const t = el.closest(sel);
    if (t && t !== document.body && opText(t).length <= 300) return t;
  }
  // 其他排版（例如長條圖的一列）：往外找到「有幾個字、又不會太大」的那一塊
  for (let t = el; t && t !== document.body; t = t.parentElement) {
    const n = opText(t).length;
    if (n > 300) break;
    if (n >= 8 && (t.children.length > 1 || n >= 14)) return t;
  }
  return null;
}
// 找這件事上方最近的大標題（h2）
function opSecName(t) {
  for (let n = t; n && n !== document.body; n = n.parentElement) {
    if (n.matches('h2') ) return '';
    for (let p = n.previousElementSibling; p; p = p.previousElementSibling) {
      if (p.matches('h2')) return opText(p);
      const hs = p.querySelectorAll ? p.querySelectorAll('h2') : [];
      if (hs.length) return opText(hs[hs.length - 1]);
    }
  }
  return '';
}
function opLabelOf(t) {
  const secName = t.querySelector('h2') ? '' : opCut(opSecName(t).replace(/^[一二三四五六七八九十]+、/, '').replace(/（.*$/, ''), 14);
  let name;
  if (t.tagName === 'TR') {
    const cells = [...t.cells].map(c => opText(c.querySelector('b,strong') || c)).filter(x => x && !/^\d+$/.test(x));
    name = cells.slice(0, 2).join(' ');
  } else {
    const b = t.matches('h2,h3,h4') ? t : t.querySelector('h3,h4,b,strong');
    name = b ? opText(b) : '';
    if (!name || /^[\d,.%／/\s]+$/.test(name)) name = opText(t);   // 粗體只是數字時，用整塊的字
  }
  name = opCut(name, 30);
  return secName && !name.startsWith(secName) ? `${secName}：${name}` : name;
}
function opStartPick(board) {
  if (document.querySelector('.oppick-bar')) return;
  let hl = null;
  const bar = document.createElement('div');
  bar.className = 'oppick-bar';
  bar.innerHTML = '<span>👆 請點一下您要說的那一件事</span><button type="button" class="all">整張看板</button><button type="button" class="no">取消</button>';
  document.body.appendChild(bar);
  document.body.classList.add('oppicking');
  const setHl = el => { if (hl) hl.classList.remove('oppick-hl'); hl = el; if (hl) hl.classList.add('oppick-hl'); };
  const stop = () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('mouseover', onOver, true);
    document.body.classList.remove('oppicking'); bar.remove();
  };
  const open = item => { stop(); openOpinionForm({ board, item, onClose: () => setHl(null) }); };
  const onOver = e => { if (!e.target.closest('.oppick-bar')) setHl(opPickTarget(e.target)); };
  const onClick = e => {
    if (e.target.closest('.oppick-bar')) {
      if (e.target.closest('.all')) { setHl(null); open(''); }
      else if (e.target.closest('.no')) { setHl(null); stop(); }
      return;
    }
    e.preventDefault(); e.stopPropagation();   // 選擇時不要真的點到連結或按鈕
    const t = opPickTarget(e.target);
    if (!t) return;
    setHl(t); t.scrollIntoView({ block: 'center', behavior: 'smooth' });
    open(opLabelOf(t));
  };
  document.addEventListener('click', onClick, true);
  document.addEventListener('mouseover', onOver, true);
}
(function () {
  const board = OP_SELF && OP_SELF.dataset.board;
  if (!board) return;
  const mount = () => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opfab';
    b.innerHTML = '✍️ 表示意見<small>點傳師・助理</small>';
    b.onclick = () => opStartPick(board);
    document.body.appendChild(b);
    document.body.style.paddingBottom = '90px';   // 頁面最下面的內容不會被按鈕蓋住
  };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
