/*! clio.js — optional behaviour for clio.css | MIT | https://clio-css.aaronlau.me/
 * Load after clio.css; nothing in clio.css needs it. It adds what CSS cannot do:
 *   - a pressed control lets go while the pointer is off it and presses again on return
 *   - Return/Enter clicks a dialog's default button, Esc or Cmd-. its cancel button,
 *     each after flashing it pressed
 *   - scroll bars with the era's fixed-size scroll box, arrows that repeat while held,
 *     paging from the lane, and System 6/7's dragged outline (Mac OS 8/9 drag live)
 *   - menus that track the pointer (drag and release, blink, submenus, keys) and
 *     <select> opening as the era's pop-up menu
 *   - window dragging with a grey outline, the collapse box, clio.zoomRects()
 *   - the era's insertion point in text fields (XOR, measured blink)
 *   - optional Appearance sound sets and alert sounds you supply (clio.sounds.use)
 * Opt out per element with data-clio-js="off". */
(function() {
"use strict";
	// packages/core/src/runtime/shared.ts
	const TICK = 1e3 / 60;
	const OFF = "data-clio-off";
	const optedOut = (el) => !!el.closest("[data-clio-js=\"off\"]");
	const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
	const DEFAULT = ".default:not(:disabled), .btn-default:not(:disabled), [data-clio-default]:not(:disabled)";
	const CANCEL = "[data-clio-cancel]:not(:disabled), button[value=cancel]:not(:disabled), .cancel:not(:disabled)";
	const isUtility = (el) => !!el.closest(".window.utility");
	const layerFor = (el) => el.closest("[data-era], dialog[open], [popover]") ?? document.body;
	const scaleOf = (el) => {
		const { width } = el.getBoundingClientRect(), zoom = el.currentCSSZoom || 1;
		return Math.abs(width / zoom - el.offsetWidth) < 1 ? zoom : width / el.offsetWidth;
	};
	const place$1 = (el, x, y) => {
		el.style.left = el.style.top = "0";
		const r = el.getBoundingClientRect();
		el.style.left = "100px";
		const k = (el.getBoundingClientRect().left - r.left) / 100 || 1;
		el.style.left = `${Math.round((x - r.left) / k)}px`;
		el.style.top = `${Math.round((y - r.top) / k)}px`;
		return k;
	};
	const px = (v) => parseFloat(v) || 0;
	const make = (cls, parent) => {
		const d = document.createElement("div");
		d.className = cls;
		parent.appendChild(d);
		return d;
	};
	// packages/core/src/runtime/sounds.ts
	const CLASS_BITS = {
		windows: 1,
		menus: 2,
		controls: 4,
		finder: 8
	};
	const APPEARANCE_ERAS = ["drawingboard", "platinum"];
	const snd = {
		ctx: null,
		out: null,
		sets: [],
		alerts: [],
		drag: null,
		muted: false,
		volume: 1,
		alert: {}
	};
	const legacy = {};
	const eraOf = (el) => (el ?? document.documentElement).closest("[data-era]")?.getAttribute("data-era") || "system6";
	function classesOn() {
		const v = document.documentElement.getAttribute("data-clio-sounds");
		if (v == null || !v.trim()) return 15;
		let m = 0;
		for (const t of v.toLowerCase().split(/\s+/)) m |= CLASS_BITS[t] || 0;
		return m;
	}
	const silent = () => snd.muted || document.hidden;
	function audio() {
		if (snd.ctx) return snd.ctx;
		snd.ctx = new AudioContext();
		snd.out = snd.ctx.createGain();
		snd.out.gain.value = snd.volume;
		snd.out.connect(snd.ctx.destination);
		const wake = () => {
			if (snd.ctx.state === "suspended" && !document.hidden) snd.ctx.resume().catch(() => {});
		};
		for (const t of [
			"pointerdown",
			"keydown",
			"touchend"
		]) document.addEventListener(t, wake, true);
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) {
				endDrag(true);
				snd.ctx.suspend().catch(() => {});
			} else wake();
		});
		return snd.ctx;
	}
	function wavBuffer(ctx, data, rate) {
		const v = new DataView(data);
		let p = 12, fmt = null, at = 0, len = 0;
		while (p + 8 <= v.byteLength) {
			const id = String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3)), n = v.getUint32(p + 4, true);
			if (id === "fmt ") fmt = {
				ch: v.getUint16(p + 10, true),
				rate: v.getUint32(p + 12, true),
				bits: v.getUint16(p + 22, true)
			};
			else if (id === "data") {
				at = p + 8;
				len = Math.min(n, v.byteLength - at);
			}
			p += 8 + n + (n & 1);
		}
		if (!fmt || !len) throw new Error("not a PCM WAV");
		const step = fmt.bits / 8, frames = Math.floor(len / (step * fmt.ch));
		const buf = ctx.createBuffer(fmt.ch, Math.max(1, frames), rate || fmt.rate);
		for (let c = 0; c < fmt.ch; c++) {
			const d = buf.getChannelData(c);
			for (let i = 0; i < frames; i++) {
				const o = at + (i * fmt.ch + c) * step;
				d[i] = fmt.bits === 8 ? (v.getUint8(o) - 128) / 128 : v.getInt16(o, true) / 32768;
			}
		}
		return buf;
	}
	async function use(url, opts = {}) {
		const ctx = audio();
		const base = new URL(url, document.baseURI);
		const man = await (await fetch(base)).json();
		const files = /* @__PURE__ */ new Map();
		const want = /* @__PURE__ */ new Map();
		const add = (r) => {
			if (r && r.file && man.sounds && man.sounds[r.sound]) want.set(r.file, man.sounds[r.sound].rate);
		};
		if (man.alerts) for (const a of Object.values(man.alerts)) want.set(a.file, a.rate);
		for (const e of Object.values(man.events || {})) add(e.play);
		for (const e of Object.values(man.loops || {})) for (const r of Object.values(e.roles || {})) add(r);
		await Promise.all([...want].map(async ([file, rate]) => {
			const res = await fetch(new URL(file, base));
			if (res.ok) files.set(file, wavBuffer(ctx, await res.arrayBuffer(), rate));
		}));
		const eras = opts.era ? [].concat(opts.era) : man.eras || (man.alerts ? null : APPEARANCE_ERAS);
		const entry = {
			url: String(base),
			man,
			files,
			eras
		};
		if (man.alerts) {
			snd.alerts = snd.alerts.filter((x) => x.url !== entry.url);
			snd.alerts.push(entry);
			if (opts.alert) for (const e of eras || []) snd.alert[e] = opts.alert;
		} else {
			snd.sets = snd.sets.filter((x) => x.url !== entry.url);
			snd.sets.push(entry);
		}
		return {
			name: man.name || man.source,
			sounds: files.size
		};
	}
	const setFor = (era) => {
		for (let i = snd.sets.length - 1; i >= 0; i--) {
			const s = snd.sets[i];
			if (!s.eras || s.eras.includes("*") || s.eras.includes(era)) return s;
		}
		return null;
	};
	const alertsFor = (era) => {
		for (let i = snd.alerts.length - 1; i >= 0; i--) {
			const s = snd.alerts[i];
			if (!s.eras || s.eras.includes("*") || s.eras.includes(era)) return s;
		}
		return null;
	};
	function startSound(set, ref, opts = {}) {
		const buf = ref && ref.file && set.files.get(ref.file);
		if (!buf || silent()) return null;
		const ctx = snd.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
		src.buffer = buf;
		g.gain.value = ref.gain == null ? 1 : ref.gain;
		if (opts.loop) {
			src.loop = true;
			if (ref.loop) {
				src.loopStart = ref.loop[0] / buf.sampleRate;
				src.loopEnd = ref.loop[1] / buf.sampleRate;
			}
		}
		src.connect(g).connect(snd.out);
		src.start();
		src.onended = () => g.disconnect();
		return {
			src,
			g
		};
	}
	const announceSound = (code, kind, era, el) => document.dispatchEvent(new CustomEvent("clio:sound", { detail: {
		code,
		kind,
		era,
		target: el instanceof Element ? el : null
	} }));
	function play(code, el) {
		if (typeof legacy[code] === "string") {
			if (!document.documentElement.hasAttribute("data-clio-sounds") || silent()) return;
			new Audio(legacy[code]).play().catch(() => {});
			return;
		}
		if (!snd.ctx || silent()) return;
		const era = eraOf(el);
		if (code === "alert") {
			const list = alertsFor(era);
			if (!list) return;
			const name = snd.alert[era] || list.man.selected, a = list.man.alerts[name];
			if (a && startSound(list, {
				file: a.file,
				gain: 1
			})) announceSound("alert", "alert", era, el);
			return;
		}
		const set = setFor(era);
		if (!set) return;
		const e = set.man.events && set.man.events[code];
		if (!e || !e.play || !(e.class & classesOn())) return;
		if (startSound(set, e.play)) announceSound(code, "one-shot", era, el);
	}
	const IDLE_AFTER = 6 * TICK;
	function beginDrag(code, el) {
		endDrag(true);
		if (!snd.ctx || silent()) return;
		const era = eraOf(el), set = setFor(era);
		if (!set) return;
		const e = set.man.loops && set.man.loops[code];
		if (!e || !e.roles || !(e.class & classesOn())) return;
		snd.drag = {
			code,
			era,
			el,
			set,
			roles: e.roles,
			mode: null,
			node: null,
			timer: 0
		};
		startSound(set, e.roles.attack);
		loopMode("idle");
		announceSound(code, "loop-start", era, el);
	}
	function loopMode(mode) {
		const d = snd.drag;
		if (!d || d.mode === mode) return;
		d.node?.src.stop();
		d.mode = mode;
		d.node = startSound(d.set, d.roles[mode], { loop: true });
	}
	function dragMove() {
		const d = snd.drag;
		if (!d) return;
		loopMode("moving");
		clearTimeout(d.timer);
		d.timer = setTimeout(() => loopMode("idle"), IDLE_AFTER);
	}
	function endDrag(quiet) {
		const d = snd.drag;
		if (!d) return;
		snd.drag = null;
		clearTimeout(d.timer);
		d.node?.src.stop();
		if (!quiet) startSound(d.set, d.roles.release);
		announceSound(d.code, "loop-stop", d.era, d.el);
	}
	function controlKind(el) {
		const tb = el.closest(".title-bar > *");
		if (tb && tb.parentElement.parentElement && tb.parentElement.parentElement.matches(".window")) {
			const u = isUtility(tb) ? "u" : "w";
			if (tb.matches(".close, .close-box")) return u + "cl";
			if (tb.matches(".zoom, .resize, .resize-box")) return u + "zm";
			if (tb.matches(".shade, .shade-box, .collapse")) return u + "co";
			return null;
		}
		if (el.matches("input[type=checkbox]")) return "chk";
		if (el.matches("input[type=radio]")) return "rad";
		if (el.matches(".bevel")) return "bev";
		if (el.matches(".disclosure")) return "dsc";
		if (el.matches("[role=\"tab\"]")) return "tab";
		if (el.matches(".little-arrows > *")) return "la";
		if (el.matches(".control-strip-module, .control-strip-scroll")) return null;
		if (el.matches(".default:not(:disabled), .btn-default:not(:disabled), [data-clio-default]:not(:disabled)")) return "dbt";
		if (el.matches("[data-clio-cancel]:not(:disabled), button[value=cancel]:not(:disabled), .cancel:not(:disabled)")) return "cbt";
		return "btn";
	}
	function controlSound(el, phase) {
		const k = el && controlKind(el);
		if (!k) return;
		if (k === "la") {
			const up = el.matches(".up, :first-child");
			return play(phase === "p" ? up ? "laup" : "ladp" : phase === "r" ? up ? "laur" : "ladr" : phase === "e" ? "lare" : "larx", el);
		}
		play(k + phase, el);
	}
	const OPENABLE = ".window, .modal-dialog, .standard-dialog, .modeless-dialog, .alert-box, dialog, [role=dialog], [role=alertdialog], .balloon";
	const visible = (el) => el.isConnected && el.getClientRects().length > 0;
	function openKind(el, open) {
		if (el.matches(".balloon")) return open ? "blno" : "blnc";
		if (el.matches(".alert-box, [role=alertdialog]")) return open ? "aopn" : "altc";
		if (el.matches(".modal-dialog, .standard-dialog, .modeless-dialog, dialog, [role=dialog]") && !el.matches(".window")) return open ? "dopn" : "dlgc";
		if (el.matches(".window.modal-dialog, .window.movable-modal")) return open ? "dopn" : "dlgc";
		return (isUtility(el) ? "u" : "w") + (open ? "opn" : "cls");
	}
	function opened$1(el) {
		if (optedOut(el)) return;
		if (el.matches(".alert-box, [role=alertdialog]") || el.querySelector && el.querySelector(".alert-box, [role=alertdialog]")) play("alert", el);
		play(openKind(el, true), el);
	}
	const gone = (el, parent) => {
		if (!optedOut(parent || el)) play(openKind(el, false), parent || document.documentElement);
	};
	const soundsApi = new Proxy({
		use,
		play,
		beginDrag,
		dragMove,
		endDrag: () => endDrag(false),
		get muted() {
			return snd.muted;
		},
		set muted(v) {
			snd.muted = !!v;
			if (v) endDrag(true);
		},
		get volume() {
			return snd.volume;
		},
		set volume(v) {
			snd.volume = Math.max(0, Math.min(1, +v || 0));
			if (snd.out) snd.out.gain.value = snd.volume;
		},
		alertSound(era, name) {
			if (name === void 0) {
				const l = alertsFor(era);
				return snd.alert[era] || l && l.man.selected || null;
			}
			snd.alert[era] = name;
		},
		get loaded() {
			return {
				sets: snd.sets.map((s) => ({
					name: s.man.name,
					eras: s.eras
				})),
				alerts: snd.alerts.map((s) => ({
					name: s.man.source,
					eras: s.eras,
					list: s.man.list
				}))
			};
		}
	}, {
		set(t, k, v) {
			if (k in t) {
				t[k] = v;
				return true;
			}
			legacy[k] = v;
			return true;
		},
		get(t, k) {
			return k in t ? t[k] : legacy[k];
		}
	});
	function install$11() {
		new MutationObserver((records) => {
			if (!snd.ctx && !Object.keys(legacy).length) return;
			for (const r of records) {
				if (r.type === "attributes") {
					const el = r.target;
					if (!el.matches(OPENABLE)) continue;
					if (r.attributeName === "class") {
						if (el.matches(".window") && (r.oldValue || "").split(/\s+/).includes("inactive") && !el.classList.contains("inactive")) play(isUtility(el) ? "uact" : "wact", el);
						continue;
					}
					const now = visible(el) && !el.hidden, was = r.attributeName === "open" ? r.oldValue !== null : r.oldValue === null;
					if (now && !was) opened$1(el);
					else if (!now && was) gone(el, el);
					continue;
				}
				for (const n of r.addedNodes) if (n instanceof Element && !n.closest(".clio-sb-anchor, .clio-outline, .clio-live, .clio-popup-menu, .clio-move-menu")) {
					const el = n.matches(OPENABLE) ? n : n.querySelector(OPENABLE);
					if (el && visible(el)) opened$1(el);
				}
				for (const n of r.removedNodes) if (n instanceof Element && n.matches(OPENABLE) && !n.hidden) gone(n, r.target instanceof Element ? r.target : null);
			}
		}).observe(document.documentElement, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeOldValue: true,
			attributeFilter: [
				"open",
				"hidden",
				"class"
			]
		});
		document.addEventListener("pointerdown", (e) => {
			const r = e.button === 0 && e.target instanceof Element && e.target.closest("input[type=range]");
			if (!r || r.disabled || optedOut(r) || !snd.ctx) return;
			play("sltp", r);
			beginDrag("slth", r);
			let last = r.value;
			const atEnd = () => r.value === r.max || r.value === r.min || r.max === "" && r.value === "100" || r.min === "" && r.value === "0";
			const move = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				dragMove();
				if (r.value !== last) {
					last = r.value;
					if (atEnd()) play("slte", r);
				}
			};
			const up = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				document.removeEventListener("pointermove", move, true);
				document.removeEventListener("pointerup", up, true);
				document.removeEventListener("pointercancel", up, true);
				endDrag();
			};
			document.addEventListener("pointermove", move, true);
			document.addEventListener("pointerup", up, true);
			document.addEventListener("pointercancel", up, true);
		}, true);
	}
	// packages/core/src/components/button/button.behaviour.ts
	const PRESSABLE = [
		"button",
		"input[type=button]",
		"input[type=submit]",
		"input[type=reset]",
		"input[type=checkbox]",
		"input[type=radio]",
		"[role=\"button\"]",
		"[role=\"tab\"]",
		".title-bar > *",
		".bevel",
		".little-arrows > *",
		".control-strip-module",
		".control-strip-scroll"
	].join(",");
	function install$10() {
		document.addEventListener("pointerdown", (e) => {
			if (e.button !== 0 || !(e.target instanceof Element)) return;
			const el = e.target.closest(PRESSABLE);
			if (!el || el.matches(":disabled, [aria-disabled=true]") || optedOut(el) || el.closest(".clio-sb-anchor, .menu-bar, [role=menubar], [role=menu-bar], .menu, [role=menu]")) return;
			const r = el.getBoundingClientRect();
			const inside = (ev) => ev.clientX >= r.left && ev.clientX < r.right && ev.clientY >= r.top && ev.clientY < r.bottom;
			controlSound(el, "p");
			const move = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				const off = !inside(ev);
				if (off !== el.hasAttribute("data-clio-off")) controlSound(el, off ? "x" : "e");
				el.toggleAttribute(OFF, off);
			};
			const end = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				if (ev.type === "pointerup" && inside(ev)) controlSound(el, "r");
				el.removeAttribute(OFF);
				document.removeEventListener("pointermove", move, true);
				document.removeEventListener("pointerup", end, true);
				document.removeEventListener("pointercancel", end, true);
			};
			document.addEventListener("pointermove", move, true);
			document.addEventListener("pointerup", end, true);
			document.addEventListener("pointercancel", end, true);
		}, true);
	}
	// packages/core/src/components/menu/menu.behaviour.ts
	const BAR = ".menu-bar, [role=menubar], [role=menu-bar]";
	const MENU = ".menu:not(.bevel), [role=menu]";
	const BLINK = "data-clio-blink";
	const SUBMENU_DELAY = 9 * TICK;
	const DRAG_HOLD = 60 * TICK;
	const sticky = (el) => getComputedStyle(el).getPropertyValue("--clio-menu-sticky").trim() === "1";
	const usable$1 = (li) => li && li.matches(`:is(${MENU}) > li`) && !li.matches(".disabled, [aria-disabled=true], .separator, [role=separator], .scroll-up, .scroll-down") && !li.querySelector(":scope > :is(a, button):is(:disabled, [aria-disabled=true])");
	const command = (e) => /^(Mac|iP)/.test(navigator.platform) ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
	const submenuOf = (li) => li && li.querySelector(`:scope > :is(${MENU})`);
	const control = (li) => li.querySelector(":scope > :is(a, button)") || li;
	const SCROLL_STEP = 3 * TICK;
	const LEAST = 4;
	const placed = /* @__PURE__ */ new Map();
	const scrolls = /* @__PURE__ */ new Map();
	const isArrow = (li) => !!li?.matches(".scroll-up, .scroll-down");
	const total = (heights) => heights.reduce((a, b) => a + b, 0);
	function draw(s, first) {
		s.first = Math.max(0, Math.min(first, s.top));
		let left = s.room - (s.first ? s.arrow : 0);
		s.end = s.first;
		const keep = total(s.tall.slice(s.first)) <= left ? 0 : s.arrow;
		while (left - s.tall[s.end] >= keep) left -= s.tall[s.end++];
		s.rows.forEach((row, i) => {
			row.style.display = i >= s.first && i < s.end ? s.shown[i] : "none";
		});
		s.up.style.display = s.first ? "" : "none";
		s.down.style.display = s.end < s.rows.length ? "" : "none";
		s.down.style.height = `${left}px`;
		s.up.style.height = s.end < s.rows.length ? "" : `${s.arrow + left}px`;
	}
	const step = (s, d) => draw(s, s.first + d === 1 ? 1 + d : s.first + d);
	function keepFocus(s) {
		const at = s.rows.findIndex((row) => row.contains(document.activeElement));
		if (at < 0 || at >= s.first && at < s.end) return;
		const view = s.rows.slice(s.first, s.end).filter(usable$1), li = at < s.first ? view[0] : view.at(-1);
		if (li) focusItem(li);
	}
	function scrollMenu(menu, height, first = 0) {
		const rows = [...menu.children], tall = rows.map((r) => r.getBoundingClientRect().height);
		const box = menu.getBoundingClientRect();
		const arrowRow = (cls) => {
			const li = document.createElement("li");
			li.className = cls;
			li.setAttribute("aria-hidden", "true");
			return li;
		};
		const up = arrowRow("scroll-up"), down = arrowRow("scroll-down");
		menu.prepend(up);
		menu.append(down);
		const room = height - (box.height - total(tall)), arrow = down.getBoundingClientRect().height;
		let top = rows.length;
		for (let left = room - arrow; top && left >= tall[top - 1];) left -= tall[--top];
		let turned = 0;
		const s = {
			rows,
			tall,
			shown: rows.map((r) => r.style.display),
			room,
			arrow,
			first,
			end: 0,
			top,
			up,
			down,
			wheel: (e) => {
				if (e.target.closest(MENU) !== menu) return;
				e.preventDefault();
				for (turned += e.deltaY; Math.abs(turned) >= arrow; turned -= Math.sign(turned) * arrow) step(s, turned > 0 ? 1 : -1);
				keepFocus(s);
			}
		};
		menu.style.width = `${box.width}px`;
		menu.style.height = `${height}px`;
		menu.addEventListener("wheel", s.wheel, { passive: false });
		scrolls.set(menu, s);
		draw(s, first);
	}
	function reveal(li) {
		const s = scrolls.get(li.parentElement);
		const i = s ? s.rows.indexOf(li) : -1;
		if (!s || i < 0) return;
		while (i < s.first) step(s, -1);
		while (i >= s.end) step(s, 1);
	}
	let resting = null;
	let rolling = 0;
	function rest(li, done) {
		if (li === resting) return;
		clearInterval(rolling);
		resting = li;
		const s = li && scrolls.get(li.parentElement);
		if (!s) return;
		rolling = setInterval(() => {
			step(s, li === s.up ? -1 : 1);
			keepFocus(s);
			if (li.style.display === "none") {
				rest(null);
				done?.();
			}
		}, SCROLL_STEP);
	}
	function place(menu, submenu) {
		if (placed.has(menu) || !menu.offsetParent) return;
		placed.set(menu, menu.style.cssText);
		const r = menu.getBoundingClientRect(), from = menu.offsetParent.getBoundingClientRect(), width = document.documentElement.clientWidth;
		const cs = getComputedStyle(menu), shift = (side, by) => {
			menu.style[side] = `${px(cs[side]) - Math.ceil(by)}px`;
		};
		if (r.right > width) shift("marginLeft", submenu && from.left >= r.width ? r.right - from.left : Math.max(0, Math.min(r.left, r.right + 3 - width)));
		else if (r.left < 0) shift("marginRight", submenu && from.right + r.width <= width ? from.right - r.left : -r.left);
		if (r.bottom <= innerHeight) return;
		if (submenu) shift("marginTop", Math.max(0, Math.min(r.top, r.bottom + 3 - innerHeight)));
		const room = innerHeight - 3 - menu.getBoundingClientRect().top;
		if (r.height > room && room >= LEAST * px(cs.getPropertyValue("--clio-menu-item-height")) && ![...menu.children].some(isArrow)) scrollMenu(menu, room);
	}
	function unplace(root) {
		for (const [menu, s] of scrolls) if (root.contains(menu)) {
			if (resting?.parentElement === menu) rest(null);
			s.rows.forEach((row, i) => {
				row.style.display = s.shown[i];
			});
			s.up.remove();
			s.down.remove();
			menu.removeEventListener("wheel", s.wheel);
			scrolls.delete(menu);
		}
		for (const [menu, was] of placed) if (root.contains(menu)) {
			menu.style.cssText = was;
			placed.delete(menu);
		}
	}
	let track$1 = null;
	function titleOf(li) {
		return li.querySelector(":scope > :is(button, a, span)");
	}
	function openTitle(bar, li) {
		for (const other of bar.querySelectorAll(":scope > li.open")) if (other !== li) closeTitle(other);
		if (!li.classList.contains("open") && menuOf(li)) play("mnuo", li);
		li.classList.add("open");
		const t = titleOf(li);
		if (t && t.hasAttribute("aria-expanded")) t.setAttribute("aria-expanded", "true");
		t?.removeAttribute(OFF);
		const menu = menuOf(li);
		if (menu) place(menu, vertical(bar));
	}
	function openSub(li) {
		li.classList.add("open");
		place(submenuOf(li), true);
	}
	function closeTitle(li) {
		if (li.classList.contains("open") && menuOf(li) && !(track$1 && track$1.mode === "blink")) play("mnuc", li);
		li.classList.remove("open");
		const t = titleOf(li);
		if (t && t.hasAttribute("aria-expanded")) t.setAttribute("aria-expanded", "false");
		t?.setAttribute(OFF, "");
		for (const x of li.querySelectorAll("li.open, li.active")) x.classList.remove("open", "active");
		unplace(li);
	}
	function closeAll() {
		if (!track$1) return;
		clearTimeout(track$1.timer);
		clearTimeout(track$1.hold);
		for (const li of track$1.bar.querySelectorAll(":scope > li.open")) closeTitle(li);
		for (const li of track$1.bar.querySelectorAll(":scope > li")) titleOf(li)?.removeAttribute(OFF);
		if (document.activeElement && track$1.bar.contains(document.activeElement)) document.activeElement.blur();
		track$1 = null;
	}
	const letGo = () => {
		if (track$1 && !track$1.bar.isConnected) closeAll();
	};
	function light(li) {
		if (!track$1 || track$1.hot === li) return;
		const menu = li ? li.parentElement : null;
		if (menu) {
			for (const sib of menu.children) if (sib !== li) {
				sib.classList.remove("active");
				if (sib.classList.contains("open")) closeSub(sib);
			}
		}
		if (track$1.hot && track$1.hot !== li && (!li || !track$1.hot.contains(li))) track$1.hot.classList.remove("active");
		track$1.hot = li;
		clearTimeout(track$1.timer);
		if (!li || !usable$1(li)) return;
		li.classList.add("active");
		play("mnui", li);
		if (submenuOf(li)) track$1.timer = setTimeout(() => openSub(li), SUBMENU_DELAY);
	}
	function closeSub(li) {
		li.classList.remove("open", "active");
		for (const x of li.querySelectorAll("li.open, li.active")) x.classList.remove("open", "active");
		unplace(li);
	}
	const degrees = (dx, dy) => Math.round(Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI);
	function inWedge(parent, anchor, to) {
		const sub = submenuOf(parent);
		if (!sub || !parent.classList.contains("open")) return false;
		const r = sub.getBoundingClientRect();
		const right = r.left >= anchor.x, edge = right ? r.left : r.right;
		if (right ? to.x < anchor.x : to.x > anchor.x) return false;
		const a = degrees(to.x - anchor.x, to.y - anchor.y);
		return a >= degrees(edge - anchor.x, r.top - anchor.y) && a <= degrees(edge - anchor.x, r.bottom - anchor.y);
	}
	function itemAt(x, y) {
		const el = document.elementFromPoint(x, y);
		return el ? el.closest(`:is(${MENU}) > li`) : null;
	}
	function choose(li, after) {
		const done = () => {
			li.removeAttribute(BLINK);
			const c = control(li);
			c.removeAttribute(BLINK);
			closeAll();
			if (after) after();
			play("menu");
			c.click();
		};
		track$1.mode = "blink";
		play("mnus", li);
		const c = control(li);
		if (reduced()) return done();
		let n = 0;
		const step = () => {
			const off = n % 2 === 0;
			li.toggleAttribute(BLINK, off);
			c.toggleAttribute(BLINK, off);
			if (++n === 7) return done();
			setTimeout(step, 3 * TICK);
		};
		step();
	}
	const items = (menu) => [...menu.children].filter(usable$1);
	const focusItem = (li) => {
		const c = control(li);
		if (c === li && !li.hasAttribute("tabindex")) li.tabIndex = -1;
		reveal(li);
		c.focus();
		if (track$1) light(li);
	};
	const titlesOf = (bar) => [...bar.children].filter((li) => titleOf(li));
	const vertical = (bar) => {
		const v = getComputedStyle(bar).getPropertyValue("--clio-menubar-orientation").trim() === "vertical";
		if (v ? bar.getAttribute("aria-orientation") !== "vertical" : bar.getAttribute("aria-orientation") === "vertical" && bar.hasAttribute("data-clio-orientation")) {
			if (v) {
				bar.setAttribute("aria-orientation", "vertical");
				bar.setAttribute("data-clio-orientation", "");
			} else {
				bar.removeAttribute("aria-orientation");
				bar.removeAttribute("data-clio-orientation");
			}
		}
		return v;
	};
	const menuOf = (tli) => tli.querySelector(`:scope > :is(${MENU})`);
	let quiet = false;
	function rove(bar, tli) {
		for (const li of titlesOf(bar)) {
			const t = titleOf(li);
			t.tabIndex = li === tli ? 0 : -1;
		}
	}
	function toTitle(bar, tli, opts = {}) {
		if (track$1) closeAll();
		rove(bar, tli);
		quiet = !!opts.quiet;
		const t = titleOf(tli);
		if (t) t.focus({ preventScroll: true });
		quiet = false;
	}
	function enter(bar, tli, last) {
		if (!track$1 || track$1.li !== tli) {
			closeAll();
			track$1 = {
				bar,
				li: tli,
				mode: "sticky",
				hot: null,
				last: {
					x: 0,
					y: 0
				}
			};
		}
		openTitle(bar, tli);
		const m = menuOf(tli), list = m ? items(m) : [];
		if (list.length) focusItem(list[last ? list.length - 1 : 0]);
	}
	function shortcut(e) {
		if (e.altKey || e.key.length !== 1 || !command(e)) return;
		const key = e.key.toLowerCase();
		for (const bar of document.querySelectorAll(`:is(${BAR})[data-clio-shortcuts]`)) for (const kbd of bar.querySelectorAll(`:is(${MENU}) > li kbd`)) {
			const m = kbd.textContent.trim().match(/^(⇧?)\s*⌘\s*(.)$/u);
			const li = kbd.closest(`:is(${MENU}) > li`);
			if (!m || m[2].toLowerCase() !== key || !!m[1] !== e.shiftKey || !usable$1(li)) continue;
			e.preventDefault();
			const t = titleOf(li.closest(`:is(${BAR}) > li`));
			if (t) t.classList.add("active");
			setTimeout(() => {
				if (t) t.classList.remove("active");
			}, 8 * TICK);
			control(li).click();
			return;
		}
	}
	const roveBar = (b) => {
		const ts = titlesOf(b), cur = ts.find((li) => titleOf(li).tabIndex === 0 && titleOf(li).hasAttribute("tabindex")) || ts[0];
		if (cur) rove(b, cur);
	};
	const claimBar = (b) => {
		if (optedOut(b)) return;
		b.setAttribute("data-clio-menus", "");
		vertical(b);
		roveBar(b);
		for (const c of b.querySelectorAll(`:is(${MENU}) > li > :is(a, button)`)) if (!c.hasAttribute("tabindex")) c.tabIndex = -1;
	};
	const claimBars = (root) => {
		for (const b of root.querySelectorAll(BAR)) claimBar(b);
		if (root instanceof Element && root.matches(BAR)) claimBar(root);
	};
	function dropClick(which) {
		const wait = new AbortController(), opts = {
			capture: true,
			signal: wait.signal
		};
		document.addEventListener("click", (c) => {
			if (!c.isTrusted) return;
			wait.abort();
			if (which(c.target)) {
				c.preventDefault();
				c.stopPropagation();
			}
		}, opts);
		for (const t of ["pointerdown", "pointercancel"]) document.addEventListener(t, () => wait.abort(), opts);
	}
	const itemUnder = () => {
		if (track$1) light(itemAt(track$1.last.x, track$1.last.y));
	};
	function install$9() {
		document.addEventListener("pointerdown", (e) => {
			if (e.button !== 0 || !(e.target instanceof Element)) return;
			const target = e.target;
			if (track$1 && track$1.mode === "sticky") {
				const li = target.closest(`:is(${MENU}) > li`);
				const tli = target.closest(`:is(${BAR}) > li`);
				if (isArrow(li) && track$1.bar.contains(li)) {
					e.preventDefault();
					track$1.last = {
						x: e.clientX,
						y: e.clientY
					};
					rest(li, itemUnder);
					return;
				}
				if (li && track$1.bar.contains(li)) {
					track$1.mode = "press";
					e.preventDefault();
					return;
				}
				if (tli && tli.parentElement === track$1.bar && !li) {
					e.preventDefault();
					if (tli.classList.contains("open")) {
						closeAll();
						return;
					}
					openTitle(track$1.bar, tli);
					track$1.li = tli;
					track$1.mode = "press";
					track$1.fresh = false;
					return;
				}
				closeAll();
				e.preventDefault();
				e.stopPropagation();
				dropClick(() => true);
				return;
			}
			const tli = target.closest(`:is(${BAR}) > li`);
			if (!tli || optedOut(tli) || target.closest(MENU)) return;
			e.preventDefault();
			const bar = tli.parentElement;
			if (track$1 && track$1.bar !== bar) closeAll();
			track$1 = {
				bar,
				li: tli,
				mode: "press",
				hot: null,
				fresh: true,
				last: {
					x: e.clientX,
					y: e.clientY
				}
			};
			openTitle(bar, tli);
		}, true);
		document.addEventListener("pointermove", (e) => {
			if (!track$1 || track$1.mode === "blink") return;
			const at = {
				x: e.clientX,
				y: e.clientY
			};
			const from = track$1.last;
			track$1.last = at;
			const el = document.elementFromPoint(at.x, at.y);
			if (!el) return;
			const tli = el.closest(`:is(${BAR}) > li`);
			if (tli && tli.parentElement === track$1.bar && !el.closest(MENU) && tli !== track$1.li && (track$1.mode === "press" || track$1.mode === "sticky")) {
				openTitle(track$1.bar, tli);
				track$1.li = tli;
				track$1.fresh = false;
				light(null);
				return;
			}
			const li = el.closest(`:is(${MENU}) > li`);
			if (li && !track$1.bar.contains(li)) return;
			rest(isArrow(li) ? li : null, itemUnder);
			const parent = track$1.hot && submenuOf(track$1.hot) ? track$1.hot : null;
			if (parent && li !== parent && !(li && parent.contains(li)) && parent.classList.contains("open")) {
				const now = performance.now();
				if (track$1.left == null) {
					track$1.left = now;
					track$1.hold = setTimeout(() => {
						if (track$1) {
							track$1.left = null;
							light(itemAt(track$1.last.x, track$1.last.y));
						}
					}, DRAG_HOLD);
				}
				if (now - track$1.left < DRAG_HOLD && inWedge(parent, track$1.anchor || from, at)) return;
			}
			clearTimeout(track$1.hold);
			track$1.left = null;
			if (li) track$1.anchor = at;
			if (li) light(li);
			else if (track$1.hot && !submenuOf(track$1.hot)) light(null);
		}, true);
		document.addEventListener("pointerup", (e) => {
			if (e.pointerType === "touch") rest(null);
			if (!track$1 || track$1.mode !== "press" || e.button !== 0) return;
			const el = document.elementFromPoint(e.clientX, e.clientY);
			const li = el && el.closest(`:is(${MENU}) > li`);
			if (li && track$1.bar.contains(li) && usable$1(li) && submenuOf(li) && e.pointerType !== "mouse") {
				light(li);
				openSub(li);
				track$1.mode = "sticky";
				return;
			}
			if (li && track$1.bar.contains(li) && usable$1(li) && !submenuOf(li)) {
				dropClick((t) => t instanceof Node && li.contains(t));
				e.preventDefault();
				choose(li);
				return;
			}
			if ((el && el.closest(`:is(${BAR}) > li`)) === track$1.li && track$1.fresh && !el.closest(MENU) && (sticky(track$1.bar) || e.pointerType !== "mouse")) {
				track$1.mode = "sticky";
				return;
			}
			closeAll();
		}, true);
		document.addEventListener("pointercancel", () => {
			rest(null);
			if (track$1 && track$1.mode === "press") closeAll();
		}, true);
		document.addEventListener("click", (e) => {
			if (e.isTrusted && e.target instanceof Element && e.target.closest(`:is(${BAR}) > li > :is(button, a, span)`) && !optedOut(e.target)) e.preventDefault();
		}, true);
		document.addEventListener("focusin", (e) => {
			const t = e.target instanceof Element ? e.target : null;
			const tli = t && t.matches(`:is(${BAR}) > li > :is(button, a, span)`) ? t.parentElement : null;
			if (!tli || optedOut(tli) || quiet || e.relatedTarget instanceof Node && tli.contains(e.relatedTarget)) return;
			if (track$1 && track$1.mode !== "preview") return;
			const bar = tli.parentElement;
			if (track$1) closeAll();
			rove(bar, tli);
			track$1 = {
				bar,
				li: tli,
				mode: "preview",
				hot: null,
				last: {
					x: 0,
					y: 0
				}
			};
			openTitle(bar, tli);
		});
		document.addEventListener("focusout", (e) => {
			if (!track$1 || track$1.mode === "blink") return;
			const to = e.relatedTarget;
			if (to instanceof Node && track$1.bar.contains(to)) return;
			if (track$1.mode === "preview" || track$1.mode === "sticky") closeAll();
		});
		document.addEventListener("keydown", (e) => {
			if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
			const f = document.activeElement instanceof Element ? document.activeElement : null;
			if (e.metaKey || e.ctrlKey) return shortcut(e);
			if (e.key === "Escape" && track$1 && track$1.mode !== "blink" && !(f && track$1.bar.contains(f))) {
				e.preventDefault();
				e.stopPropagation();
				const held = track$1.mode === "press" ? titlesOf(track$1.bar).map((li) => titleOf(li)) : [];
				closeAll();
				if (held.length) {
					const up = new AbortController(), release = () => {
						up.abort();
						for (const t of held) t.removeAttribute(OFF);
					};
					for (const t of held) t.setAttribute(OFF, "");
					for (const type of [
						"pointerup",
						"pointercancel",
						"pointerdown"
					]) document.addEventListener(type, release, {
						capture: true,
						signal: up.signal
					});
				}
				return;
			}
			if (!f) return;
			const tli = f.closest(`:is(${BAR}) > li`);
			if (!tli || optedOut(tli)) return;
			const bar = tli.parentElement, titles = titlesOf(bar);
			const inMenu = f.closest(`:is(${MENU}) > li`);
			const go = (fn) => {
				e.preventDefault();
				e.stopPropagation();
				fn();
			};
			const next = (d) => titles[(titles.indexOf(tli) + d + titles.length) % titles.length];
			const down = vertical(bar);
			if (!inMenu && down) {
				if (e.key === "ArrowDown" || e.key === "ArrowUp") return go(() => toTitle(bar, next(e.key === "ArrowDown" ? 1 : -1)));
				if (e.key === "Home" || e.key === "End") return go(() => toTitle(bar, titles[e.key === "Home" ? 0 : titles.length - 1]));
				if ([
					"ArrowRight",
					"Enter",
					" "
				].includes(e.key) && menuOf(tli)) return go(() => enter(bar, tli, false));
				if (e.key === "Escape" && track$1) return go(() => toTitle(bar, tli, { quiet: true }));
				return;
			}
			if (!inMenu) {
				if ([
					"ArrowDown",
					"Enter",
					" ",
					"Home"
				].includes(e.key)) return go(() => enter(bar, tli, false));
				if (e.key === "End" || e.key === "ArrowUp") return go(() => enter(bar, tli, true));
				if (e.key === "ArrowRight" || e.key === "ArrowLeft") return go(() => toTitle(bar, next(e.key === "ArrowRight" ? 1 : -1)));
				if (e.key === "Escape" && track$1) return go(() => toTitle(bar, tli, { quiet: true }));
				return;
			}
			if (!track$1) track$1 = {
				bar,
				li: tli,
				mode: "sticky",
				hot: null,
				last: {
					x: 0,
					y: 0
				}
			};
			track$1.mode = track$1.mode === "preview" ? "sticky" : track$1.mode;
			const menu = inMenu.parentElement, list = items(menu), i = list.indexOf(inMenu);
			const parentItem = menu.parentElement.closest(`:is(${MENU}) > li`);
			if (e.key === "ArrowDown" || e.key === "ArrowUp") return go(() => focusItem(list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length]));
			if (e.key === "Home" || e.key === "End") return go(() => focusItem(list[e.key === "Home" ? 0 : list.length - 1]));
			if (e.key === "ArrowRight" && submenuOf(inMenu)) return go(() => {
				openSub(inMenu);
				const s = items(submenuOf(inMenu));
				if (s[0]) focusItem(s[0]);
			});
			if (e.key === "ArrowRight") return down ? go(() => {}) : go(() => toTitle(bar, next(1)));
			if ((e.key === "ArrowLeft" || e.key === "Escape") && parentItem) return go(() => {
				closeSub(parentItem);
				focusItem(parentItem);
			});
			if (e.key === "ArrowLeft") return go(() => toTitle(bar, down ? tli : next(-1), { quiet: down }));
			if (e.key === "Escape") return go(() => toTitle(bar, tli, { quiet: true }));
			if ((e.key === "Enter" || e.key === " ") && usable$1(inMenu) && !submenuOf(inMenu)) return go(() => choose(inMenu, () => toTitle(bar, tli, { quiet: true })));
		}, true);
	}
	// packages/core/src/components/dialog/dialog.behaviour.ts
	const DIALOG = ".modal-dialog, .alert-box, .standard-dialog, .modeless-dialog, .window.movable-modal, dialog, [role=dialog], [role=alertdialog]";
	let flashing = null;
	const flash = (button, dialog) => {
		flashing = dialog;
		const had = button.classList.contains("active");
		button.classList.add("active");
		controlSound(button, "p");
		setTimeout(() => {
			flashing = null;
			if (!had) button.classList.remove("active");
			controlSound(button, "r");
			button.click();
		}, 8 * TICK);
	};
	function install$8() {
		document.addEventListener("keydown", (e) => {
			if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.repeat) return;
			const enter = e.key === "Enter" && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey;
			const cancel = e.key === "Escape" || e.key === "." && command(e);
			if (!enter && !cancel) return;
			const focus = document.activeElement instanceof Element ? document.activeElement : null;
			const scope = focus && focus.closest(DIALOG) || [...document.querySelectorAll("dialog[open]")].pop();
			if (!scope || optedOut(scope)) return;
			if (CSS.supports("selector(:open)") && scope.querySelector(":is(select, input):open")) return;
			if (enter && focus && (focus.matches("textarea, button, select, [role=button], [contenteditable], a[href], summary") || focus.isContentEditable)) return;
			const button = [...scope.querySelectorAll(enter ? DEFAULT : CANCEL)].find((b) => b.getClientRects().length && !b.matches("[aria-disabled=true]"));
			if (!button) return;
			e.preventDefault();
			if (flashing !== scope) flash(button, scope);
		});
	}
	// packages/core/src/components/select/select.behaviour.ts
	const POPUP = "select:not([multiple]):not([size]), select[size='1']";
	let baseSelect = false;
	const drawn = (sel) => baseSelect && getComputedStyle(sel).appearance === "base-select";
	const blink = (li, done) => {
		if (reduced()) return done();
		let n = 0;
		const step = () => {
			li.toggleAttribute(BLINK, n % 2 === 0);
			if (++n === 7) {
				li.removeAttribute(BLINK);
				return done();
			}
			setTimeout(step, 3 * TICK);
		};
		step();
	};
	const rowTop = (sel, h) => {
		const r = sel.getBoundingClientRect();
		return getComputedStyle(sel).getPropertyValue("--clio-popup-menu-align").trim() === "top" ? Math.round(r.top) + 1 : Math.round(r.top + (r.height - h) / 2);
	};
	const alignPicker = (sel) => {
		if (sel.matches(":open")) return;
		sel.style.setProperty("--clio-picker-shift", "0px");
		requestAnimationFrame(() => {
			const row = [...sel.selectedOptions, ...sel.options].find((o) => o.getClientRects().length)?.getBoundingClientRect();
			if (row) sel.style.setProperty("--clio-picker-shift", `${Math.round(Math.max(-sel.getBoundingClientRect().top, Math.min(0, rowTop(sel, row.height) - row.top)))}px`);
		});
	};
	let popup = null;
	function openPopup(sel, x, y) {
		const menu = document.createElement("ul"), options = /* @__PURE__ */ new Map();
		menu.className = "menu clio-popup-menu";
		menu.setAttribute("aria-hidden", "true");
		let current;
		for (const o of sel.querySelectorAll("option, optgroup, hr")) {
			if (o.closest("[hidden]")) continue;
			const li = document.createElement("li");
			const lang = o.closest("[lang]");
			if (lang) li.lang = lang.lang;
			if (o instanceof HTMLOptionElement) {
				li.textContent = o.label || o.text;
				if (!o.matches(":disabled")) options.set(li, o);
				if (o.selected) {
					li.classList.add("checked");
					current = li;
				}
			} else if (o instanceof HTMLOptGroupElement) li.textContent = o.label;
			li.classList.toggle("separator", o instanceof HTMLHRElement);
			li.classList.toggle("disabled", !options.has(li));
			menu.appendChild(li);
		}
		const rows = [...menu.children], at = current ?? rows[0];
		if (!at) return;
		const r = sel.getBoundingClientRect(), cs = getComputedStyle(sel), trim = px(cs.getPropertyValue("--clio-popup-menu-trim"));
		Object.assign(menu.style, {
			position: "fixed",
			left: "0",
			top: "0",
			minWidth: `${Math.round(r.width) - trim}px`,
			zIndex: "2147483000"
		});
		const phase = cs.getPropertyValue("--clio-db-phase").trim();
		if (phase) menu.style.setProperty("--clio-db-phase", phase);
		layerFor(sel).appendChild(menu);
		sel.classList.add("clio-open");
		play("popp", sel);
		const gone = new MutationObserver(() => {
			if (!sel.isConnected) closePopup();
		});
		gone.observe(document, {
			childList: true,
			subtree: true
		});
		popup = {
			sel,
			menu,
			mode: "press",
			hot: null,
			moved: false,
			x,
			y,
			options,
			gone
		};
		const row = rowTop(sel, at.offsetHeight), top = row - menu.clientTop - at.offsetTop, tall = menu.offsetHeight, room = innerHeight - 3;
		if (tall <= room) {
			place$1(menu, r.left, Math.max(0, Math.min(top, innerHeight - tall)));
			return;
		}
		const lead = (li) => at.offsetTop - li.offsetTop + at.offsetHeight;
		const first = top < 0 ? rows.findIndex((li) => lead(li) <= Math.max(row, at.offsetHeight)) : 0;
		let from = top < 0 ? Math.max(0, row - menu.clientTop - lead(rows[first])) : top, to = Math.min(room, top + tall);
		if (to - from < innerHeight / 2) {
			from = 0;
			to = room;
		}
		place$1(menu, r.left, from);
		scrollMenu(menu, to - from, first);
		reveal(at);
	}
	function closePopup() {
		if (!popup) return;
		unplace(popup.menu);
		popup.menu.remove();
		popup.gone.disconnect();
		popup.sel.classList.remove("clio-open");
		popup = null;
	}
	const rowAt = (x, y) => {
		const li = document.elementFromPoint(x, y)?.closest(".clio-popup-menu > li");
		return li && popup?.menu.contains(li) ? li : null;
	};
	function lightPopup(li) {
		if (!popup || popup.hot === li) return;
		popup.hot?.classList.remove("active");
		popup.hot = li && popup.options.has(li) ? li : null;
		if (popup.hot) {
			popup.hot.classList.add("active");
			play("mnui", popup.sel);
		}
	}
	function track(li) {
		rest(isArrow(li) ? li : null, () => {
			if (popup) lightPopup(rowAt(popup.x, popup.y));
		});
		lightPopup(li);
	}
	function choosePopup(li) {
		const { sel, options } = popup, was = options.get(li);
		popup.mode = "blink";
		play("mnus", sel);
		blink(li, () => {
			closePopup();
			const option = was.isConnected ? was : [...sel.options].find((o) => o.value === was.value && o.label === was.label);
			if (!option || option.selected) return;
			option.selected = true;
			sel.dispatchEvent(new Event("input", { bubbles: true }));
			sel.dispatchEvent(new Event("change", { bubbles: true }));
		});
	}
	function popupKey(key) {
		const { menu, options, hot, mode } = popup, rows = [...options.keys()];
		const from = hot ?? menu.querySelector(":scope > .checked"), i = from ? rows.indexOf(from) : -1;
		const to = {
			ArrowDown: Math.min(i + 1, rows.length - 1),
			ArrowUp: Math.max(i - 1, 0),
			Home: 0,
			End: rows.length - 1
		}[key];
		if (to === void 0 && ![
			"Enter",
			" ",
			"Escape"
		].includes(key)) return false;
		if (mode === "blink") return true;
		if (to !== void 0) {
			popup.mode = "sticky";
			const li = rows[to];
			if (li) {
				reveal(li);
				lightPopup(li);
			}
		} else if (hot && key !== "Escape") choosePopup(hot);
		else closePopup();
		return true;
	}
	function install$7() {
		baseSelect = CSS.supports("appearance", "base-select") && matchMedia("(pointer: fine)").matches;
		if (baseSelect) document.documentElement.setAttribute("data-clio-popups", "");
		document.addEventListener("pointerdown", (e) => {
			if (e.button !== 0 || !(e.target instanceof Element)) return;
			if (popup) {
				const li = rowAt(e.clientX, e.clientY);
				e.preventDefault();
				if (popup.mode === "blink") return;
				if (!li || popup.mode !== "sticky") return closePopup();
				if (!isArrow(li)) popup.mode = "press";
				popup.moved = true;
				track(li);
				return;
			}
			const sel = e.target.closest(POPUP);
			if (!sel || sel.disabled || optedOut(sel)) return;
			if (drawn(sel)) {
				alignPicker(sel);
				return;
			}
			if (e.pointerType === "touch") return;
			e.preventDefault();
			sel.focus({
				preventScroll: true,
				focusVisible: false
			});
			openPopup(sel, e.clientX, e.clientY);
		}, true);
		document.addEventListener("keydown", (e) => {
			const f = document.activeElement;
			if (f instanceof Element && f.matches(POPUP) && drawn(f)) alignPicker(f);
			if (popup && !e.metaKey && !e.ctrlKey && !e.altKey && popupKey(e.key)) {
				e.preventDefault();
				e.stopPropagation();
			}
		}, true);
		document.addEventListener("change", (e) => {
			if (!popup || popup.mode === "blink" || e.target !== popup.sel) return;
			for (const [li, o] of popup.options) if (o.selected) {
				reveal(li);
				lightPopup(li);
			}
		}, true);
		document.addEventListener("pointermove", (e) => {
			if (!popup || popup.mode === "blink") return;
			if (Math.abs(e.clientX - popup.x) + Math.abs(e.clientY - popup.y) > 3) popup.moved = true;
			if (popup.moved) {
				popup.x = e.clientX;
				popup.y = e.clientY;
			}
			track(rowAt(e.clientX, e.clientY));
		}, true);
		document.addEventListener("pointerup", (e) => {
			if (!popup || popup.mode !== "press") return;
			const li = rowAt(e.clientX, e.clientY);
			const click = !popup.moved;
			if (li && popup.options.has(li) && !click) return choosePopup(li);
			if ((document.elementFromPoint(e.clientX, e.clientY)?.closest(POPUP) === popup.sel || li && click) && sticky(popup.sel)) {
				popup.mode = "sticky";
				return;
			}
			play("popr", popup.sel);
			closePopup();
		}, true);
		addEventListener("blur", closePopup);
		addEventListener("resize", closePopup);
		document.addEventListener("scroll", (e) => {
			if (popup && e.target instanceof Node && e.target.contains(popup.sel)) closePopup();
		}, true);
		document.addEventListener("focusout", (e) => {
			if (e.target === popup?.sel) closePopup();
		});
		document.addEventListener("pointercancel", () => {
			if (popup?.mode === "press") closePopup();
		}, true);
	}
	// packages/core/src/components/tabs/tabs.behaviour.ts
	const LIST = "[role=tablist][data-clio-tabs]";
	const usable = ":not(:disabled, [aria-disabled=true])";
	const tabsOf = (list) => [...list.querySelectorAll("[role=tab][aria-controls]")];
	const paneOf = (tab) => document.getElementById(tab.getAttribute("aria-controls"));
	function show(list, front) {
		for (const tab of tabsOf(list)) {
			tab.setAttribute("aria-selected", String(tab === front));
			tab.tabIndex = tab === front ? 0 : -1;
			paneOf(tab)?.toggleAttribute("hidden", true);
		}
		paneOf(front)?.toggleAttribute("hidden", false);
	}
	function claim(root) {
		const own = root instanceof Element && root.closest(LIST);
		for (const list of own ? [own] : root.querySelectorAll(LIST)) {
			const tabs = tabsOf(list), front = tabs.find((t) => t.getAttribute("aria-selected") === "true") ?? tabs.find((t) => t.matches(usable)) ?? tabs[0];
			if (front && !optedOut(list)) show(list, front);
		}
	}
	const tabAt = (e) => {
		const tab = e.target instanceof Element && e.target.closest(`${LIST} [role=tab][aria-controls]`);
		return tab && !e.defaultPrevented && !optedOut(tab) ? tab : null;
	};
	function install$6() {
		document.addEventListener("click", (e) => {
			const tab = tabAt(e);
			if (tab?.matches(usable)) show(tab.closest(LIST), tab);
		});
		document.addEventListener("keydown", (e) => {
			const tab = tabAt(e);
			if (!tab || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			const list = tab.closest(LIST), tabs = tabsOf(list).filter((t) => t.matches(usable));
			const ahead = getComputedStyle(list).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
			const at = tabs.indexOf(tab), n = tabs.length;
			const to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === ahead ? (at + 1) % n : /^Arrow(Left|Right)$/.test(e.key) ? (at - 1 + n) % n : -1;
			if (!tabs[to]) return;
			e.preventDefault();
			tabs[to].focus();
			tabs[to].click();
		});
		const start = () => {
			claim(document);
			new MutationObserver((records) => {
				for (const r of records) {
					for (const n of r.addedNodes) if (n instanceof Element) claim(n);
					if (r.removedNodes.length && r.target instanceof Element && r.target.closest(LIST)) claim(r.target);
				}
			}).observe(document.documentElement, {
				childList: true,
				subtree: true
			});
		};
		if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
		else start();
	}
	// packages/core/src/components/scrollbar/scrollbar.behaviour.ts
	const HOSTS = ".window-pane, div.listbox, div[role=listbox], ul[role=listbox], .clio-scroll";
	const LINE = 16;
	const REPEAT_EVERY = 50;
	const hosts = /* @__PURE__ */ new WeakMap();
	const live = /* @__PURE__ */ new Set();
	var Bars = class {
		constructor(host) {
			this.host = host;
			const cs = getComputedStyle(host);
			for (const [v, side] of [
				["pt", "Top"],
				["pr", "Right"],
				["pb", "Bottom"],
				["pl", "Left"]
			]) host.style.setProperty(`--clio-sb-${v}`, cs[`padding${side}`]);
			this.pad = {
				t: px(cs.paddingTop),
				l: px(cs.paddingLeft)
			};
			this.overflow = {
				x: cs.overflowX,
				y: cs.overflowY
			};
			host.classList.add("clio-sb-host");
			const a = this.anchor = document.createElement("div");
			a.className = "clio-sb-anchor";
			a.setAttribute("aria-hidden", "true");
			this.v = this.bar("v");
			this.h = this.bar("h");
			this.corner = make("clio-sb-corner", a);
			host.prepend(a);
			this.need = {
				x: false,
				y: false
			};
			this.queued = false;
			this.update = () => {
				this.queued = false;
				if (live.has(this)) this.layout();
			};
			this.schedule = () => {
				if (!this.queued) {
					this.queued = true;
					requestAnimationFrame(this.update);
				}
			};
			host.addEventListener("scroll", this.schedule, { passive: true });
			this.ro = new ResizeObserver(this.schedule);
			this.ro.observe(host);
			this.mo = new MutationObserver(this.schedule);
			this.mo.observe(host, {
				childList: true,
				subtree: true,
				characterData: true
			});
			this.layout();
		}
		bar(axis) {
			const b = make(`clio-sb clio-sb-${axis}`, this.anchor);
			const parts = {
				bar: b,
				axis,
				track: make("clio-sb-track", b),
				dec: make("clio-sb-button clio-sb-dec", b),
				inc: make("clio-sb-button clio-sb-inc", b),
				thumb: make("clio-sb-thumb", b),
				ghost: null
			};
			b.addEventListener("pointerdown", (e) => this.press(parts, e));
			return parts;
		}
		read() {
			const h = this.host, cs = getComputedStyle(h);
			let r;
			const left = cs.getPropertyValue("--clio-scrollbar-side").trim() === "left", rtl = cs.direction === "rtl";
			return {
				cw: h.clientWidth,
				ch: h.clientHeight,
				sw: h.scrollWidth,
				sh: h.scrollHeight,
				sl: h.scrollLeft,
				st: h.scrollTop,
				size: px(cs.getPropertyValue("--clio-scrollbar-size")) || 15,
				len: px(cs.getPropertyValue("--clio-scrollbar-thumb-length")) || 16,
				live: cs.getPropertyValue("--clio-scrollbar-thumb-tracking").trim() === "live",
				delay: parseFloat(cs.getPropertyValue("--clio-scrollbar-repeat-delay")) || 0,
				smart: !!h.closest("[data-clio-scrolling=\"smart\"]"),
				left,
				together: cs.getPropertyValue("--clio-scrollbar-arrows").trim() === "together",
				arrow: px(cs.getPropertyValue("--clio-scrollbar-arrow-length")),
				gap: px(cs.getPropertyValue("--clio-scrollbar-arrow-gap")),
				overlap: px(cs.getPropertyValue("--clio-scrollbar-thumb-overlap")),
				rtl,
				at: rtl ? h.clientWidth - px(cs.paddingRight) : px(cs.paddingLeft),
				ox: (r = h.getBoundingClientRect()).left + h.clientLeft + scrollX,
				oy: r.top + h.clientTop + scrollY
			};
		}
		layout() {
			if (this.anchor.parentNode !== this.host) this.host.prepend(this.anchor);
			let m = this.read();
			const want = {
				y: this.overflow.y === "scroll" || this.overflow.y === "auto" && m.sh > m.ch,
				x: this.overflow.x === "scroll" || this.overflow.x === "auto" && m.sw > m.cw
			};
			if (want.x !== this.need.x || want.y !== this.need.y) {
				this.need = want;
				this.host.classList.toggle("clio-sb-y", want.y);
				this.host.classList.toggle("clio-sb-x", want.x);
				m = this.read();
			}
			this.m = m;
			this.anchor.style.cssText = m.rtl ? "left:auto;right:0" : "";
			if (m.rtl) {
				const r = this.host.getBoundingClientRect(), k = r.width / this.host.offsetWidth || 1;
				const off = (r.left - this.anchor.getBoundingClientRect().left) / k + this.host.clientLeft + m.at;
				if (Math.abs(off) > 1) this.anchor.style.transform = `translateX(${off}px)`;
			}
			const { cw, ch, size } = m, smart = m.smart && m.live;
			const sl = m.rtl ? m.sl + m.sw - cw : m.sl;
			if (m.left) {
				this.place(this.v, this.need.y, 0, -this.pad.t, ch - (this.need.x ? size : 0), m.st, m.sh - ch, ch / m.sh, smart || m.together);
				this.place(this.h, this.need.x, 0, ch - size - this.pad.t, cw, sl, m.sw - cw, cw / m.sw, smart, m.together);
			} else {
				this.place(this.v, this.need.y, cw - size, -this.pad.t, ch - (this.need.x ? size : 0), m.st, m.sh - ch, ch / m.sh, smart || m.together);
				this.place(this.h, this.need.x, 0, ch - size - this.pad.t, cw - (this.need.y ? size : 0), sl, m.sw - cw, cw / m.sw, smart, m.together);
			}
			const c = this.corner.style;
			c.display = this.need.x && this.need.y && !m.left ? "block" : "none";
			c.left = `${cw - size - m.at}px`;
			c.top = `${ch - size - this.pad.t}px`;
			c.width = c.height = `${size}px`;
		}
		place(p, on, x, y, length, pos, max, visible, smart, near = false) {
			const s = p.bar.style, { size } = this.m, vertical = p.axis === "v";
			s.display = on ? "block" : "none";
			if (!on) return;
			s.left = `${x - this.m.at}px`;
			s.top = `${y}px`;
			s.width = `${vertical ? size : length}px`;
			s.height = `${vertical ? length : size}px`;
			const mod = (v, n) => (Math.round(-v) % n + n) % n;
			const tx = this.m.ox + x + (vertical ? this.m.left ? 0 : 1 : size), ty = this.m.oy + this.pad.t + y + (vertical ? size : 1);
			s.setProperty("--clio-sb-px", `${mod(tx, 8)}px`);
			s.setProperty("--clio-sb-py", `${mod(ty, 8)}px`);
			p.bar.classList.toggle("clio-sb-smart", smart);
			p.bar.classList.toggle("clio-sb-near", near);
			p.bar.classList.toggle("clio-sb-off", max <= 0);
			const ov = this.m.overlap;
			const arrows = this.m.arrow ? 2 * this.m.arrow + this.m.gap : 2 * size;
			const track = this.m.arrow ? length - arrows + ov : length - arrows + 2 * ov;
			const thumb = Math.min(track, smart || near || this.m.together ? Math.max(this.m.len, Math.round(track * visible)) : this.m.len);
			const range = Math.max(0, track - thumb);
			const at = max > 0 ? Math.round(range * Math.min(1, pos / max)) : 0;
			Object.assign(p, {
				track: p.track,
				length: track,
				thumbLength: thumb,
				range,
				at,
				max
			});
			p.thumb.style[vertical ? "height" : "width"] = `${thumb}px`;
			p.thumb.style[vertical ? "minHeight" : "minWidth"] = "0";
			p.thumb.style[vertical ? "top" : "left"] = `${smart ? -ov : near ? this.m.arrow ? arrows : arrows - ov : size - ov}px`;
			p.thumb.style[vertical ? "width" : "height"] = "";
			if (!p.dragging) p.thumb.style.transform = vertical ? `translateY(${at}px)` : `translateX(${at}px)`;
		}
		scrollBy(p, d) {
			this.host.scrollBy(p.axis === "v" ? {
				top: d,
				behavior: "instant"
			} : {
				left: d,
				behavior: "instant"
			});
		}
		scrollToThumb(p, at) {
			const v = p.range > 0 ? Math.round(at / p.range * p.max) : 0;
			if (p.axis === "v") this.host.scrollTop = v;
			else this.host.scrollLeft = this.m.rtl ? v - p.max : v;
		}
		press(p, e) {
			if (e.button !== 0 || p.bar.classList.contains("clio-sb-off")) return;
			e.preventDefault();
			const vertical = p.axis === "v", m = this.m;
			p.bar.setPointerCapture(e.pointerId);
			const r = p.bar.getBoundingClientRect();
			const along = (ev) => vertical ? ev.clientY - r.top : ev.clientX - r.left;
			const smart = p.bar.classList.contains("clio-sb-smart");
			const near = p.bar.classList.contains("clio-sb-near");
			const trackStart = smart ? -m.overlap : near ? m.arrow ? 2 * m.arrow + m.gap : 2 * m.size - m.overlap : m.size - m.overlap;
			const target = e.target;
			let timer = 0, stop;
			const repeat = (fn, test) => {
				fn();
				timer = setTimeout(function again() {
					if (!p.bar.isConnected) return end(false);
					if (test()) fn();
					timer = setTimeout(again, REPEAT_EVERY);
				}, m.delay || REPEAT_EVERY);
			};
			if (target === p.dec || target === p.inc) {
				const button = target, sign = button === p.dec ? -1 : 1;
				let over = true;
				button.classList.add("clio-held");
				const inButton = (ev) => {
					const b = button.getBoundingClientRect();
					return ev.clientX >= b.left && ev.clientX < b.right && ev.clientY >= b.top && ev.clientY < b.bottom;
				};
				play("sbap", this.host);
				let held = 0;
				p.onmove = (ev) => {
					const now = inButton(ev);
					if (now !== over) play(now ? "sbae" : "sbax", this.host);
					over = now;
					button.classList.toggle("clio-held", over);
				};
				repeat(() => {
					this.scrollBy(p, sign * LINE);
					if (++held === 2) beginDrag(sign > 0 ? "sbai" : "sbad", this.host);
				}, () => over);
				stop = (released) => {
					button.classList.remove("clio-held");
					if (held > 1) endDrag(true);
					if (over && released) play("sbar", this.host);
				};
			} else if (target === p.thumb) {
				const grab = along(e) - trackStart - p.at;
				const live = m.live;
				p.dragging = true;
				beginDrag(live ? "sbth" : "sbgh", this.host);
				if (!live) {
					p.ghost = make("clio-sb-ghost", p.bar);
					p.ghost.style.cssText = vertical ? `left:1px;right:0;top:${m.size}px;height:${p.thumbLength}px` : `top:1px;bottom:0;left:${m.size}px;width:${p.thumbLength}px`;
				}
				let at = p.at;
				p.onmove = (ev) => {
					dragMove();
					at = Math.max(0, Math.min(p.range, Math.round(along(ev) - trackStart - grab)));
					if (live) {
						this.scrollToThumb(p, at);
						p.thumb.style.transform = vertical ? `translateY(${at}px)` : `translateX(${at}px)`;
						return;
					}
					const shift = `${-at}px`;
					p.ghost.style.transform = vertical ? `translateY(${at}px)` : `translateX(${at}px)`;
					p.ghost.style.setProperty(vertical ? "--clio-sb-gy" : "--clio-sb-gx", shift);
				};
				p.onmove(e);
				stop = () => {
					endDrag();
					p.dragging = false;
					if (p.ghost) {
						p.ghost.remove();
						p.ghost = null;
						this.scrollToThumb(p, at);
					}
					this.schedule();
				};
			} else {
				let point = along(e);
				const page = (vertical ? m.ch : m.cw) - LINE;
				p.onmove = (ev) => {
					point = along(ev);
				};
				const beyond = () => {
					const a = trackStart + p.at;
					return point < a ? -1 : point >= a + p.thumbLength ? 1 : 0;
				};
				play("sbtp", this.host);
				let reached = false;
				repeat(() => {
					const d = beyond();
					if (d) {
						this.scrollBy(p, d * page);
						reached = false;
					} else if (!reached) {
						reached = true;
						play("sbte", this.host);
					}
				}, () => !!beyond() || !reached);
			}
			const end = (released) => {
				clearTimeout(timer);
				document.removeEventListener("pointermove", move, true);
				document.removeEventListener("pointerup", up, true);
				document.removeEventListener("pointercancel", up, true);
				p.onmove = null;
				if (stop) stop(released);
			};
			const up = (ev) => {
				if (ev.pointerId === e.pointerId) end(ev.type === "pointerup");
			};
			const move = (ev) => {
				if (ev.pointerId === e.pointerId && p.onmove) p.onmove(ev);
			};
			document.addEventListener("pointermove", move, true);
			document.addEventListener("pointerup", up, true);
			document.addEventListener("pointercancel", up, true);
		}
		destroy() {
			this.ro.disconnect();
			this.mo.disconnect();
			this.host.removeEventListener("scroll", this.schedule);
			this.anchor.remove();
			this.host.classList.remove("clio-sb-host", "clio-sb-x", "clio-sb-y");
			for (const v of [
				"pt",
				"pr",
				"pb",
				"pl"
			]) this.host.style.removeProperty(`--clio-sb-${v}`);
		}
	};
	const blockish = /* @__PURE__ */ new Set([
		"block",
		"flow-root",
		"list-item"
	]);
	function scrollbars(root = document) {
		const found = [];
		const list = root instanceof Element && root.matches(HOSTS) ? [root] : [];
		list.push(...root.querySelectorAll(HOSTS));
		for (const el of list) {
			if (hosts.has(el) || optedOut(el) || el.closest("[data-clio-scrollbars=native]")) continue;
			const cs = getComputedStyle(el);
			if (!blockish.has(cs.display)) continue;
			if (![cs.overflowX, cs.overflowY].some((o) => o === "auto" || o === "scroll")) continue;
			const bars = new Bars(el);
			hosts.set(el, bars);
			live.add(bars);
			found.push(el);
		}
		return found;
	}
	function unscroll(el) {
		const b = hosts.get(el);
		if (b) {
			b.destroy();
			hosts.delete(el);
			live.delete(b);
		}
	}
	function refresh(el) {
		const b = hosts.get(el);
		if (b) b.layout();
	}
	// packages/core/src/components/window/window.behaviour.ts
	const outlineBox = (r, width, margin = 0) => {
		const d = document.createElement("div");
		d.className = "clio-outline";
		d.setAttribute("aria-hidden", "true");
		Object.assign(d.style, {
			left: `${Math.round(r.left)}px`,
			top: `${Math.round(r.top)}px`,
			width: `${Math.round(r.width)}px`,
			height: `${Math.round(r.height)}px`,
			padding: `${width + margin}px`
		});
		grayPhase(d, Math.round(r.left), Math.round(r.top));
		return d;
	};
	const grayPhase = (d, x, y) => {
		d.style.backgroundPosition = `${Math.round(x + y + scrollX + scrollY) & 1}px 0`;
	};
	const outlineWidth = (el) => px(getComputedStyle(el).getPropertyValue("--clio-drag-outline-width")) || 1;
	let bare;
	function content(of) {
		if (!bare) {
			bare = new CSSStyleSheet();
			bare.replaceSync(":is(.window, .modal-dialog, .alert-box, .standard-dialog, .modeless-dialog, .rounded-window, .balloon, .menu) { contain: paint !important }");
		}
		const sheets = [...document.adoptedStyleSheets];
		const held = [];
		for (let p = of; p; p = p.parentElement) if (p.scrollLeft || p.scrollTop) held.push([
			p,
			p.scrollLeft,
			p.scrollTop
		]);
		document.adoptedStyleSheets = [...sheets, bare];
		const size = [of.scrollWidth, of.scrollHeight];
		document.adoptedStyleSheets = sheets;
		for (const [p, left, top] of held.reverse()) if (p.scrollLeft !== left || p.scrollTop !== top) p.scrollTo({
			left,
			top,
			behavior: "instant"
		});
		return size;
	}
	function roomFor(win, still = false) {
		const root = document.documentElement, op = win.offsetParent;
		const view = {
			of: root,
			left: 0,
			top: 0,
			width: root.clientWidth,
			height: innerHeight
		};
		if (getComputedStyle(win).position === "fixed") return view;
		const page = !op || op === document.body || op === root, of = page ? root : op;
		const cs = getComputedStyle(of), edge = (client, border) => client - Math.round(px(border)) + px(border);
		const r = of.getBoundingClientRect(), k = page ? 1 : scaleOf(of), body = document.body.getBoundingClientRect();
		const room = page ? {
			...view,
			left: -scrollX,
			top: -scrollY
		} : {
			of,
			left: r.left + (edge(of.clientLeft, cs.borderLeftWidth) - of.scrollLeft) * k,
			top: r.top + (edge(of.clientTop, cs.borderTopWidth) - of.scrollTop) * k,
			width: of.clientWidth * k,
			height: of.clientHeight * k
		};
		const [w, h] = !still ? content(of).map((n) => n * k) : page ? [body.right + scrollX, body.bottom + scrollY] : [0, 0];
		const scrolls = (axis) => ![of, ...page ? [document.body] : []].some((el) => /hidden|clip/.test(getComputedStyle(el)[axis]));
		const width = scrolls("overflowX") ? Math.max(room.width, w) : room.width, height = scrolls("overflowY") ? Math.max(room.height, h) : room.height;
		const before = !still && getComputedStyle(page ? document.body : of).direction === "rtl" ? width - room.width : 0;
		return {
			...room,
			left: room.left - before,
			width,
			height
		};
	}
	const PLACE = [
		"left",
		"top",
		"right",
		"bottom",
		"margin",
		"width",
		"height"
	];
	const opened = /* @__PURE__ */ new WeakMap();
	function moveBy(win, dx, dy, say, room = roomFor(win)) {
		const s = win.style, cs = getComputedStyle(win), from = win.getBoundingClientRect(), { width, height, position } = cs;
		if (win.matches("dialog") && !opened.has(win)) opened.set(win, PLACE.map((p) => s[p]));
		const own = !/^(none|matrix\(1, 0, 0, 1,)/.test(cs.transform) || cs.scale !== "none" || cs.rotate !== "none", k = scaleOf(own ? room.of : win);
		const step = (d) => Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / k)) * k;
		const to = (at, d, size, start, length) => (Math.max(start, Math.min(at + step(d), start + length - size)) - at) / k;
		const left = px(cs.left), top = px(cs.top), { offsetLeft, offsetTop } = win;
		const x = Math.round(left + to(from.left, dx, from.width, room.left, room.width)), y = Math.round(top + to(from.top, dy, from.height, room.top, room.height));
		const kept = s.transition ? "transition" : "transition-property", held = s.getPropertyValue(kept), first = s.getPropertyPriority(kept);
		s.setProperty("transition-property", "none", "important");
		s.left = `${x}px`;
		s.top = `${y}px`;
		const off = () => {
			const r = win.getBoundingClientRect();
			return {
				x: offsetLeft + x - left - win.offsetLeft,
				y: offsetTop + y - top - win.offsetTop,
				w: (r.width - from.width) / k,
				h: (r.height - from.height) / k
			};
		};
		const sized = (n) => Math.abs(n) > .5, moved = off();
		if (/absolute|fixed/.test(position) && (sized(moved.w) || sized(moved.h) || Math.abs(moved.x) >= 1 || Math.abs(moved.y) >= 1)) {
			s.right = s.bottom = "auto";
			s.margin = "0";
			const o = off();
			if (sized(o.w)) s.width = width;
			if (sized(o.h)) s.height = height;
			s.left = `${Math.round(x + o.x)}px`;
			s.top = `${Math.round(y + o.y)}px`;
		}
		const at = win.getBoundingClientRect();
		if (at.right > room.left + room.width + .05 && at.left - k >= room.left) s.left = `${px(s.left) - 1}px`;
		if (at.bottom > room.top + room.height + .05 && at.top - k >= room.top) s.top = `${px(s.top) - 1}px`;
		win.getBoundingClientRect();
		s.setProperty(kept, held, first);
		for (const b of live) if (win.contains(b.host)) b.schedule();
		if (say) announce(`${windowName(win)} ${say}`);
		win.dispatchEvent(new CustomEvent("clio:move", {
			bubbles: true,
			detail: {
				dx,
				dy
			}
		}));
	}
	const windowName = (win) => {
		const t = win.querySelector(":scope > .title-bar :is(.title, h1, h2, h3)");
		return t && t.textContent.trim() || "Window";
	};
	let liveRegion = null;
	function announce(text) {
		if (!liveRegion) return;
		liveRegion.textContent = text;
		clearTimeout(announce.t);
		announce.t = setTimeout(() => {
			liveRegion.textContent = "";
		}, 1e3);
	}
	const STEP = 16;
	const MOVES = [
		[
			"Move left",
			-1,
			0,
			"moved left"
		],
		[
			"Move right",
			1,
			0,
			"moved right"
		],
		[
			"Move up",
			0,
			-1,
			"moved up"
		],
		[
			"Move down",
			0,
			1,
			"moved down"
		]
	];
	function handleFor(win) {
		const bar = win.querySelector(":scope > .title-bar");
		if (!bar || bar.querySelector(":scope > .clio-move")) return;
		bar.classList.add("clio-drag-bar");
		const b = document.createElement("button");
		b.type = "button";
		b.className = "clio-move";
		b.setAttribute("aria-haspopup", "menu");
		b.setAttribute("aria-expanded", "false");
		b.setAttribute("aria-label", `Move ${windowName(win)}. Arrow keys move it.`);
		bar.prepend(b);
	}
	const movable = (win) => {
		const p = getComputedStyle(win).position;
		return p === "absolute" || p === "fixed" || win.hasAttribute("data-clio-drag");
	};
	const rooms = /* @__PURE__ */ new WeakMap();
	const measured = (win) => {
		const r = roomFor(win, true);
		if (!rooms.has(r.of)) rooms.set(r.of, r);
	};
	function keepInView() {
		const now = /* @__PURE__ */ new Map();
		for (const h of document.querySelectorAll(".clio-move")) {
			const win = h.closest(".window");
			if (!win.getClientRects().length) continue;
			const r = win.getBoundingClientRect(), room = roomFor(win, true), was = rooms.get(room.of) ?? room;
			now.set(room.of, room);
			const cut = (end, before, after) => end > after + .5 && end <= before + .5;
			if (cut(r.right - room.left, was.width, room.width) || cut(r.bottom - room.top, was.height, room.height)) moveBy(win, 0, 0, void 0, room);
		}
		for (const [of, room] of now) rooms.set(of, room);
	}
	function claimWindows(root) {
		const list = root instanceof Element && root.matches(".window") ? [root] : [];
		if (root.querySelectorAll) list.push(...root.querySelectorAll(".window"));
		for (const w of list) if (!optedOut(w) && !w.matches("dialog:not([open])") && movable(w)) {
			handleFor(w);
			measured(w);
		}
	}
	let moveMenu = null;
	function closeMoveMenu(refocus) {
		if (!moveMenu) return;
		const { menu, handle } = moveMenu;
		moveMenu = null;
		menu.remove();
		handle.setAttribute("aria-expanded", "false");
		if (refocus) handle.focus({ preventScroll: true });
	}
	function openMoveMenu(win, at) {
		closeMoveMenu(false);
		const handle = win.querySelector(":scope > .title-bar > .clio-move");
		const menu = document.createElement("ul");
		menu.className = "menu clio-move-menu";
		menu.setAttribute("role", "menu");
		menu.setAttribute("aria-label", `Move ${windowName(win)}`);
		for (const [label, x, y, say] of MOVES) {
			const li = document.createElement("li");
			li.setAttribute("role", "none");
			const b = document.createElement("button");
			b.type = "button";
			b.setAttribute("role", "menuitem");
			b.tabIndex = -1;
			b.textContent = label;
			b.addEventListener("click", () => {
				closeMoveMenu(true);
				moveBy(win, x * STEP, y * STEP, say);
			});
			li.appendChild(b);
			menu.appendChild(li);
		}
		const r = at || handle.getBoundingClientRect();
		Object.assign(menu.style, {
			position: "fixed",
			zIndex: "2147483000"
		});
		layerFor(win).appendChild(menu);
		place$1(menu, r.left, r.top + r.height);
		handle.setAttribute("aria-expanded", "true");
		moveMenu = {
			menu,
			handle,
			win
		};
		menu.querySelector("button").focus({ preventScroll: true });
		menu.addEventListener("keydown", (e) => {
			const bs = [...menu.querySelectorAll("button")], i = bs.indexOf(document.activeElement);
			if (e.key === "ArrowDown" || e.key === "ArrowUp") {
				e.preventDefault();
				bs[(i + (e.key === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus();
			} else if (e.key === "Home" || e.key === "End") {
				e.preventDefault();
				bs[e.key === "Home" ? 0 : bs.length - 1].focus();
			} else if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				closeMoveMenu(true);
			} else if (e.key === "Tab") closeMoveMenu(false);
		});
		menu.addEventListener("focusout", (e) => {
			if (!(e.relatedTarget instanceof Node && menu.contains(e.relatedTarget))) setTimeout(() => {
				if (moveMenu && !moveMenu.menu.contains(document.activeElement)) closeMoveMenu(false);
			});
		});
	}
	function zoomRects(from, to, opts = {}) {
		const rect = (x) => x instanceof Element ? x.getBoundingClientRect() : x;
		const a = rect(from), b = rect(to);
		if (!a || !b || reduced()) return Promise.resolve();
		const host = to instanceof Element && to.closest("[data-era]") || from instanceof Element && from.closest("[data-era]") || document.body;
		const cs = getComputedStyle(host), num = (n, d) => {
			const v = parseFloat(cs.getPropertyValue(n));
			return Number.isFinite(v) ? v : d;
		};
		const N = num("--clio-zoom-count", 8), M = num("--clio-zoom-steps", N), Q = num("--clio-zoom-ratio", 1.6), C = num("--clio-zoom-offset", 1), keep = num("--clio-zoom-keep", 4) || Infinity;
		const boxes = [];
		for (let k = 1; k <= N; k++) {
			const p = (Q ** k - C) / (Q ** M - C), l = (u, v) => u + (v - u) * p;
			const o = outlineBox({
				left: l(a.left, b.left),
				top: l(a.top, b.top),
				width: l(a.width, b.width),
				height: l(a.height, b.height)
			}, outlineWidth(host));
			o.style.setProperty("--clio-drag-outline-extra", "0px");
			o.style.opacity = "0";
			host.appendChild(o);
			boxes.push(o);
		}
		if (opts.closing) boxes.reverse();
		return new Promise((done) => {
			let t = 0;
			const step = () => {
				boxes.forEach((o, i) => {
					o.style.opacity = i <= t && i > t - keep ? "1" : "0";
				});
				if (++t < N + (Number.isFinite(keep) ? keep - 1 : 0)) setTimeout(step, TICK);
				else {
					boxes.forEach((o) => o.remove());
					done();
				}
			};
			step();
		});
	}
	function collapse(win, on = !win.classList.contains("collapsed")) {
		win.classList.toggle("collapsed", on);
		const box = win.querySelector(":scope > .title-bar > :is(.shade, .shade-box, .collapse)");
		if (box) box.setAttribute("aria-expanded", String(!on));
		play(on ? "collapse" : "expand");
		play(on ? isUtility(win) ? "ucol" : "wcol" : isUtility(win) ? "uexp" : "wexp", win);
		win.dispatchEvent(new CustomEvent("clio:collapse", {
			bubbles: true,
			detail: { collapsed: on }
		}));
	}
	function install$5() {
		document.addEventListener("pointerdown", (e) => {
			if (e.button !== 0 || !(e.target instanceof Element)) return;
			const bar = e.target.closest(".window > .title-bar");
			if (!bar || e.target.closest("button, a, input, select, .close, .close-box, .resize, .resize-box, .zoom, .shade, .shade-box, .collapse") || optedOut(bar)) return;
			const win = bar.parentElement, cs = getComputedStyle(win);
			if (!(cs.position === "absolute" || cs.position === "fixed" || win.hasAttribute("data-clio-drag"))) return;
			e.preventDefault();
			const ws = getComputedStyle(win), grow = px(ws.getPropertyValue("--clio-drag-outline-extra")), m = px(ws.getPropertyValue("--clio-drag-outline-margin"));
			const growY = ws.getPropertyValue("--clio-drag-outline-extra-y").trim() ? px(ws.getPropertyValue("--clio-drag-outline-extra-y")) : grow;
			const b = win.getBoundingClientRect(), r = {
				left: b.left - m,
				top: b.top - m,
				width: b.width + grow + 2 * m,
				height: b.height + growY + 2 * m
			};
			const o = outlineBox(r, outlineWidth(win), m);
			layerFor(win).appendChild(o);
			if (win.closest("dialog[open], [popover]")) {
				Object.assign(o.style, {
					border: "0",
					right: "auto",
					bottom: "auto"
				});
				o.popover = "manual";
				o.showPopover();
			}
			const k = place$1(o, r.left, r.top);
			o.style.width = `${Math.round(r.width / k)}px`;
			o.style.height = `${Math.round(r.height / k)}px`;
			const x0 = e.clientX, y0 = e.clientY;
			let dx = 0, dy = 0;
			beginDrag(win.matches(".alert-box, [role=alertdialog]") || win.querySelector(".alert-box, [role=alertdialog]") ? "amov" : win.matches(".modal-dialog, .movable-modal, .standard-dialog, .modeless-dialog") ? "dmov" : isUtility(win) ? "umov" : "wmov", win);
			const move = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				dragMove();
				dx = Math.round(ev.clientX - x0);
				dy = Math.round(ev.clientY - y0);
				o.style.transform = `translate(${dx / k}px, ${dy / k}px)`;
				grayPhase(o, Math.round(r.left) + dx, Math.round(r.top) + dy);
			};
			const up = (ev) => {
				if (ev.pointerId !== e.pointerId) return;
				document.removeEventListener("pointermove", move, true);
				document.removeEventListener("pointerup", up, true);
				document.removeEventListener("pointercancel", up, true);
				endDrag(ev.type === "pointercancel");
				o.remove();
				if (ev.type === "pointercancel" || !dx && !dy) return;
				moveBy(win, dx, dy);
			};
			document.addEventListener("pointermove", move, true);
			document.addEventListener("pointerup", up, true);
			document.addEventListener("pointercancel", up, true);
		});
		document.addEventListener("keydown", (e) => {
			const h = e.target instanceof Element ? e.target.closest(".clio-move") : null;
			if (!h || e.defaultPrevented) return;
			const m = {
				ArrowLeft: [
					-1,
					0,
					"moved left"
				],
				ArrowRight: [
					1,
					0,
					"moved right"
				],
				ArrowUp: [
					0,
					-1,
					"moved up"
				],
				ArrowDown: [
					0,
					1,
					"moved down"
				]
			}[e.key];
			if (!m) return;
			e.preventDefault();
			const step = e.shiftKey ? 1 : STEP;
			moveBy(h.closest(".window"), m[0] * step, m[1] * step, m[2]);
		});
		document.addEventListener("click", (e) => {
			const h = e.target instanceof Element ? e.target.closest(".clio-move") : null;
			if (h) {
				if (moveMenu && moveMenu.handle === h) closeMoveMenu(true);
				else openMoveMenu(h.closest(".window"));
			}
		});
		document.addEventListener("contextmenu", (e) => {
			const bar = e.target instanceof Element ? e.target.closest(".window > .title-bar") : null;
			if (!bar || !bar.querySelector(":scope > .clio-move") || e.target.closest("button:not(.clio-move)")) return;
			e.preventDefault();
			openMoveMenu(bar.parentElement, {
				left: e.clientX,
				top: e.clientY,
				height: 0
			});
		});
		addEventListener("resize", () => requestAnimationFrame(keepInView));
		document.addEventListener("close", (e) => {
			const win = e.target, was = opened.get(win);
			win.querySelector(":scope > .title-bar > .clio-move")?.remove();
			if (was) {
				opened.delete(win);
				PLACE.forEach((p, i) => {
					win.style[p] = was[i];
				});
			}
		}, true);
		document.addEventListener("click", (e) => {
			if (!(e.target instanceof Element)) return;
			const box = e.target.closest(".window > .title-bar > :is(.shade, .shade-box, .collapse)");
			if (box && !optedOut(box) && !e.defaultPrevented) collapse(box.closest(".window"));
		});
		document.addEventListener("dblclick", (e) => {
			if (!(e.target instanceof Element)) return;
			const bar = e.target.closest(".window > .title-bar");
			if (!bar || e.target.closest("button") || optedOut(bar)) return;
			const opt = bar.closest("[data-clio-shade]");
			if (opt && /\bdblclick\b/.test(opt.getAttribute("data-clio-shade"))) collapse(bar.parentElement);
		});
	}
	function createLiveRegion() {
		liveRegion = document.createElement("div");
		liveRegion.className = "clio-live";
		liveRegion.setAttribute("aria-live", "polite");
		document.body.appendChild(liveRegion);
	}
	// packages/core/src/components/split-bar/split-bar.behaviour.ts
	let band = null;
	let pointer = 0;
	let left = 0;
	const start$1 = (e) => {
		if (e.button !== 0 || !(e.target instanceof Element)) return;
		const bar = e.target.closest(".split-bar");
		if (!bar || optedOut(bar)) return;
		const view = bar.closest(".split-view") || bar.parentElement;
		if (!view) return;
		const r = view.getBoundingClientRect();
		end();
		pointer = e.pointerId;
		band = make("clio-split-outline", layerFor(bar));
		band.setAttribute("aria-hidden", "true");
		band.style.width = `${Math.round(r.width / place$1(band, r.left, e.clientY - 1))}px`;
		left = r.left;
		e.preventDefault();
	};
	const move = (e) => {
		if (band && e.pointerId === pointer) place$1(band, left, e.clientY - 1);
	};
	const end = () => {
		band?.remove();
		band = null;
	};
	const up = (e) => {
		if (e.pointerId === pointer) end();
	};
	function install$4() {
		document.addEventListener("pointerdown", start$1, true);
		window.addEventListener("pointermove", move, true);
		window.addEventListener("pointerup", up, true);
		window.addEventListener("pointercancel", up, true);
	}
	// packages/core/src/components/text-field/text-field.behaviour.ts
	const FIELD = "input:is([type=text], [type=search], [type=password], [type=email], [type=url], [type=tel], [type=number], :not([type])), textarea";
	const MIRROR = [
		"boxSizing",
		"width",
		"paddingTop",
		"paddingRight",
		"paddingBottom",
		"paddingLeft",
		"borderTopWidth",
		"borderRightWidth",
		"borderBottomWidth",
		"borderLeftWidth",
		"fontFamily",
		"fontSize",
		"fontWeight",
		"fontStyle",
		"fontStretch",
		"letterSpacing",
		"wordSpacing",
		"lineHeight",
		"textTransform",
		"textIndent",
		"tabSize"
	];
	let caretEl = null;
	let caretField = null;
	let caretTimer = 0;
	let composing = false;
	let caretQueued = false;
	const caretWanted = (f) => f instanceof HTMLElement && f.matches(FIELD) && !!f.closest(".window") && !optedOut(f) && !f.closest("[data-clio-caret=\"off\"]") && !f.readOnly && !f.disabled;
	function caretStop() {
		clearInterval(caretTimer);
		caretTimer = 0;
		if (caretEl) caretEl.remove();
		if (caretField) caretField.classList.remove("clio-caret-field");
		caretEl = caretField = null;
	}
	function caretUpdate() {
		caretQueued = false;
		const f = document.activeElement;
		if (!caretWanted(f) || composing || f.selectionStart == null || f.selectionStart !== f.selectionEnd) return caretStop();
		const cs = getComputedStyle(f);
		if (cs.direction === "rtl" || /right|center|end|justify/.test(cs.textAlign)) return caretStop();
		const r = f.getBoundingClientRect(), k = scaleOf(f), area = f.tagName === "TEXTAREA";
		const m = document.createElement("div");
		m.className = "clio-caret-measure";
		for (const k of MIRROR) m.style[k] = cs[k];
		Object.assign(m.style, {
			position: "absolute",
			visibility: "hidden",
			left: "-9999px",
			top: "0",
			borderStyle: "solid",
			whiteSpace: area ? "pre-wrap" : "pre",
			overflowWrap: area ? "break-word" : "normal",
			height: "auto"
		});
		if (area) Object.assign(m.style, {
			boxSizing: "border-box",
			width: `${r.width / k - (f.offsetWidth - f.clientWidth - px(cs.borderLeftWidth) - px(cs.borderRightWidth))}px`
		});
		m.textContent = (f.type === "password" ? "•".repeat(f.value.length) : f.value).slice(0, f.selectionStart);
		const mark = document.createElement("span");
		mark.textContent = "​";
		m.appendChild(mark);
		document.body.appendChild(m);
		const my = mark.offsetTop, glyph = mark.offsetHeight;
		const pen = (mark.getBoundingClientRect().left - m.getBoundingClientRect().left) / scaleOf(m);
		m.remove();
		const h = px(cs.getPropertyValue("--clio-caret-height")) || Math.round(parseFloat(cs.lineHeight)) || glyph;
		const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
		const y = area ? my - Math.round((h - glyph) / 2) - f.scrollTop : bt + Math.floor((r.height / k - bt - bb - h) / 2);
		const start = px(cs.borderLeftWidth) + px(cs.paddingLeft) + (my < px(cs.paddingTop) + glyph ? px(cs.textIndent) : 0);
		const first = cs.getPropertyValue("--clio-caret-start").trim();
		const at = pen - start < .5 ? Math.round(pen) - (first ? -px(first) : px(cs.borderLeftWidth) ? 2 : 1) : Math.ceil(pen - .05) - 1;
		const x = Math.max(0, at) - f.scrollLeft, left = r.left + x * k;
		let inside = x >= 0 && x <= r.width / k && y + h > 0 && y < r.height / k, top = r.top + y * k, bottom = top + h * k;
		let position = cs.position;
		for (let p = f.parentElement; p && p !== document.body && position !== "fixed"; p = p.parentElement) {
			const ps = getComputedStyle(p);
			if (position === "absolute" && ps.position === "static") continue;
			position = ps.position;
			if (ps.overflowY === "visible") continue;
			const pr = p.getBoundingClientRect(), pk = scaleOf(p), edge = pr.top + p.clientTop * pk;
			top = Math.max(top, edge);
			bottom = Math.min(bottom, edge + p.clientHeight * pk);
			if (top >= bottom || left < pr.left || left >= pr.right) inside = false;
		}
		if (!inside) {
			if (caretEl) caretEl.hidden = true;
			return;
		}
		if (caretField !== f) {
			caretStop();
			caretField = f;
			f.classList.add("clio-caret-field");
		}
		if (!caretEl) {
			caretEl = make("clio-caret", layerFor(f));
			caretEl.setAttribute("aria-hidden", "true");
		}
		caretEl.hidden = false;
		caretEl.style.height = `${Math.round((bottom - top) / place$1(caretEl, left, top))}px`;
		caretEl.classList.remove("clio-caret-off");
		clearInterval(caretTimer);
		caretTimer = 0;
		const ticks = px(cs.getPropertyValue("--clio-caret-ticks")) || 32;
		if (!reduced()) caretTimer = setInterval(() => caretEl && caretEl.classList.toggle("clio-caret-off"), ticks * TICK);
	}
	const queueCaret = () => {
		if (!caretQueued) {
			caretQueued = true;
			requestAnimationFrame(caretUpdate);
		}
	};
	function install$3() {
		for (const t of [
			"focusin",
			"selectionchange",
			"input",
			"keyup",
			"pointerup",
			"select"
		]) document.addEventListener(t, queueCaret);
		matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
			if (caretField) queueCaret();
		});
		document.addEventListener("focusout", () => requestAnimationFrame(() => {
			if (!caretWanted(document.activeElement)) caretStop();
		}));
		document.addEventListener("compositionstart", () => {
			composing = true;
			caretStop();
		});
		document.addEventListener("compositionend", () => {
			composing = false;
			queueCaret();
		});
		addEventListener("scroll", () => {
			if (caretField) queueCaret();
		}, {
			capture: true,
			passive: true
		});
		addEventListener("resize", () => {
			if (caretField) queueCaret();
		});
	}
	// packages/core/src/runtime/centre.ts
	const CENTRED = "button, .btn, .btn-default, .standard-button, .bevel, [role=tab], .title-bar > :is(.title, h1, h2, h3)";
	const nudged = /* @__PURE__ */ new Map();
	const isTitle = (el) => el.matches(".title-bar > *");
	const OWN = ".clio-sb-anchor, .clio-outline, .clio-split-outline, .clio-popup-menu, .clio-live, .clio-caret, .clio-caret-measure";
	let centreQueued = false;
	function centre() {
		centreQueued = false;
		for (const [el, was] of nudged) if (isTitle(el)) el.style.marginRight = was;
		else el.style.paddingRight = was;
		nudged.clear();
		const todo = [];
		for (const el of document.querySelectorAll(CENTRED)) {
			if (optedOut(el) || el.closest("[data-clio-centre=\"off\"]") || !el.firstChild || !el.getClientRects().length) continue;
			const cs = getComputedStyle(el);
			if (cs.whiteSpace !== "nowrap" && el.getClientRects().length > 1) continue;
			const range = document.createRange();
			range.selectNodeContents(el);
			const r = range.getBoundingClientRect();
			if (!r.width) continue;
			const frac = (r.left + scrollX) % 1;
			if (Math.abs(frac - .5) < .26) todo.push([el, cs]);
		}
		for (const [el, cs] of todo) if (isTitle(el)) {
			nudged.set(el, el.style.marginRight);
			el.style.marginRight = `${(parseFloat(cs.marginRight) || 0) + 1}px`;
		} else {
			nudged.set(el, el.style.paddingRight);
			el.style.paddingRight = `${(parseFloat(cs.paddingRight) || 0) + 1}px`;
		}
	}
	const queueCentre = () => {
		if (!centreQueued) {
			centreQueued = true;
			requestAnimationFrame(centre);
		}
	};
	function install$2() {
		document.fonts.ready.then(queueCentre);
		document.fonts.addEventListener("loadingdone", queueCentre);
		addEventListener("resize", queueCentre);
		new MutationObserver((records) => {
			for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 3 || n instanceof Element && !n.closest(OWN)) return queueCentre();
			for (const r of records) if (r.type === "characterData") return queueCentre();
		}).observe(document.documentElement, {
			childList: true,
			subtree: true,
			characterData: true
		});
	}
	// packages/core/src/runtime/watch.ts
	function install$1() {
		const NAME = "--clio-cursor-wait";
		const busy = () => [...document.querySelectorAll("[aria-busy=\"true\"]")];
		const spinning = /* @__PURE__ */ new Map();
		let timer = 0, at = 0;
		const frames = (el) => {
			const cs = getComputedStyle(el), v = cs.getPropertyValue(NAME), first = /watch6?(?=(-[23]x)?\.png)/g;
			if (!first.test(v)) return [];
			const n = parseInt(cs.getPropertyValue("--clio-cursor-watch-count"), 10) || 7;
			return Array.from({ length: n }, (_, i) => v.replace(first, `$&-${i + 1}`));
		};
		const step = () => {
			at++;
			for (const [el, f] of spinning) if (f.length) el.style.setProperty(NAME, f[at % f.length]);
		};
		new MutationObserver((records) => {
			const els = busy();
			if (els.length === spinning.size && els.every((el) => spinning.has(el)) && !records.some((r) => r.attributeName === "data-era")) return;
			clearInterval(timer);
			for (const el of spinning.keys()) el.style.removeProperty(NAME);
			spinning.clear();
			for (const el of els) spinning.set(el, frames(el));
			step();
			if (els.length) timer = setInterval(step, 4 * TICK);
		}).observe(document.documentElement, {
			subtree: true,
			childList: true,
			attributes: true,
			attributeFilter: ["aria-busy", "data-era"]
		});
	}
	// packages/core/src/runtime/clio.ts
	const api = {
		version: "2.2.0",
		zoomRects,
		collapse,
		sounds: soundsApi,
		play,
		scrollbars,
		unscroll,
		refresh,
		centre
	};
	function start() {
		createLiveRegion();
		claimWindows(document);
		scrollbars(document);
		claimBars(document);
		queueCentre();
		new MutationObserver((records) => {
			for (const r of records) if (r.target instanceof Element && r.target.hasAttribute("data-clio-menus")) claimBars(r.target);
			for (const r of records) for (const n of r.addedNodes) if (n instanceof Element && !n.classList.contains("clio-sb-anchor") && !n.closest(".clio-sb-anchor")) {
				scrollbars(n);
				claimBars(n);
				if (!n.classList.contains("clio-move-menu") && !n.classList.contains("clio-outline") && !n.classList.contains("clio-live")) claimWindows(n);
			}
			if (records.some((r) => r.removedNodes.length)) {
				letGo();
				for (const b of live) if (!b.host.isConnected) unscroll(b.host);
			}
		}).observe(document.documentElement, {
			childList: true,
			subtree: true
		});
		new MutationObserver((records) => {
			for (const r of records) if (r.attributeName === "open") claimWindows(r.target);
			queueCentre();
			for (const b of live) if (b.host.isConnected) b.schedule();
		}).observe(document.documentElement, {
			attributes: true,
			subtree: true,
			attributeFilter: [
				"data-era",
				"data-clio-scrolling",
				"dir",
				"open"
			]
		});
	}
	function install() {
		if (typeof document === "undefined" || window.clio) return;
		install$10();
		install$8();
		install$9();
		install$7();
		install$5();
		install$4();
		install$2();
		install$3();
		install$11();
		install$1();
		install$6();
		window.clio = api;
		if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
		else start();
	}
	// packages/core/src/runtime/iife.ts
	install();
})();
