(() => {
  const story=document.querySelector('.reel-story');
  const stage=story.querySelector('.reel-stage');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let travel=0,queued=false;
  function update(){
    queued=false;
    if(!story.classList.contains('horizontal-scroll'))return;
    const progress=Math.max(0,Math.min(1,(64-story.getBoundingClientRect().top)/travel));
    stage.scrollLeft=progress*(stage.scrollWidth-stage.clientWidth);
  }
  function layout(){
    story.classList.remove('horizontal-scroll');story.style.height='';
    const distance=stage.scrollWidth-stage.clientWidth;
    if(reduced.matches||innerHeight<680||distance<1)return;
    travel=Math.max(distance,innerHeight*.9);
    story.classList.add('horizontal-scroll');
    story.style.height=`${stage.offsetHeight+travel}px`;
    update();
  }
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});
  addEventListener('resize',layout);reduced.addEventListener('change',layout);
  stage.addEventListener('focusin',e=>{
    const scene=e.target.closest('.reel-scene');
    if(!scene||!story.classList.contains('horizontal-scroll'))return;
    const bounds=scene.getBoundingClientRect();
    if(bounds.left>=0&&bounds.right<=innerWidth)return;
    const max=stage.scrollWidth-stage.clientWidth;
    const target=Math.max(0,Math.min(max,scene.offsetLeft-(stage.clientWidth-scene.offsetWidth)/2));
    window.scrollTo({top:scrollY+story.getBoundingClientRect().top-64+target/max*travel,behavior:'instant'});
  });
  layout();

  // Keep the public player as a fallback if the SDK fails or scripts are blocked.
  const motion=story.parentElement.querySelector('.reel-motion');
  const players=new Map();
  let paused=reduced.matches;
  function sync(item){
    if(!item.video)return;
    const visible=item.visible&&!document.hidden;
    if(!visible||paused){
      item.running=false;
      item.video.pause();
    }else if(!item.running&&!item.userPaused){
      item.running=true;
      item.video.mute();
      item.video.play();
    }
  }
  function refresh(){
    motion.textContent=paused?'Play videos':'Pause videos';
    players.forEach(sync);
  }
  motion.addEventListener('click',()=>{
    paused=!paused;
    if(!paused)players.forEach(item=>item.userPaused=false);
    refresh();
  });
  reduced.addEventListener('change',()=>{paused=reduced.matches;refresh();});
  document.addEventListener('visibilitychange',refresh);
  const visibility=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const item=players.get(entry.target.id);
      if(!item)return;
      item.visible=entry.intersectionRatio>=.65;
      sync(item);
    }
  },{threshold:[0,.65,1]});

  window.fbAsyncInit=()=>{
    FB.init({version:'v24.0',xfbml:false,status:false,cookie:false,autoLogAppEvents:false});
    FB.Event.subscribe('xfbml.ready',({type,id,instance})=>{
      const item=players.get(id);
      if(type!=='video'||!item||item.video)return;
      clearTimeout(item.timeout);
      const frame=document.getElementById(id).querySelector('iframe');
      if(frame)frame.title=item.title;
      item.video=instance;
      instance.subscribe('startedPlaying',()=>{
        item.running=true;
        item.userPaused=false;
        if(!item.visible||document.hidden)sync(item);
      });
      instance.subscribe('paused',()=>{
        if(item.running&&item.visible&&!paused&&!document.hidden)item.userPaused=true;
        item.running=false;
      });
      instance.subscribe('finishedPlaying',()=>{
        item.running=false;
        if(item.visible&&!paused&&!document.hidden){
          item.userPaused=false;
          instance.seek(0);
          sync(item);
        }
      });
      if(motion.hidden){
        motion.hidden=false;
        refresh();
      }else sync(item);
    });
    stage.querySelectorAll('.reel-screen').forEach((screen,index)=>{
      const fallback=screen.querySelector('iframe');
      if(document.activeElement===fallback)return;
      const host=document.createElement('div');
      host.className='fb-video';
      host.id='reel-'+index;
      host.dataset.href=new URL(fallback.src).searchParams.get('href');
      host.dataset.width='224';
      host.dataset.showText='false';
      host.dataset.allowfullscreen='true';
      const item={title:fallback.title,visible:false,video:null,running:false,userPaused:false};
      players.set(host.id,item);
      fallback.replaceWith(host);
      visibility.observe(host);
      item.timeout=setTimeout(()=>{
        if(item.video)return;
        visibility.unobserve(host);
        players.delete(host.id);
        host.replaceWith(fallback);
      },15000);
    });
    FB.XFBML.parse(stage);
  };
  const sdk=document.createElement('script');
  sdk.async=true;
  sdk.src='https://connect.facebook.net/en_US/sdk.js';
  document.head.append(sdk);
})();
