/** Native fullscreen where supported, with Home Screen guidance on iPhone. */
export function installScreenControls({button, help, close, onPause, onResize=()=>{}, signal}) {
  const root = document.documentElement;
  const standalone = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
  const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const nativeRequest = () => root.requestFullscreen&&document.fullscreenEnabled!==false
    ?()=>root.requestFullscreen({navigationUI:'hide'})
    :root.webkitRequestFullscreen&&document.webkitFullscreenEnabled!==false?()=>root.webkitRequestFullscreen():null;
  const available = () => !!nativeRequest();
  const on=(node,type,callback)=>node?.addEventListener?.(type,callback,{signal});
  // Opened from the iPhone Home Screen the page owns the whole display, but iOS
  // reports a height shorter by the status bar and leaves an empty band below.
  const appHeight=visible=>{
    const {width,height}=window.screen??{};
    if(navigator.standalone!==true||!(width>0&&height>0))return visible;
    const wide=window.innerWidth>window.innerHeight,full=wide?Math.min(width,height):Math.max(width,height),gap=full-visible;
    root.classList?.toggle('app57',gap>=0&&gap<=120);
    return gap>0&&gap<=120?full:visible;
  };
  let viewportHeight=0,pending=null,wasFullscreen=active();
  // Dynamic browser bars change the visible area without a window resize on
  // some phones. Do not resize the layout under an accessibility pinch zoom.
  const resize=()=>{
    const viewport=window.visualViewport;
    if(viewport&&Math.abs((viewport.scale??1)-1)>.01)return;
    const visible=viewport?.height??window.innerHeight,height=appHeight(visible);
    if(!(height>0)||Math.abs(viewportHeight-height)<.5)return;
    viewportHeight=height;root.style?.setProperty('--app-viewport-height',height+'px');onResize();
  };
  const update = () => {
    const appMode = standalone.matches || navigator.standalone === true;
    button.hidden = appMode && !available();
    button.setAttribute('aria-pressed', String(active()));
    button.setAttribute('aria-label', active() ? 'Esci dallo schermo intero' : 'Schermo intero');
    resize();
  };
  const explain = () => {
    onPause();
    if (!help.open) help.showModal();
  };
  const enter = async (showHelp = true) => {
    if (active() || standalone.matches || navigator.standalone === true) return;
    if(pending)return pending;
    const request=nativeRequest();
    if (!request) { if (showHelp) explain(); return; }
    try{
      pending=Promise.resolve(request()).catch(()=>{if(showHelp&&!signal?.aborted)explain();})
        .finally(()=>{pending=null;if(!signal?.aborted)update();});
    }catch{if(showHelp&&!signal?.aborted)explain();update();}
    return pending;
  };
  button.addEventListener('click', async () => {
    if (active()) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await document.webkitExitFullscreen();
      } catch { /* The browser may already have left fullscreen. */ }
    } else await enter();
    update();
  }, {signal});
  close.addEventListener('click', () => help.close(), {signal});
  const fullscreenChanged=()=>{const now=active();if(wasFullscreen&&!now)onPause();wasFullscreen=now;update();};
  document.addEventListener('fullscreenchange', fullscreenChanged, {signal});
  document.addEventListener('webkitfullscreenchange', fullscreenChanged, {signal});
  standalone.addEventListener('change', update, {signal});
  on(window,'resize',resize);on(window,'orientationchange',resize);
  on(window.visualViewport,'resize',resize);on(window.visualViewport,'scroll',resize);
  signal?.addEventListener('abort',()=>root.style?.removeProperty('--app-viewport-height'),{once:true});
  // iPhone Safari cannot hide its own bars for a page: say so once, on the home.
  const invite=()=>{
    let seen=null;try{seen=localStorage.getItem('slot08.fullscreen57');}catch{}
    if(seen||available()||standalone.matches||navigator.standalone===true||!window.matchMedia('(pointer: coarse)').matches||!document.createElement)return null;
    const card=document.createElement('div');card.id='full57';card.setAttribute('role','note');
    card.innerHTML='<span>Vuoi la pista senza le barre del browser?</span><button type="button">Come si fa</button><button type="button" aria-label="Chiudi">Chiudi</button>';
    const [how,no]=card.querySelectorAll('button'),done=()=>{card.remove();try{localStorage.setItem('slot08.fullscreen57','visto');}catch{}};
    how.addEventListener('click',()=>{done();if(!help.open)help.showModal();},{signal});no.addEventListener('click',done,{signal});
    document.body.append(card);return card;
  };
  update();
  return {enter,invite};
}
