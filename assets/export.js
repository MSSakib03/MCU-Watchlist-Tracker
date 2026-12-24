/* MCU Watchlist Tracker: save a map or chart as an SVG or PNG file.
 *
 * The picture is what is on screen: the theme, the lines picked, the watched marks.
 * SVG parts are copied with their styles written in, so the file needs no stylesheet.
 * Page parts (chart cards, labels, legend chips) are redrawn as boxes and text.
 * The fonts are embedded when they can be fetched, so the file looks the same anywhere.
 *
 * Use: MCU_EXPORT.button(function () { return { parts: [el, ...], name: 'file-name' }; })
 * returns a Download button with an SVG and a PNG choice.
 */
(function () {
    'use strict';
    var NS = 'http://www.w3.org/2000/svg';
    var SITE = 'MCU Watchlist Tracker';

    /* ── Colours ─────────────────────────────────────────── */
    // color-mix() comes back as color(srgb r g b / a); most SVG tools want rgb()/rgba().
    function normColor(v) {
        if (!v) return v;
        return String(v).replace(/color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([-\d.e]+%?))?\)/g, function (m, r, g, b, a) {
            function c(x) { return Math.round(Math.max(0, Math.min(1, parseFloat(x))) * 255); }
            var al = a == null ? 1 : (/%$/.test(a) ? parseFloat(a) / 100 : parseFloat(a));
            return al >= 1 ? 'rgb(' + c(r) + ', ' + c(g) + ', ' + c(b) + ')' : 'rgba(' + c(r) + ', ' + c(g) + ', ' + c(b) + ', ' + (+al.toFixed(3)) + ')';
        });
    }
    function clear(c) {
        if (!c) return true;
        c = normColor(c).replace(/\s/g, '');
        return c === 'transparent' || /^rgba\([^)]*,0(\.0+)?\)$/.test(c);
    }
    // url("http://site/page#id") → url(#id), so links inside the file keep working.
    function localUrl(v) { return String(v).replace(/url\((["']?)[^)"']*#([^)"']+)\1\)/g, 'url(#$2)'); }

    /* ── SVG parts: copy with the computed styles written in ─ */
    var PROPS = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset',
        'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'paint-order', 'marker-start', 'marker-mid', 'marker-end',
        'filter', 'clip-path', 'mask', 'mix-blend-mode', 'stop-color', 'stop-opacity', 'vector-effect'];
    var TEXT_PROPS = ['font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'text-decoration-line'];
    var SKIP = {
        'fill-opacity': '1', 'stroke-opacity': '1', 'opacity': '1', 'stroke': 'none', 'stroke-dasharray': 'none', 'stroke-dashoffset': '0px',
        'fill-rule': 'nonzero', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'stroke-miterlimit': '4', 'paint-order': 'normal',
        'marker-start': 'none', 'marker-mid': 'none', 'marker-end': 'none', 'filter': 'none', 'clip-path': 'none', 'mask': 'none',
        'mix-blend-mode': 'normal', 'vector-effect': 'none', 'font-style': 'normal', 'letter-spacing': 'normal', 'text-anchor': 'start',
        'dominant-baseline': 'auto', 'text-decoration-line': 'none'
    };
    var DEFS = { defs: 1, marker: 1, lineargradient: 1, radialgradient: 1, filter: 1, clippath: 1, mask: 1, pattern: 1, symbol: 1 };
    var TEXTISH = { text: 1, tspan: 1, textpath: 1 };

    // Spoiler-free mode blurs some words with a CSS filter. A file keeps no such blur for sure
    // (and the words would be in it as text), so they are written as dots instead.
    function blurred(cs) { return /blur\(/.test(cs.filter || ''); }
    var HIDDEN = '•••';
    function copySvg(n, inDef, spoil) {
        if (n.nodeType === 3) return document.createTextNode(n.nodeValue);
        if (n.nodeType !== 1) return null;
        var tag = n.tagName.toLowerCase();
        if (tag === 'title' || tag === 'desc' || tag === 'foreignobject' || tag === 'script') return null;
        var def = inDef || !!DEFS[tag];
        var cs = window.getComputedStyle(n);
        if (!def && (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse')) return null;
        var sp = spoil || (!def && blurred(cs));
        var c = document.createElementNS(NS, tag === 'svg' ? 'svg' : n.tagName);
        for (var i = 0; i < n.attributes.length; i++) {
            var a = n.attributes[i];
            if (/^(class|style|tabindex|role|focusable)$|^(data|aria)-/.test(a.name)) continue;
            c.setAttribute(a.name, a.value);
        }
        var st = [];
        PROPS.forEach(function (p) {
            var v = cs.getPropertyValue(p);
            if (!v || SKIP[p] === v) return;
            if (p === 'stroke-width' && cs.getPropertyValue('stroke') === 'none') return;
            if (p === 'stop-color' && tag !== 'stop') return;
            if (p === 'stop-opacity' && (tag !== 'stop' || v === '1')) return;
            if (p === 'filter' && sp && /blur\(/.test(v)) return;
            st.push(p + ':' + localUrl(normColor(v)));
        });
        var upper = false;
        if (TEXTISH[tag]) {
            TEXT_PROPS.forEach(function (p) {
                var v = cs.getPropertyValue(p);
                if (!v || SKIP[p] === v) return;
                st.push((p === 'text-decoration-line' ? 'text-decoration' : p) + ':' + v);
            });
            upper = cs.textTransform === 'uppercase';
        }
        if (st.length) c.setAttribute('style', st.join(';'));
        if (sp && TEXTISH[tag]) {
            // Hidden words: one set of dots, where the first line of them starts.
            var first = null;
            for (var j = n.firstChild; j && !first; j = j.nextSibling) if (j.nodeType === 1 && TEXTISH[j.tagName.toLowerCase()]) first = copySvg(j, def, false);
            if (first) { first.textContent = HIDDEN; c.appendChild(first); } else c.textContent = HIDDEN;
            return c;
        }
        for (var k = n.firstChild; k; k = k.nextSibling) {
            var kc = copySvg(k, def, sp);
            if (!kc) continue;
            if (kc.nodeType === 3 && upper) kc.nodeValue = kc.nodeValue.toUpperCase();
            c.appendChild(kc);
        }
        return c;
    }

    /* ── Page parts: boxes and text ───────────────────────── */
    var uid = 0;
    function node(tag, attrs) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
        return e;
    }
    function px(v) { return parseFloat(v) || 0; }
    function r1(v) { return Math.round(v * 10) / 10; }

    // linear-gradient(180deg, c1, c2 …) → <linearGradient>. Other images are left out.
    function splitTop(s) {
        var out = [], depth = 0, cur = '';
        for (var i = 0; i < s.length; i++) {
            var ch = s[i];
            if (ch === '(') depth++;
            if (ch === ')') depth--;
            if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch;
        }
        if (cur.trim()) out.push(cur.trim());
        return out;
    }
    function gradient(bgi, defs) {
        var m = /^linear-gradient\((.*)\)$/.exec(bgi.trim());
        if (!m || /\),\s*(linear|radial)-gradient/.test(bgi)) return null;
        var args = splitTop(m[1]), ang = 180;
        if (/deg$/.test(args[0])) ang = parseFloat(args.shift());
        else if (/^to /.test(args[0])) {
            var t = args.shift();
            ang = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 }[t];
            if (ang == null) ang = 180;
        }
        var stops = args.map(function (a) {
            var mm = /^(.*?\))\s*([\d.]+%)?$/.exec(a) || /^(\S+)\s*([\d.]+%)?$/.exec(a);
            return mm ? { c: normColor(mm[1]), o: mm[2] } : null;
        }).filter(Boolean);
        if (stops.length < 2) return null;
        var rad = (ang - 90) * Math.PI / 180, dx = Math.cos(rad) / 2, dy = Math.sin(rad) / 2;
        var id = 'xg' + (++uid);
        var g = node('linearGradient', { id: id, x1: r1(0.5 - dx), y1: r1(0.5 - dy), x2: r1(0.5 + dx), y2: r1(0.5 + dy) });
        stops.forEach(function (s, i) {
            g.appendChild(node('stop', { offset: s.o || (Math.round(i / (stops.length - 1) * 100) + '%'), style: 'stop-color:' + s.c }));
        });
        defs.appendChild(g);
        return 'url(#' + id + ')';
    }

    function dashFor(style, w) {
        if (style === 'dashed') return Math.max(3, w * 3) + ' ' + Math.max(2, w * 2);
        if (style === 'dotted') return w + ' ' + w * 1.6;
        return null;
    }

    // One element's own box: background, then borders.
    function boxOps(cs, R, op, defs) {
        var ops = [];
        var rad = Math.min(px(cs.borderTopLeftRadius), R.w / 2, R.h / 2);
        var fill = null;
        if (cs.backgroundImage && cs.backgroundImage !== 'none') fill = gradient(cs.backgroundImage, defs);
        if (!fill && !clear(cs.backgroundColor)) fill = normColor(cs.backgroundColor);
        // A ring drawn with box-shadow (0 0 0 Npx colour), such as the edge that marks an
        // essential card, becomes a line round the box.
        if (cs.boxShadow && cs.boxShadow !== 'none') splitTop(cs.boxShadow).forEach(function (sh) {
            var m = /^(.*?\))?\s*(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+([\d.]+)px(\s+inset)?\s*(rgba?\([^)]*\)|color\([^)]*\))?$/.exec(sh.trim());
            if (!m || m[6]) return;
            var c = m[1] || m[7], sp = parseFloat(m[5]);
            if (!c || clear(c) || parseFloat(m[2]) || parseFloat(m[3]) || parseFloat(m[4]) || !(sp > 0)) return;
            ops.push(node('rect', { x: r1(R.x - sp / 2), y: r1(R.y - sp / 2), width: r1(R.w + sp), height: r1(R.h + sp), rx: rad ? r1(rad + sp / 2) : null,
                style: 'fill:none;stroke:' + normColor(c) + ';stroke-width:' + sp + (op < 1 ? ';opacity:' + r1(op * 100) / 100 : '') }));
        });
        if (fill) ops.unshift(node('rect', { x: r1(R.x), y: r1(R.y), width: r1(R.w), height: r1(R.h), rx: rad || null, style: 'fill:' + fill + (op < 1 ? ';opacity:' + r1(op * 100) / 100 : '') }));
        var sides = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) {
            return { s: s, w: px(cs['border' + s + 'Width']), c: cs['border' + s + 'Color'], st: cs['border' + s + 'Style'] };
        }).filter(function (b) { return b.w > 0 && b.st !== 'none' && b.st !== 'hidden' && !clear(b.c); });
        if (!sides.length) return ops;
        // The most common border goes round the whole box; others are drawn on their side, inside its corners.
        var base = sides[0];
        var all4 = sides.length === 4;
        var opa = op < 1 ? ';opacity:' + r1(op * 100) / 100 : '';
        if (all4) {
            var same = sides.filter(function (b) { return b.w === base.w && b.c === base.c && b.st === base.st; });
            if (same.length < 3) { base = sides[1]; same = sides.filter(function (b) { return b.w === base.w && b.c === base.c && b.st === base.st; }); }
            if (same.length >= 3) {
                var dash = dashFor(base.st, base.w);
                ops.push(node('rect', { x: r1(R.x + base.w / 2), y: r1(R.y + base.w / 2), width: r1(Math.max(0, R.w - base.w)), height: r1(Math.max(0, R.h - base.w)),
                    rx: rad ? r1(Math.max(0, rad - base.w / 2)) : null,
                    style: 'fill:none;stroke:' + normColor(base.c) + ';stroke-width:' + base.w + (dash ? ';stroke-dasharray:' + dash : '') + opa }));
                sides = sides.filter(function (b) { return same.indexOf(b) === -1; });
            }
        }
        if (!sides.length) return ops;
        var clip = null;
        if (rad) {
            clip = 'xc' + (++uid);
            var cp = node('clipPath', { id: clip });
            cp.appendChild(node('rect', { x: r1(R.x), y: r1(R.y), width: r1(R.w), height: r1(R.h), rx: rad }));
            defs.appendChild(cp);
        }
        sides.forEach(function (b) {
            var x = R.x, y = R.y, w = R.w, h = R.h;
            if (b.s === 'Top') h = b.w;
            if (b.s === 'Bottom') { y = R.y + R.h - b.w; h = b.w; }
            if (b.s === 'Left') w = b.w;
            if (b.s === 'Right') { x = R.x + R.w - b.w; w = b.w; }
            ops.push(node('rect', { x: r1(x), y: r1(y), width: r1(w), height: r1(h), 'clip-path': clip ? 'url(#' + clip + ')' : null, style: 'fill:' + normColor(b.c) + opa }));
        });
        return ops;
    }

    // A dot or bar drawn with ::before and placed by its edges, such as a stop on the steps chart.
    function pseudoOps(e, R, op, defs) {
        var cs = window.getComputedStyle(e, '::before');
        if (!cs.content || cs.content === 'none' || cs.position !== 'absolute' || !(px(cs.width) > 0) || !(px(cs.height) > 0)) return [];
        var own = window.getComputedStyle(e);
        var w = px(cs.width), h = px(cs.height);
        if (cs.boxSizing !== 'border-box') { w += px(cs.borderLeftWidth) + px(cs.borderRightWidth); h += px(cs.borderTopWidth) + px(cs.borderBottomWidth); }
        return boxOps(cs, { x: R.x + px(own.borderLeftWidth) + px(cs.left) + px(cs.marginLeft), y: R.y + px(own.borderTopWidth) + px(cs.top) + px(cs.marginTop), w: w, h: h }, op, defs);
    }

    // The text of one text node, line by line as the page wrapped it.
    // spoil: the words are blurred on screen, so they go in as dots. fit: the fonts are not in the
    // file, so each line is held to the width it has on screen whatever font draws it.
    function textOps(tn, cs, origin, clipR, op, spoil, fit) {
        var txt = tn.nodeValue;
        if (!/\S/.test(txt)) return [];
        var range = document.createRange();
        var re = /\S+/g, m, words = [];
        while ((m = re.exec(txt))) {
            range.setStart(tn, m.index); range.setEnd(tn, m.index + m[0].length);
            var rr = range.getBoundingClientRect();
            if (!rr.width && !rr.height) continue;
            // A word such as "X-Men" can break after its hyphen; each half goes on its own line.
            var bits = [[m[0], rr]], rs = range.getClientRects(), n = rs.length;
            if (n > 1 && Math.abs(rs[n - 1].top - rs[0].top) > rs[0].height * 0.5) {
                var at = m.index;
                bits = [];
                m[0].match(/[^-\u2010\u2013\u2014/]*[-\u2010\u2013\u2014/]+|[^-\u2010\u2013\u2014/]+/g).forEach(function (s) {
                    var last = bits[bits.length - 1], from = at;
                    at += s.length;
                    range.setStart(tn, from); range.setEnd(tn, at);
                    var br = range.getBoundingClientRect();
                    if (last && Math.abs(last[1].top - br.top) < br.height * 0.5) {
                        last[0] += s;
                        last[1] = { left: last[1].left, top: last[1].top, width: br.left + br.width - last[1].left, height: br.height };
                    } else bits.push([s, br]);
                });
            }
            bits.forEach(function (b) { words.push({ s: b[0], x: b[1].left - origin.left, y: b[1].top - origin.top, w: b[1].width, h: b[1].height }); });
        }
        if (range.detach) range.detach();
        if (!words.length) return [];
        var lines = [], cur = null;
        words.forEach(function (w) {
            if (!cur || Math.abs(w.y - cur.y) > w.h * 0.5) { cur = { x: w.x, y: w.y, h: w.h, words: [] }; lines.push(cur); }
            cur.words.push(w);
        });
        var upper = cs.textTransform === 'uppercase';
        var deco = (cs.textDecorationLine || '').indexOf('line-through') !== -1 ? 'line-through' : (cs.textDecorationLine || '').indexOf('underline') !== -1 ? 'underline' : null;
        var style = 'fill:' + normColor(cs.color) + ';font-family:' + cs.fontFamily + ';font-size:' + cs.fontSize + ';font-weight:' + cs.fontWeight +
            (cs.fontStyle !== 'normal' ? ';font-style:' + cs.fontStyle : '') +
            (cs.letterSpacing && cs.letterSpacing !== 'normal' ? ';letter-spacing:' + cs.letterSpacing : '') +
            (deco ? ';text-decoration:' + deco : '') + (op < 1 ? ';opacity:' + r1(op * 100) / 100 : '');
        var ops = [];
        lines.forEach(function (l) {
            var keep = l.words, cut = false;
            if (clipR) {
                keep = l.words.filter(function (w) { return w.x + w.w <= clipR.x + clipR.w + 1 && w.x >= clipR.x - 1; });
                cut = keep.length < l.words.length;
                if (l.y + l.h < clipR.y || l.y > clipR.y + clipR.h) return;
            }
            if (!keep.length) return;
            var s = keep.map(function (w) { return w.s; }).join(' ') + (cut ? '…' : '');
            if (upper) s = s.toUpperCase();
            if (spoil) { if (ops.length) return; s = HIDDEN; }
            var lw = keep[keep.length - 1].x + keep[keep.length - 1].w - keep[0].x;
            var t = node('text', { x: r1(keep[0].x), y: r1(l.y + l.h * 0.77), style: style,
                textLength: fit && !spoil && !cut && lw > 0 ? r1(lw) : null, lengthAdjust: fit && !spoil && !cut && lw > 0 ? 'spacingAndGlyphs' : null });
            t.textContent = s;
            ops.push(t);
        });
        return ops;
    }

    // Walks one part of the page and collects what to draw, in paint order.
    function drawPart(root, defs, fit) {
        var origin = root.getBoundingClientRect();
        // A drawing with a viewBox (the multiverse map) is saved at its own size, not at the size a
        // phone shows it, so the picture stays sharp.
        var sc = 1;
        if (root.tagName.toLowerCase() === 'svg' && root.viewBox && root.viewBox.baseVal && root.viewBox.baseVal.width > origin.width) sc = root.viewBox.baseVal.width / origin.width;
        var ops = [], order = 0;
        function push(z, el) { ops.push({ z: z, i: order++, el: el }); }
        function rel(r) { return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height }; }
        function inter(a, b) {
            if (!a) return b;
            var x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
            return { x: x, y: y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) };
        }
        function walk(e, z, op, clipR, spoil) {
            var cs = window.getComputedStyle(e);
            if (cs.display === 'none' || cs.visibility === 'hidden') return;
            if (e.hidden || e.classList.contains('sr-only')) return;
            spoil = spoil || blurred(cs);
            var o2 = op * (parseFloat(cs.opacity) || 0);
            if (o2 <= 0.01) return;
            if (cs.position !== 'static' && cs.zIndex !== 'auto') z = parseInt(cs.zIndex, 10) || 0;
            var R = rel(e.getBoundingClientRect());
            if (clipR && (R.x > clipR.x + clipR.w || R.y > clipR.y + clipR.h || R.x + R.w < clipR.x || R.y + R.h < clipR.y)) return;
            var tag = e.tagName.toLowerCase();
            if (tag === 'svg') {
                var c = copySvg(e, false, spoil);
                if (!c) return;
                c.setAttribute('x', r1(R.x * sc)); c.setAttribute('y', r1(R.y * sc));
                c.setAttribute('width', r1(R.w * sc)); c.setAttribute('height', r1(R.h * sc));
                if (!c.getAttribute('viewBox') && e.viewBox && e.viewBox.baseVal && e.viewBox.baseVal.width) {
                    var vb = e.viewBox.baseVal; c.setAttribute('viewBox', [vb.x, vb.y, vb.width, vb.height].join(' '));
                }
                if (cs.overflow === 'visible') c.setAttribute('overflow', 'visible');
                if (o2 < 1) { var g = node('g', { opacity: r1(o2 * 100) / 100 }); g.appendChild(c); push(z, g); } else push(z, c);
                return;
            }
            if (tag === 'img' || tag === 'video' || tag === 'canvas' || tag === 'iframe' || tag === 'script' || tag === 'style') return;
            if (R.w > 0 && R.h > 0 && e !== root) boxOps(cs, R, o2, defs).forEach(function (n) { push(z, n); });
            pseudoOps(e, R, o2, defs).forEach(function (n) { push(z + (parseInt(window.getComputedStyle(e, '::before').zIndex, 10) || 0), n); });
            var c2 = clipR;
            if (e !== root && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')) c2 = inter(clipR, R);
            for (var k = e.firstChild; k; k = k.nextSibling) {
                if (k.nodeType === 3) textOps(k, cs, origin, c2, o2, spoil, fit).forEach(function (n) { push(z, n); });
                else if (k.nodeType === 1) walk(k, z, o2, c2, spoil);
            }
        }
        walk(root, 0, 1, null, false);
        ops.sort(function (a, b) { return a.z - b.z || a.i - b.i; });
        var g = node('g', {});
        ops.forEach(function (o) { g.appendChild(o.el); });
        return { g: g, w: origin.width * sc, h: origin.height * sc, mid: window.getComputedStyle(root).justifyContent === 'center' };
    }

    /* ── Fonts ─────────────────────────────────────────────── */
    var fontsP = null;
    function toDataUrl(blob) {
        return new Promise(function (ok, no) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = no; fr.readAsDataURL(blob); });
    }
    function fontCss() {
        if (fontsP) return fontsP;
        var link = document.querySelector('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
        if (!link || !window.fetch) return (fontsP = Promise.resolve(''));
        // Without the font files the picture uses the reader's own fonts. (An @import would not load
        // inside an image, so it isn't used; page text keeps its measured widths instead, see textOps.)
        var fallback = '';
        fontsP = fetch(link.href).then(function (r) { if (!r.ok) throw new Error('fonts'); return r.text(); }).then(function (css) {
            // Only the Latin blocks, and one face per file (a variable font serves every weight).
            var faces = {};
            css.split('/* ').forEach(function (b) {
                if (!/^latin \*\//.test(b)) return;
                var fam = /font-family:\s*'([^']+)'/.exec(b), sty = /font-style:\s*(\w+)/.exec(b), wt = /font-weight:\s*(\d+)/.exec(b), url = /url\(([^)]+)\)/.exec(b);
                if (!fam || !url) return;
                var k = fam[1] + '|' + (sty ? sty[1] : 'normal') + '|' + url[1];
                var f = faces[k] || (faces[k] = { fam: fam[1], sty: sty ? sty[1] : 'normal', url: url[1].replace(/['"]/g, ''), w: [] });
                if (wt) f.w.push(+wt[1]);
            });
            var list = Object.keys(faces).map(function (k) { return faces[k]; });
            if (!list.length) return fallback;
            return Promise.all(list.map(function (f) {
                return fetch(f.url).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (buf) {
                    // Named as a font here: a wrong type from the server would leave the picture in Arial.
                    return toDataUrl(new Blob([buf], { type: 'font/woff2' }));
                }).then(function (data) {
                    var w = f.w.length ? Math.min.apply(null, f.w) + (f.w.length > 1 ? ' ' + Math.max.apply(null, f.w) : '') : '400';
                    return "@font-face{font-family:'" + f.fam + "';font-style:" + f.sty + ';font-weight:' + w + ";src:url(" + data + ") format('woff2');}";
                });
            })).then(function (rules) { return rules.join(''); });
        }).catch(function () { fontsP = null; return fallback; });
        return fontsP;
    }

    /* ── The whole picture ─────────────────────────────────── */
    function pageBg(el) {
        for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
            var c = window.getComputedStyle(e).backgroundColor;
            if (!clear(c)) return normColor(c);
        }
        var b = window.getComputedStyle(document.body).backgroundColor;
        if (!clear(b)) return normColor(b);
        return normColor(window.getComputedStyle(document.documentElement).backgroundColor) || '#fff';
    }
    function pageTitle() {
        var h = document.querySelector('.hero h1, h1');
        if (!h) return document.title;
        var c = h.cloneNode(true);
        c.querySelectorAll('button, .sr-only, .visually-hidden').forEach(function (n) { n.remove(); });
        return c.textContent.replace(/\s+/g, ' ').trim();
    }

    function build(job) {
        var parts = (job.parts || []).filter(function (p) { return p && p.getBoundingClientRect && !p.hidden; });
        if (!parts.length) return Promise.reject(new Error('Nothing to save'));
        return fontCss().then(function (fonts) {
            parts = parts.filter(function (p) { return p.getBoundingClientRect().width > 0; });
            if (!parts.length) throw new Error('Nothing to save');
            var PAD = 28, GAP = 18, HEAD = 64;
            var svg = node('svg', { xmlns: NS, version: '1.1' });
            var defs = node('defs', {});
            svg.appendChild(defs);
            if (fonts) { var st = node('style', {}); st.textContent = fonts; defs.appendChild(st); }
            // A part may need a moment to lay out for the picture, such as a legend that scrolls on a phone.
            if (job.prepare) job.prepare();
            var drawn, embedded = /@font-face/.test(fonts || '');
            try { drawn = parts.map(function (p) { return drawPart(p, defs, !embedded); }); } finally { if (job.restore) job.restore(); }
            var W = Math.ceil(Math.max.apply(null, drawn.map(function (d) { return d.w; })) + PAD * 2);
            var H = Math.ceil(HEAD + drawn.reduce(function (s, d) { return s + d.h; }, 0) + GAP * (drawn.length - 1) + PAD);
            svg.setAttribute('width', W); svg.setAttribute('height', H);
            svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
            var rootCs = window.getComputedStyle(document.documentElement);
            var bodyCs = window.getComputedStyle(document.body);
            var bg = job.bg || pageBg(job.bgFrom || parts[0]);
            svg.appendChild(node('rect', { width: W, height: H, style: 'fill:' + bg }));
            var title = job.title || pageTitle();
            var t = node('text', { x: PAD, y: 40, style: "fill:" + normColor(rootCs.getPropertyValue('--heading').trim() || bodyCs.color) + ";font-family:'Cormorant Garamond', Georgia, serif;font-size:28px;font-weight:700" });
            t.textContent = title;
            svg.appendChild(t);
            var s = node('text', { x: W - PAD, y: 40, style: 'fill:' + normColor(rootCs.getPropertyValue('--muted').trim() || bodyCs.color) + ";font-family:'DM Sans', system-ui, sans-serif;font-size:12px;text-anchor:end" });
            s.textContent = SITE + (job.note ? ' · ' + job.note : '');
            // On a narrow picture the two would run into each other, so the site's name goes under the title.
            var mc = document.createElement('canvas').getContext('2d');
            if (mc) {
                mc.font = "700 28px 'Cormorant Garamond', Georgia, serif";
                var tw = mc.measureText(title).width;
                mc.font = "12px 'DM Sans', system-ui, sans-serif";
                if (tw + mc.measureText(s.textContent).width + 16 > W - PAD * 2) {
                    t.setAttribute('y', 30); s.setAttribute('x', PAD); s.setAttribute('y', 50);
                    s.style.textAnchor = 'start';
                }
            }
            svg.appendChild(s);
            var y = HEAD;
            drawn.forEach(function (d) {
                // A centred row, such as the legend, stays in the middle of a picture wider than the window.
                var x = d.mid ? Math.round((W - d.w) / 2) : PAD;
                var g = node('g', { transform: 'translate(' + x + ' ' + y + ')' });
                g.appendChild(d.g);
                svg.appendChild(g);
                y += d.h + GAP;
            });
            var xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
            return { xml: xml, w: W, h: H };
        });
    }

    function save(blob, name) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }
    function toPng(pic) {
        // Phones and tablets refuse big canvases (an iPhone draws nothing past about 16.7 million
        // pixels, and many Android phones stop well short of a desktop's limit), so a touch screen
        // or a device with little memory gets a smaller cap on its area. If drawing still fails, it tries again smaller.
        var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
        var small = ios || navigator.maxTouchPoints > 0 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
        var max = small ? 16384 : 16000, area = small ? 16e6 : 60e6;
        var scale = Math.min(2, max / pic.w, max / pic.h, Math.sqrt(area / (pic.w * pic.h)));
        return new Promise(function (ok, no) {
            var img = new Image();
            var url = URL.createObjectURL(new Blob([pic.xml], { type: 'image/svg+xml;charset=utf-8' }));
            function draw(k, tries) {
                function retry(e) {
                    if (tries < 3 && k > 0.3) draw(k * 0.6, tries + 1);
                    else { URL.revokeObjectURL(url); no(e || new Error('PNG failed')); }
                }
                try {
                    var cv = document.createElement('canvas');
                    cv.width = Math.max(1, Math.round(pic.w * k)); cv.height = Math.max(1, Math.round(pic.h * k));
                    var ctx = cv.getContext('2d');
                    if (!ctx) { retry(); return; }
                    ctx.scale(k, k);
                    ctx.drawImage(img, 0, 0, pic.w, pic.h);
                    cv.toBlob(function (b) {
                        if (b && b.size > 0) { URL.revokeObjectURL(url); ok(b); } else retry();
                    }, 'image/png');
                } catch (e) { retry(e); }
            }
            img.onload = function () { draw(scale, 0); };
            img.onerror = function () { URL.revokeObjectURL(url); no(new Error('Could not draw the picture')); };
            img.src = url;
        });
    }
    function slug(s) { return String(s || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'map'; }

    function run(getJob, kind) {
        var job = getJob();
        var d = new Date(), pad = function (x) { return (x < 10 ? '0' : '') + x; };
        var name = slug(job.name || pageTitle()) + (job.suffix ? '-' + slug(job.suffix) : '') + '-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        return build(job).then(function (pic) {
            if (kind === 'svg') { save(new Blob([pic.xml], { type: 'image/svg+xml;charset=utf-8' }), name + '.svg'); return; }
            return toPng(pic).then(function (b) { save(b, name + '.png'); });
        });
    }

    /* ── The Download button ───────────────────────────────── */
    var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>';
    function button(getJob, opts) {
        opts = opts || {};
        var wrap = document.createElement('div');
        wrap.className = 'dl-wrap';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = (opts.btnClass || 'lm-btn') + ' dl-btn';
        btn.innerHTML = ICON + '<span>' + (opts.label || 'Download') + '</span>';
        btn.title = 'Save this view as a picture';
        btn.setAttribute('aria-haspopup', 'true');
        btn.setAttribute('aria-expanded', 'false');
        var menu = document.createElement('div');
        menu.className = 'dl-menu';
        menu.hidden = true;
        menu.setAttribute('role', 'menu');
        [['svg', 'SVG', 'Sharp at any size, for printing or editing'], ['png', 'PNG', 'An image for sharing or a phone']].forEach(function (k) {
            var b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'menuitem');
            b.innerHTML = '<b>' + k[1] + '</b><small>' + k[2] + '</small>';
            b.addEventListener('click', function () {
                open(false);
                var lbl = btn.querySelector('span');
                btn.disabled = true; lbl.textContent = 'Saving…';
                run(getJob, k[0]).catch(function (e) {
                    if (window.console) console.error(e);
                    lbl.textContent = 'Could not save';
                    return new Promise(function (r) { setTimeout(r, 1800); });
                }).then(function () { btn.disabled = false; lbl.textContent = opts.label || 'Download'; });
            });
            menu.appendChild(b);
        });
        function open(on) {
            menu.hidden = !on; btn.setAttribute('aria-expanded', String(on));
            if (!on) return;
            // It lines up with the button's right edge; where that runs off the screen, with its left one.
            menu.style.left = menu.style.right = '';
            if (menu.getBoundingClientRect().left < 0) { menu.style.left = '0'; menu.style.right = 'auto'; }
        }
        btn.addEventListener('click', function () { open(menu.hidden); if (!menu.hidden) menu.querySelector('button').focus(); });
        document.addEventListener('click', function (e) { if (!menu.hidden && !wrap.contains(e.target)) open(false); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); open(false); btn.focus(); } });
        wrap.appendChild(btn);
        wrap.appendChild(menu);
        return wrap;
    }

    window.MCU_EXPORT = { button: button, build: build, run: run };
})();
