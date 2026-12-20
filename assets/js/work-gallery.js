(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The embedded players expect fixed pixel dimensions.
  const scale = new ResizeObserver(entries => {
    for (const entry of entries) {
      const embed = entry.target.querySelector('.embed-content');
      embed.style.setProperty('--scale',entry.contentRect.width/embed.offsetWidth);
    }
  });
  document.querySelectorAll('.embed-content').forEach(embed => scale.observe(embed.parentElement));

  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const track = gallery.querySelector('.work-track');
    const tools = document.createElement('div');
    tools.className = 'gallery-tools';
    tools.innerHTML = '<button type="button">←</button><span aria-live="polite"></span><button type="button">→</button>';
    const [prev,next] = tools.querySelectorAll('button');
    const status = tools.querySelector('span');
    prev.setAttribute('aria-label','Previous slide in '+gallery.dataset.gallery);
    next.setAttribute('aria-label','Next slide in '+gallery.dataset.gallery);
    gallery.append(tools);
    gallery.classList.add('enhanced');
    let step, index, last;
    function update() {
      index = Math.max(0,Math.min(last-1,Math.round(track.scrollLeft/step)));
      if (last && track.scrollLeft >= track.scrollWidth-track.clientWidth-1) index = last;
      prev.disabled = index <= 0;
      next.disabled = index >= last;
      const label = (index+1)+' / '+(last+1);
      if (status.textContent !== label) status.textContent = label;
    }
    function measure() {
      step = track.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
      const travel = track.scrollWidth-track.clientWidth;
      last = travel > 1 ? Math.ceil((travel-1)/step) : 0;
      tools.hidden = !last;
      track.tabIndex = last ? 0 : -1;
      update();
    }
    function move(by) {
      track.scrollTo({left: (index+by)*step, behavior: reduced.matches ? 'instant' : 'smooth'});
    }
    prev.onclick = () => move(-1);
    next.onclick = () => move(1);
    track.addEventListener('keydown',event => {
      if (!last || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    track.addEventListener('scroll',update,{passive:true});
    const size = new ResizeObserver(measure);
    size.observe(track);
    size.observe(track.firstElementChild);
    measure();
  });

  const scenes = [...document.querySelectorAll('.short-clip')].filter(el=>el.querySelector('video'));
  if (!scenes.length) return;
  scenes.forEach(scene=>{
    const video=scene.querySelector('video');
    video.controls=false;video.muted=true;
    const play=scene.querySelector('[data-play]'),sound=scene.querySelector('[data-sound]');
    play.hidden=false;sound.hidden=false;
    const title=video.getAttribute('aria-label');
    function state(){play.setAttribute('aria-label',`${video.paused?'Play':'Pause'} ${title}`);play.classList.toggle('is-paused',video.paused);sound.setAttribute('aria-label',`${video.muted?'Unmute':'Mute'} ${title}`);sound.classList.toggle('is-unmuted',!video.muted);}
    play.addEventListener('click',()=>{video.dataset.userPaused=String(!video.paused);video.paused?video.play().catch(()=>{}):video.pause();});
    sound.addEventListener('click',()=>{video.muted=!video.muted;if(!video.muted)scenes.forEach(other=>{const v=other.querySelector('video');if(v!==video)v.muted=true;});});
    video.addEventListener('play',state);video.addEventListener('pause',state);video.addEventListener('volumechange',state);state();
  });
  function syncVideos(){scenes.forEach(scene=>{const v=scene.querySelector('video');if(v.dataset.visible==='true'&&!document.hidden){if(!reduced.matches&&v.dataset.userPaused!=='true'){if(v.paused)v.play().catch(()=>{});}}else v.pause();});}
  const observer=new IntersectionObserver(entries=>{entries.forEach(({target,intersectionRatio})=>{target.dataset.visible=String(intersectionRatio>.45);});syncVideos();},{threshold:[0,.45,.5,1]});
  scenes.forEach(scene=>observer.observe(scene.querySelector('video')));
  document.addEventListener('visibilitychange',syncVideos);
  reduced.addEventListener('change',()=>{
    if (reduced.matches) scenes.forEach(scene=>scene.querySelector('video').pause());
    else syncVideos();
  });
})();
