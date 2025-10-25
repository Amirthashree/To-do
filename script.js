// Simple To-Do app JS (localStorage based)
(() => {
  // storage keys
  const KEY_USER = 'todoUser_v1';
  const KEY_TASKS = 'todoTasks_v1';
  const KEY_SETTINGS = 'todoSettings_v1';

  // elements
  const loginPage = document.getElementById('login-page');
  const homePage = document.getElementById('home-page');
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('username');
  const emailInput = document.getElementById('email');

  const greetingText = document.getElementById('greeting-text');
  const mascotName = document.getElementById('mascot-name');

  const avatar = document.getElementById('avatar');
  const profilePopup = document.getElementById('profile-popup');
  const popupUsername = document.getElementById('popup-username');
  const popupEmail = document.getElementById('popup-email');
  const bigAvatar = document.getElementById('big-avatar');
  const logoutBtn = document.getElementById('logout-btn');

  const taskForm = document.getElementById('task-form');
  const titleInput = document.getElementById('task-title');
  const dueInput = document.getElementById('task-due');
  const tasksList = document.getElementById('tasks-list');

  const tabs = document.querySelectorAll('.tab');
  const searchInput = document.getElementById('search-input');

  const navButtons = document.querySelectorAll('.nav-btn');
  const settingsPanel = document.getElementById('settings-panel');
  const settingsPanelToggle = document.getElementById('notify-toggle');

  // state
  let currentView = 'all'; // all | pending | completed
  let user = null;
  let tasks = [];
  let settings = { notifications: true };

  // helpers
  function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,6) }
  function todayISO(){ return new Date().toISOString().slice(0,10) }

  // storage
  function loadState(){
    try{
      const u = localStorage.getItem(KEY_USER);
      user = u ? JSON.parse(u) : null;
      const t = localStorage.getItem(KEY_TASKS);
      tasks = t ? JSON.parse(t) : [];
      const s = localStorage.getItem(KEY_SETTINGS);
      settings = s ? JSON.parse(s) : { notifications: true };
    }catch(e){
      console.error('load state',e);
    }
  }
  function saveUser(){ localStorage.setItem(KEY_USER, JSON.stringify(user || null)); }
  function saveTasks(){ localStorage.setItem(KEY_TASKS, JSON.stringify(tasks || [])); }
  function saveSettings(){ localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings || {})); }

  // UI
  function showLogin(){ loginPage.classList.add('active'); homePage.classList.remove('active'); }
  function showHome(){ loginPage.classList.remove('active'); homePage.classList.add('active'); }

  function applyUserToUI(){
    if(!user) return;
    greetingText.textContent = `Hello, ${user.name}`;
    mascotName.textContent = user.name.split(' ')[0] || user.name;
    popupUsername.textContent = user.name;
    popupEmail.textContent = user.email;
    const initial = (user.name[0] || 'U').toUpperCase();
    avatar.textContent = initial;
    bigAvatar.textContent = initial;
    document.getElementById('mascot-name').textContent = user.name.split(' ')[0] || user.name;
  }

  // render tasks based on currentView and search
  function renderTasks(){
    const q = searchInput.value.trim().toLowerCase();
    tasksList.innerHTML = '';
    const filtered = tasks.filter(t => {
      if(currentView === 'pending' && t.completed) return false;
      if(currentView === 'completed' && !t.completed) return false;
      if(q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));

    if(filtered.length === 0){
      tasksList.innerHTML = `<div class="muted-small" style="padding:18px;text-align:center">No tasks here — add your first one!</div>`;
      return;
    }

    for(const t of filtered){
      const card = document.createElement('div');
      card.className = 'task';
      const left = document.createElement('div'); left.className = 'task-left';
      const checkbox = document.createElement('div'); checkbox.className = 'checkbox';
      checkbox.innerHTML = t.completed ? '✔' : '';
      checkbox.style.background = t.completed ? 'linear-gradient(90deg,#60a5fa,#7dd3fc)' : '';
      checkbox.addEventListener('click', () => toggleComplete(t.id));

      const info = document.createElement('div');
      const title = document.createElement('div'); title.className = 'task-title';
      title.textContent = t.title;
      const meta = document.createElement('div'); meta.className = 'task-meta';
      const due = t.dueDate ? ` • due ${t.dueDate}` : '';
      meta.textContent = (t.completed ? 'Completed' : 'Pending') + due;

      info.appendChild(title); info.appendChild(meta);
      left.appendChild(checkbox); left.appendChild(info);

      const actions = document.createElement('div');
      const del = document.createElement('button'); del.className = 'btn'; del.textContent = 'Delete';
      del.addEventListener('click', () => deleteTask(t.id));

      actions.appendChild(del);

      card.appendChild(left);
      card.appendChild(actions);
      tasksList.appendChild(card);
    }
  }

  // tasks operations
  function addTask(title, dueDate){
    const newTask = {
      id: uid(),
      title: title.trim(),
      dueDate: dueDate || null,
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
  }

  function toggleComplete(id){
    tasks = tasks.map(t => t.id === id ? {...t, completed: !t.completed} : t);
    saveTasks();
    renderTasks();
    // celebration when completed
    const t = tasks.find(x => x.id === id);
    if(t && t.completed){
      // small confetti effect (simple)
      showToast('Great! Task completed 🎉');
    }
  }

  function deleteTask(id){
    if(!confirm('Delete this task?')) return;
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
  }

  function showToast(msg){
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.position = 'fixed';
    el.style.bottom = '90px';
    el.style.left = '50%';
    el.style.transform = 'translateX(-50%)';
    el.style.background = 'linear-gradient(90deg,#60a5fa,#7dd3fc)';
    el.style.color = '#fff';
    el.style.padding = '10px 14px';
    el.style.borderRadius = '10px';
    el.style.boxShadow = '0 8px 20px rgba(2,6,23,0.12)';
    document.body.appendChild(el);
    setTimeout(()=> el.remove(), 1800);
  }

  // notifications (check overdue tasks)
  function checkNotifications(){
    if(!settings.notifications) return;
    if(!("Notification" in window)) return;
    if(Notification.permission !== 'granted') return;

    const now = new Date();
    for(const t of tasks){
      if(t.completed) continue;
      if(!t.dueDate) continue;
      // if due date is before today => overdue
      const due = new Date(t.dueDate + 'T23:59:59');
      const diffMs = due - now;
      if(diffMs < 0){
        // send a notification once per reload (we won't spam; mark that a notificationShown flag)
        if(!t._notified){
          const notif = new Notification('Task overdue', { body: `${t.title} was due on ${t.dueDate}` });
          t._notified = true;
          saveTasks();
        }
      } else {
        // if due today and less than 10 hours left, remind
        const isToday = t.dueDate === todayISO();
        if(isToday){
          // remind once per reload if not yet notified
          if(!t._todayNotified){
            const notif = new Notification('Task due today', { body: `${t.title} is due today` });
            t._todayNotified = true;
            saveTasks();
          }
        }
      }
    }
  }

  // events
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = usernameInput.value.trim();
    const email = emailInput.value.trim();
    if(!name || !email) return alert('Please enter both name and email');
    user = { name, email };
    saveUser();
    applyUserToUI();
    showHome();
    // request notification permission if enabled in settings
    if(settings.notifications && Notification && Notification.permission !== 'granted'){
      Notification.requestPermission().then(p => {
        if(p === 'granted') checkNotifications();
      });
    }
  });

  avatar.addEventListener('click', () => {
    profilePopup.classList.toggle('hidden');
  });

  logoutBtn.addEventListener('click', () => {
    if(!confirm('Logout?')) return;
    user = null;
    localStorage.removeItem(KEY_USER);
    showLogin();
  });

  taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const due = dueInput.value || null;
    if(!title) return;
    addTask(title, due);
    titleInput.value = '';
    dueInput.value = '';
  });

  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      currentView = btn.dataset.view;
      renderTasks();
    });
  });

  searchInput.addEventListener('input', () => renderTasks());

  navButtons.forEach(nb => {
    nb.addEventListener('click', () => {
      navButtons.forEach(n => n.classList.remove('active'));
      nb.classList.add('active');
      const nav = nb.dataset.nav;
      if(nav === 'home'){
        settingsPanel.classList.add('hidden');
        document.querySelector('.container').style.display = '';
      } else if(nav === 'search'){
        settingsPanel.classList.add('hidden');
        document.querySelector('.container').style.display = '';
        searchInput.focus();
      } else if(nav === 'settings'){
        settingsPanel.classList.toggle('hidden');
      }
    });
  });

  settingsPanelToggle.addEventListener('change', (e) => {
    settings.notifications = e.target.checked;
    saveSettings();
    if(settings.notifications && Notification && Notification.permission !== 'granted'){
      Notification.requestPermission().then(p => {
        if(p === 'granted') checkNotifications();
      });
    }
  });

  // global clicks to hide popups
  document.addEventListener('click', (ev) => {
    if(!profilePopup.contains(ev.target) && !avatar.contains(ev.target)){
      profilePopup.classList.add('hidden');
    }
  });

  // startup
  function init(){
    loadState();
    // UI: if user exists -> home else show login
    if(user){
      showHome();
      applyUserToUI();
    } else {
      showLogin();
    }
    renderTasks();
    // settings UI
    settingsPanelToggle.checked = !!settings.notifications;
    // start a periodic check for notifications (runs while page is open)
    setInterval(checkNotifications, 60 * 1000); // every minute
    // also check right away
    if(settings.notifications && Notification && Notification.permission === 'granted'){
      checkNotifications();
    }
  }

  init();

})();

