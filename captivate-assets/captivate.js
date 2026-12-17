(() => {
  const params = new URLSearchParams(location.search);
  document.documentElement.classList.toggle('preview', params.get('preview') === '1');
  const root = document.getElementById('captivate-mock');
  const main = root.querySelector('#cap-main');
  const dialog = root.querySelector('#cap-dialog');
  const theme = root.querySelector('#cap-theme');
  const persona = root.querySelector('#cap-role');
  const navigation = root.querySelector('#cap-nav');
  const announcement = root.querySelector('#cap-announcement');
  const announce = message => announcement.replaceChildren(document.createTextNode(message));
  const roles = {
    Requester: ['home','RS','My visits'],
    Coordinator: ['operations','CO','Operations'],
    'Service owner': ['queue','FB','My queue'],
    Admin: ['admin-services','AD','Service library']
  };
  const visits = [
    {name:'Dell Technologies leadership visit', id:'CX-100908', offices:'Hyderabad · Bengaluru', date:'05–08 Jul 2026', progress:'8 of 10 complete', status:'Action needed', tone:'warn', action:'Open visit'},
    {name:'ABC Technologies executive workshop', id:'CX-100921', offices:'Mumbai NESCO', date:'14 Jul 2026', progress:'4 of 5 confirmed', status:'Under review', tone:'', action:'Track visit'},
    {name:'Orion Bank client immersion', id:'CX-100887', offices:'Bengaluru Vista', date:'01 Jul 2026', progress:'6 of 6 confirmed', status:'Confirmed', tone:'good', action:'View plan'}
  ];
  const sessions = [
    ['Leadership welcome & alignment','05 Jul','09:30–11:00','15 attendees','Executive conference room','Hyderabad','4 services'],
    ['Hosted leadership lunch','05 Jul','12:30–14:00','22 attendees','Executive dining','Hyderabad','3 services'],
    ['Technology capability showcase','06 Jul','10:00–12:00','18 attendees','Innovation studio','Hyderabad','4 services'],
    ['Executive strategy workshop','07 Jul','','18 attendees','Bengaluru Vista','Bengaluru','5 services'],
    ['Closing discussion','08 Jul','','12 attendees','Bengaluru Vista','Bengaluru','3 services']
  ];
  const serviceRequests = [
    {name:'Meeting space', team:'Spaces'},
    {name:'Presentation setup', team:'AV'},
    {name:'Office hosting', team:'Local coordination'},
    {name:'In-room refreshments', team:'Food & refreshments'},
    {name:'Hosted leadership lunch', team:'Catering'},
    {name:'Video conferencing bridge', team:'Technology'},
    {name:'Visitor badging', team:'Visitor access'},
    {name:'Innovation studio showcase', team:'Experience design'}
  ];
  const refreshmentRequest = 3;
  const firstActivity = [
    ['Technology team asked a question','Is a non-Zoom VC bridge required for the Bengaluru session?','Today, 10:42 AM'],
    ['Meeting space confirmed','Hyderabad · Leadership alignment session','Yesterday, 4:18 PM'],
    ['Preliminary request received','Coordination team assigned: Priya Rao','19 Jun, 11:05 AM']
  ];
  const state = {
    role:'Requester', page:'home', visit:0, session:0, city:'Hyderabad',
    activity:[], platform:'', diet:'', error:false, sent:false, created:false,
    assigned:false, requestedId:false, confirmedServices:new Set([0,1,2]), question:false, added:false,
    draft:{client:'Dell Technologies Inc.',type:'Leadership visit',sponsor:'Anita Menon',area:'Audit & Assurance',objective:'Strengthen the strategic relationship, demonstrate our technology capabilities and align leadership teams on next-year priorities.'},
    catalog:'All services', catalogQuery:'', admin:'Performance', adminRow:1, adminMessage:''
  };
  function visitStatus(index) {
    if (index !== 0 || !state.sent) return visits[index].status;
    return state.confirmedServices.size === serviceRequests.length ? 'Ready for visit' : 'Submitted';
  }

  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const icon = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const arrow = icon('<path d="M19 12H5m7 7-7-7 7-7"/>');
  const button = (label, action, style = '', accessibleName = '') => `<button type="button" class="cap-button cursor-interaction ${style ? 'cap-' + style : ''}" data-action="${action}"${accessibleName?` aria-label="${esc(accessibleName)}"`:''}>${label}</button>`;
  const filterButton = (label, action, active) => `<button type="button" class="cap-button cursor-interaction" data-action="${action}" aria-pressed="${active}">${esc(label)}</button>`;
  const pill = (label, tone = '') => `<span class="cap-pill ${tone ? 'cap-' + tone : ''}">${label}</span>`;
  const spot = (label, tone = '') => `<span class="cap-spot ${tone ? 'cap-' + tone : ''}" aria-hidden="true">${label}</span>`;
  const section = (title, sub, contents, extra = '') => `<section class="cap-panel ${extra}"><h2>${title}</h2>${sub ? `<p class="cap-sub">${sub}</p>` : ''}${contents}</section>`;
  const head = (eyebrow, title, subtitle, action = '') => `<div class="cap-pagehead"><div>${eyebrow ? `<span class="cap-eyebrow">${eyebrow}</span>` : ''}<h1>${title}</h1><p class="cap-sub">${subtitle}</p></div>${action}</div>`;
  const row = (title, sub, action = '', marker = '') => `<div class="cap-item">${marker}<div><strong>${title}</strong><span class="cap-meta">${sub}</span></div>${action}</div>`;
  const metrics = entries => `<div class="cap-kpis">${entries.map(([n,label,detail]) => `<div class="cap-panel cap-kpi"><strong>${n}</strong><span>${label}</span><small>${detail}</small></div>`).join('')}</div>`;
  const select = (label, key, value, choices, error = '') => `<label class="cap-field"><span id="${key}-label">${label}</span><select data-key="${key}" aria-labelledby="${key}-label" ${error ? `aria-invalid="true" aria-describedby="${key}-error"` : ''}>${choices.map(([v,t]) => `<option value="${esc(v)}"${v===value?' selected':''}>${t}</option>`).join('')}</select>${error ? `<small id="${key}-error">${error}</small>` : ''}</label>`;
  const input = (label,key,value,placeholder='',error='',required=false) => `<label class="cap-field"><span id="${key}-label">${label}</span><input data-key="${key}" aria-labelledby="${key}-label" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required?'required':''} ${error ? `aria-invalid="true" aria-describedby="${key}-error"` : ''}>${error ? `<small id="${key}-error">${error}</small>` : ''}</label>`;
  const table = (labels, rows) => `<div class="cap-table-scroll"><table class="cap-table"><thead><tr>${labels.map(l=>`<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${rows.map((cells)=>`<tr>${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  function dashboard() {
    if (params.get('state') === 'empty' && !state.created) {
      return head('Friday, 19 June','Good morning, Ramesh','Plan and manage your client visits in one place.',button('+ Plan a new visit','plan','primary'))
        + metrics([[0,'Need your attention','No actions due'],[0,'Awaiting service teams','No requests pending'],[0,'Confirmed visits','No visits scheduled'],[0,'Completed this quarter','No visits completed yet']])
        + `<div class="cap-layout">${section('Upcoming visits','Scheduled visits appear here.',
          '<div class="cap-empty"><strong>No upcoming visits yet</strong><p>Plan your first client visit to coordinate services and track progress.</p></div>')}
          ${section('Attention required','', '<div class="cap-empty"><strong>Nothing needs your attention</strong><p>If a visit needs your input, it will show here.</p></div>')}</div>`;
    }
    return head('Friday, 19 June','Good morning, Ramesh','Here’s what needs your attention across upcoming client visits.',button('+ Plan a new visit','plan','primary'))
      + metrics([['3','Need your attention','2 due this week'],['4','Awaiting service teams','All within response time'],['2','Confirmed visits','Next visit in 12 days'],['8','Completed this quarter','View visit history']])
      + `<div class="cap-layout"><section class="cap-panel"><div class="cap-split"><div><h2>Upcoming visits</h2><p class="cap-sub">Sorted by next action and visit date</p></div></div><div class="cap-list">${visits.map((v,i)=>`<div class="cap-row"><div><strong>${v.name}</strong><span class="cap-meta">${v.offices} · ${v.id}</span></div><div><span class="cap-meta">Visit date${i?'':'s'}</span><strong>${v.date}</strong></div><div><span class="cap-meta">${i?'Services':'Information'}</span><strong>${i===0&&state.sent?'10 of 10 complete':v.progress}</strong></div>${pill(visitStatus(i),i===0&&state.sent?'good':v.tone)}${button(v.action+' →','visit:'+i)}</div>`).join('')}</div></section>
      <section class="cap-panel"><h2>Attention required</h2><p class="cap-sub">Items blocking confirmation</p><div class="cap-list">
        ${state.question ? row('F&B team asked a question','Hosted leadership lunch',button('View','conversation','quiet'),spot('?')) : ''}
        ${row('Add dietary requirements','Dell Technologies · Lunch in Hyderabad · Due 22 Jun',button('Open','diet','quiet','Open dietary requirements'),spot('!','warn'))}
        ${row('Technology team has a question','Confirm whether a non-Zoom VC bridge is required.',button('Open','conversation','quiet','Open technology team question'),spot('?'))}
        ${row('Guest list is incomplete','2 visitor profiles still need badge information.',button('Open','attendees','quiet','Open guest list'),spot('↗'))}
        <div class="cap-alert cap-good"><strong>Planning a visit soon?</strong><p>Submit preliminary details at least 2 business days before the visit. Individual services may need more lead time.</p></div>
      </div></section></div>`;
  }
  const tabs = [['overview','Overview'],['attendees','Attendees'],['sessions','Locations & sessions'],['services','Services'],['review','Review & send']];
  function visitHeader() {
    const v = visits[state.visit];
    const sent = state.visit===0 && state.sent;
    return `<div class="cap-panel cap-panel-sm cap-split cap-visit">${button(arrow.replace('viewBox=', 'width="15" height="15" viewBox=' )+'<span class="cap-back-label"> My visits</span>','home')}<div><strong>${v.name}</strong><div class="cap-meta">${v.id} · ${v.offices} · ${v.date}</div></div>${pill(visitStatus(state.visit),sent?'good':v.tone)}</div>
    <div class="cap-panel cap-tabs" role="tablist" aria-label="Visit workspace">${tabs.map(([page,label])=>`<button type="button" id="cap-tab-${page}" role="tab" aria-controls="cap-workspace" class="cap-tab cursor-interaction" tabindex="${state.page===page?0:-1}" aria-selected="${state.page===page}" data-action="${page}">${page==='review'&&(state.visit===2||visitStatus(state.visit)==='Ready for visit')?'Review summary':sent&&page==='review'?'Submission':label}</button>`).join('')}</div>`;
  }
  function overview() {
    const v = visits[state.visit];
    const sent = state.visit===0 && state.sent;
    const ready = state.visit===2 || visitStatus(state.visit)==='Ready for visit';
    const prep = sent || ready || !!(state.platform && state.diet.trim());
    const count = state.visit===0 ? state.confirmedServices.size+' of '+serviceRequests.length : v.progress.split(' confirmed')[0];
    const tasks = [
      row('Preliminary visit details',state.created?'Workspace created just now':'Submitted 19 Jun by Ramesh S.',button('View','details','quiet'),spot('✓','good')),
      row('Attendee information',state.visit===0?'13 visitors and 8 internal attendees added':'See the visit guest list',button('Edit','attendees','quiet'),spot('✓','good')),
      row('Locations & sessions',v.offices,button('Edit','sessions','quiet'),spot('✓','good')),
      row('Complete service requirements',prep?'Service details complete':'Dietary details and VC platform are still required',button(prep?'View':'Continue','services',prep?'quiet':'primary'),spot(prep?'✓':'3',prep?'good':'')),
      row('Review and send final requirements',sent?'Reviewed and submitted for confirmation':prep?'Ready for review':'Available after required information is complete',button('Review','review'),spot(sent||ready?'✓':'4',sent||ready?'good':''))
    ];
    const updates = state.visit===0 ? [...state.activity,...firstActivity] : [['Visit status updated',v.status,'Today']];
    return `<section class="cap-panel cap-hero cap-hero-grid"><div><span class="cap-eyebrow">${ready?'VISIT PLANNING COMPLETE':sent?'REQUIREMENTS SUBMITTED':'PRELIMINARY SUPPORT REQUESTED'}</span><h1>Visit overview</h1><p class="cap-sub">Track information readiness, service confirmation and next actions.</p></div>
      <div class="cap-mini-grid"><div class="cap-mini"><span class="cap-meta">Information readiness</span><strong>${prep?100:80}%</strong><progress max="100" value="${prep?100:80}" aria-label="Information readiness"></progress></div><div class="cap-mini"><span class="cap-meta">Service confirmation</span><strong>${count}</strong><progress value="${parseInt(count)}" max="${count.split(' of ')[1]}" aria-label="Service confirmation"></progress></div><div class="cap-mini"><span class="cap-meta">Visit status</span><strong>Upcoming</strong>${pill(ready?'Ready for visit':visitStatus(state.visit),ready||sent?'good':v.tone)}</div></div>
      </section><div class="cap-layout">${section(sent||ready?'Completed steps':'Next steps',ready?'All service teams have confirmed availability.':sent?'Service teams will confirm availability independently.':'Complete these items to send final requirements for confirmation.',`<div class="cap-list">${tasks.join('')}</div>`)}
      ${section('Recent activity','Updates from everyone involved',`<ol class="cap-timeline">${updates.map(([title,desc,time])=>`<li><strong>${title}</strong><p class="cap-meta">${esc(desc)}</p><span class="cap-meta">${time}</span></li>`).join('')}</ol><div class="cap-list">${button('Open conversation','conversation')}</div>`)}</div>`;
  }
  function plan() {
    const d = state.draft;
    return head('New visit · Autosaved just now','Request preliminary support','Share what you know now. Attendees, sessions and detailed services can be added later.')
    + `<div class="cap-layout cap-layout-alt">${section('Plan a visit','',`<div class="cap-list">${[['Preliminary details','Required now'],['Attendees','Can be added later'],['Sessions & services','Can be added later'],['Review request','']].map(([l,s],i)=>row(l,s,'',spot(i+1,i?'':'good'))).join('')}</div>`)}
    <div class="cap-stack">${section('About the visit','',`<div class="cap-list cap-field-grid">
    ${input('Client organisation *','draft.client',d.client,'','',true)}${select('Visit type','draft.type',d.type,[['Leadership visit','Leadership visit'],['Workshop','Workshop'],['Client immersion','Client immersion']])}
    ${input('Executive sponsor / hosting leader','draft.sponsor',d.sponsor)}${input('Business area','draft.area',d.area)}
    <label class="cap-field cap-full"><span id="cap-objective-label">What should this visit achieve? *</span><textarea rows="3" data-key="draft.objective" aria-labelledby="cap-objective-label" required>${esc(d.objective)}</textarea></label></div>`)}
    ${section('Locations and dates','Add each city or office the visitors will attend.',`<div class="cap-list">${row('Hyderabad — Towers 1 & 2','05–06 Jul 2026 · 09:00 AM · 15 attendees')}${row('Bengaluru — Vista','07–08 Jul 2026 · 10:00 AM · 18 attendees')}</div>`)}
    ${section('Expected support','Choose broad categories now. Detailed requirements come later.',`<div class="cap-actions cap-list">${['Meeting spaces','Technology','Visitor access','Food & refreshments'].map(x=>pill(x,'good')).join('')}</div>`)}
    <div class="cap-alert"><strong>48h</strong> · Your first location is 16 days away. The coordination team will respond within 48 hours.</div>
    <div class="cap-actions">${button('Save and exit','home')}${button('Request preliminary support →','create','primary')}</div></div></div>`;
  }
  const roster = [
      ['Arjun Khanna','Chief Strategy Officer','Client visitor','Hyderabad + Bengaluru','Complete'],
      ['Leena Mehta','VP, Transformation','Client visitor','Hyderabad','ID detail needed'],
      ['Anita Menon','Managing Director','Executive host','All sessions','Internal'],
      ['Ramesh Sivakumar','Audit & Assurance','Visit organiser','All sessions','Internal']
  ];
  const visitRosters = [roster, [], []];
  if (params.get('state') === 'empty') visitRosters[0] = [];
  const itineraryCities = params.get('state') === 'empty' ? [] : ['Hyderabad','Bengaluru'];
  if (params.get('state') === 'empty') sessions.length = 0;

  function attendees() {
    const people = visitRosters[state.visit];
    return head('People and access','Attendees','Manage visitor, host and local attendee details in one place.',button('+ Add attendee','add-attendee','primary'))
      + (people.length ? section('Guest list','',`<div class="cap-list">${table(['Person','Type','Attending','Access readiness','Actions'],
        people.map(([name,role,type,attending,status],index)=>[
          `<strong>${esc(name)}</strong><br><span class="cap-meta">${esc(role)}</span>`,esc(type),esc(attending),
          pill(status,status==='ID detail needed'?'warn':'good'),button('Edit','edit-attendee:'+index,'quiet','Edit attendee: '+name)
        ]))}</div>`) : section('Guest list','',
        `<div class="cap-empty"><strong>No attendees yet</strong><p>Add visitors, hosts, or local attendees to start building the guest list.</p>${button('+ Add attendee','add-attendee','quiet')}</div>`));
  }

  function itinerary() {
    const cities = state.visit===0 ? itineraryCities : [];
    const cityIndex = cities.indexOf(state.city);
    const local = sessions.map((session,index)=>[session,index]).filter(([session])=>session[5]===state.city);
    return head('Visit itinerary','Locations & sessions','Build the visit itinerary before configuring support.',cityIndex>=0?button('+ Add session','add-session','primary'):'')
      + (state.visit===0 ? `<div class="cap-actions">${cities.map((city,index)=>filterButton(city,'city:'+index,cityIndex===index)).join('')}${button('+ Add location','add-itinerary-location')}</div>` : '')
      + (cityIndex<0 ? section('Your itinerary is empty','Add a location to start building your visit itinerary.','')
        : section(esc(state.city)+' itinerary',state.city==='Hyderabad'?'Towers 1 & 2 · Local coordinator: Neha Kapoor':'',
          `<div class="cap-list">${local.length ? local.map(([[name,date,time,people,room],index])=>
            row(esc(name),[time,people,room].filter(Boolean).map(esc).join(' · '),button('Configure services →','session:'+index,'quiet'),spot(esc(date.slice(0,2))))).join('')
            : '<p class="cap-sub">No sessions scheduled at this location.</p>'}</div>`));
  }
  function services() {
    if (state.visit !== 0) {
      const visit = visits[state.visit];
      return head('Visit services', 'Services', visit.name)
        + section('Service confirmation', visit.progress, `<div class="cap-list">${pill(visit.status,visit.tone)}</div>`);
    }
    const selectedSession = sessions[state.session];
    if (!selectedSession) {
      return head('Visit services','Services','Add a location and session before configuring support.',button('Open itinerary','sessions','primary'));
    }
    const [name,date,time,people,room,city,total] = selectedSession.map(esc);
    const missing = Number(!state.platform) + Number(!state.diet.trim());
    const card = (title, sub, tone, status, html) => `<section class="cap-panel"><div class="cap-split"><div><h2>${title}</h2><p class="cap-sub">${sub}</p></div>${pill(status,tone)}</div>${html ? `<div class="cap-list">${html}</div>`:''}</section>`;
    return (state.added ? '<div class="cap-alert cap-good" role="status"><strong>Executive meeting space added to your visit</strong><p>Room style, capacity and layout were prefilled for the leadership visit.</p></div>' : '')
      + head(city+' · '+date,name,[time,people,room].filter(Boolean).join(' · '),pill(missing?missing+' details required':'All details complete',missing?'warn':'good'))
      + (state.error&&missing?'<div class="cap-alert cap-error" role="alert"><strong>Complete the required service details to continue.</strong></div>':'')
      + `<div class="cap-layout cap-layout-alt">${section('Session summary','',`<dl class="cap-list"><div><dt class="cap-meta">When</dt><dd>${date} · ${time||'Time to be confirmed'}</dd></div><div><dt class="cap-meta">People</dt><dd>${people}</dd></div><div><dt class="cap-meta">Office</dt><dd>${city}</dd></div><div><dt class="cap-meta">Services</dt><dd>${total}</dd></div></dl><div class="cap-list">${button('Change session','sessions')}</div>`)}
      <div class="cap-stack">
      ${card(state.added?'Executive meeting space':'Meeting space',state.added?'Boardrooms for client and leadership discussions.':'Recommended from attendee count and session format.','good',state.added?'Added':'Confirmed',`<div class="cap-field-grid cap-three">${input('Room style','roomStyle',state.roomStyle??selectedSession[4])}${input('Capacity','capacity',state.capacity??'18 people')}${input('Layout','layout',state.layout??'Boardroom')}</div>`)}
      ${card('Technology support','AV readiness and collaboration support.',state.platform?'good':'warn',state.platform?'Details complete':'Information needed',`<div class="cap-field-grid cap-three">${input('Presentation setup','presentation',state.presentation??'Room display + clicker')}${select('Video platform','platform',state.platform,[['','Select platform'],['Microsoft Teams','Microsoft Teams'],['Zoom','Zoom'],['Webex','Webex']],state.error&&!state.platform?'Select a video platform.':'')}${input('On-site technician','technician',state.technician??'First 30 minutes')}</div><div class="cap-alert"><strong>Why we’re asking</strong><p>The technology team needs the video platform to confirm room compatibility and avoid a separate scoping call.</p></div>`)}
      ${card('In-room refreshments','Suggested because this session begins before 10:00 AM.',state.confirmedServices.has(refreshmentRequest)?'good':'',state.confirmedServices.has(refreshmentRequest)?'Confirmed':'Under review',`<div class="cap-field-grid cap-three">${input('Package','package',state.package??'Tea, coffee + light breakfast')}${input('Quantity','quantity',state.quantity??'15')}${input('Dietary requirements','diet',state.diet,'Add requirements',state.error&&!state.diet.trim()?'Enter the dietary requirements or specify none.':'')}</div>`)}
      ${card('Visitor access','Generated automatically from the visitor list.','good','Ready','<div class="cap-alert">13 visitor badges will be prepared.</div>')}
      <div class="cap-actions">${button('Save changes','save-services')}${button('Review final requirements →','validate','primary')}</div></div></div>`;
  }
  function review() {
    const v = visits[state.visit];
    const sent = state.visit===0&&state.sent;
    const complete = state.visit===2 || visitStatus(state.visit)==='Ready for visit';
    const missing = state.visit===0&&(!state.platform||!state.diet.trim());
    const ordered = ['Each service request is routed to its responsible team.','Teams confirm availability or ask questions inside Captivate.','You receive updates by email and in your visit workspace.','Important later changes reopen only the affected services.'];
    return (sent && !complete ? '<div class="cap-alert cap-good" role="status"><strong>Requirements sent successfully</strong><p>Your final requirements have been routed to eight service teams. Expected first response by 23 June 2026.</p></div>' : '')
      + head(complete?'Services confirmed':'Final review',complete?'No action needed':sent?'Requirements submitted':'Send requirements for confirmation',complete?'All service teams have confirmed availability for this visit.':'Service teams will confirm availability independently.')
      + (missing&&!sent? `<div class="cap-alert cap-warn"><strong>Complete service requirements</strong><p>Dietary details and the VC platform are required before sending.</p>${button('Review service details','validate','quiet')}</div>`:'')
      + `<div class="cap-layout"><div class="cap-stack">${section('Visit details',v.name,`<div class="cap-list">${row('Dates and locations',v.date+' · '+v.offices,pill(complete?'Confirmed':sent?'Submitted':missing?'Details required':'Ready to send',missing?'warn':'good'))}</div>`)}
      ${state.visit===0?section('Attendees','13 visitors · 8 internal attendees','')+itineraryCities.map(city=>section(esc(city),'',`<div class="cap-list">${sessions.filter(s=>s[5]===city).map(s=>row(esc(s[0]),esc(s[6]+' · '+s[3]),pill(complete?'Confirmed':sent?'Under review':missing?'Draft':'Ready',complete||(!sent&&!missing)?'good':''))).join('')}</div>`)).join(''):''}</div>
      ${section(complete?'Completion checklist':'What happens next','',`<div class="cap-list">${(complete?['Visit details','Attendees','Locations & sessions','Services confirmed']:ordered).map(s=>`<p>✓ &nbsp;${s}</p>`).join('')}${sent||complete?button('View visit status','overview'):missing||state.visit!==0?'':button('Send for service confirmation','send','primary')}${sent||complete||missing||state.visit!==0?'':'<p class="cap-meta">Expected first response by 23 Jun 2026</p>'}</div>`)}</div>`;
  }
  function operations() {
    if (params.get('state') === 'empty') {
      return head('Operations workspace','Coordinate visits across teams.','One queue for intake, assignment, SLA risk and unresolved service questions.')
        + metrics([[0,'Open visits','None need assignment'],[0,'SLA risks','None due within 12 hours'],[0,'Service questions','None waiting on requester'],['—','Within review target','No data in the last 30 days']])
        + `<div class="cap-layout">${section('No visits to coordinate yet','Planned visits appear here for coordination.','')}
          ${section('No visits to assign','Owner assignments appear here when a visit is in the queue.','')}</div>`;
    }
    return head('Operations workspace','Coordinate visits across teams.','One queue for intake, assignment, SLA risk and unresolved service questions.',button('Assign service owners','project:0','primary'))
      + '<div class="cap-alert cap-good"><strong>Same Captivate record</strong><p>Coordinators see every location, session and service while requesters see their next actions.</p></div>'
      + metrics([['12','Open visits','4 need assignment'],['3','SLA risks','Due within 12 hours'],['18','Service questions','7 waiting on requester'],['91%','Within review target','Last 30 days']])
      + `<div class="cap-layout">${section('Visit coordination queue','Sorted by SLA risk and readiness blockers',`<div class="cap-list">${visits.map((v,i)=>row(v.name,v.offices+' · '+v.date+' · '+v.id,button(i===2?'View':'Review','project:'+i),spot(i===2?'✓':'↗',i===2?'good':''))).join('')}</div>`)}
      ${section('Owner assignment',visits[0].name,`<div class="cap-list">${row('F&B','Lunch and dietary review.',pill(state.assigned?'Assigned':'Need owner',state.assigned?'good':'warn'))}${row('Technology','Rohit S. reviewing VC setup.',pill('Assigned','good'))}${row('Badging',state.requestedId?'ID request sent.':'1 profile missing ID.',pill('Waiting'))}${row('Spaces','Room capacity locked.',pill('Confirmed','good'))}</div>`)}</div>`;
  }
  function project() {
    const v = visits[state.visit];
    const done = state.visit===2;
    return '<div class="cap-project-back">'+button('← Visit coordination queue','operations','quiet')+'</div>'
      + head('Project review',v.name,v.id+' · '+v.offices+' · '+v.date,pill(done?'No action needed':'Action needed',done?'good':'warn'))
      + (done?'<div class="cap-alert cap-good"><strong>You’re all set for this visit</strong><p>All service owners are assigned and no readiness blockers remain.</p></div>':'<div class="cap-alert cap-warn"><strong>Readiness blockers</strong><p>Review the service owner assignment and visitor access before the visit.</p></div>')
      + `<div class="cap-layout"><div class="cap-stack">${section(done?'Readiness checks complete':'Readiness blockers','',`<div class="cap-list">${row(done||state.assigned?'F&B owner assigned':'F&B owner not assigned','Lunch and dietary review.',done||state.assigned?pill('Assigned','good'):button('Assign owner','assign','primary'))}${row(done?'Visitor ID received':state.requestedId?'Visitor ID requested':'Visitor ID missing','Identification is required for badging.',done?pill('Complete','good'):state.requestedId?pill('Waiting'):button('Request visitor ID','request-id'))}</div>`)}
      ${section('Service readiness','Services that have updates for this visit.',`<div class="cap-list">${table(['Service','Status','Latest update'],[
        ['F&B',pill(done||state.assigned?'Assigned':'Need owner',done||state.assigned?'good':'warn'),'Lunch and dietary review.'],
        ['Technology',pill('Assigned','good'),'Rohit S. reviewing VC setup.'],
        ['Badging',pill(done?'Complete':'Waiting',done?'good':''),done?'All required visitor IDs are on file.':state.requestedId?'ID request sent.':'1 profile missing ID.'],
        ['Spaces',pill('Confirmed','good'),'Room capacity locked.']
      ])}</div>`)}</div>
      ${section('Visit at a glance',v.offices,`<div class="cap-list">${row('Visit dates',v.date)}${row('Owner assignment',state.visit===0?(state.assigned?'7 of 8 owners':'6 of 8 owners'):done?'6 of 6 owners':'4 of 5 owners')}</div>`)}</div>`;
  }
  function queue() {
    return head('F&B service owner workspace','Review assigned food and hospitality requests.','Only the details needed by this service team are shown, with visit context kept nearby.')
      + metrics([['7','Assigned requests','3 due today'],['2','Need clarification','Requester action pending'],['5','Confirmed this week','All within lead time'],['1','Change impact','Lunch time changed']])
      + `<div class="cap-layout">${section('My service queue','Food and hospitality requests across active visits.',`<div class="cap-list">
      ${row('Hosted leadership lunch','Dell Technologies · Hyderabad · 22 attendees · 5 business days',button(state.question?'View question':'Ask question','ask'),spot('?','warn'))}
      ${row('In-room refreshments','Dell Technologies · 05 Jul · 15 attendees · 2 business days',state.confirmedServices.has(refreshmentRequest)?pill('Confirmed','good'):button('Confirm','confirm:'+refreshmentRequest,'primary'),spot('↗'))}
      ${row('Working lunch','ABC Technologies · Mumbai · 16 attendees',pill('Ready','good'),spot('✓','good'))}</div>`)}
      ${section('Dependency check','How attendee changes affect F&B work.',`<div class="cap-list"><div class="cap-alert"><strong>22 lunch guests</strong><p>Dietary requirements still need requester confirmation.</p></div><div class="cap-alert"><strong>1 attendee missing ID</strong><p>The final guest count may affect meal quantity.</p></div><div class="cap-alert"><strong>Lunch moved by 30 minutes</strong><p>Revalidation is required for catering and the experience host.</p></div></div>`)}</div>`
      + (state.sent ? section('Team confirmations',
        visits[0].name+' · '+state.confirmedServices.size+' of '+serviceRequests.length+' confirmed',
        `<div class="cap-list">${serviceRequests.map(({name,team},i) => row(name,team,
          state.confirmedServices.has(i) ? pill('Confirmed','good') : button('Confirm '+name,'confirm:'+i))).join('')}</div>`) : '');
  }
  const adminServices = [
    ['Boardroom booking','Meeting spaces','Facilities','5 days','Active'],
    ['Video conferencing bridge','Technology','Meera Iyer','3 days','Active'],
    ['Visitor badges and guest access','Visitor access','Security desk','2 days','Active'],
    ['Hosted lunch','Food & refreshments','Kiran Das','7 days','Active'],
    ['Presentation creation','Before & after visit','Content team','4 days','Active'],
    ['Video capture and editing','Before & after visit','Media team','10 days','Active'],
    ['Interpreter booking','Visitor access','Unassigned','5 days','Draft']
  ];
  const adminLocations = [
    {name:'Hyderabad — Towers 1 & 2', city:'Hyderabad', spaces:4, capacity:180, readiness:'Ready', status:'Active'},
    {name:'Bengaluru — Vista', city:'Bengaluru', spaces:3, capacity:140, readiness:'Ready', status:'Active'},
    {name:'Pune — Campus A', city:'Pune', spaces:2, capacity:80, readiness:'Owner missing: Food', status:'Active'},
    {name:'Chennai — Tower 3', city:'Chennai', spaces:2, capacity:60, readiness:'Draft', status:'Inactive'}
  ];
  const adminPeople = [
    {name:'Priya Rao', role:'Coordinator', services:'', locations:'All locations', status:'Active'},
    {name:'Ramesh S.', role:'Requester', services:'', locations:'Hyderabad, Bengaluru', status:'Active'},
    {name:'Kiran Das', role:'Service owner', services:'Food & refreshments', locations:'Hyderabad', status:'Active'},
    {name:'Meera Iyer', role:'Service owner', services:'Technology', locations:'Hyderabad, Bengaluru', status:'Active'}
  ];
  const accessCards = [
    ['Requester',41,'Create visit requests and select services'],
    ['Coordinator',5,'Assign services'],
    ['Service owner',16,'Confirm availability'],
    ['Admin',3,'Manage people, locations and services']
  ];
  const adminFeedback = () => state.adminMessage
    ? `<div class="cap-alert cap-good" role="status">${esc(state.adminMessage)}</div>` : '';
  function adminServiceLibrary() {
    const [name, category, owner, days] = adminServices[state.adminRow];
    return head('Proposed','Service library','Services requesters can choose, who owns each one, and how far ahead it must be requested.',button('Add service','admin-add-service','primary'))
      + adminFeedback()
      + `<div class="cap-layout"><section class="cap-panel"><h2>Services</h2><div class="cap-list">${table(['Service','Category','Owner','Lead time','Status'],adminServices.map(([n,c,o,d,s],i)=>[button(esc(n),'admin-row:'+i,'quiet'),esc(c),esc(o),esc(d),pill(s,s==='Active'?'good':'')]))}</div></section>
      ${section('Edit service',esc(name),`<div class="cap-list">
        ${input('Name','adminName',state.adminName??name)}${input('Category','adminCategory',state.adminCategory??category)}${input('Owner','adminOwner',state.adminOwner??owner)}${input('Lead time','adminDays',state.adminDays??days)}
        <div class="cap-alert cap-warn"><strong>Proposed: changes trigger reconfirmation</strong><p>If the owner or lead time changes, visits using this service return to Pending for the owner. To validate.</p></div>
        <div class="cap-actions">${button('Save changes','save-admin','primary')}${button('Cancel','reset-admin')}</div>
        ${state.adminSaved?'<p role="status">Service changes saved in this mock.</p>':''}
        </div>`)}</div>`;
  }
  function adminPage() {
    const placeholder = '<div class="cap-alert"><strong>Illustrative</strong> · The figures on this screen are placeholders.</div>';
    switch(state.admin) {
      case 'Visits':
        return head('Proposed','Visit history','Past and upcoming visits across locations.',button('Export CSV','export-visits','primary')) + placeholder
          + metrics([['128','Visits in period','Last 12 months'],['94%','Completed','Share that ran as planned'],['1.3','Reconfirmations per visit','Services returned to pending'],['Dietary details','Most reconfirmed service','Food & refreshments']])
          + section('Visits','',table(['Visit','Location','Dates','Outcome'],visits.map(v=>[v.id+' · '+v.name,v.offices,v.date,'Upcoming'])));
      case 'Locations': {
        const activeLocations = adminLocations.filter(location => location.status==='Active');
        const spaces = activeLocations.reduce((sum,location) => sum+location.spaces,0);
        const citiesReady = new Set(activeLocations.filter(location => location.readiness==='Ready').map(location => location.city)).size;
        return head('Proposed','Locations','Places visitors can be hosted, the spaces in each, and which services cover them.',button('Add location','admin-add-location','primary'))
          + adminFeedback()
          + metrics([[activeLocations.length,'Active locations',citiesReady+' cities with hosting ready'],[spaces,'Bookable spaces','Across active locations'],['1','Services without owner','Food & refreshments in Pune'],['3','Upcoming visits','Next visit starts 5 Jul 2026']])
          + section('Hosting locations','',table(['Location','City','Spaces','Capacity','Readiness','Status','Actions'],
            adminLocations.map((location,index) => [
              esc(location.name),esc(location.city),location.spaces,location.capacity,
              pill(esc(location.readiness),location.readiness==='Ready'?'good':location.readiness==='Draft'?'':'warn'),
              pill(location.status,location.status==='Active'?'good':''),
              button('Edit location','admin-edit-location:'+index,'quiet','Edit location: '+location.name)
            ])));
      }
      case 'Access':
        return head('Proposed','Access management','Decide who can act as a requester, coordinator, or service owner.',button('Add person','admin-add-person','primary'))
          + adminFeedback()
          + metrics(accessCards.map(([role,additional,description])=>[
            additional+adminPeople.filter(person=>person.role===role&&person.status==='Active').length,role,description
          ]))
          + section('People','',table(['Person','Role','Owns services','Locations','Status','Actions'],
            adminPeople.map((person,index)=>[
              esc(person.name),esc(person.role),esc(person.services||'None'),esc(person.locations),
              pill(person.status,person.status==='Active'?'good':''),
              button('Edit access','admin-edit-person:'+index,'quiet','Edit access: '+person.name)
            ])));
      default:
        return head('Proposed','Performance','How the shared platform is working across service teams.') + placeholder
          + metrics([['6.5','Median days to confirm all services','Target to agree with stakeholders'],['71%','First-pass confirmation','Confirmed without reconfirmation'],['18','Reconfirmations per 100 services','Mostly from changed sessions'],['1.8 days','Median owner response time','From assignment to confirmation']])
          + section('Services with most reconfirmations','Placeholder values',`<div class="cap-list">${[['Dietary details',14],['VC platform',9],['Visitor badge list',7],['Presentation files',4]].map(([t,n])=>`<div class="cap-mini"><strong>${t} · ${n}</strong><progress aria-label="${t} reconfirmations" value="${n}" max="14"></progress></div>`).join('')}</div>`);
    }
  }
  const catalog = [
    ['Executive meeting space','Spaces','Boardrooms and collaboration spaces configured for client and leadership discussions.',2,'All major offices'],
    ['AV and collaboration support','Technology','Room readiness, video conferencing, presentation equipment and on-site support.',2,'All major offices'],
    ['Hosted leadership lunch','Food & refreshments','A curated dining experience with dietary planning and executive hosting support.',5,'Hyderabad, Bengaluru'],
    ['Visitor badging','Visitor access','Pre-arrival registration, security coordination and prepared badges.',2,'All offices'],
    ['Innovation studio showcase','Experience design','A facilitated capability showcase tailored to the client’s priorities.',5,'Hyderabad, Bengaluru'],
    ['In-room refreshments','Food & refreshments','Tea, coffee and light refreshments timed to the session schedule.',2,'All major offices']
  ];
  function library() {
    const categories = ['All services','Spaces','Technology','Visitor access','Food & refreshments','Experience design'];
    const query=state.catalogQuery.trim().toLowerCase();
    const items = catalog.filter(([name,category,description])=>
      (state.catalog==='All services'||category===state.catalog) &&
      (!query || `${name} ${category} ${description}`.toLowerCase().includes(query)));

    return head('Plan with confidence','Explore services for memorable client visits','Understand what each service includes, where it is available and how early to request it.')
      + `<form id="cap-catalog-search" class="cap-search" role="search">
        <label class="cap-field">Search services<input type="search" name="query" value="${esc(state.catalogQuery)}" placeholder="Search rooms, catering, technology…"></label>
        <button type="submit" class="cap-button cap-primary">Search</button>
      </form>
      <div class="cap-split"><div class="cap-actions">${categories.map(c=>filterButton(c,'category:'+c,c===state.catalog)).join('')}</div>
      <span class="cap-meta">${items.length} ${items.length===1?'service':'services'}</span></div>
      <div class="cap-field-grid">
        ${items.map(([n,c,d,t,a])=>section(n,d,`<div class="cap-list">${pill(c)}<p><strong>Lead time</strong> · ${t} business days<br><strong>Available in</strong> · ${a}</p>${button('View details','catalog-details:'+catalog.findIndex(item=>item[0]===n))} ${n===catalog[0][0]?button('Add to visit','add-space','primary'):''}</div>`)).join('')}
      </div>${items.length?'':'<p role="status">No services match your search.</p>'}`;
  }
  function help() {
    return head('Captivate support','How can we help?','Find clear answers, resolve visit tasks and contact the right team.')
      + section('Help for your active visit',visits[0].name,`<div class="cap-list">
      ${row('Video platform and dietary information','Complete service details to send final requirements.',button('Complete service details →','diet','quiet'))}
      ${row('Resolve badge information','One visitor profile is incomplete.',button('Open visit workspace →','guest','quiet'))}
      ${row('Answer technology team','A focused clarification is waiting.',button('Open conversation','conversation','quiet'))}</div>`)
      + section('Popular guides','Answers that prevent extra calls',`<div class="cap-list"><details class="cap-item"><summary>What happens after preliminary submission?</summary><p>The coordination team reviews your visit. You can add attendees, sessions and service details in the workspace.</p></details><details class="cap-item"><summary>When is a service actually confirmed?</summary><p>Each service team confirms availability independently. Track their responses in your visit overview.</p></details></div>`);
  }
  const pages = {home:dashboard,plan,overview,attendees,sessions:itinerary,services,review,operations,project,queue,'admin-services':adminServiceLibrary,admin:adminPage,library,help};
  const displayName = {'admin-services':'Service library',plan:'Plan a visit',library:'Service library',help:'Help'};
  const aliases = {dashboard:'home', 'new-request':'plan', workspace:'overview'};
  const roleRoutes = {requester:'Requester',coordinator:'Coordinator',service:'Service owner',admin:'Admin'};
  function readRoute() {
    const query = new URLSearchParams(location.search);
    state.role = Object.hasOwn(roleRoutes,query.get('role')) ? roleRoutes[query.get('role')] : 'Requester';
    const requested = query.get('screen');
    const page = Object.hasOwn(aliases,requested) ? aliases[requested] : requested;
    state.page = Object.hasOwn(pages,page) ? page : roles[state.role][0];
    const visitIndex = visits.findIndex(visit=>visit.id===query.get('visit'));
    state.visit = visitIndex>=0 ? visitIndex : 0;
    const sessionIndex = Number(query.get('session'));
    state.session = Number.isInteger(sessionIndex)&&sessions[sessionIndex] ? sessionIndex : 0;
    const adminPage = query.get('view');
    if (['Visits','Locations','Access','Performance'].includes(adminPage)) state.admin=adminPage;
    if (query.get('state')==='error' && ['services','review'].includes(state.page)) state.error=true;
  }
  function writeRoute() {
    const url = new URL(location.href);
    const roleRoute = Object.keys(roleRoutes).find(key=>roleRoutes[key]===state.role);
    url.searchParams.set('role',roleRoute);
    url.searchParams.set('screen',state.page);
    if (state.page==='project'||tabs.some(([p])=>p===state.page)) url.searchParams.set('visit',visits[state.visit].id);
    else url.searchParams.delete('visit');
    if (state.page==='services'&&state.session) url.searchParams.set('session',state.session);
    else url.searchParams.delete('session');
    if (state.page==='admin') url.searchParams.set('view',state.admin);
    else url.searchParams.delete('view');
    if (url.href!==location.href) history.pushState(null,'',url);
  }
  function render() {
    const [landing,initials,landingName] = roles[state.role];
    const admin = state.role==='Admin';
    root.querySelector('#cap-avatar').textContent=initials;
    persona.value = state.role;
    const items = admin ? [['admin:Visits','Visits'],['admin:Locations','Locations'],[landing,landingName],['admin:Access','Access'],['admin:Performance','Performance']]
      : [[landing,landingName],...(state.role==='Requester' ? ['plan','library','help'].map(page=>[page,displayName[page]]) : [])];
    const active = state.page==='admin'?'admin:'+state.admin
      : state.page==='project'?'operations'
      : tabs.some(([page])=>state.page===page)?landing:state.page;
    navigation.innerHTML=items.map(([action,label])=>`<button type="button" class="cap-navitem cursor-interaction" data-action="${action}" ${active===action?'aria-current="page"':''}>${label}</button>`).join('');
    const content = pages[state.page]();
    main.innerHTML = tabs.some(([p])=>p===state.page)
      ? visitHeader()+`<div class="cap-stack" role="tabpanel" id="cap-workspace" aria-labelledby="cap-tab-${state.page}">${content}</div>`
      : content;
    updateTableScroll();
  }

  function updateTableScroll() {
    for (const scroller of main.querySelectorAll('.cap-table-scroll')) {
      const overflow = scroller.scrollWidth > scroller.clientWidth;
      if (overflow) {
        const title = scroller.closest('section')?.querySelector('h2')?.textContent || 'Data';
        scroller.tabIndex = 0;
        scroller.setAttribute('role','region');
        scroller.setAttribute('aria-label',title+' table, scroll horizontally');
      } else {
        for (const attribute of ['tabindex','role','aria-label']) scroller.removeAttribute(attribute);
      }
    }
  }

  function go(page, focus = true) {
    const control = document.activeElement?.closest('button[data-action]');
    const previousAction = control?.dataset.action;
    state.page=page;
    writeRoute();
    render();
    if (focus) {
      window.scrollTo({top:0});
      const heading = main.querySelector('h1');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    } else if (previousAction) {
      root.querySelector(`button[data-action="${CSS.escape(previousAction)}"]`)?.focus({preventScroll:true});
    }
  }
  function setTheme(mode) {
    root.dataset.theme=mode;
    const dark = mode==='dark';
    theme.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
    theme.title=theme.getAttribute('aria-label');
    theme.innerHTML=dark?icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'):icon('<path d="M20 15.3A8.5 8.5 0 0 1 8.7 4 8.5 8.5 0 1 0 20 15.3Z"/>');
  }
  const setRequester = () => {state.role='Requester';state.visit=0;state.session=0};
  function openDialog(label,title,body,actions) {
    dialog.innerHTML=`<div class="cap-stack"><div class="cap-split"><span class="cap-eyebrow">${label}</span>${button('Close','close')}</div><h2 id="cap-dialog-title">${title}</h2>${body}<div class="cap-actions">${actions}</div></div>`;
    dialog.showModal();
  }
  function recordForm(page, title, submitLabel, fields, onSave) {
    openDialog(page,title,`<form id="cap-admin-form" class="cap-list">${fields}</form>`,
      button('Cancel','close')+`<button type="button" data-admin-save class="cap-button cap-primary cursor-interaction">${submitLabel}</button>`);
    const form = dialog.querySelector('form');
    const save = () => {
      if (!form.reportValidity()) return;
      const values = Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
      state.adminMessage = onSave(values) ?? '';
      dialog.close();
      go(state.page,false);
      announce(state.adminMessage || 'Changes saved.');
    };
    dialog.querySelector('[data-admin-save]').addEventListener('click',save);
    form.addEventListener('submit',event=>event.preventDefault());
    form.addEventListener('keydown',event=>{
      if (event.key!=='Enter' || event.isComposing || event.target.tagName!=='INPUT') return;
      event.preventDefault();
      save();
    });
    form.querySelector('input,select').focus();
  }

  function adminInput(label, name, value, type='text', required=true) {
    const rules = type==='number' ? 'min="0" step="1"' : 'pattern=".*[^ ]+.*"';
    return `<label class="cap-field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${rules} ${required?'required':''}></label>`;
  }

  function adminSelect(label, name, value, options) {
    return `<label class="cap-field">${label}<select name="${name}">${options.map(option=>
      `<option${option===value?' selected':''}>${esc(option)}</option>`).join('')}</select></label>`;
  }

  function locationForm(index) {
    const existing = adminLocations[index];
    const location = existing ?? {name:'',city:'',spaces:'',capacity:'',readiness:'Draft',status:'Inactive'};
    const readiness = [...new Set(['Draft','Ready','Owner missing: Food',location.readiness])];
    recordForm('Locations',existing?'Edit location':'Add location',existing?'Save changes':'Add location',
      adminInput('Location name','name',location.name)
      + adminInput('City','city',location.city)
      + `<div class="cap-field-grid">${adminInput('Bookable spaces','spaces',location.spaces,'number')}${adminInput('Capacity','capacity',location.capacity,'number')}</div>`
      + adminSelect('Readiness','readiness',location.readiness,readiness)
      + adminSelect('Status','status',location.status,['Active','Inactive']),
      values=>{
        const next = {...values,spaces:Number(values.spaces),capacity:Number(values.capacity)};
        if (existing) adminLocations[index]=next;
        else adminLocations.push(next);
        return existing?'Location updated.':'Location added.';
      });
  }

  function personForm(index) {
    const existing = adminPeople[index];
    const person = existing ?? {name:'',role:'Requester',services:'',locations:'All locations',status:'Active'};
    recordForm('Access management',existing?'Edit access':'Add person',existing?'Save access':'Add person',
      adminInput('Full name','name',person.name)
      + adminSelect('Role','role',person.role,Object.keys(roles))
      + adminInput('Locations','locations',person.locations)
      + adminInput('Owned services (optional)','services',person.services,'text',false)
      + adminSelect('Access status','status',person.status,['Active','Inactive']),
      values=>{
        const next = {...values,services:values.role==='Service owner'?values.services:''};
        if (existing) adminPeople[index]=next;
        else adminPeople.push(next);
        return existing?'Access updated.':'Person added.';
      });
  }

  function addServiceForm() {
    recordForm('Service library','Add service','Add service',
      adminInput('Service name','name','')
      + adminSelect('Category','category','Meeting spaces',['Meeting spaces','Technology','Visitor access','Food & refreshments','Before & after visit'])
      + adminInput('Owner (optional)','owner','','text',false)
      + adminInput('Lead time in days','days','','number')
      + adminSelect('Status','status','Draft',['Active','Draft']),
      ({name,category,owner,days,status})=>{
        adminServices.push([name,category,owner||'Unassigned',`${days} ${days==='1'?'day':'days'}`,status]);
        state.adminRow=adminServices.length-1;
        resetAdmin();
        return 'Service added.';
      });
  }

  function attendeeForm(index) {
    const people=visitRosters[state.visit];
    const existing=people[index];
    const [name,role,type,attending,status]=existing??['','','Client visitor','All sessions','ID detail needed'];
    recordForm('Attendees',existing?'Edit attendee':'Add attendee',existing?'Save changes':'Add attendee',
      adminInput('Full name','name',name)
      + adminInput('Title (optional)','role',role,'text',false)
      + adminSelect('Type','type',type,['Client visitor','Executive host','Visit organiser','Local attendee'])
      + adminInput('Attending','attending',attending)
      + adminSelect('Access readiness','status',status,['ID detail needed','Complete','Internal']),
      details=>{
        const person=[details.name,details.role,details.type,details.attending,details.status];
        if (existing) people[index]=person;
        else people.push(person);
      });
  }

  function activity(title, desc) {
    state.activity.unshift([title,desc,'Just now']);
  }
  const adminFields = ['adminName','adminCategory','adminOwner','adminDays'];
  function resetAdmin() {
    for(const key of adminFields) delete state[key];
    state.adminSaved=false;
  }
  function showRequiredError(field, id, message) {
    let error = document.getElementById(id);
    if (!error) {
      error = document.createElement('small');
      error.id = id;
      field.after(error);
    }
    error.textContent = message;
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby',id);
    field.focus();
    if (!dialog.open) announce(message);
  }

  const actions = {
    diet() {setRequester();go('services')},
    guest() {setRequester();go('attendees')},
    close() {dialog.close()},
    create() {
      if (!state.draft.client.trim()) {
        showRequiredError(main.querySelector('[data-key="draft.client"]'),'cap-client-error','Enter the client organisation.');
        return;
      }
      if (!state.draft.objective.trim()) {
        showRequiredError(main.querySelector('[data-key="draft.objective"]'),'cap-objective-error','Enter a visit objective.');
        return;
      }
      openDialog('Preliminary request','Create the visit workspace?',
        '<p>This sends the basic visit information to the coordination team.</p><div class="cap-alert cap-warn"><strong>Not yet confirmed</strong><p>No individual service is reserved until its service team reviews it.</p></div>',
        button('Go back','close')+button('Create workspace','created','primary'));
    },
    created() {
      dialog.close();
      setRequester();
      state.created=true;
      activity('Preliminary request received',state.draft.client+' · '+state.draft.type);
      go('overview');
    },
    details() {
      openDialog('Preliminary visit details','About the visit',
        `<div class="cap-stack"><strong>${esc(state.draft.client)}</strong><p>${esc(state.draft.type)} · ${esc(state.draft.area)}</p><p>${esc(state.draft.sponsor)}</p><p>${esc(state.draft.objective)}</p></div>`,button('Done','close','primary'));
    },
    conversation() {
      openDialog('Recent activity','Visit conversation',
        `<div class="cap-stack">${[...state.activity,...firstActivity.slice(0,1)].map(([title,desc])=>row(title,esc(desc))).join('')}</div>`,button('Done','close','primary'));
    },
    validate() {
      if(state.platform && state.diet.trim()) {
        state.error=false;
        go('review');
      } else {
        state.error=true;
        go('services',false);
        main.querySelector('[aria-invalid=true]')?.focus();
      }
    },
    'save-services'() {
      const old = main.querySelector('[data-cap-saved]');
      if(old) return;
      const note = document.createElement('p');
      note.setAttribute('role','status');
      note.dataset.capSaved='';
      note.textContent='Changes saved.';
      main.querySelector('.cap-actions:last-child')?.append(note);
    },
    send() {
      if(!state.platform||!state.diet.trim()) return actions.validate();
      state.sent=true;
      activity('Final requirements submitted','Your requirements were routed to eight service teams.');
      go('review');
      announce('Requirements sent successfully.');
    },
    assign() {
      state.assigned=true;
      if(state.visit===0) activity('F&B owner assigned','Kiran Das will review lunch and dietary requirements.');
      go('project');
    },
    'request-id'() {
      state.requestedId=true;
      if(state.visit===0) activity('Visitor identification requested','One guest profile needs identification details for badging.');
      go('project');
    },
    ask() {
      if(state.question) return actions.conversation();
      openDialog('Service owner action','Ask a focused question',
        '<p>This question appears in the requester workspace and stays attached to the service.</p><label class="cap-field"><span id="cap-question-label">Question</span><textarea rows="3" id="cap-question" aria-labelledby="cap-question-label" required>Can you confirm dietary restrictions for the 22 lunch attendees?</textarea></label>',
        button('Cancel','close')+button('Send question','send-question','primary'));
    },
    'send-question'() {
      const field=dialog.querySelector('#cap-question');
      const question=field.value.trim();
      if (!question) {
        showRequiredError(field,'cap-question-error','Enter a question for the requester.');
        return;
      }
      dialog.close();
      state.question=true;
      activity('F&B team asked a question',question);
      go('queue');
    },
    'catalog-add'() {
      dialog.close();
      actions['add-space']();
    },
    'add-space'() {
      openDialog('Add service','Choose a visit',
        '<p>Select where this service should be configured.</p>'+row(visits[0].name,visits[0].date+' · '+visits[0].offices,button('Select →','added-space','primary')),
        button('Cancel','close'));
    },
    'added-space'() {
      dialog.close();
      setRequester();
      state.added=true;
      go('services');
    },
    'add-attendee'() {attendeeForm()},
    'add-itinerary-location'() {
      const options=adminLocations.filter(location=>location.status==='Active'&&!itineraryCities.includes(location.city)).map(location=>location.city);
      if (!options.length) {
        openDialog('Visit itinerary','Add location','<p>All available locations are already included.</p>',button('Done','close'));
        return;
      }
      recordForm('Visit itinerary','Add location','Add location',adminSelect('City','city',options[0],options),({city})=>{
        itineraryCities.push(city);
        state.city=city;
      });
    },
    'add-session'() {
      recordForm('Visit itinerary','Add session','Add session',
        adminInput('Session name','name','')
        + adminInput('Date','date','','date')
        + adminInput('Start time','time','','time')
        + adminInput('Attendees','people','','number')
        + adminInput('Room','room',''),
        ({name,date,time,people,room})=>{
          const displayDate=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',timeZone:'UTC'}).format(new Date(date));
          sessions.push([name,displayDate,time,people+' attendees',room,state.city,'0 services']);
        });
    },
    'admin-add-location'() {locationForm()},
    'admin-add-person'() {personForm()},
    'export-visits'() {
      const rows=[['Visit','ID','Locations','Date','Status'],...visits.map((visit,index)=>[
        visit.name,visit.id,visit.offices,visit.date,visitStatus(index)
      ])];
      const csv=rows.map(row=>row.map(field=>'"'+String(field).replaceAll('"','""')+'"').join(',')).join('\r\n');
      const link=document.createElement('a');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      link.href=url;
      link.download='captivate-illustrative-visit-history.csv';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    },
    'admin-add-service'() {addServiceForm()},
    'save-admin'() {
      const values=adminServices[state.adminRow];
      adminFields.forEach((key,i)=>{values[i]=state[key]??values[i]});
      state.adminSaved=true;
      go('admin-services',false);
      announce('Service changes saved.');
    },
    'reset-admin'() {resetAdmin();go('admin-services',false)}
  };
  const selectors = {
    confirm(value) {
      const index = Number(value);
      const request = serviceRequests[index];
      if (!request || state.confirmedServices.has(index)) return;
      openDialog('Service confirmation','Confirm service availability',
        `<p>The requester and coordinator will see this service move to confirmed.</p><div class="cap-alert">${request.name} · ${request.team}</div>`,
        button('Cancel','close')+button('Confirm service','confirmed:'+index,'primary'));
    },
    confirmed(value) {
      const index = Number(value);
      const request = serviceRequests[index];
      if (!request || state.confirmedServices.has(index)) return;
      dialog.close();
      state.confirmedServices.add(index);
      activity(request.name+' confirmed',request.team+' · Dell Technologies leadership visit');
      go('queue');
    },
    visit(value) {state.visit=Number(value);state.session=0;go('overview')},
    project(value) {state.visit=Number(value);go('project')},
    city(value) {state.city=itineraryCities[Number(value)];go('sessions',false)},
    session(value) {state.session=Number(value);go('services')},
    category(value) {state.catalog=value;go('library',false)},
    'catalog-details'(value) {
      const [name,category,description,lead,office]=catalog[Number(value)];
      openDialog(category,name,`<p>${description}</p><p><strong>Lead time</strong> · ${lead} business days</p><p><strong>Available in</strong> · ${office}</p>`,
        button('Close details','close')+(name===catalog[0][0]?button('Add to visit','catalog-add','primary'):''));
    },
    'edit-attendee'(value) {attendeeForm(Number(value))},
    'admin-edit-location'(value) {locationForm(Number(value))},
    'admin-edit-person'(value) {personForm(Number(value))},
    admin(value) {state.admin=value;go('admin')},
    'admin-row'(value) {state.adminRow=Number(value);resetAdmin();go('admin-services',false)}
  };
  root.addEventListener('input',event=>{
    const field=event.target;
    if (!field.matches('[aria-invalid="true"]') || !field.value.trim()) return;
    const errorId=field.getAttribute('aria-describedby');
    if (errorId) document.getElementById(errorId)?.remove();
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  });

  root.addEventListener('click',event=>{
    const control=event.target.closest('button[data-action]');
    if(!control) return;
    const [action,value]=control.dataset.action.split(':');
    if (action!=='close' && (Object.hasOwn(pages,action) || action==='admin' || action==='admin-row' || action==='save-admin' || action==='reset-admin')) {
      state.adminMessage='';
    }
    if(Object.hasOwn(selectors,action)) selectors[action](value);
    else if(Object.hasOwn(actions,action)) actions[action]();
    else if(Object.hasOwn(pages,action)) go(action,control.getAttribute('role')!=='tab');
    if(control.getAttribute('role')==='tab') main.querySelector('#cap-tab-'+state.page)?.focus();
  });
  main.addEventListener('keydown',event=>{
    if(event.target.getAttribute('role')!=='tab') return;
    const i=tabs.findIndex(([page])=>page===state.page);
    const keys={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    const [page]=tabs[keys[event.key]];
    go(page,false);
    main.querySelector('#cap-tab-'+page)?.focus();
  });
  main.addEventListener('submit',event=>{
    if (event.target.id!=='cap-catalog-search') return;
    event.preventDefault();
    state.catalogQuery=event.target.elements.query.value;
    go('library',false);
    main.querySelector('#cap-catalog-search input')?.focus({preventScroll:true});
    announce(main.querySelector('.cap-split > .cap-meta').textContent);
  });
  main.addEventListener('input',event=>{
    const key=event.target.dataset.key;
    if(!key) return;
    if(key.startsWith('draft.')) state.draft[key.slice(6)]=event.target.value;
    else state[key]=event.target.value;
  });
  persona.addEventListener('change',()=>{
    state.role=persona.value;
    state.adminMessage='';
    go(roles[state.role][0],false);
    announce(state.role+' workspace. '+main.querySelector('h1').textContent);
  });
  theme.addEventListener('click',()=>{
    const mode=root.dataset.theme==='dark'?'light':'dark';
    setTheme(mode);
    try {localStorage.setItem('captivate-review-theme',mode)} catch {}
  });
  const systemDark=matchMedia('(prefers-color-scheme: dark)').matches;
  let savedTheme;
  try {savedTheme=localStorage.getItem('captivate-review-theme')} catch {}
  setTheme(savedTheme==='dark'||savedTheme==='light'?savedTheme:systemDark?'dark':'light');
  readRoute();
  render();
  window.addEventListener('resize',updateTableScroll);
  document.fonts.ready.then(updateTableScroll);
  window.addEventListener('popstate',()=>{
    if (dialog.open) dialog.close();
    readRoute();
    render();
  });

})();
