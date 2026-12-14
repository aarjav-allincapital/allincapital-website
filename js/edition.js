(() => {
  'use strict';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = /^\/staging(?:\/|$)/.test(location.pathname) ? '/staging' : '';
  const site = (path) => {
    if (!root) return path;
    if (path === '/') return root;
    if (path.startsWith('/#')) return root + path.slice(1);
    return root + path;
  };
  const header = document.querySelector('.site-header');
  const trigger = header.querySelector('.directory-trigger');
  const directory = document.createElement('dialog');
  directory.id = 'site-menu';
  directory.setAttribute('aria-label', 'Site directory');
  directory.innerHTML = `
    <div class="directory-top">
      <a href="${site('/')}" class="site-brand" aria-label="All In Capital home"><img src="/images/logo.gif" alt="" width="101" height="84"></a>
      <button type="button" aria-label="Close menu" autofocus></button>
    </div>
    <nav aria-label="Site directory">
      <div>
        <a href="${site('/portfolio')}">Portfolio</a>
        <a href="${site('/#stories')}">Stories</a>
        <a href="${site('/thesis')}">Thesis</a>
        <a href="https://fastnote.allincapital.vc" target="_blank" rel="noopener noreferrer">Fastnote <span class="ext" aria-hidden="true"></span></a>
        <a href="https://founders.allincapital.vc/jobs" target="_blank" rel="noopener noreferrer">Jobs <span class="ext" aria-hidden="true"></span></a>
        <a href="https://allstars.allincapital.vc">AllStars <span class="ext" aria-hidden="true"></span></a>
        <a href="${site('/apply_now')}">Apply <span class="ext" aria-hidden="true"></span></a>
      </div>
      <div>
        <a href="${site('/apply_now#faqs')}">FAQs</a>
        <a href="${site('/our_network')}">Partner network</a>
        <a href="${site('/founder-resources')}">Founder resources</a>
        <a href="https://allindiacapital.substack.com/" target="_blank" rel="noopener noreferrer">Blog <span class="ext" aria-hidden="true"></span></a>
        <a href="${site('/#team')}">Team</a>
      </div>
    </nav>`;
  document.body.append(directory);
  trigger.addEventListener('click', () => {
    directory.showModal();
    trigger.setAttribute('aria-expanded', 'true');
  });
  directory.addEventListener('click', event => {
    if (event.target.closest('a,button')) directory.close();
  });
  directory.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
  header.querySelectorAll('.site-links a').forEach(link => {
    if (link.pathname === location.pathname && !link.hash && link.origin === location.origin) {
      link.setAttribute('aria-current', 'page');
    }
  });

  const article = document.querySelector('.founder-story');
  const companies = document.querySelector('.home #companies');
  const theme = document.querySelector('meta[name="theme-color"]');
  const lightColor = theme?.content;
  const progress = document.createElement('div');
  if (article) {
    progress.className = 'reading-progress';
    header.after(progress);
    const category = article.querySelector('.pre-header-link');
    const wordCount = article.querySelector('.story').textContent.trim().split(/\s+/).length;
    const time = document.createElement('span');
    time.textContent = `${Math.max(1, Math.ceil(wordCount / 220))} min read`;
    if (category.textContent.trim() !== 'Thesis') {
      const index = document.createElement('a');
      index.href = site('/portfolio#stories');
      index.textContent = category.textContent;
      category.replaceChildren(index);
    }
    category.append(time);
  }
  function updateHeader() {
    header.classList.toggle('scrolled', scrollY > 4);
    if (companies) {
      // Follow the section under the viewport midpoint in either scroll direction.
      const { top, bottom } = companies.getBoundingClientRect();
      const midpoint = (innerHeight + header.offsetHeight) / 2;
      const dark = top <= midpoint && bottom > midpoint;
      if (dark !== document.body.classList.contains('companies-in-view')) {
        document.body.classList.toggle('companies-in-view', dark);
        if (theme) theme.content = dark ? '#000000' : lightColor;
      }
    }
    if (article) {
      const distance = Math.max(1, article.offsetTop + article.offsetHeight - innerHeight);
      progress.style.transform = `scaleX(${Math.max(0, Math.min(1, scrollY / distance))})`;
    }
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  if (companies) {
    const resize = new ResizeObserver(updateHeader);
    resize.observe(companies);
    resize.observe(document.querySelector('.cover'));
  }

  // Native dialogs supply focus containment, Escape and focus restoration.
  document.querySelectorAll('.overlay dialog').forEach(dialog => {
    const heading = dialog.querySelector('h2,h3,.portfolio-card--title');
    if (heading) {
      heading.id ||= `${dialog.id}-heading`;
      dialog.setAttribute('aria-labelledby', heading.id);
    }
    dialog.addEventListener('click', event => {
      const close = event.target.closest('.close-icon');
      if (close) event.preventDefault();
      const bounds = dialog.getBoundingClientRect();
      const outside = event.target === dialog &&
        (event.clientX < bounds.left || event.clientX > bounds.right ||
         event.clientY < bounds.top || event.clientY > bounds.bottom);
      if (close || outside) dialog.close();
    });
  });
  document.querySelectorAll('.edition [rel="modal:open"]').forEach(link => {
    const dialog = document.getElementById(link.hash.slice(1));
    if (!(dialog instanceof HTMLDialogElement)) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      event.preventDefault();
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });

  // Automatic motion is off-screen aware and never starts for reduced-motion users.
  function playback(region, control, label, setRunning) {
    let paused = reduced.matches;
    let inView = false;
    function sync() {
      control.setAttribute('aria-pressed', String(paused));
      control.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} ${label}`);
      setRunning(inView && !document.hidden && !paused);
    }
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(region);
    control.addEventListener('click', () => { paused = !paused; sync(); });
    reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
    document.addEventListener('visibilitychange', sync);
    sync();
  }

  const wordmarks = document.querySelector('.wordmarks');
  if (wordmarks) {
    // A second, identical run fills the row when the first one scrolls out.
    wordmarks.querySelectorAll('.logo-run').forEach(run => {
      const copy = run.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      run.after(copy);
    });
    const toggle = document.querySelector('.imprint-head [data-play]');
    toggle.hidden = false;
    wordmarks.classList.add('looping');
    playback(wordmarks, toggle, 'company logos', running => {
      wordmarks.classList.toggle('paused', !running);
    });
  }

  // Keep native trackpad, touch, and keyboard scrolling in the story rails.
  document.querySelectorAll('.story-track, .stories-cards').forEach(track => {
    const sequential = track.matches('.home #stories .story-track');
    let originals;
    if (sequential) {
      originals = [...track.children];
      originals.forEach(card => {
        const copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a,button').forEach(item => item.tabIndex = -1);
        track.append(copy);
      });
      track.classList.add('sequential');
    }

    const controls = document.createElement('div');
    controls.className = 'rail';
    controls.innerHTML = sequential
      ? `<button data-play><span></span></button>`
      : `<button aria-label="Previous story"><span class="back"></span></button>
        <button aria-label="Next story"><span class="fwd"></span></button>
        <button data-play><span></span></button>`;
    track.before(controls);
    const play = controls.querySelector('[data-play]');

    if (sequential) {
      let timer;
      let index = 0;
      let paused = reduced.matches;
      const position = item => item.offsetLeft - track.firstElementChild.offsetLeft;
      const advance = () => {
        index += 1;
        track.scrollTo({ left: position(track.children[index]), behavior: 'smooth' });
        if (index === originals.length) {
          setTimeout(() => {
            track.scrollLeft = 0;
            index = 0;
          }, 900);
        }
      };
      const schedule = () => {
        clearTimeout(timer);
        play.setAttribute('aria-pressed', String(paused));
        play.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} founder stories`);
        if (!paused && !document.hidden) {
          timer = setTimeout(() => {
            advance();
            schedule();
          }, 4000);
        }
      };
      play.addEventListener('click', () => { paused = !paused; schedule(); });
      reduced.addEventListener('change', () => { paused = reduced.matches; schedule(); });
      document.addEventListener('visibilitychange', schedule);
      schedule();
      return;
    }

    const [prev, next] = controls.children;
    const limit = () => track.scrollWidth - track.clientWidth;
    const measure = () => { controls.hidden = limit() < 2; };
    new ResizeObserver(measure).observe(track);
    function slide(direction) {
      const step = track.children[1].offsetLeft - track.firstElementChild.offsetLeft;
      let left = track.scrollLeft + step * direction;
      if (direction > 0 && track.scrollLeft >= limit() - 1) left = 0;
      if (direction < 0 && track.scrollLeft < 1) left = limit();
      track.scrollTo({left, behavior: reduced.matches ? 'instant' : 'smooth'});
    }
    prev.addEventListener('click', () => slide(-1));
    next.addEventListener('click', () => slide(1));
    let interval;
    playback(track, play, 'founder stories', running => {
      clearInterval(interval);
      if (running) interval = setInterval(() => {
        if (!controls.hidden && !track.matches(':hover,:focus-within')) slide(1);
      }, 6500);
    });
  });

  if (window.lottie) {
    const accents = ['ziv7zyin','fdx0tnbq','zrjkyqb5','bmkpnplc','8sqeayso'];
    accents.forEach((file, i) => {
      const container = document.getElementById(`fp-0${i + 1}`);
      if (!container) return;
      container.setAttribute('aria-hidden', 'true');
      const animation = window.lottie.loadAnimation({
        container, renderer: 'svg', loop: false, autoplay: false,
        path: `/json/lf30_${file}.json`
      });
      animation.addEventListener('DOMLoaded', () => {
        let inView = false;
        let started = false;
        let replayTimer;
        const repeats = i < 4;
        const clearReplay = () => clearTimeout(replayTimer);
        const scheduleReplay = () => {
          clearReplay();
          if (repeats && inView && !document.hidden && !reduced.matches) {
            replayTimer = setTimeout(() => animation.goToAndPlay(0, true), 3800);
          }
        };
        const syncAnimation = () => {
          clearReplay();
          if (reduced.matches) {
            animation.goToAndStop(animation.totalFrames * .65, true);
          } else if (!inView || document.hidden) {
            animation.pause();
          } else if (!started || animation.currentFrame < animation.totalFrames - 1) {
            started = true;
            animation.play();
          } else {
            scheduleReplay();
          }
        };
        animation.addEventListener('complete', scheduleReplay);
        new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          syncAnimation();
        }).observe(container);
        reduced.addEventListener('change', syncAnimation);
        document.addEventListener('visibilitychange', syncAnimation);
      });
    });
  }
  if (!reduced.matches) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('enter');
      reveal.unobserve(entry.target);
    }), { rootMargin: '0px 0px -5%' });
    document.querySelectorAll('.funding-point,.founder-details>div,.founder-stories h2,.track-record p,.story blockquote,.apply-boxes>a,.fr-boxes>*,#intro h2').forEach((el) => reveal.observe(el));
  }
})();
