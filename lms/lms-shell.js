/* AIOU Coaching LMS — progressive sidebar/topbar shell.
   The existing page content and Supabase logic stay untouched; this only adds navigation. */
(function () {
  "use strict";

  if (document.querySelector(".lms-app")) return;

  var main = document.querySelector("main.wrap");
  if (!main) return;

  var page = (location.pathname.split("/").pop() || "dashboard.html").toLowerCase();
  var isDashboard = page === "dashboard.html" || page === "";
  var isAdmin = page === "admin.html";

  var navItems = [
    { href: "./dashboard.html", label: "Dashboard", icon: "grid", current: isDashboard },
    { href: "./dashboard.html#courses", label: "My courses", icon: "book", current: false },
    { href: "./dashboard.html#announcements", label: "Announcements", icon: "bell", current: false },
  ];

  var icons = {
    grid:
      '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    book:
      '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7h8M8 11h6"/>',
    bell:
      '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    sliders:
      '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>',
    external:
      '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  };

  function icon(name) {
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      (icons[name] || icons.grid) +
      "</svg>"
    );
  }

  var skip = document.createElement("a");
  skip.className = "lms-skip";
  skip.href = "#lms-content";
  skip.textContent = "Skip to content";

  var app = document.createElement("div");
  app.className = "lms-app";

  var sidebar = document.createElement("aside");
  sidebar.className = "lms-sidebar";
  sidebar.id = "lms-sidebar";
  sidebar.setAttribute("aria-label", "LMS navigation");
  sidebar.innerHTML =
    '<a class="lms-brand" href="./dashboard.html">' +
    '<span class="lms-brand-mark" aria-hidden="true">A</span>' +
    "<span><strong>AIOU Coaching</strong><small>Learning portal</small></span>" +
    "</a>" +
    '<div class="lms-nav-label">Learn</div>' +
    '<nav class="lms-nav">' +
    navItems
      .map(function (item) {
        return (
          '<a href="' +
          item.href +
          '" data-lms-nav' +
          (item.current ? ' aria-current="page"' : "") +
          ">" +
          icon(item.icon) +
          "<span>" +
          item.label +
          "</span></a>"
        );
      })
      .join("") +
    '<a href="./admin.html" data-lms-admin hidden' +
    (isAdmin ? ' aria-current="page"' : "") +
    ">" +
    icon("sliders") +
    "<span>Teaching studio</span></a>" +
    "</nav>" +
    '<div class="lms-nav-label">Explore</div>' +
    '<nav class="lms-nav">' +
    '<a href="../app/index.html">' +
    icon("grid") +
    "<span>Study app</span></a>" +
    '<a href="../academic-library/index.html">' +
    icon("book") +
    "<span>Academic library</span></a>" +
    "</nav>" +
    '<div class="lms-sidebar-foot">' +
    '<div class="lms-user">' +
    '<span class="lms-avatar" data-lms-avatar aria-hidden="true">A</span>' +
    '<div><strong data-lms-name>Student</strong><span data-lms-role>Learning portal</span></div>' +
    "</div>" +
    '<button type="button" class="lms-signout" data-lms-signout>Sign out</button>' +
    "</div>";

  var scrim = document.createElement("button");
  scrim.type = "button";
  scrim.className = "lms-scrim";
  scrim.setAttribute("aria-label", "Close navigation");
  scrim.tabIndex = -1;

  var mainColumn = document.createElement("div");
  mainColumn.className = "lms-main";

  var topbar = document.createElement("header");
  topbar.className = "lms-topbar";
  topbar.innerHTML =
    '<button type="button" class="lms-menu" data-lms-menu aria-label="Open navigation" aria-controls="lms-sidebar" aria-expanded="false">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/></svg>' +
    "</button>" +
    '<div class="lms-top-copy"><span>AIOU Coaching LMS</span><strong data-lms-title>Learning</strong></div>' +
    '<span class="lms-top-avatar" data-lms-top-avatar aria-hidden="true">A</span>';

  var content = document.createElement("div");
  content.className = "lms-content";
  content.id = "lms-content";
  content.tabIndex = -1;

  app.appendChild(sidebar);
  app.appendChild(scrim);
  app.appendChild(mainColumn);
  mainColumn.appendChild(topbar);
  mainColumn.appendChild(content);

  document.body.insertBefore(skip, document.body.firstChild);
  document.body.insertBefore(app, skip.nextSibling);
  content.appendChild(main);

  var footer = document.querySelector("footer[data-aiou-footer]");
  if (footer) content.appendChild(footer);

  var menuButton = topbar.querySelector("[data-lms-menu]");
  var titleNode = topbar.querySelector("[data-lms-title]");
  var avatarNodes = document.querySelectorAll("[data-lms-avatar], [data-lms-top-avatar]");
  var nameNode = sidebar.querySelector("[data-lms-name]");
  var roleNode = sidebar.querySelector("[data-lms-role]");
  var signOutButton = sidebar.querySelector("[data-lms-signout]");
  var adminLink = sidebar.querySelector("[data-lms-admin]");
  var focusables = sidebar.querySelectorAll(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );

  var rawTitle = document.title || "Learning";
  var title = rawTitle.split("—").pop().trim();
  if (!title || /^AIOU Coaching/i.test(title)) title = "Learning";
  titleNode.textContent = title;
  document.title = "AIOU Coaching LMS — " + title;

  var isOpen = false;
  var lastFocused = null;

  function setOpen(next) {
    isOpen = next;
    sidebar.classList.toggle("is-open", next);
    scrim.classList.toggle("is-open", next);
    document.body.classList.toggle("lms-nav-open", next);
    menuButton.setAttribute("aria-expanded", next ? "true" : "false");
    menuButton.setAttribute("aria-label", next ? "Close navigation" : "Open navigation");
    menuButton.innerHTML = next
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h10"/></svg>';
    scrim.tabIndex = next ? 0 : -1;

    if (next) {
      lastFocused = document.activeElement;
      window.setTimeout(function () {
        var first = sidebar.querySelector(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (first) first.focus();
      }, 60);
    } else if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
      lastFocused = null;
    }
  }

  menuButton.addEventListener("click", function () {
    setOpen(!isOpen);
  });

  scrim.addEventListener("click", function () {
    setOpen(false);
  });

  sidebar.querySelectorAll("[data-lms-nav]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (isOpen) setOpen(false);
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
      return;
    }
    if (event.key !== "Tab" || !isOpen) return;

    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth >= 981 && isOpen) setOpen(false);
  });

  function initials(name, email) {
    var source = (name || email || "Student").toString().trim();
    return source
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0);
      })
      .join("")
      .toUpperCase();
  }

  function updateUser(user) {
    if (!user) return;
    var metadata = user.user_metadata || {};
    var name = metadata.full_name || metadata.name || user.email || "Student";
    // Only trusted app_metadata drives the staff link; user_metadata is editable by the user.
    var role = (user.app_metadata && user.app_metadata.role) || "";
    var initialsValue = initials(name, user.email);

    if (nameNode) nameNode.textContent = name;
    if (roleNode) {
      roleNode.textContent = role ? role.charAt(0).toUpperCase() + role.slice(1) : "Student";
    }
    avatarNodes.forEach(function (node) {
      node.textContent = initialsValue || "S";
    });
    if ((role === "admin" || role === "teacher") && adminLink) adminLink.hidden = false;
  }

  if (window.supabase && window.AIOU_SUPABASE_URL && window.AIOU_SUPABASE_PUBLISHABLE_KEY) {
    try {
      var client = window.supabase.createClient(
        window.AIOU_SUPABASE_URL,
        window.AIOU_SUPABASE_PUBLISHABLE_KEY
      );
      client.auth
        .getUser()
        .then(function (result) {
          if (result && result.data && result.data.user) updateUser(result.data.user);
        })
        .catch(function () {
          /* The page's own auth flow owns error reporting. */
        });

      signOutButton.addEventListener("click", function () {
        signOutButton.disabled = true;
        signOutButton.textContent = "Signing out…";
        client.auth
          .signOut()
          .then(function (result) {
            if (result && result.error) throw result.error;
            location.replace("./signin-signup.html");
          })
          .catch(function () {
            signOutButton.disabled = false;
            signOutButton.textContent = "Sign out";
          });
      });
    } catch (error) {
      /* Leave the page's existing logout button as the fallback. */
    }
  } else if (signOutButton) {
    signOutButton.hidden = true;
  }
})();
