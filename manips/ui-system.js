(function () {
  "use strict";

  if (window.__MR_UI_LOADED__) return;
  window.__MR_UI_LOADED__ = true;

  var script = document.currentScript;
  var root = new URL(".", script && script.src ? script.src : location.href);
  var path = decodeURIComponent(location.pathname).replace(/\\/g, "/");
  var file = (path.split("/").pop() || "index.html").toLowerCase();
  var levels = ["LowerSecG1", "LowerSecG2", "LowerSecG3", "UpperSecG1", "UpperSecG2", "UpperSecG3"];
  var level = levels.find(function (name) { return path.toLowerCase().indexOf("/" + name.toLowerCase() + "/") !== -1; }) || "";
  var inApps = /\/apps\//i.test(path);
  var inQuest = /\/mathquest\//i.test(path);
  // Gym Quest is its own site (repo mathquestdamai); index-shell.js reads this too.
  var gymQuestUrl = window.MR_GYM_QUEST_URL = "https://mathquestdamai.netlify.app/";

  function href(rel) { return new URL(rel, root).href; }
  function homeHref() { return href("index.html?stay=1"); }
  function cleanTitle() {
    var title = document.title.split(/[—|]/)[0].trim();
    return title || "Math activity";
  }
  function levelLabel(name) {
    var map = {
      LowerSecG1: "Lower Secondary G1",
      LowerSecG2: "Lower Secondary G2",
      LowerSecG3: "Lower Secondary G3",
      UpperSecG1: "Upper Secondary G1",
      UpperSecG2: "Upper Secondary G2",
      UpperSecG3: "Upper Secondary G3"
    };
    return map[name] || "All levels";
  }
  function inferSurface() {
        if (file === "teacher-dashboard.html") return "teacher";
    if (!level && file === "index.html") return "home";
    if (level && !inApps && !inQuest && file === "index.html") return "level";
    if (inApps) return "app";
    if (inQuest || /(?:race|sprint|defence|rpg|time-attack)\.html$/i.test(file)) return "game";
    if (/(?:guide|formulae|videos|quiz|progress|solids3d)\.html$/i.test(file)) return "reference";
    return "hub";
  }

  var surface = inferSurface();
  var role = "student";
  try { if (localStorage.getItem("mr.ui.role") === "teacher") role = "teacher"; } catch (_) {}
  if (surface === "teacher") role = "teacher";

  document.body.dataset.mrUi = "1";
  document.body.dataset.mrSurface = surface;
  document.body.dataset.mrRole = role;
  var farmHref = href('farm-theme.css');
  var existingFarmStyle = Array.prototype.some.call(
    document.querySelectorAll('link[rel="stylesheet"]'),
    function (link) { return (link.getAttribute('href') || '').split('?')[0] === farmHref; }
  );
  if (!existingFarmStyle) {
    var farmStyle = document.createElement('link');
    farmStyle.rel = 'stylesheet';
    farmStyle.href = farmHref;
    document.head.appendChild(farmStyle);
  }
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = '#fff7d9';

  var skip = document.createElement("a");
  skip.className = "mr-skip";
  skip.href = "#mr-main";
  skip.textContent = "Skip to activity";
  document.body.insertBefore(skip, document.body.firstChild);

  var main = document.querySelector("main, .wrap, .app, #app") || document.body.children[1];
  if (main && !main.id) main.id = "mr-main";
  if (main) {
    skip.href = "#" + main.id;
    if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
    if (!document.querySelector('main, [role="main"]')) main.setAttribute("role", "main");
  }

  var shell = document.createElement("header");
  shell.className = "mr-shell";
  shell.setAttribute("aria-label", "Math Reinforcement navigation");
  shell.innerHTML =
    '<a class="mr-brand" aria-label="Math Reinforcement home" href="' + homeHref() + '">' +
      '<span class="mr-brand-mark" aria-hidden="true"><img src="' + href('pip-chicken.svg') + '" alt="" width="42" height="44"></span>' +
      '<span class="mr-brand-copy"><span>Math Reinforcement</span><small>Little steps. Growing understanding.</small></span>' +
    '</a>' +
    '<div class="mr-context"><strong>' + escapeHtml(level ? levelLabel(level) : cleanTitle()) + '</strong>' +
      '<span>' + escapeHtml(surfaceLabel(surface)) + '</span></div>' +
    '<div class="mr-school"><img src="' + href('damai-logo.png') + '" alt="" width="40" height="49"><span>Damai Secondary School</span></div>' +
    '<button class="mr-menu" type="button" aria-label="Open navigation" aria-expanded="false">☰</button>' +
    '<nav class="mr-nav"></nav>' +
    '<div class="mr-role" aria-label="Choose view">' +
      '<button type="button" data-role="student">Student</button>' +
      '<button type="button" data-role="teacher">Teacher</button>' +
    '</div>';
  document.body.insertBefore(shell, skip.nextSibling);

  // One navigation tree: persistent on wide screens, native modal drawer on phones.
  var appsToggle = document.createElement("button");
  appsToggle.type = "button";
  appsToggle.className = "mr-apps-toggle";
  appsToggle.textContent = "Apps";
  appsToggle.setAttribute("aria-controls", "mr-app-sidebar");
  shell.insertBefore(appsToggle, shell.firstChild);
  var sidebar = document.createElement("aside");
  sidebar.id = "mr-app-sidebar";
  sidebar.className = "mr-sidebar";
  sidebar.setAttribute("aria-label", "App library");
  var drawer = document.createElement("dialog");
  drawer.id = "mr-app-drawer";
  drawer.className = "mr-app-drawer";
  drawer.setAttribute("aria-label", "App library");
  var library = document.createElement("div");
  library.className = "mr-library";
  library.innerHTML = '<div class="mr-library-heading"><strong>App library</strong><button type="button" class="mr-library-close" aria-label="Close app library">×</button></div>' +
    '<nav class="mr-library-tools" aria-label="Learning tools"><details class="mr-lib-group"><summary>Math manipulatives</summary><div class="mr-lib-group-items"><a href="' + href("math-tools.html") + '">Math tools</a><a href="' + href("leroy-applets.html") + '">Mr Leroy\'s applets</a><a href="' + href("math-map-adventure/index.html") + '">Math Map Adventure</a></div></details><a href="' + gymQuestUrl + '" target="_blank" rel="noopener">Gym Quest Quiz</a><a href="' + href("progress.html") + '">My progress</a><a href="' + href("AMaths/index.html") + '">A Maths</a><a href="' + homeHref() + '">All courses</a></nav>';
  sidebar.appendChild(library);
  document.body.append(sidebar, drawer);
  var wide = window.matchMedia("(min-width: 1200px)");
  var sidebarOpen = true;
  try { sidebarOpen = localStorage.getItem("mr.sidebar.open") !== "false"; } catch (_) {}
  function syncSidebar() {
    if (drawer.open) drawer.close();
    sidebar.appendChild(library);
    document.body.dataset.mrSidebar = wide.matches && sidebarOpen ? "open" : "closed";
    appsToggle.setAttribute("aria-controls", wide.matches ? sidebar.id : drawer.id);
    appsToggle.setAttribute("aria-expanded", String(wide.matches && sidebarOpen));
    appsToggle.setAttribute("aria-label", wide.matches && sidebarOpen ? "Hide app library" : "Open app library");
  }
  function closeLibrary() {
    if (drawer.open) drawer.close();
    else { sidebarOpen = false; try { localStorage.setItem("mr.sidebar.open", "false"); } catch (_) {} syncSidebar(); }
    appsToggle.focus();
  }
  library.querySelector(".mr-library-close").addEventListener("click", closeLibrary);
  drawer.addEventListener("close", function () {
    sidebar.appendChild(library);
    appsToggle.setAttribute("aria-expanded", String(wide.matches && sidebarOpen));
    appsToggle.setAttribute("aria-label", wide.matches && sidebarOpen ? "Hide app library" : "Open app library");
    appsToggle.focus();
  });
  appsToggle.addEventListener("click", function () {
    if (wide.matches) {
      sidebarOpen = !sidebarOpen;
      try { localStorage.setItem("mr.sidebar.open", String(sidebarOpen)); } catch (_) {}
      syncSidebar();
    } else {
      setMenu(false);
      drawer.appendChild(library);
      drawer.showModal();
      appsToggle.setAttribute("aria-expanded", "true");
      appsToggle.setAttribute("aria-label", "Close app library");
      library.querySelector(".mr-library-close").focus();
    }
  });
  wide.addEventListener("change", syncSidebar);
  syncSidebar();
  var nav = shell.querySelector(".mr-nav");
  var menu = shell.querySelector(".mr-menu");

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function surfaceLabel(value) {
    return {
      home: "Choose a course or continue today’s work",
      level: "Browse topics and practise at your level",
      app: "Guided lesson and practice",
      game: "Math game",
      teacher: "Teacher dashboard",
      reference: "Study and review",
      hub: "Learning tool"
    }[value] || "Learning tool";
  }
  function levelHome() {
    return level ? href(level + "/index.html") : homeHref();
  }
  function navItems() {
    if (role === "teacher") {
      return [
        ["Teacher dashboard", href("teacher-dashboard.html"), surface === "teacher"],
        ["Teacher guide", href("guide.html"), file === "guide.html"],
        ["Student preview", levelHome(), false],
        ["A Maths", href("AMaths/index.html"), false]
      ];
    }
    return [
      ["Home", homeHref(), surface === "home"],
      ["Topics", levelHome(), surface === "level"],
      ["Progress", href("progress.html"), file === "progress.html"],
      ["A Maths", href("AMaths/index.html"), /\/AMaths\//.test(location.pathname)]
    ];
  }
  function renderNav() {
    nav.innerHTML = navItems().map(function (item) {
      return '<a href="' + item[1] + '"' + (item[2] ? ' aria-current="page"' : "") + ">" + item[0] + "</a>";
    }).join("");
    shell.querySelectorAll(".mr-role button").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.role === role));
      button.title = button.dataset.role.charAt(0).toUpperCase() + button.dataset.role.slice(1) + " view";
    });
    document.body.dataset.mrRole = role;
    updateWelcome();
  }
  function setRole(next) {
    role = next;
    try { localStorage.setItem("mr.ui.role", role); } catch (_) {}
    renderNav();
    toast(role === "teacher" ? "Teacher tools are now prioritised." : "Student learning tools are now prioritised.");
  }
  shell.querySelectorAll(".mr-role button").forEach(function (button) {
    button.addEventListener("click", function () { setRole(button.dataset.role); });
  });
  nav.id = "mr-primary-navigation";
  nav.setAttribute("aria-label", "Primary");
  menu.setAttribute("aria-controls", nav.id);
  function setMenu(open) {
    shell.dataset.open = String(open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menu.textContent = open ? "×" : "☰";
  }
  menu.addEventListener("click", function () {
    setMenu(shell.dataset.open !== "true");
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && shell.dataset.open === "true") {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a");
    if (role === "teacher" && link && /^(Student preview|Preview student home)$/.test(link.textContent.trim())) {
      setRole("student");
    }
    if (shell.dataset.open === "true" && !shell.contains(event.target)) {
      setMenu(false);
    }
  });

  var welcome;
  function makeWelcome() {
    if (surface !== "home") return;
    var levelsTarget = document.querySelector(".grid, .levels, [data-levels]");
    if (levelsTarget && !levelsTarget.id) levelsTarget.id = "levels";
    welcome = document.createElement("section");
    welcome.className = "mr-welcome";
    welcome.setAttribute("aria-live", "polite");
    var container = document.querySelector(".wrap") || main;
    var anchor = container && container.querySelector(":scope > header");
    if (anchor) anchor.insertAdjacentElement("afterend", welcome);
    else if (container) container.insertBefore(welcome, container.firstChild);
  }
  function updateWelcome() {
    if (!welcome) return;
    welcome.dataset.role = role;
    // The home page already has a personalised student mission.
    welcome.hidden = role === "student" && !!document.getElementById("hero");
    if (role === "teacher") {
      welcome.innerHTML =
        '<div class="mr-eyebrow">Teacher workspace</div>' +
        '<h2>See what students need, then choose the next action.</h2>' +
        '<p>Open class progress, identify weak skills, or preview exactly what a student will see.</p>' +
        '<div class="mr-actions">' +
          '<a class="mr-action primary" href="' + href("teacher-dashboard.html") + '">Open class dashboard</a>' +
          '<a class="mr-action" href="' + href("guide.html") + '">Setup guide</a>' +
          '<a class="mr-action" href="' + homeHref() + '">Preview student home</a>' +
        '</div>';
    } else {
      welcome.innerHTML =
        '<div class="mr-eyebrow">Student home</div>' +
        '<h2>Pick up where you left off.</h2>' +
        '<p>Continue today’s practice, strengthen a weak skill, or choose your course below.</p>' +
        '<div class="mr-actions">' +
          '<a class="mr-action primary" href="#levels">Choose my level</a>' +
          '<a class="mr-action" href="' + href("progress.html") + '">View my progress</a>' +
        '</div>';
    }
  }

  function enhanceLevel() {
    if (surface !== "level") return;
    // Redesigned course indexes own one accessible search and year filter.
    if (document.body.matches('.mr-lower-dashboard,.mr-upper-index')) return;
    var container = document.querySelector(".wrap") || main;
    if (!container) return;
    var intro = document.createElement("section");
    intro.className = "mr-level-intro";
    intro.innerHTML =
      '<div><div class="mr-eyebrow">Topic library</div><h2>Find the right activity quickly</h2>' +
      '<p>Search by topic, then choose Learn, Practise, or Review.</p></div>' +
      '<label class="mr-search"><span class="mr-visually-hidden">Search topics</span>' +
      '<input type="search" autocomplete="off" placeholder="Search topics, e.g. algebra" aria-label="Search topics">' +
      '<span class="mr-search-count" role="status"></span></label>';
    var anchor = container.querySelector(":scope > header");
    if (anchor) anchor.insertAdjacentElement("afterend", intro);
    else container.insertBefore(intro, container.firstChild);

    var search = intro.querySelector("input");
    if (level === "LowerSecG3" || level === "UpperSecG3") {
      intro.querySelector("p").textContent = "Choose a topic, then open Stretch & reason for multi-step problems, investigations and explanations.";
    }
    var results = document.getElementById("list") || container;
    var count = intro.querySelector(".mr-search-count");
    var empty = document.createElement("p");
    empty.className = "mr-search-empty";
    empty.hidden = true;
    empty.textContent = "No matching topics in this year. Try another search or switch year above.";
    results.insertAdjacentElement("afterend", empty);
    function filterTopics() {
      var query = search.value.trim().toLowerCase();
      var cards = Array.prototype.slice.call(results.querySelectorAll(".card"));
      var seen = 0;
      cards.forEach(function (card) {
        var show = !query || card.textContent.toLowerCase().indexOf(query) !== -1;
        card.style.display = show ? "" : "none";
        if (show) seen++;
      });
      results.querySelectorAll(".ch").forEach(function (chapter) {
        var any = Array.prototype.some.call(chapter.querySelectorAll(".card"), function (card) {
          return card.style.display !== "none";
        });
        chapter.style.display = any ? "" : "none";
      });
      count.textContent = query ? seen + " matching activities" : cards.length + " activities in this year";
      empty.hidden = !query || seen > 0;
      cards.forEach(function (card) {
        if (card.tagName !== "A" && card.dataset.id) {
          card.tabIndex = 0;
          card.setAttribute("role", "button");
        }
      });
    }
    search.addEventListener("input", filterTopics);
    results.addEventListener("keydown", function (event) {
      var card = event.target.closest('.card[role="button"]');
      if (card && event.target === card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        card.click();
      }
    });
    // Course engines replace their topic cards when a year or progress changes.
    new MutationObserver(filterTopics).observe(results, {childList: true, subtree: true});
    filterTopics();
  }

  function enhanceApp() {
    if (surface !== "app") return;
    var app = document.querySelector(".app");
    if (!app) return;
    var flow = document.createElement("div");
    flow.className = "mr-flow";
    flow.setAttribute("aria-label", "Learning journey");
    flow.innerHTML = "<span><b>1</b>Learn</span><span><b>2</b>Practise</span><span><b>3</b>Review</span>";
    var appHeader = app.querySelector(":scope > header, :scope > .header");
    if (appHeader) appHeader.insertAdjacentElement("afterend", flow);
    else app.insertBefore(flow, app.firstChild);
    function labelAnswers() {
      var examLabels = {selPaper:"Exam paper",selDate:"Exam date",exdate:"Exam date"};
      Object.keys(examLabels).forEach(function (id) {
        var field = app.querySelector("#" + id);
        if (field && !field.hasAttribute("aria-label") && !field.hasAttribute("aria-labelledby") && !app.querySelector('label[for="' + id + '"]')) field.setAttribute("aria-label", examLabels[id]);
      });
      app.querySelectorAll('input.ansin:not([aria-label]):not([aria-labelledby])').forEach(function (input) {
        input.setAttribute("aria-label", "Your answer");
      });
      var feedback = app.querySelector("#fb");
      if (feedback && !feedback.hasAttribute("role")) {
        feedback.setAttribute("role", "status");
        feedback.setAttribute("aria-live", "polite");
      }
    }
    new MutationObserver(labelAnswers).observe(app, {childList: true, subtree: true});
    labelAnswers();
  }

  function enhanceTeacher() {
    if (surface !== "teacher") return;
    var container = document.querySelector(".wrap") || main;
    if (!container) return;
    var intro = document.createElement("section");
    intro.className = "mr-teacher-intro";
    intro.innerHTML =
      '<div class="mr-eyebrow">Teacher workflow</div><h2>From class data to the next lesson</h2>' +
      '<p>Use the dashboard in three simple steps. Student names and results remain in the existing local workflow.</p>' +
      '<div class="mr-teacher-steps">' +
        '<div class="mr-teacher-step"><b>1. Connect</b><span>Load or enter the class data you want to review.</span></div>' +
        '<div class="mr-teacher-step"><b>2. Notice</b><span>Scan weak skills, misconceptions, and students needing support.</span></div>' +
        '<div class="mr-teacher-step"><b>3. Act</b><span>Choose a targeted activity, review task, or intervention.</span></div>' +
      '</div>';
    var firstCard = container.querySelector(".card");
    if (firstCard) firstCard.insertAdjacentElement("beforebegin", intro);
    else container.insertBefore(intro, container.firstChild);
  }

  function toast(message) {
    var node = document.querySelector(".mr-toast");
    if (!node) {
      node = document.createElement("div");
      node.className = "mr-toast";
      node.setAttribute("role", "status");
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { node.classList.remove("show"); }, 2200);
  }

  makeWelcome();
  enhanceLevel();
  enhanceApp();
  enhanceTeacher();
  renderNav();
  var platform=document.createElement('script');platform.src=href('app-platform.js');
  platform.dataset.surface=surface;platform.dataset.level=level;platform.dataset.file=file;document.head.appendChild(platform);
})();
