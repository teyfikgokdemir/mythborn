(() => {
  const get = selector => document.querySelector(selector);
  const photos = ['/atelier/2.webp','/atelier/5.webp','/atelier/12.webp','/atelier/6.webp','/atelier/4.webp'];
  const bar = get('.photo-bar');
  if (bar) {
    const labels = JSON.parse(bar.dataset.names);
    const play = get('[data-sanc-play]');
    const mirror = () => {
      bar.querySelector('[data-play]').textContent = play.textContent;
      bar.querySelector('.photo-play').setAttribute('aria-pressed',play.getAttribute('aria-pressed'));
    };
    new MutationObserver(mirror).observe(play,{attributes:true,childList:true,subtree:true});
    bar.querySelector('.photo-play').onclick = () => play.click();
    let current = 0;
    for (const control of bar.querySelectorAll('[data-step]')) {
      control.onclick = () => {
        current = (current + Number(control.dataset.step) + 3) % 3;
        get('.mb27-hero-media source').srcset = current ? photos[current] : '/atelier/valley-mobile.webp';
        get('.mb27-hero-media img').src = photos[current];
        bar.querySelector('[data-count]').textContent = '0' + (current + 1);
        bar.querySelector('[data-label]').textContent = labels[current];
        const scene = ['dawn','theta','temple'][current];
        get('[data-scene-card="'+scene+'"]').click();
      };
    }
  }
  const focus = get('[data-focus-mode]');
  if (focus) {
    const studio = get('#ses-mikseri');
    const toggle = on => {
      document.body.classList.toggle('photo-focus',on);
      focus.setAttribute('aria-pressed',String(on));
      focus.textContent = on ? focus.dataset.exit : focus.dataset.focusMode;
      for (const node of document.querySelectorAll('.astro-header,.astro-footer,.sanc-page>section:not(#ses-mikseri)')) node.inert = on;
      if (!on) studio.scrollIntoView({block:'start'});
      focus.focus({preventScroll:true});
    };
    focus.onclick = () => toggle(!document.body.classList.contains('photo-focus'));
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && document.body.classList.contains('photo-focus')) toggle(false)});
    const choices = document.querySelectorAll('[data-view]');
    choices.forEach((btn,i)=>{
      btn.onclick = () => {
        choices.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
        get('.sanc-hero-bg').src = photos[i];
        studio.style.setProperty('--view','url('+photos[i]+')');
      };
    });
    choices[0].click();
  }
  const download = get('[data-download-note]');
  if(download) {
    const field = get('#sync-note');
    const update = () => download.disabled = !field.value.trim();
    field.addEventListener('input',update);
    field.form.addEventListener('submit',()=>setTimeout(update));
    update();
    download.onclick = () => {
      if(!field.value.trim()) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([field.value],{type:'text/plain;charset=utf-8'}));
      link.download = 'Mythborn.txt';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),2000);
    };
  }
  const search = get('[data-guide-search]');
  if(search) {
    const cards = Array.from(document.querySelectorAll('[data-guide-item]'));
    const lower = s=>s.toLocaleLowerCase(document.documentElement.lang);
    const filter = () => {
      const query = lower(search.value.trim());
      for(const card of cards) card.hidden=!lower(card.textContent).includes(query);
      get('[data-no-guides]').hidden=cards.some(c=>!c.hidden && c.style.display!=='none');
    };
    search.oninput=filter;
    document.querySelectorAll('[data-guide-filter]').forEach(b=>b.addEventListener('click',filter));
  }
  const theme = get('[data-theme]');
  if(theme) {
    const article=get('.guide-article-shell');
    theme.onclick=()=>{theme.textContent=article.classList.toggle('photo-dark')?theme.dataset.light:theme.dataset.theme};
    const button=get('[data-read]');
    const status=get('[data-voice-status]');
    let voice;
    function stop() {
      if(voice) {
        voice.onend=voice.onerror=null;
        speechSynthesis.cancel();
        voice=null;
      }
      button.textContent=button.dataset.read;
    }
    button.onclick=()=>{
      if(voice) return stop();
      const api=window.speechSynthesis;
      if(!api){status.textContent=button.dataset.error;return}
      status.textContent='';
      const paragraphs=Array.from(article.querySelectorAll('.guide-article-sec :is(h2,p,li,blockquote)'),el=>el.textContent);
      const speak=()=>{
        if(!paragraphs.length)return stop();
        voice=new SpeechSynthesisUtterance(paragraphs.shift());
        voice.lang=document.documentElement.lang;
        voice.onend=speak;
        voice.onerror=()=>{stop();status.textContent=button.dataset.error};
        api.speak(voice);
      };
      button.textContent=button.dataset.stop;
      speak();
    };
    window.addEventListener('pagehide',stop);
  }
})();
