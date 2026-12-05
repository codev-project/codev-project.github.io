'use strict';
(() => {
  const charts = [
    {id:'showcase_pov_01_clocktower_aerial',name:'Fly Around Big Ben to the River',type:'Camera path',alt:'Oblique plan with a curved route sweeping past the clock tower toward the river.',desc:'Follow the curve past the clock face. As the camera moves around the tower, the river opens into view and fills the final shot.',marks:[[0.3,'Tower ahead'],[5,'Passing the clock face'],[12,'Tower moves right'],[14.5,'River view']]},
    {id:'showcase_pov_02_cartoon_seatown_walk',name:'Seabed town',type:'Camera path',alt:'Route from the pineapple house along the street and back to the blue stone house.',desc:'Use the three houses as landmarks. The walk starts facing the pineapple house and finishes at the door of the middle house.',marks:[[0.3,'Pineapple house'],[5,'Along the street'],[12,'Middle house'],[14.5,'At the door']]},
    {id:'scheduling_chart_01_studio_meeting',name:'Studio meeting',type:'Actor blocking',alt:'Overhead studio plan tracing three people from separate positions to a meeting point.',desc:'Track the entrant from the foreground. The figures at the back and right move into the same conversation area.',marks:[[0.3,'Separate positions'],[2.5,'Entrant approaches'],[7.5,'Group forms'],[9.5,'Final positions']]},
    {id:'scheduling_chart_02_courtyard',name:'Courtyard',type:'Actor blocking',alt:'Courtyard plan showing three starting zones and paths past the tree and café tables.',desc:'The tree and tables anchor the courtyard. Watch the figures move from separate areas toward the group on the right.',marks:[[0.3,'Starting positions'],[5,'Person by the tree'],[12,'Crossing the courtyard'],[14.5,'Group on the right']]}
  ];
  const lanes = {
    featured: 'Highlights',
    camera: 'Camera & routes',
    motion: 'Action & blocking',
    state: 'State & continuity'
  };
  const camera = new Set(['lalv6rnuwj','showcase_parkour_oner_15s','showcase_p7_02_arena_pov','user_drone_chase_car_swat','c4ogpzinfe']);
  const state = new Set(['showcase_new2_01_petrify_corridor','5sdai3efg3','u38i9gmav0','2zcfmcpktn','c9c5yf1vzf']);
  function category(item){
    if(item.group==='Camera path'||camera.has(item.id)) return 'camera';
    if(['Persistent state','Scene continuity'].includes(item.group)||state.has(item.id)) return 'state';
    return 'motion';
  }
  const list=[...featured,...archiveCases].map(item=>{
    const chart=charts.find(c=>c.id===item.id);
    if(chart)return {...item, ...chart, title:chart.name, map:'chart-films/'+chart.id+'.png',category:chart.type==='Camera path'?'camera':'motion'};
    return {...item,category:category(item)};
  });
  const shot=el('chart-shot'), proxy=el('chart-proxy'), picker=el('case-cards');
  const pair=makePair(proxy,shot,el('chart-play'),el('chart-seek'),el('chart-time'),el('chart-status'));
  const reset=installWipe(el('chart-wipe'),'Proxy and final video');
  function select(item){
    pair.prepare();reset();
    el('chart-copy').textContent=item.desc;
    el('case-credit').textContent='CodeV clay proxy and Codev-Render output.';
    el('diagram').hidden=!item.map;
    if(item.map){el('chart-map').src=item.map;el('chart-map').alt=item.alt;el('chart-enlarge').href=item.map;}
    el('chart-marks').replaceChildren(...(item.marks||[]).map(([t,label])=>{
      const button=makeButton(t+' s · '+label,()=>pair.jump(t));button.disabled=true;return button;
    }));
    const ready=()=>{if([shot,proxy].every(v=>v.readyState>=1))el('chart-marks').querySelectorAll('button').forEach(btn=>btn.disabled=false);};
    for(const [video,source,poster] of [[shot,item.video,item.poster],[proxy,item.proxy,item.proxyPoster]]){
      video.onloadedmetadata=ready;video.poster=poster;video.src=source;
    }
  }
  function openCategory(key){
    const picks=['night_marble','scheduling_chart_01_studio_meeting','showcase_p7_05_ballet_three_turns'];
    const items=key==='featured'?picks.map(id=>list.find(i=>i.id===id)):list.filter(i=>i.category===key);
    el('case-categories').replaceChildren(...Object.entries(lanes).map(([id,name])=>makeButton(name,()=>openCategory(id),id===key)));
    picker.replaceChildren(...items.map((item,i)=>{
      const button=makeButton('',()=>{
        for(const card of picker.children) card.setAttribute('aria-pressed',String(card===button));
        select(item);
      },i===0);
      const name=document.createElement('span');
      name.textContent=item.title;
      button.append(imageNode(item.map||item.poster,''),name);
      return button;
    }));
    select(items[0]);
  }
  const archiveObserver=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      archiveObserver.disconnect();
      openCategory('featured');
    }
  },{rootMargin:'250px'});
  archiveObserver.observe(el('archive'));
})();
