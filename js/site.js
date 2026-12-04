/* Interaccions de la web: menú mòbil, desplegables, focus a targetes,
   botons de còpia per a blocs de codi i seguiment de lectura (scroll-spy). */
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Animació typewriter per al títol de la portada
  document.querySelectorAll('[data-typewriter]').forEach((el) => {
    const fullText = el.getAttribute('data-typewriter') || el.textContent;
    const cursor = document.createElement('span');
    cursor.className = 'cursor-tw';
    cursor.setAttribute('aria-hidden', 'true');

    if (reducedMotion) {
      el.textContent = fullText;
      el.appendChild(cursor);
      return;
    }

    el.textContent = '';
    const textNode = document.createTextNode('');
    el.appendChild(textNode);
    el.appendChild(cursor);

    let i = 0;
    const step = () => {
      if (i < fullText.length) {
        textNode.nodeValue += fullText[i++];
        setTimeout(step, 68);
      }
    };
    setTimeout(step, 180);
  });

  // 1. Llum subtil al punter sobre targetes
  if (!reducedMotion) {
    let frame = 0;
    document.addEventListener('pointermove', (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const card = e.target.closest && e.target.closest('.targeta, .track-card, .term-box');
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }
      });
    }, { passive: true });
  }

  // 2. Menú mòbil i desplegables
  const menuBtn = document.querySelector('.boto-menu');
  const nav = document.querySelector('.nav-principal');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      menuBtn.setAttribute('aria-expanded', String(!open));
    });
  }

  document.querySelectorAll('.nav-grup-boto').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const group = btn.closest('.nav-grup');
      if (!group) return;
      const isOpen = group.getAttribute('data-open') === 'true';
      document.querySelectorAll('.nav-grup[data-open="true"]').forEach((g) => {
        if (g !== group) g.setAttribute('data-open', 'false');
      });
      group.setAttribute('data-open', String(!isOpen));
      btn.setAttribute('aria-expanded', String(!isOpen));
      e.stopPropagation();
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-grup')) {
      document.querySelectorAll('.nav-grup[data-open="true"]').forEach((g) => {
        g.setAttribute('data-open', 'false');
        const b = g.querySelector('.nav-grup-boto');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
  });

  // 3. Botó de copiar als blocs <pre>
  document.querySelectorAll('pre:not(.ascii-waterfall)').forEach((pre) => {
    if (pre.parentElement && pre.parentElement.classList.contains('code-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boto-copiar';
    btn.textContent = 'Copia';
    btn.setAttribute('aria-label', 'Copia el codi');
    btn.addEventListener('click', async () => {
      const text = pre.innerText;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copiat';
        btn.setAttribute('data-copied', 'true');
        setTimeout(() => {
          btn.textContent = 'Copia';
          btn.removeAttribute('data-copied');
        }, 1600);
      } catch {
        btn.textContent = 'Error';
      }
    });
    wrap.appendChild(btn);
  });

  // 4. Scroll-spy per a la barra lateral dels sprints
  const tocLinks = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    const sections = tocLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const setActive = (id) => {
      tocLinks.forEach((a) => {
        a.classList.toggle('actiu', a.getAttribute('href') === `#${id}`);
      });
    };

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((en) => en.isIntersecting);
      if (visible.length > 0) {
        visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        setActive(visible[0].target.id);
      }
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });

    sections.forEach((sec) => observer.observe(sec));
  }

  // 5. Terminal interactiva a la portada
  const termBox = document.querySelector('[data-terminal]');
  if (termBox) {
    const output = termBox.querySelector('.term-output');
    const input = termBox.querySelector('.term-input');
    const form = termBox.querySelector('.term-form');
    const history = [];
    let histIdx = -1;

    const routes = {
      'ubuntu': 'ubuntu/index.html',
      'windows': 'windows/index.html',
      'ubuntu/sprint1': 'ubuntu/sprint1/index.html',
      'ubuntu/sprint2': 'ubuntu/sprint2/index.html',
      'ubuntu/sprint3': 'ubuntu/sprint3/index.html',
      'windows/sprint1': 'windows/sprint1/index.html',
      'windows/sprint2': 'windows/sprint2/index.html',
      'windows/sprint3': 'windows/sprint3/index.html'
    };

    const appendLine = (text, cls = '') => {
      const div = document.createElement('div');
      div.className = `term-line ${cls}`.trim();
      div.textContent = text;
      output.appendChild(div);
      output.scrollTop = output.scrollHeight;
    };

    const runCommand = (raw) => {
      const cmd = raw.trim();
      if (!cmd) return;
      history.unshift(cmd);
      histIdx = -1;
      appendLine(`~$ ${cmd}`, 'cmd');

      const parts = cmd.toLowerCase().split(/\s+/);
      const base = parts[0];
      const arg = parts[1] || '';

      if (base === 'clear') {
        output.innerHTML = '';
        return;
      }
      if (base === 'help') {
        appendLine('Comandes disponibles: help, ls, whoami, open <ruta>, clear', 'ok');
        appendLine('Exemple: open ubuntu/sprint1  o  open windows', 'ok');
        return;
      }
      if (base === 'whoami') {
        appendLine('Aleix Lorite Arasa (ISOPJ1 · IES Ebre)', 'ok');
        return;
      }
      if (base === 'ls') {
        if (!arg) {
          appendLine('ubuntu/   windows/   README.md', 'ok');
        } else if (arg === 'ubuntu' || arg === 'ubuntu/') {
          appendLine('sprint1/ (APT Pinning)   sprint2/ (Programari)   sprint3/ (Seguretat)', 'ok');
        } else if (arg === 'windows' || arg === 'windows/') {
          appendLine('sprint1/ (Instal·lació)  sprint2/ (Programari)   sprint3/ (Seguretat)', 'ok');
        } else {
          appendLine(`ls: no s'ha trobat '${arg}'`, 'err');
        }
        return;
      }
      if (base === 'open' || base === 'cd') {
        const clean = arg.replace(/\/$/, '');
        if (routes[clean]) {
          appendLine(`Obrint ${routes[clean]}...`, 'ok');
          setTimeout(() => { location.href = routes[clean]; }, 220);
        } else {
          appendLine(`Ruta desconeguda. Prova: ubuntu, windows, ubuntu/sprint1 ...`, 'err');
        }
        return;
      }
      if (routes[base]) {
        appendLine(`Obrint ${routes[base]}...`, 'ok');
        setTimeout(() => { location.href = routes[base]; }, 220);
        return;
      }
      if (base === 'lain') {
        appendLine("No matter where you go, everyone's connected.", 'ok');
        return;
      }
      if (base === 'wired') {
        appendLine('THE WIRED // LAYER 07 ACTIVE · PROTOCOL 7 SYNCED', 'ok');
        return;
      }
      if (base === 'protocol7') {
        appendLine('PROTOCOL 7 :: Schumann resonance interface ready.', 'ok');
        return;
      }
      if (base === 'copland') {
        appendLine('Copland OS Enterprise v4.2 // Tachibana Labs', 'ok');
        return;
      }
      appendLine(`Ordre no trobada: '${cmd}'. Escriu 'help' per veure les opcions.`, 'err');
    };

    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        runCommand(input.value);
        input.value = '';
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' && history.length > 0) {
          e.preventDefault();
          histIdx = Math.min(histIdx + 1, history.length - 1);
          input.value = history[histIdx];
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          histIdx = Math.max(histIdx - 1, -1);
          input.value = histIdx === -1 ? '' : history[histIdx];
        }
      });
      termBox.addEventListener('click', (e) => {
        if (!e.target.closest('a, button, input')) input.focus();
      });
    }

    termBox.querySelectorAll('[data-term-cmd]').forEach((chip) => {
      chip.addEventListener('click', () => {
        runCommand(chip.getAttribute('data-term-cmd'));
        if (input) input.focus();
      });
    });
  }

  // 6. Rellotge "Present Day, Present Time" al peu de pàgina
  const clockEl = document.querySelector('.present-time');
  if (clockEl) {
    const updateClock = () => {
      const now = new Date();
      const t = now.toTimeString().slice(0, 8);
      clockEl.textContent = `PRESENT DAY · PRESENT TIME // ${t}`;
    };
    updateClock();
    setInterval(updateClock, 1000);
  }
  // 7. Terminal simulada neofetch + waterfall ASCII art
  document.querySelectorAll('[data-neofetch]').forEach((box) => {
    const cmdEl = box.querySelector('[data-neofetch-cmd]');
    const artEl = box.querySelector('.ascii-waterfall');
    if (!cmdEl || !artEl) return;

    const cmdText = cmdEl.getAttribute('data-neofetch-cmd') || 'neofetch';
    const rawLines = artEl.textContent.replace(/^\n|\n$/g, '').split('\n');
    artEl.textContent = '';

    const lineEls = rawLines.map((line) => {
      const span = document.createElement('span');
      span.className = 'ascii-line';
      span.textContent = line;
      artEl.appendChild(span);
      return span;
    });

    const cursor = document.createElement('span');
    cursor.className = 'cursor-tw';
    cursor.setAttribute('aria-hidden', 'true');

    if (reducedMotion) {
      cmdEl.textContent = cmdText;
      cmdEl.appendChild(cursor);
      lineEls.forEach((el) => el.classList.add('visible'));
      return;
    }

    cmdEl.textContent = '';
    const textNode = document.createTextNode('');
    cmdEl.appendChild(textNode);
    cmdEl.appendChild(cursor);

    let charIdx = 0;
    const typeNext = () => {
      if (charIdx < cmdText.length) {
        textNode.nodeValue += cmdText[charIdx++];
        setTimeout(typeNext, 75);
      } else {
        let lineIdx = 0;
        const dropNext = () => {
          if (lineIdx < lineEls.length) {
            lineEls[lineIdx++].classList.add('visible');
            setTimeout(dropNext, 26);
          }
        };
        setTimeout(dropNext, 160);
      }
    };
    setTimeout(typeNext, 260);
  });
})();
