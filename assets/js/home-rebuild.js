(() => {
  const motionAllowed = !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const playback = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && motionAllowed) target.play().catch(() => {});
      else target.pause();
    }
  });
  document.querySelectorAll('video[autoplay]').forEach(video => {
    video.autoplay = false;
    playback.observe(video);
  });

  const stage = document.querySelector('.featured-stage');
  if (stage) {
    const links = [...stage.querySelectorAll('.featured-links a')];
    const images = [...stage.querySelectorAll('.featured-media')];
    const controls = stage.querySelector('.brand-controls');
    const indicator = controls.querySelector('span');
    const number = value => String(value).padStart(2, '0');
    const activate = (index) => {
      indicator.textContent = number(index + 1) + ' / ' + number(links.length);
      indicator.setAttribute('aria-label', links[index].textContent);
      stage.dataset.activeProject = String(index);
      links.forEach((link, itemIndex) => link.classList.toggle('is-active', itemIndex === index));
      images.forEach((image, itemIndex) => {
        const active = itemIndex === index;
        image.classList.toggle('is-active', active);
        const video = image.querySelector('video');
        if (!video) return;
        if (active) playback.observe(video);
        else {
          playback.unobserve(video);
          video.pause();
        }
      });
    };
    links.forEach((link, index) => {
      link.addEventListener('pointermove', event => {
        if (event.pointerType !== 'touch' && !link.classList.contains('is-active')) activate(index);
      });
      link.addEventListener('focus', () => activate(index));
    });
    if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      stage.addEventListener('pointermove', (event) => {
        const bounds = stage.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        stage.style.setProperty('--stage-x', `${x * 18}px`);
        stage.style.setProperty('--stage-y', `${y * 14}px`);
      });
      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--stage-x', '0px');
        stage.style.setProperty('--stage-y', '0px');
      });
    }
    controls.querySelectorAll('button').forEach(button => {
      button.addEventListener('click', () => {
        const next = Number(stage.dataset.activeProject) + Number(button.dataset.step);
        activate((next + links.length) % links.length);
      });
    });
    controls.hidden = false;
    activate(0);
  }


  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .14 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

  const aboutStory = document.querySelector('.about-scroll');
  const pinnedFrame = aboutStory?.querySelector('.about-frame');
  const cards = aboutStory?.querySelector('.about-pin');
  const factTrack = cards?.querySelector('.fact-track');
  if (aboutStory && pinnedFrame && cards && factTrack) {
    const mobilePin = matchMedia('(max-width:760px) and (min-height:640px) and (prefers-reduced-motion:no-preference)');
    const intro = aboutStory.querySelector('.about-intro');
    function fitFrame() {
      aboutStory.classList.toggle('can-pin', mobilePin.matches);
      const inset = Number.parseFloat(getComputedStyle(pinnedFrame).top) || 0;
      if (mobilePin.matches && pinnedFrame.offsetHeight + inset + 10 > innerHeight) {
        aboutStory.classList.remove('can-pin');
      }
      measureFacts();
    }
    let frame, travel = 0, distance = 0, stickyTop = 0;
    const positionFacts = () => {
      if (frame || !distance) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!distance) return;
        const offset = stickyTop - aboutStory.getBoundingClientRect().top;
        // Give the first and last facts a short pause inside the pinned frame.
        let progress = Math.min(1, Math.max(0, (offset / distance - .05) / .9));
        if (mobilePin.matches) {
          // Settle on a complete card even if a finger stops between two facts.
          // The browser still handles all vertical scrolling.
          const intervals = factTrack.childElementCount - 1;
          progress = Math.round(progress * intervals) / intervals;
        }
        factTrack.style.setProperty('transform', `translate3d(${-progress * travel}px,0,0)`, 'important');
      });
    };
    const measureFacts = () => {
      const styles = getComputedStyle(pinnedFrame);
      if (styles.position !== 'sticky') {
        distance = 0;
        factTrack.style.transform = '';
        aboutStory.style.removeProperty('--about-distance');
        return;
      }
      stickyTop = parseFloat(styles.top);
      const padding = getComputedStyle(cards);
      const width = cards.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
      travel = Math.max(0, factTrack.scrollWidth - width);
      distance = mobilePin.matches
        ? Math.round(pinnedFrame.offsetHeight * (factTrack.childElementCount - 1))
        : Math.round(travel * .78);
      aboutStory.style.setProperty('--about-distance', distance + 'px');
      positionFacts();
    };
    const sizes = new ResizeObserver(measureFacts);
    sizes.observe(pinnedFrame);
    const reflow = new ResizeObserver(fitFrame);
    reflow.observe(intro);
    reflow.observe(factTrack);
    mobilePin.addEventListener('change',fitFrame);
    // Mobile browser bars resize the viewport on every scroll. The layout
    // observers already handle actual size changes, including rotation.
    window.addEventListener('resize', () => {
      if (!mobilePin.matches) measureFacts();
    });
    window.addEventListener('scroll', positionFacts, { passive: true });
    fitFrame();
  }

  const counters = [...document.querySelectorAll('[data-count]')];
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const counter = entry.target;
      const target = Number(counter.dataset.count || 0);
      if (!motionAllowed) {
        counter.textContent = String(target);
      } else {
        const started = performance.now();
        const duration = 900;
        const tick = (now) => {
          const progress = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          counter.textContent = String(Math.round(target * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      counterObserver.unobserve(counter);
    });
  }, { threshold: .6 });
  counters.forEach((counter) => counterObserver.observe(counter));

  const aboutSection = document.querySelector('.about');
  const aboutTitle = document.querySelector('#about-title');
  if (aboutSection && aboutTitle) {
    let lastAboutScrollY = window.scrollY;
    let aboutFrame = 0;
    const updateAboutUnderline = () => {
      aboutFrame = 0;
      const currentScrollY = window.scrollY;
      const aboutBounds = aboutSection.getBoundingClientRect();
      const titleBounds = aboutTitle.getBoundingClientRect();
      const titleIsVisible = titleBounds.bottom > 0 && titleBounds.top < window.innerHeight;
      if (titleIsVisible && currentScrollY > lastAboutScrollY + 1) aboutSection.classList.add('is-emphasized');
      if ((titleIsVisible && currentScrollY < lastAboutScrollY - 1) || aboutBounds.top > window.innerHeight * .35) aboutSection.classList.remove('is-emphasized');
      lastAboutScrollY = currentScrollY;
    };
    window.addEventListener('scroll', () => {
      if (!aboutFrame) aboutFrame = requestAnimationFrame(updateAboutUnderline);
    }, { passive: true });
  }

  // Keep the full-size examples separate from the small, muted previews.
  const viewer = document.querySelector('.work-viewer');
  const canvas = viewer.querySelector('.example-stage');
  const caption = viewer.querySelector('footer span');
  const directions = viewer.querySelectorAll('[data-direction]');
  let group = [], current = 0;
  const zoom = viewer.querySelector('.zoom-example');
  const setZoom = enabled => {
    canvas.classList.toggle('is-zoomed', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.setAttribute('aria-label', enabled ? 'Zoom out' : 'Zoom in');
    zoom.textContent = enabled ? '−' : '+';
    canvas.scrollTo(0, 0);
  };
  zoom.addEventListener('click', () => setZoom(!canvas.classList.contains('is-zoomed')));
  canvas.addEventListener('click', event => {
    if (event.target.tagName === 'IMG') zoom.click();
  });
  const stopPreview = () => {
    setZoom(false);
    canvas.querySelector('video')?.pause();
    canvas.replaceChildren();
  };
  const renderExample = index => {
    current = (index + group.length) % group.length;
    const item = group[current];
    stopPreview();
    const enlarged = item.cloneNode(true);
    enlarged.hidden = false;
    zoom.hidden = enlarged.tagName === 'VIDEO';
    if (enlarged.tagName === 'VIDEO') {
      enlarged.controls = true;
      enlarged.muted = true;
      enlarged.loop = false;
      enlarged.preload = 'auto';
    } else {
      enlarged.loading = 'eager';
    }
    canvas.append(enlarged);
    if (enlarged.tagName === 'VIDEO') enlarged.play().catch(() => {});
    const label = item.alt || item.getAttribute('aria-label');
    const showCount = group.length > 1 && !item.closest('[data-series="photos"]');
    caption.textContent = (showCount ? (current + 1) + ' / ' + group.length + '   ·   ' : '') + label;
    directions.forEach(button => { button.hidden = group.length < 2; });
  };
  directions.forEach(button => button.addEventListener('click', () => renderExample(current + Number(button.dataset.direction))));
  // Only unzoomed pictures page sideways. Leave videos, pinch and zoomed pans native.
  let swipe;
  canvas.addEventListener('touchstart', event => {
    swipe = event.touches.length === 1 && event.target.tagName === 'IMG' &&
      !canvas.classList.contains('is-zoomed') ? event.touches[0] : null;
  }, {passive:true});
  canvas.addEventListener('touchcancel', () => { swipe = null; });
  canvas.addEventListener('touchend', event => {
    if (!swipe || group.length < 2) return;
    const dx = event.changedTouches[0].clientX - swipe.clientX;
    const dy = event.changedTouches[0].clientY - swipe.clientY;
    swipe = null;
    if (Math.abs(dx) > Math.max(44,Math.abs(dy)*1.5)) renderExample(current + (dx < 0 ? 1 : -1));
  }, {passive:true});
  viewer.addEventListener('keydown', event => {
    if (event.target.tagName === 'VIDEO' || group.length < 2) return;
    if (event.key === 'ArrowLeft') renderExample(current - 1);
    if (event.key === 'ArrowRight') renderExample(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', stopPreview);

  document.querySelectorAll('.skill-media').forEach(gallery => {
    const examples = [];
    const buttons = [...gallery.querySelectorAll('.sample')];
    buttons.forEach(button => {
      const start = examples.length;
      const items = [...button.querySelectorAll('img,video')];
      if (button.dataset.series === 'book') {
        for (let page = 2; page <= 18; page++) {
          const image = new Image();
          image.loading = 'lazy';
          image.src = items[0].src.replace('01.webp', String(page).padStart(2,'0') + '.webp');
          image.alt = 'PIPELINE brand guidelines, page ' + page;
          items.push(image);
        }
      }
      examples.push(...items);
      let slide = 0;
      if (items.length > 1) {
        const counter = button.querySelector('.sample-count');
        const updateLabel = () => { if (counter) counter.textContent = (slide + 1) + ' / ' + items.length; };
        updateLabel();
        let timer;
        const rotation = new IntersectionObserver(([entry]) => {
          clearInterval(timer);
          if (!entry.isIntersecting || !motionAllowed) return;
          timer = setInterval(() => {
            if (viewer.open || document.hidden || button.matches(':hover, :focus-visible')) return;
            const next = (slide + 1) % items.length;
            const image = items[next];
            image.loading = 'eager';
            if (!image.complete || !image.naturalWidth) return;
            items[slide].hidden = true;
            if (!image.isConnected) button.querySelector('.sample-art').append(image);
            image.hidden = false;
            slide = next;
            updateLabel();
          }, 3600);
        });
        rotation.observe(button);
      }
      button.addEventListener('click', () => {
        group = examples;
        viewer.querySelector('h2').textContent = gallery.closest('article').querySelector('h3').textContent;
        renderExample(start + slide);
        viewer.showModal();
      });
    });
  });

  // Reveal covered content when keyboard focus moves back through the stack.
  document.querySelector('.capabilities-grid').addEventListener('focusin', event => {
    const target = event.target;
    if (!target.matches(':focus-visible') || target.closest('.capability-title')) return;
    const card = target.closest('.capability');
    const next = card?.nextElementSibling?.nextElementSibling;
    if (next && next.getBoundingClientRect().top < target.getBoundingClientRect().bottom) {
      card.previousElementSibling.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  });

  // Once the visitor reaches the end, keep a shortcut available on the way back up.
  const shortcut = document.querySelector('.floating-contact');
  const contactLinks = document.querySelector('.contact-links');
  const skills = document.querySelector('.capabilities-grid');
  const email = contactLinks.querySelector('a[href^="mailto:"]');
  // The About section changes height on rotation. Keep the current skill or
  // footer in view, without reacting to mobile browser bars sliding away.
  const anchors = [...skills.querySelectorAll('.skill-anchor')];
  let width = innerWidth, landscape = innerWidth > innerHeight;
  let atFooter = false, activeAnchor, restoring = false;
  function rememberSection() {
    if (restoring || width !== innerWidth || width > 1024) return;
    atFooter = document.documentElement.scrollHeight - scrollY - innerHeight < 24;
    activeAnchor = null;
    if (atFooter || skills.getBoundingClientRect().top > innerHeight * .3) return;
    for (const anchor of anchors) {
      if (anchor.getBoundingClientRect().top > innerHeight * .4) break;
      activeAnchor = anchor;
    }
  }
  window.addEventListener('resize', () => {
    if (width === innerWidth) return;
    const rotated = landscape !== (innerWidth > innerHeight) && Math.max(width, innerWidth) <= 1024;
    width = innerWidth;
    landscape = innerWidth > innerHeight;
    if (!rotated || viewer.open || (!atFooter && !activeAnchor)) return;
    restoring = true;
    requestAnimationFrame(() => {
      if (atFooter) window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
      else activeAnchor.scrollIntoView({block:'start',behavior:'instant'});
      restoring = false;
      updateShortcut();
    });
  });
  let reachedEnd = false;
  const updateShortcut = () => {
    rememberSection();
    const rect = contactLinks.getBoundingClientRect();
    if (rect.top < innerHeight || document.documentElement.scrollHeight - scrollY - innerHeight < 32) reachedEnd = true;
    const emailing = rect.bottom <= innerHeight;
    const aboveSkills = skills.getBoundingClientRect().top > innerHeight;
    const pillTop = innerHeight - shortcut.offsetHeight - parseFloat(getComputedStyle(shortcut).bottom);
    const visible = reachedEnd && (rect.bottom < pillTop - 8 ||
      (aboveSkills && scrollY > innerHeight && innerWidth > 760));
    const destination = emailing ? email.href : '#contact';
    if (shortcut.classList.contains('is-visible') === visible &&
        (!visible || shortcut.getAttribute('href') === destination)) return;
    shortcut.classList.toggle('is-visible', visible);
    shortcut.setAttribute('aria-hidden', String(!visible));
    shortcut.tabIndex = visible ? 0 : -1;
    shortcut.href = destination;
    shortcut.setAttribute('aria-label', emailing ? 'Contact Zemra by email' : 'Go to contact options');
  };
  window.addEventListener('scroll', updateShortcut, { passive: true });
  window.addEventListener('resize', updateShortcut);
  updateShortcut();

  const contactSection = document.querySelector('.contact');
  if (contactSection) {
    const contactObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      contactSection.classList.add('is-visible');
      contactObserver.disconnect();
    }, { threshold: .22 });
    contactObserver.observe(contactSection);
  }

})();
