// Shared dream boards: sign-in, hearts, comments, board chat.
// Loaded only where config.js sets SB_URL and SB_KEY (the test site). The key is the publishable key,
// which is meant to be public. Every rule about who can see or change what is enforced in the database.
(() => {
  'use strict';
  if (!window.supabase || !window.SB_URL || !window.SB_KEY) return;
  const sb = window.supabase.createClient(window.SB_URL, window.SB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  let H = null, user = null, nick = '';
  const CODE = /^[A-Za-z0-9]{6,40}$/;
  const X = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8L8 24" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';

  const css = document.createElement('style');
  css.textContent = `
.sheet form.clf{display:grid;gap:12px}.clf label{display:grid;gap:4px;font-weight:700;font-size:14px}
.sheet form.clf button.go{width:100%;height:auto;min-height:52px;border-radius:16px;display:block}
.sheet form.clf button.quiet{width:auto;height:auto;min-height:44px;border-radius:0;background:none;color:var(--go);display:block;font-size:16px;justify-self:center}
.clg .gc{margin:0}.ms .clav{filter:none;opacity:1}
.clf input,.clm input,.clm textarea{font:inherit;min-height:48px;padding:6px 14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;width:100%;box-sizing:border-box}
.cll{display:grid;gap:12px}
.cli{background:var(--card);border:1.5px solid var(--line);border-radius:16px;overflow:hidden;display:grid}
.cli>a{display:grid;grid-template-columns:96px 1fr;gap:10px;align-items:center;color:var(--ink);text-decoration:none}
.cli>a img,.cli>a .bre{width:96px;height:84px;object-fit:cover;display:grid;place-items:center;font-size:34px}
.cli>a b{display:block;font-size:15px;line-height:1.2}.cli>a small{color:var(--soft);font-size:13px}
.cli>p{display:flex;gap:6px;margin:0;padding:8px;flex-wrap:wrap}
.cli>p button{min-height:40px;border-radius:999px;border:1.5px solid var(--line);background:none;color:var(--ink);font-weight:700;font-size:14px;padding:0 12px}
.cli>p button[aria-pressed="true"]{background:var(--go);border-color:var(--go);color:#fff}
.clw{padding:0 10px 10px;color:var(--soft);font-size:13px}
.clc{display:grid;gap:8px}.clc p{margin:0;background:var(--card);border:1.5px solid var(--line);border-radius:16px 16px 16px 4px;padding:8px 12px;display:grid;gap:2px;overflow-wrap:anywhere}
.clc p.me{border-radius:16px 16px 4px 16px;justify-self:end;max-width:88%}.clc b{font-size:12px;color:var(--soft)}
.clm{display:grid;grid-template-columns:1fr auto;gap:8px}.clm button{min-height:48px;border-radius:12px;border:0;background:var(--go);color:#fff;font-weight:700;padding:0 16px}
.clt{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1b1b1b;color:#fff;padding:10px 16px;border-radius:999px;font-weight:700;font-size:14px;z-index:99999;max-width:86vw;text-align:center}
.clg .evb{padding-bottom:28px}
.clo{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}`;
  document.head.append(css);

  const say = e => {
    const m = String((e && e.message) || e || '');
    if (/Invalid login/i.test(m)) return "That email and password don't match.";
    if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Tap Sign in.';
    if (/at least \d+ char|weak/i.test(m)) return 'Pick a longer password, 8 or more characters.';
    if (/fetch|network|load failed/i.test(m)) return "Can't reach the server. Check your connection and try again.";
    if (/removed from this plan/i.test(m)) return 'The owner removed you from this board.';
    if (/invite not found/i.test(m)) return 'That invite link is no longer good.';
    if (/board is full/i.test(m)) return 'This board is full. It holds 60 activities.';
    if (/slow down/i.test(m)) return 'Slow down a little. Try again in a few minutes.';
    if (/duplicate|unique/i.test(m)) return 'That one is already on the board.';
    return 'Something went wrong. Try again.';
  };
  const toast = t => {
    document.querySelector('.clt')?.remove();
    const d = document.createElement('div'); d.className = 'clt'; d.setAttribute('role', 'status'); d.textContent = t;
    ([...document.querySelectorAll('dialog:modal')].pop() || document.body).append(d); setTimeout(() => d.remove(), 6000);
  };
  const sheet = (label, html) => {
    const d = document.createElement('dialog'); d.className = 'sheet wsh tall pst cls'; d.setAttribute('aria-label', label);
    d.innerHTML = `<div class="grab"><i></i><b>${H.esc(label)}</b><button type="button" class="x" data-x aria-label="Close">${X}</button></div><div class="pbox">${html}</div>`;
    d.addEventListener('click', e => { if (e.target.closest('[data-x]')) d.close(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal(); return d;
  };
  const COLS = ['#0f6f78', '#a9573f', '#7a3b33', '#2f6b4f'];
  const av = (id, name) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<span class="mini clav" aria-hidden="true"><u style="background:${COLS[h % 4]}">${H.esc((name || '?').trim()[0].toUpperCase())}</u></span>`; };
  const ICON = '<svg class="ic" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5h16a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h1l4 5-11-5H8a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z" fill="currentColor"/></svg>';
  // Same sheet as the trip chat: handle, bubbles, quick replies, round send button.
  const talk = (title, quick, list, send, host) => {
    const d = document.createElement('dialog'); d.className = 'sheet cls'; d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="grab"><i></i><b>${H.esc(title)}</b><button type="button" class="x" aria-label="Close chat">${X}</button></div><div class="log" aria-live="polite"></div><div class="quick">${quick.map(q => `<button type="button">${H.esc(q)}</button>`).join('')}</div><form><input type="text" maxlength="500" placeholder="Say something" aria-label="Your message" autocomplete="off" enterkeyhint="send"><button aria-label="Send"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 26V7M8 14l8-8 8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form><small>Everyone on this board can see what you send.</small>`;
    const log = d.querySelector('.log'), inp = d.querySelector('input'); let n = -1;
    const show = () => {
      const a = list(), end = log.scrollHeight - log.clientHeight - log.scrollTop < 60, grew = a.length !== n; n = a.length;
      log.innerHTML = a.length ? a.map((m, i) => m.me ? `<div class="ms me"><span>${H.esc(m.x)}</span></div>` : `<div class="ms">${a[i - 1] && a[i - 1].id === m.id && !a[i - 1].me ? '<span class="mini" aria-hidden="true" style="visibility:hidden"><u></u></span>' : av(m.id, m.n)}<span><small>${H.esc(m.n)}</small>${H.esc(m.x)}</span></div>`).join('') : '<b class="sec">Nothing yet. Say something to get it started.</b>';
      if (end || grew) log.scrollTop = log.scrollHeight;
    };
    const go = t => { t = String(t).trim().slice(0, 500); if (!t) return; H.buzz(20); send(t); };
    d.querySelector('form').addEventListener('submit', e => { e.preventDefault(); go(inp.value); inp.value = ''; });
    d.querySelector('.quick').addEventListener('mousedown', e => e.preventDefault());
    d.addEventListener('click', e => { if (e.target.closest('.x')) return d.close(); const q = e.target.closest('.quick button'); if (q) go(q.textContent); });
    host.addEventListener('clload', show); d.addEventListener('close', () => { host.removeEventListener('clload', show); d.remove(); });
    document.body.append(d); d.showModal(); show();
  };
  const who = async () => {
    const { data } = await sb.auth.getSession(); user = (data && data.session && data.session.user) || null;
    if (user && !nick) { const r = await sb.from('profiles').select('nickname').eq('id', user.id).maybeSingle(); nick = (r.data && r.data.nickname) || ''; }
    if (!user) nick = '';
    return user;
  };

  // Sign in or create an account. Resolves true once signed in.
  const auth = () => new Promise(async res => {
    try { if (await who()) return res(true); } catch { }
    const me = H.me() || {};
    const d = sheet('Sign in', `<p style="text-align:center;margin:0">Sign in so friends can see your hearts and notes.</p>
<form class="clf" novalidate><label>Email<input name="e" type="email" autocomplete="email" inputmode="email"></label>
<label>Password<input name="p" type="password" autocomplete="current-password"></label>
<label>Nickname<input name="n" maxlength="24" autocomplete="nickname" placeholder="What friends call you" value="${H.esc(String(me.nick || me.first || '').slice(0, 24))}"></label>
<button class="go">Sign in</button><button type="button" class="quiet" data-up style="justify-self:center">I'm new. Create my account</button>
<p class="shp" role="status"></p></form>`);
    let ok = false, busy = false; d.addEventListener('close', () => res(ok));
    const run = async up => {
      if (busy) return; const f = d.querySelector('form'), st = d.querySelector('.shp'), e = f.e.value.trim(), p = f.p.value, n = f.n.value.trim().slice(0, 24);
      if (!/^\S+@\S+\.\S+$/.test(e)) { st.textContent = 'Type your email.'; f.e.focus(); return; }
      if (p.length < 8) { st.textContent = 'Your password needs 8 or more characters.'; f.p.focus(); return; }
      if (up && !n) { st.textContent = 'Add a nickname so friends know who you are.'; f.n.focus(); return; }
      busy = true; st.textContent = 'One moment';
      try {
        const r = up ? await sb.auth.signUp({ email: e, password: p }) : await sb.auth.signInWithPassword({ email: e, password: p });
        if (r.error) { st.textContent = say(r.error); return; }
        if (!r.data.session) { st.textContent = 'Check your email to confirm, then come back and sign in.'; return; }
        user = r.data.session.user; nick = '';
        if (up && n) { const u = await sb.from('profiles').update({ nickname: n }).eq('id', user.id); if (!u.error) nick = n; }
        if (!nick) { const q = await sb.from('profiles').select('nickname').eq('id', user.id).maybeSingle(); nick = (q.data && q.data.nickname) || ''; }
        if (!nick && n) { const u = await sb.from('profiles').update({ nickname: n }).eq('id', user.id); if (!u.error) nick = n; }
        ok = true; d.close();
      } catch (err) { st.textContent = say(err); } finally { busy = false; }
    };
    d.addEventListener('submit', e => { e.preventDefault(); run(false); });
    d.addEventListener('click', e => { if (e.target.closest('[data-up]')) run(true); });
    setTimeout(() => d.querySelector('[name=e]')?.focus(), 60);
  });

  // Turn a board that lives on this phone into a shared one.
  const share = async b => {
    if (b.pid) return open(b);
    if (!(await auth())) return;
    const K = H.bdKey(b.n);
    try {
      const p = await sb.from('plans').insert({ kind: 'board', world: String(K || b.n).slice(0, 24), name: String(b.n).slice(0, 60), starts_on: /^\d{4}-\d\d-\d\d$/.test(b.w || '') ? b.w : null }).select('id,invite_code').single();
      if (p.error) return toast(say(p.error));
      const seen = new Set(), rows = [];
      for (const x of b.it.slice(0, 60)) { const url = H.bdU(x).split('?')[0]; if (seen.has(url)) continue; seen.add(url); rows.push({ plan_id: p.data.id, url, name: String(x.n).slice(0, 60), price: x.p > 0 ? Math.min(x.p | 0, 99999) : null, day: Math.max(0, Math.min(7, x.day | 0)), catalog: x.c ? `${x.c[0]}|${x.c[1]}`.slice(0, 40) : null }); }
      if (rows.length) { const r = await sb.from('plan_items').insert(rows); if (r.error) { await sb.from('plans').delete().eq('id', p.data.id); return toast(say(r.error)); } }
      b.pid = p.data.id; b.code = p.data.invite_code; H.bdKeep();
      document.querySelector('dialog.bdv')?.close(); open(b, true);
    } catch (e) { toast(say(e)); }
  };

  const view = r => {
    const c = String(r.catalog || '').split('|'), I = H.IDEAS[c[0]], a = I && I.L[+c[1]] ? H.bdIt(c[0], +c[1]) : null;
    return { id: r.id, u: r.url, n: r.name, p: r.price || 0, d: a ? a.d : '', im: a ? a.im : '', e: a ? a.e : '\u2728', day: r.day || 0, by: r.added_by, ...(a ? { c: [c[0], +c[1]] } : {}) };
  };

  const invite = (b, post) => {
    const u = `${H.LINK}#bj-${b.code}`, def = `Help me pick for ${b.n}. Heart what you like:`;
    const d = sheet('Invite friends', `<p style="text-align:center;margin:0">Friends with this link can join the board, heart activities, add their own and chat. They make a free account first.</p>
<label class="bdw"><b>Add a note</b><textarea data-nt maxlength="200" rows="3" placeholder="Which of these do you like?" aria-label="Note"></textarea><small>Your note goes in the link message and into the board chat.</small></label>
<div class="shr"><button type="button" data-cp><i>&#128279;</i>Copy link</button><a data-go="text" href="sms:?&body=" target="_blank" rel="noopener"><i>&#128172;</i>Text</a><a data-go="wa" href="https://wa.me/?text=" target="_blank" rel="noopener"><i>&#128994;</i>WhatsApp</a></div><p class="shp" role="status"></p>`);
    let sent = '';
    d.addEventListener('click', async e => {
      const note = (d.querySelector('[data-nt]').value || '').trim().slice(0, 200), m = `${note || def} ${u}`, st = d.querySelector('.shp');
      const log = () => { if (note && note !== sent) { sent = note; post(note); } };
      const g = e.target.closest('[data-go]');
      if (g) { g.href = (g.dataset.go === 'wa' ? 'https://wa.me/?text=' : 'sms:?&body=') + encodeURIComponent(m); log(); st.textContent = 'Opening. Send it from there.'; return; }
      if (e.target.closest('[data-cp]')) { let ok = true; try { await navigator.clipboard.writeText(m); } catch { ok = false; } st.textContent = ok ? 'Link copied. Paste it anywhere.' : "Couldn't copy. Try Text or WhatsApp."; if (ok) log(); }
    });
  };

  // The shared board.
  const open = async (b, fresh) => {
    if (!(await auth())) return;
    document.querySelector('dialog.clg')?.close();
    const pid = b.pid, d = document.createElement('dialog'); d.className = 'evp bdv clg'; d.setAttribute('aria-label', b.n);
    let P = null, items = [], likes = [], coms = [], msgs = [], names = {}, gone = false, timer = 0, chan = null, loading = false, again = false;
    const nm = id => id === user.id ? 'You' : (names[id] || 'A friend');
    const list = ids => { const a = ids.map(nm); return a.length > 3 ? `${a.slice(0, 3).join(', ')} and ${a.length - 3} more` : a.join(', '); };
    const paint = () => {
      const keepV = {}, act = document.activeElement && d.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
      d.querySelectorAll('[data-k]').forEach(el => keepV[el.getAttribute('data-k')] = el.value);
      const y = d.scrollTop, K = H.bdKey(b.n), I = H.IDEAS[K], own = P && P.owner_id === user.id;
      const rows = items.map(view).map(x => {
        const L = likes.filter(l => l.item_id === x.id), up = L.filter(l => l.liked), dn = L.filter(l => !l.liked), mine = L.find(l => l.user_id === user.id);
        return { x, up, dn, mine, nc: coms.filter(c => c.item_id === x.id).length };
      }).sort((p, q) => (q.up.length - q.dn.length) - (p.up.length - p.dn.length) || p.x.id - q.x.id);
      const ppl = Object.keys(names).filter(id => id !== user.id);
      d.innerHTML = `<div class="evh bdh">${I && H.IMG[I.p] ? `<img class="bdph" src="${H.IMG[I.p]}" alt="">` : `<span class="bdbg" aria-hidden="true">${I ? I.e : '\u2728'}</span>`}<button type="button" class="evx" data-x aria-label="Close">${X}</button><div><small>Shared dream board</small><h1>${H.esc(P ? P.name : b.n)}</h1></div></div>
<div class="evb">${gone ? `<p class="bd0">You're no longer on this board.</p>` : !P ? `<p class="bd0">Loading</p>` : `
<p style="text-align:center;margin:0">${ppl.length ? `With ${H.esc(list(ppl))}` : 'Just you so far. Invite someone to vote.'}</p>
<button type="button" class="gc bdgc" data-chat>${ICON}<span class="gct">Group chat<small>${msgs.length ? `${H.esc(nm(msgs[msgs.length - 1].user_id))}: ${H.esc(msgs[msgs.length - 1].body.slice(0, 40))}` : 'Say something to get it started'}</small></span></button>
<div class="clo"><button type="button" class="pick" data-inv>Invite friends</button>${I ? '<button type="button" class="pick" data-add>Add more ideas</button>' : ''}</div>
<b class="evq">${rows.length ? 'Most loved first' : 'Nothing here yet'}</b>
<div class="cll">${rows.map(({ x, up, dn, mine, nc }) => `<div class="cli"><a data-rl="gyg" href="${H.esc(x.u)}?partner_id=${H.GYG}&cmp=board" target="_blank" rel="noopener sponsored">${H.bdPic(x)}<span><b>${H.esc(x.n)}</b><small>${x.p ? `From $${x.p}` : 'See the price'}${x.by && x.by !== P.owner_id ? `, added by ${H.esc(nm(x.by))}` : ''}</small></span></a>
<p><button type="button" data-lv="${x.id}" aria-pressed="${!!(mine && mine.liked)}" aria-label="Love it, ${up.length}">&#9829; ${up.length}</button><button type="button" data-nv="${x.id}" aria-pressed="${!!(mine && !mine.liked)}" aria-label="Not for me, ${dn.length}">Not for me${dn.length ? ` ${dn.length}` : ''}</button><button type="button" data-cm="${x.id}" aria-label="Notes, ${nc}">&#128172; ${nc}</button>${own || x.by === user.id ? `<button type="button" data-rm="${x.id}" aria-label="Remove ${H.esc(x.n)}">&#10005;</button>` : ''}</p>
${up.length || dn.length ? `<small class="clw">${up.length ? `Loved by ${H.esc(list(up.map(l => l.user_id)))}` : ''}${up.length && dn.length ? '. ' : ''}${dn.length ? `Not for ${H.esc(list(dn.map(l => l.user_id)))}` : ''}</small>` : ''}</div>`).join('')}</div>
<p class="small soft" style="text-align:center;margin:0">Signed in as ${H.esc(nick || 'you')}. <button type="button" class="quiet" data-out>Sign out</button> <button type="button" class="quiet" data-del>Delete my account</button></p>`}
<p class="small soft" style="text-align:center;margin:0">Bookings happen on GetYourGuide and are real. We may earn from them. Prices are the lowest we found and can change.</p></div>
${rows.length ? '<div class="bdbar"><button type="button" class="bds" data-inv>Invite</button><button type="button" class="bdk" data-book>Book it all</button></div>' : ''}`;
      for (const k in keepV) { const el = d.querySelector(`[data-k="${k}"]`); if (el) { el.value = keepV[k]; if (act === k) el.focus(); } }
      d.scrollTop = y;
    };
    const load = async () => {
      if (loading) { again = true; return; } loading = true;
      try {
        const [pl, it, lk, cm, ms, mb] = await Promise.all([
          sb.from('plans').select('id,name,world,owner_id,invite_code').eq('id', pid).maybeSingle(),
          sb.from('plan_items').select('id,url,name,price,day,catalog,added_by').eq('plan_id', pid).order('id'),
          sb.from('plan_item_likes').select('item_id,user_id,liked').eq('plan_id', pid),
          sb.from('plan_item_comments').select('id,item_id,user_id,body').eq('plan_id', pid).order('id'),
          sb.from('messages').select('id,user_id,body').eq('plan_id', pid).is('topic', null).order('id', { ascending: false }).limit(60),
          sb.from('plan_members').select('user_id').eq('plan_id', pid)]);
        const bad = [pl, it, lk, cm, ms, mb].find(r => r.error);
        if (bad) { if (!P) toast(say(bad.error)); return; }
        if (!pl.data) { gone = true; P = null; delete b.pid; delete b.code; H.bdKeep(); paint(); return; }
        P = pl.data; items = it.data || []; likes = lk.data || []; coms = cm.data || []; msgs = (ms.data || []).slice().reverse();
        const ids = (mb.data || []).map(m => m.user_id);
        if (ids.length) { const pr = await sb.from('profiles').select('id,nickname').in('id', ids); names = {}; ids.forEach(id => names[id] = ''); (pr.data || []).forEach(p => names[p.id] = p.nickname || ''); }
        b.n = P.name || b.n; b.code = P.invite_code;
        const was = {}; (b.it || []).forEach(x => was[H.bdU(x).split('?')[0]] = x.ok);
        b.it = items.map(view).map(x => ({ ...x, ok: !!was[x.u] })); H.bdKeep();
        paint(); d.dispatchEvent(new Event('clload'));
      } catch (e) { if (!P) toast(say(e)); } finally { loading = false; if (again) { again = false; load(); } }
    };
    const react = async (id, liked) => {
      const mine = likes.find(l => l.item_id === id && l.user_id === user.id); let r;
      if (mine && mine.liked === liked) r = await sb.from('plan_item_likes').delete().eq('item_id', id).eq('user_id', user.id);
      else if (mine) r = await sb.from('plan_item_likes').update({ liked }).eq('item_id', id).eq('user_id', user.id);
      else r = await sb.from('plan_item_likes').insert({ plan_id: pid, item_id: id, liked });
      if (r.error) toast(say(r.error)); H.buzz(15); load();
    };
    const post = async body => { const r = await sb.from('messages').insert({ plan_id: pid, body: String(body).slice(0, 500) }); if (r.error) toast(say(r.error)); load(); };
    const line = m => ({ me: m.user_id === user.id, id: m.user_id, n: nm(m.user_id), x: m.body });
    const notes = id => {
      const x = items.find(i => i.id === id); if (!x) return;
      talk(x.name, ['Yes to this', 'Not for me', 'How much is it?', 'Which day?'], () => coms.filter(c => c.item_id === id).map(line), async t => { const r = await sb.from('plan_item_comments').insert({ plan_id: pid, item_id: id, body: t }); if (r.error) toast(say(r.error)); load(); }, d);
    };
    const chat = () => talk(`${b.n} chat`, ['Love these', "I'm in", 'Which day works?', 'Not sure yet'], () => msgs.map(line), post, d);
    const add = () => {
      const K = H.bdKey(b.n), I = H.IDEAS[K]; if (!I) return;
      const have = new Set(items.map(i => i.url)), body = () => I.L.map((a, j) => [H.bdIt(K, j), j]).filter(([x]) => !have.has(H.bdU(x).split('?')[0])).map(([x, j]) => `<div class="cli"><a data-rl="gyg" href="${H.bdU(x)}" target="_blank" rel="noopener sponsored">${H.bdPic(x)}<span><b>${H.esc(x.n)}</b><small>From $${x.p}${x.d ? `, ${H.esc(x.d)}` : ''}</small></span></a><p><button type="button" data-plus="${j}">Add to the board</button></p></div>`).join('') || '<p class="bd0">Everything we have is already on the board.</p>';
      const s = sheet('Add more ideas', `<div class="cll" data-list>${body()}</div>`);
      s.addEventListener('click', async e => {
        const t = e.target.closest('[data-plus]'); if (!t) return; const j = +t.dataset.plus, x = H.bdIt(K, j), url = H.bdU(x).split('?')[0]; t.disabled = true;
        const r = await sb.from('plan_items').insert({ plan_id: pid, url, name: x.n.slice(0, 60), price: x.p || null, catalog: `${K}|${j}`.slice(0, 40) });
        if (r.error) { toast(say(r.error)); t.disabled = false; return; }
        have.add(url); s.querySelector('[data-list]').innerHTML = body(); H.buzz(20); load();
      });
    };
    d.addEventListener('click', async e => {
      const q = k => e.target.closest(`[data-${k}]`); let t;
      if (q('x')) return d.close(); if (q('rl')) return;
      if (t = q('lv')) return react(+t.dataset.lv, true);
      if (t = q('nv')) return react(+t.dataset.nv, false);
      if (t = q('cm')) return notes(+t.dataset.cm);
      if (t = q('rm')) { const r = await sb.from('plan_items').delete().eq('id', +t.dataset.rm); if (r.error) toast(say(r.error)); return load(); }
      if (q('chat')) return chat();
      if (q('inv')) return invite(b, post);
      if (q('add')) return add();
      if (q('book')) return H.bdBook(b);
      if (q('del')) {
        const s2 = sheet('Delete my account', `<p style="text-align:center;margin:0">This deletes your sign-in, your nickname, the boards you shared with their chat, and your hearts and notes on friends' boards. It can't be undone.</p><p class="small soft" style="text-align:center;margin:0">Boards saved on this phone stay on this phone. Activities you added to a friend's board stay there without your name.</p><button type="button" class="go" data-yes>Delete my account for good</button><button type="button" class="quiet" data-x style="justify-self:center">Keep my account</button><p class="shp" role="status"></p>`);
        s2.addEventListener('click', async ev => {
          if (!ev.target.closest('[data-yes]')) return; const st = s2.querySelector('.shp'); st.textContent = 'One moment';
          const r = await sb.rpc('delete_my_account'); if (r.error) { st.textContent = say(r.error); return; }
          try { await sb.auth.signOut(); } catch { }
          user = null; nick = ''; H.BRD.forEach(x => { delete x.pid; delete x.code; }); H.bdKeep();
          s2.close(); d.close(); toast('Your account is deleted.');
        });
        return;
      }
      if (q('out')) { await sb.auth.signOut(); user = null; nick = ''; d.close(); toast('Signed out.'); }
    });
    d.addEventListener('close', () => { clearInterval(timer); try { chan && sb.removeChannel(chan); } catch { } d.remove(); H.draw(); });
    document.body.append(d); paint(); d.showModal(); d.scrollTop = 0;
    await load();
    try {
      chan = sb.channel('board-' + pid);
      for (const table of ['plan_item_likes', 'plan_item_comments', 'messages']) chan.on('postgres_changes', { event: '*', schema: 'public', table, filter: `plan_id=eq.${pid}` }, () => load());
      chan.subscribe();
    } catch { }
    timer = setInterval(() => { if (!document.hidden && d.isConnected) load(); }, 15000);
    if (fresh && !gone) { H.party && H.party(); invite(b, post); }
  };

  // Someone opened an invite link.
  const join = async code => {
    if (!CODE.test(code)) return toast('That invite link is no longer good.');
    let name = '';
    try { const r = await sb.rpc('plan_preview', { code }); const row = r.data && r.data[0]; if (r.error || !row) return toast(r.error ? say(r.error) : 'That invite link is no longer good.'); name = row.name || row.world || 'A trip'; } catch (e) { return toast(say(e)); }
    const s = sheet("You're invited", `<p style="text-align:center;margin:0">You're invited to the <b>${H.esc(name)}</b> dream board. Heart what you like, add your own ideas and chat about it.</p><button type="button" class="go" data-join>Join the board</button><p class="shp" role="status"></p>`);
    s.addEventListener('click', async e => {
      if (!e.target.closest('[data-join]')) return;
      if (!(await auth())) return;
      const r = await sb.rpc('join_plan', { code });
      if (r.error) { s.querySelector('.shp').textContent = say(r.error); return; }
      const pid = r.data; let b = H.BRD.find(x => x.pid === pid);
      if (!b) { b = { id: 'b' + Date.now().toString(36), n: name, w: '', it: [], pid, code }; H.BRD.push(b); H.bdKeep(); }
      s.close(); open(b);
    });
  };

  window.CLOUD = { init: h => { H = h; }, get H() { return H; }, share, open, join };
})();
