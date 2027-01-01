/* A step describes the current action. Only the host's gameplay can complete it. */
const TutorialFocus = (() => {
  const exits = '[data-tutorial-pause],[data-a="charactersettings"],.story-secondary,[data-a="skipguide"],.boat-menu button,'+
    '[data-menu-action="back"],[data-menu-action="close"],[data-a="settings"],[data-a="pause"],'+
    '[data-a="qleave"],[data-a="reset"],[data-t="settings"],[aria-label="Close"],[aria-label="Back"]';
  function visible(element) {
    return !!element?.isConnected && !element.closest('[hidden],[inert]') && element.getClientRects().length>0;
  }
  function install(read, project) {
    const bubble=document.createElement('aside'), label=document.createElement('span');
    const pause=document.createElement('button'), marker=document.createElement('span');
    label.setAttribute('role','status');
    label.setAttribute('aria-live','polite');
    pause.type='button';
    pause.dataset.tutorialPause='';
    marker.className='tutorial-marker';
    marker.setAttribute('aria-hidden','true');
    bubble.append(label,pause);
    let active, focus, pending=0, moving=0, blocked=[];
    pause.addEventListener('click',event=>{
      event.stopPropagation();
      if(active?.pause && bubble.isConnected)active.pause();
      schedule();
    });
    function clear() {
      if(focus)delete focus.dataset.tutorialFocus;
      for(const node of blocked)delete node.dataset.tutorialBlocked;
      blocked=[];
      active=focus=null;
      marker.remove();
      bubble.remove();
      cancelAnimationFrame(moving);
      moving=0;
    }
    function follow(){
      moving=0;
      if(!active?.entity)return;
      const point=project(active.entity);
      marker.hidden=!point;
      if(point)marker.style.transform='translate3d('+point.x+'px,'+point.y+'px,0)';
      moving=requestAnimationFrame(follow);
    }
    function allowed(node) {
      return !active?.lock || !focus?.isConnected || focus===marker ||
        focus.contains(node) || node.contains(focus) || node.closest(exits) ||
        (active.allow && node.closest(active.allow));
    }
    function guard(event){
      if(!active?.lock || (event.type==='keydown' && !['Enter',' '].includes(event.key)))return;
      const node=event.target.closest?.('button,[role=button],summary,[data-menu-action]');
      if(node && !allowed(node)){
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    function refresh() {
      pending=0;
      const step=document.hidden?null:read();
      if(!step){if(active)clear();return;}
      const next=step.entity?marker:typeof step.target==='string'?
        Array.from(document.querySelectorAll(step.target)).find(visible):step.target;
      const target=next===marker||visible(next)?next:null;
      const parent=target?.closest('dialog[open]') || document.querySelector('dialog[open]') || document.body;
      const inline=target?.closest('.legacy-sql-workbench,.menu-ui-workspace')?.querySelector('.combat-query-instructions > summary');
      if(active && active.id===step.id && active.text===step.text && focus===target &&
          active.allow===step.allow && active.lock===step.lock &&
          (!step.text || bubble.parentElement===(inline||parent))){
        active=step;
        return;
      }
      clear();
      active=step;
      focus=target;
      if(focus){
        focus.dataset.tutorialFocus=step.id;
        if(focus===marker){
          parent.append(marker);
          follow();
        }else{
          if(focus.closest('.menu-ui-host,.sql-workbench,.conversation-replies,.study-reference'))
            focus.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
          if(step.lock)for(const node of parent.querySelectorAll('button,summary,[role=button]')){
            if(!allowed(node)){
              node.dataset.tutorialBlocked='';
              blocked.push(node);
            }
          }
        }
      }
      if(!step.text)return;
      bubble.dataset.tutorialStep=step.id;
      label.textContent=(step.speaker?step.speaker+' · ':'')+step.text;
      pause.hidden=!step.pause;
      pause.textContent=step.pauseLabel || 'Pause';
      if(inline){
        bubble.removeAttribute('data-below');
        inline.prepend(bubble);
        return;
      }
      parent.append(bubble);
      bubble.removeAttribute('data-below');
      const box=focus?.getBoundingClientRect(), bounds=bubble.getBoundingClientRect();
      if(box && box.top<bounds.bottom+4 && box.right>bounds.left && box.left<bounds.right)
        bubble.dataset.below='';
    }
    function schedule(){if(!pending)pending=requestAnimationFrame(refresh);}
    for(const type of ['pointerdown','touchstart','click','keydown'])
      window.addEventListener(type,guard,{capture:true,passive:false});
    for(const type of ['click','input','keyup','pointerup','resize','visibilitychange'])
      window.addEventListener(type,schedule,true);
    return {schedule,clear,active:()=>!!active};
  }
  return {install};
})();
