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

  const photographySlides = [...document.querySelectorAll('.photography-rotation img')];
  if (photographySlides.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    let photographyIndex = 0;
    window.setInterval(() => {
      photographySlides[photographyIndex].classList.remove('is-active');
      photographyIndex = (photographyIndex + 1) % photographySlides.length;
      photographySlides[photographyIndex].classList.add('is-active');
    }, 4200);
  }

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
    let frame, travel = 0, distance = 0, stickyTop = 0;
    const positionFacts = () => {
      if (frame || !distance) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!distance) return;
        const offset = stickyTop - aboutStory.getBoundingClientRect().top;
        // Give the first and last facts a short pause inside the pinned frame.
        const progress = Math.min(1, Math.max(0, (offset / distance - .05) / .9));
        factTrack.style.transform = `translate3d(${-progress * travel}px,0,0)`;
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
      distance = Math.round(travel * .78);
      aboutStory.style.setProperty('--about-distance', distance + 'px');
      positionFacts();
    };
    const sizes = new ResizeObserver(measureFacts);
    sizes.observe(pinnedFrame);
    sizes.observe(factTrack);
    window.addEventListener('resize', measureFacts);
    window.addEventListener('scroll', positionFacts, { passive: true });
    measureFacts();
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

  const brandBook = document.querySelector('.brand-book-flip');
  if (brandBook && motionAllowed) {
    const pageImage = brandBook.querySelector('img');
    const pageCounter = brandBook.querySelector('span');
    let currentPage = 1;
    let pageTimer;
    const turnPage = () => {
      currentPage = currentPage % 18 + 1;
      const page = String(currentPage).padStart(2, '0');
      pageImage.classList.add('is-turning');
      window.setTimeout(() => {
        pageImage.src = `assets/work/pipeline/brand-book/${page}.webp`;
        pageImage.alt = `PIPELINE brand guideline page ${currentPage}`;
        pageCounter.textContent = `${page} / 18`;
        pageImage.classList.remove('is-turning');
        const next = new Image();
        next.src = `assets/work/pipeline/brand-book/${String(currentPage % 18 + 1).padStart(2, '0')}.webp`;
      }, 220);
    };
    const bookObserver = new IntersectionObserver(([entry]) => {
      window.clearInterval(pageTimer);
      if (entry.isIntersecting) pageTimer = window.setInterval(turnPage, 1800);
    }, { threshold: .3 });
    bookObserver.observe(brandBook);
  }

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
